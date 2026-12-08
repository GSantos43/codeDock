import dbus from 'dbus-next';
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { execFile as execFileCallback } from 'node:child_process';
import { promisify } from 'node:util';

const PREFIX = 'org.mpris.MediaPlayer2.';
const PATH = '/org/mpris/MediaPlayer2';
const PLAYER = 'org.mpris.MediaPlayer2.Player';
const ROOT = 'org.mpris.MediaPlayer2';
const value = (entry, fallback = null) => entry?.value ?? fallback;
let bus;
const execFile = promisify(execFileCallback);
const session = () => {
  if (!bus) {
    bus = dbus.sessionBus();
    bus.on('error', () => { bus = null; });
  }
  return bus;
};
const call = async (destination, path, iface, member, signature = '', body = []) => {
  const reply = await session().call(new dbus.Message({ destination, path, interface: iface, member, signature, body }));
  return reply.body;
};

async function belongsToProcess(pid, ancestor) {
  for (let depth = 0; depth < 20 && pid > 1; depth++) {
    if (pid === ancestor) return true;
    try {
      const status = await readFile(`/proc/${pid}/status`, 'utf8');
      pid = Number(status.match(/^PPid:\s*(\d+)/m)?.[1] || 0);
    } catch { return false; }
  }
  return false;
}

async function chromiumVolume(id, names) {
  try {
    const [pid] = await call('org.freedesktop.DBus', '/org/freedesktop/DBus', 'org.freedesktop.DBus', 'GetConnectionUnixProcessID', 's', [id]);
    const playerPids = await Promise.all(names.map(async name => {
      try { return (await call('org.freedesktop.DBus', '/org/freedesktop/DBus', 'org.freedesktop.DBus', 'GetConnectionUnixProcessID', 's', [name]))[0]; }
      catch { return null; }
    }));
    if (playerPids.filter(other => other === pid).length !== 1) return null;
    const { stdout } = await execFile('pw-dump', [], { timeout: 3000, maxBuffer: 8 * 1024 * 1024 });
    const nodes = JSON.parse(stdout).filter(node => node.info?.props?.['media.class'] === 'Stream/Output/Audio');
    const matches = [];
    for (const node of nodes) {
      const processId = Number(node.info.props['application.process.id']);
      if (processId && await belongsToProcess(processId, pid)) matches.push(node);
    }
    if (matches.length !== 1) return null;
    const { stdout: volume } = await execFile('wpctl', ['get-volume', String(matches[0].id)], { timeout: 3000 });
    const parsed = Number(volume.match(/Volume:\s*([\d.]+)/)?.[1]);
    if (!Number.isFinite(parsed)) return null;
    return { volume: Math.max(0, Math.min(1, parsed)), node: matches[0].id, serial: matches[0].info.props['object.serial'] };
  } catch { return null; }
}

async function artwork(url) {
  if (typeof url !== 'string') return null;
  if (/^https?:\/\//i.test(url)) return url;
  if (!url.startsWith('file://')) return null;
  try {
    const path = fileURLToPath(url);
    if ((await stat(path)).size > 2 * 1024 * 1024) return null;
    const bytes = await readFile(path);
    const mime = bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])) ? 'image/png'
      : bytes[0] === 0xff && bytes[1] === 0xd8 ? 'image/jpeg' : null;
    return mime ? `data:${mime};base64,${bytes.toString('base64')}` : null;
  } catch { return null; }
}

export function selectPlayer(players, selected) {
  return players.find(player => player.id === selected)
    || players.find(player => player.state === 'playing') || players[0] || null;
}

export async function getLinuxMedia(selected = null) {
  try {
    const [allNames] = await call('org.freedesktop.DBus', '/org/freedesktop/DBus', 'org.freedesktop.DBus', 'ListNames');
    const names = allNames.filter(name => name.startsWith(PREFIX));
    const players = (await Promise.all(names.map(async id => {
      try {
        const getAll = async iface => (await call(id, PATH, 'org.freedesktop.DBus.Properties', 'GetAll', 's', [iface]))[0];
        const [root, player] = await Promise.all([getAll(ROOT), getAll(PLAYER)]);
        const metadata = value(player.Metadata, {});
        const length = Number(value(metadata['mpris:length'], 0)) / 1e6;
        const position = Number(value(player.Position, 0)) / 1e6;
        const chrome = id.startsWith(`${PREFIX}chromium.`);
        const stream = chrome ? await chromiumVolume(id, names) : null;
        const nativeVolume = value(player.Volume);
        return {
          id, source: value(root.Identity, id.slice(PREFIX.length)),
          name: value(metadata['xesam:title'], 'Sem título'),
          artist: (value(metadata['xesam:artist'], []) || []).join(', ') || 'Artista desconhecido',
          album: value(metadata['xesam:album'], ''),
          artwork_url: await artwork(value(metadata['mpris:artUrl'])),
          trackId: value(metadata['mpris:trackid']),
          state: String(value(player.PlaybackStatus, 'Stopped')).toLowerCase(),
          length: Number.isFinite(length) && length > 0 ? length : 0,
          position: Number.isFinite(position) && position > 0 ? position : 0,
          canPlay: Boolean(value(player.CanPlay, false)),
          canPause: Boolean(value(player.CanPause, false)),
          canNext: Boolean(value(player.CanGoNext, false)),
          canPrevious: Boolean(value(player.CanGoPrevious, false)),
          canSeek: Boolean(value(player.CanSeek, false)),
          volume: chrome ? stream?.volume ?? null : typeof nativeVolume === 'number' ? Math.max(0, Math.min(1, nativeVolume)) : null,
          volumeNode: stream?.node ?? null,
          volumeSerial: stream?.serial ?? null,
          canVolume: chrome ? !!stream : typeof nativeVolume === 'number' && Boolean(value(player.CanControl, false)),
        };
      } catch { return null; }
    }))).filter(Boolean);
    return { players, track: selectPlayer(players, selected), error: null };
  } catch {
    return { players: [], track: null, error: 'Não foi possível acessar o serviço de mídia da sessão.' };
  }
}

export async function controlLinuxMedia(id, action, position) {
  if (typeof id !== 'string' || !id.startsWith(PREFIX)) throw new Error('Selecione um player disponível.');
  const { players } = await getLinuxMedia(id);
  const current = players.find(player => player.id === id);
  if (!current) throw new Error('O player não está mais disponível.');
  const send = (member, signature = '', body = []) => call(id, PATH, PLAYER, member, signature, body);
  if (action === 'volume' && current.canVolume && Number.isFinite(position) && position >= 0 && position <= 1) {
    if (current.volumeNode !== null) {
      // Re-check the serial immediately before changing a stream: PipeWire may reuse node IDs.
      const { stdout } = await execFile('pw-dump', [], { timeout: 3000, maxBuffer: 8 * 1024 * 1024 });
      const node = JSON.parse(stdout).find(item => item.id === current.volumeNode);
      if (!node || node.info?.props?.['object.serial'] !== current.volumeSerial) throw new Error('O fluxo de áudio mudou. Tente novamente.');
      await execFile('wpctl', ['set-volume', String(current.volumeNode), String(position)], { timeout: 3000 });
    } else await call(id, PATH, 'org.freedesktop.DBus.Properties', 'Set', 'ssv', [PLAYER, 'Volume', new dbus.Variant('d', position)]);
  }
  else if (action === 'playpause' && (current.state === 'playing' ? current.canPause : current.canPlay)) await send('PlayPause');
  else if (action === 'previous' && current.canPrevious) await send('Previous');
  else if (action === 'next' && current.canNext) await send('Next');
  else if (action === 'seek' && current.canSeek && current.trackId && current.length > 0 && Number.isFinite(position) && position >= 0 && position <= current.length) {
    await send('SetPosition', 'ox', [current.trackId, BigInt(Math.round(position * 1e6))]);
  } else throw new Error('Este controle não está disponível.');
}
