import assert from 'node:assert/strict';
import dbus from 'dbus-next';
import { getLinuxMedia, controlLinuxMedia } from '../../src/linuxMedia.mjs';
const { Interface } = dbus.interface;
const { Variant } = dbus;
const service = dbus.sessionBus();
class Root extends Interface {
  constructor() { super('org.mpris.MediaPlayer2'); }
  get Identity() { return 'Player de teste'; }
}
Root.configureMembers({ properties: { Identity: { signature: 's' } } });
class Player extends Interface {
  constructor() { super('org.mpris.MediaPlayer2.Player'); this.status = 'Playing'; this.seekPosition = 0n; this.volume = 0.8; }
  get PlaybackStatus() { return this.status; }
  get Metadata() { return { 'xesam:title': new Variant('s', 'Faixa de teste'), 'xesam:artist': new Variant('as', ['Artista']), 'mpris:length': new Variant('x', 180000000n), 'mpris:trackid': new Variant('o', '/track/1') }; }
  get Position() { return 30000000n; }
  get Volume() { return this.volume; } set Volume(value) { this.volume = value; }
  get CanControl() { return true; }
  get CanPlay() { return true; } get CanPause() { return true; } get CanGoNext() { return false; } get CanGoPrevious() { return true; } get CanSeek() { return true; }
  PlayPause() { this.status = this.status === 'Playing' ? 'Paused' : 'Playing'; }
  Previous() {} Next() {} SetPosition(_track, position) { this.seekPosition = position; }
}
Player.configureMembers({ properties: { ...Object.fromEntries(Object.entries({ PlaybackStatus:'s', Metadata:'a{sv}', Position:'x', CanControl:'b', CanPlay:'b', CanPause:'b', CanGoNext:'b', CanGoPrevious:'b', CanSeek:'b' }).map(([name, signature]) => [name, { signature }])), Volume: { signature: 'd', access: 'readwrite' } }, methods: { PlayPause: {}, Previous: {}, Next: {}, SetPosition: { inSignature: 'ox' } } });
const id = 'org.mpris.MediaPlayer2.test';
const player = new Player();
await service.requestName(id);
service.export('/org/mpris/MediaPlayer2', new Root());
service.export('/org/mpris/MediaPlayer2', player);
let media = await getLinuxMedia();
assert.equal(media.track?.name, 'Faixa de teste');
assert.equal(media.track?.artist, 'Artista');
assert.equal(media.track?.length, 180);
assert.equal(media.track?.position, 30);
assert.equal(media.track?.canNext, false);
assert.equal(media.track?.volume, 0.8);
await controlLinuxMedia(id, 'volume', 0.45);
assert.equal(player.volume, 0.45);
await assert.rejects(controlLinuxMedia(id, 'volume', 1.5));
await controlLinuxMedia(id, 'playpause');
assert.equal(player.status, 'Paused');
await controlLinuxMedia(id, 'seek', 45);
assert.equal(player.seekPosition, 45000000n);
await assert.rejects(controlLinuxMedia(id, 'next'));
service.disconnect();
process.exit(0);
