/* How the page begins, and what happens when a place cannot be fetched. node --test tests/next-first.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
test("the page asks ahead for exactly the files its first screen needs", () => { const r = spawnSync("node", [path.resolve(import.meta.dirname, "../scripts/next-first.mjs"), "--check"], { encoding: "utf8" }); assert.equal(r.status, 0, r.stdout + "\nnode scripts/next-first.mjs writes it anew"); });
test("a place that cannot be fetched leaves him where he is, and the round gate opens again", async () => {
  globalThis.dispatchEvent ||= () => {}; const { App } = await import("../next/app.js"); let opened = 0, left = 0;
  const app = new App({ stage: { canvas: { addEventListener() {} }, steps: new Set(), film: { stop() {} }, iris: { open: () => opened++ } }, touch: { clear() {} }, sound: { quiet() {} }, keep: {}, ui: { title() {}, ways() {}, clear() {} }, games: { far: () => Promise.reject(new Error("no net")) } });
  app.now = { close: () => left++ }; await assert.rejects(app.go("far"), /no net/); assert.deepEqual([opened, left, !!app.now], [1, 0, true]);
});
test("he changes his mind while a place is still being built: only the last one stands, every other is taken off", async () => {
  const { App } = await import("../next/app.js"), open = new Set(), log = [], game = (id, ms) => async () => ({ default: { open: async () => { await new Promise((f) => setTimeout(f, ms)); open.add(id); log.push(id); return { id, close: () => open.delete(id) }; } } });
  const app = new App({ stage: { canvas: { addEventListener() {} }, steps: new Set(), film: { stop() {} }, iris: { open() {} } }, touch: { clear() {} }, sound: { quiet() {} }, keep: {}, ui: { title() {}, ways() {}, clear() {}, button() {} }, games: { slow: game("slow", 40), quick: game("quick", 1), home: game("home", 1) } });
  app.go("slow"); await new Promise((f) => setTimeout(f, 15)); app.go("quick"); await new Promise((f) => setTimeout(f, 3)); await app.go("home"); await new Promise((f) => setTimeout(f, 60)); assert.deepEqual([[...open], app.now.id, log], [["home"], "home", ["slow", "home"]]);
});
