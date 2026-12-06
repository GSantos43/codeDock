import { execFile, spawn } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const run = async (program, args) => (await execFileAsync(program, args, { timeout: 3000, maxBuffer: 128 * 1024 })).stdout.trim();
const optional = async (program, args) => {
  try { return await run(program, args); } catch { return null; }
};

export async function getQuickControls() {
  if (process.platform !== "linux") return { error: "Controles disponíveis no Linux." };
  const [audio, network, bluetooth, profile, profiles, night, theme] = await Promise.all([
    optional("wpctl", ["get-volume", "@DEFAULT_AUDIO_SINK@"]),
    optional("nmcli", ["-t", "-f", "TYPE,STATE", "device", "status"]),
    optional("bluetoothctl", ["show"]),
    optional("powerprofilesctl", ["get"]),
    optional("powerprofilesctl", ["list"]),
    optional("gsettings", ["get", "org.gnome.settings-daemon.plugins.color", "night-light-enabled"]),
    optional("gsettings", ["get", "org.gnome.desktop.interface", "color-scheme"]),
  ]);
  const volume = audio?.match(/Volume:\s*([\d.]+)/);
  const powered = bluetooth?.match(/Powered:\s*(yes|no)/i);
  const availableProfiles = profiles ? [...profiles.matchAll(/^\s*\*?\s*(performance|balanced|power-saver):/gm)].map(match => match[1]) : [];
  return {
    volume: volume ? Math.round(Number(volume[1]) * 100) : null,
    muted: audio ? audio.includes("[MUTED]") : null,
    wired: network === null ? null : /^ethernet:connected(?:\s|$)/m.test(network),
    bluetooth: powered ? powered[1].toLowerCase() === "yes" : null,
    profile: profile || null,
    profiles: availableProfiles,
    night: night === null ? null : night === "true",
    dark: theme === null ? null : theme.includes("prefer-dark"),
  };
}

function launch(program, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(program, args, { detached: true, stdio: "ignore" });
    child.once("error", reject);
    child.once("spawn", () => { child.unref(); resolve(); });
  });
}

export async function quickControlAction(action, value) {
  if (process.platform !== "linux") throw new Error("Controles disponíveis no Linux.");
  switch (action) {
    case "volume":
      if (!Number.isFinite(value) || value < 0 || value > 100) throw new Error("Volume inválido.");
      await run("wpctl", ["set-volume", "@DEFAULT_AUDIO_SINK@", `${Math.round(value)}%`]); break;
    case "mute": await run("wpctl", ["set-mute", "@DEFAULT_AUDIO_SINK@", "toggle"]); break;
    case "bluetooth":
      if (typeof value !== "boolean") throw new Error("Estado Bluetooth inválido.");
      if (/failed|no default controller/i.test(await run("bluetoothctl", ["power", value ? "on" : "off"]))) throw new Error("Não foi possível alterar o Bluetooth.");
      break;
    case "profile":
      if (!["performance", "balanced", "power-saver"].includes(value)) throw new Error("Perfil inválido.");
      await run("powerprofilesctl", ["set", value]); break;
    case "night":
    case "dark": {
      if (typeof value !== "boolean") throw new Error("Estado inválido.");
      const schema = action === "night" ? "org.gnome.settings-daemon.plugins.color" : "org.gnome.desktop.interface";
      const key = action === "night" ? "night-light-enabled" : "color-scheme";
      const setting = action === "night" ? String(value) : value ? "prefer-dark" : "prefer-light";
      await run("gsettings", ["set", schema, key, setting]); break;
    }
    case "settings": await launch("gnome-control-center", []); break;
    case "network-settings": await launch("gnome-control-center", ["network"]); break;
    case "bluetooth-settings": await launch("gnome-control-center", ["bluetooth"]); break;
    case "sound-settings": await launch("gnome-control-center", ["sound"]); break;
    case "power-settings": await launch("gnome-control-center", ["power"]); break;
    case "lock": await run("loginctl", ["lock-session"]); break;
    case "power-menu": await launch("gnome-session-quit", ["--power-off"]); break;
    default: throw new Error("Controle desconhecido.");
  }
  return getQuickControls();
}
