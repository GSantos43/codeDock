import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export function parseSsListeners(output) {
  const listeners = [];

  for (const line of output.split("\n")) {
    const columns = line.trim().split(/\s+/);
    if (columns.length < 5 || columns[0] !== "LISTEN") continue;

    const local = columns[3];
    const separator = local.lastIndexOf(":");
    if (separator < 0) continue;

    const port = Number(local.slice(separator + 1));
    if (!Number.isInteger(port) || port < 1 || port > 65535) continue;

    const address = local.slice(0, separator).replace(/^\[|\]$/g, "");
    const pids = [...line.matchAll(/\bpid=(\d+)/g)];
    for (const match of pids) {
      listeners.push({ address, port, pid: Number(match[1]) });
    }
  }

  return listeners;
}

function getOwnNodeProcess(pid) {
  try {
    const procPath = `/proc/${pid}`;
    if (fs.statSync(procPath).uid !== process.getuid()) return null;

    const executable = fs.readlinkSync(path.join(procPath, "exe"))
      .replace(/ \(deleted\)$/, "");
    if (!/^node(?:js)?$/i.test(path.basename(executable))) return null;

    let cwd = null;
    try {
      cwd = fs.readlinkSync(path.join(procPath, "cwd"));
    } catch {
      // A short-lived process may disappear between the socket scan and this read.
    }

    return {
      pid,
      process: path.basename(executable),
      project: cwd ? path.basename(cwd) : null,
      cwd,
    };
  } catch {
    return null;
  }
}

export async function getNodePorts() {
  if (process.platform !== "linux") {
    return { ports: [], error: "A leitura de portas Node está disponível no Linux." };
  }

  try {
    const { stdout } = await execFileAsync("ss", ["-H", "-ltnp"], {
      timeout: 3000,
      maxBuffer: 1024 * 1024,
    });
    const seen = new Set();
    const ports = [];

    for (const listener of parseSsListeners(stdout)) {
      const key = `${listener.pid}:${listener.address}:${listener.port}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const processInfo = getOwnNodeProcess(listener.pid);
      if (processInfo) ports.push({ ...listener, ...processInfo });
    }

    ports.sort((a, b) => a.port - b.port || a.pid - b.pid);
    return { ports, error: null };
  } catch (error) {
    return { ports: [], error: `Não foi possível consultar as portas: ${error.message}` };
  }
}
