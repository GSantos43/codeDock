import assert from "node:assert/strict";
import net from "node:net";
import test from "node:test";
import { getNodePorts, parseSsListeners } from "../src/nodePorts.mjs";

test("interpreta portas IPv4 e IPv6 sem duplicar processos", () => {
  const output = [
    'LISTEN 0 511 127.0.0.1:3000 0.0.0.0:* users:(("node",pid=123,fd=20))',
    'LISTEN 0 511 [::1]:5173 [::]:* users:(("node",pid=456,fd=21))',
    'LISTEN 0 511 0.0.0.0:8080 0.0.0.0:*',
  ].join("\n");

  assert.deepEqual(parseSsListeners(output), [
    { address: "127.0.0.1", port: 3000, pid: 123 },
    { address: "::1", port: 5173, pid: 456 },
  ]);
});

test("encontra uma porta TCP aberta pelo próprio Node", { skip: process.platform !== "linux" }, async () => {
  const server = net.createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

  try {
    const port = server.address().port;
    const result = await getNodePorts();
    assert.equal(result.error, null);
    assert.ok(result.ports.some((entry) => entry.pid === process.pid && entry.port === port));
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
