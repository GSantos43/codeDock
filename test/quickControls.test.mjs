import test from "node:test";
import assert from "node:assert/strict";
import { getQuickControls, quickControlAction } from "../src/quickControls.mjs";

test("controles rápidos retornam estados disponíveis ou explicitamente ausentes", { skip: process.platform !== "linux" }, async () => {
  const state = await getQuickControls();
  assert.ok(state.volume === null || (Number.isFinite(state.volume) && state.volume >= 0));
  for (const key of ["wired", "bluetooth", "night", "dark"]) {
    assert.ok(state[key] === null || typeof state[key] === "boolean", key);
  }
  assert.ok(Array.isArray(state.profiles));
});

test("controles rejeitam ações e valores inválidos", { skip: process.platform !== "linux" }, async () => {
  await assert.rejects(quickControlAction("volume", 101), /inválido/);
  await assert.rejects(quickControlAction("bluetooth", "on"), /inválido/);
  await assert.rejects(quickControlAction("profile", "unknown"), /inválido/);
  await assert.rejects(quickControlAction("unknown"), /desconhecido/);
});
