/* A phone that opens the page for the first time prepares every program of the graphics card for up to a third of a second. So the first screen may need five (what light falls on and what throws a shade, each alone and many at once, and what has its own colour), and whatever comes later is prepared while he plays: no place may ask for one more. node --test tests/next-paints.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { canvas, card } from "../scripts/card.mjs";
const kept = new Map(), quiet = { awake: true, on: {}, ready: async () => {}, knows: async (l) => l, letter: async () => {}, has: () => false, play: async () => {}, say: async () => {}, loop: () => ({ set() {}, stop() {} }), loops: new Set(), quiet() {}, wake() {} };
Object.assign(globalThis, { WebGL2RenderingContext: class {}, innerWidth: 390, innerHeight: 664, devicePixelRatio: 1, matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener() {}, dispatchEvent() {}, requestAnimationFrame() {}, location: { origin: "https://aury.test", href: "https://aury.test/", protocol: "https:", hash: "", assign() {} }, localStorage: { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) }, document: { hidden: false, addEventListener() {}, createElementNS: () => canvas, createElement: () => canvas } });
test("five programs for the first picture, and none that has to be waited for later", async (t) => {
  // The stage prepares the later ones 900 ms after its first picture. Here that is done by hand below: on a busy computer the clock would be faster than the start page.
  const clock = setTimeout; t.after(() => (globalThis.setTimeout = clock)); globalThis.setTimeout = (f, ms, ...a) => (ms === 900 ? 0 : clock(f, ms, ...a));
  const { Stage } = await import("../next/engine/stage.js"), { Touch } = await import("../next/engine/touch.js"), { Keep } = await import("../next/engine/keep.js"), { App } = await import("../next/app.js"), { GAMES } = await import("../next/games.js");
  const stage = new Stage(canvas), keep = new Keep(localStorage), app = new App({ stage, touch: new Touch(stage), sound: quiet, keep, ui: { title() {}, ways() {}, faces: () => ({ el: { style: {} }, mark() {}, remove() {} }), button: () => ({ remove() {}, nudge() {}, count() {}, el: { style: {} } }), clear() {} } }); let now = 0;
  const run = async (s) => { for (let i = 0; i < s * 60; i++) { stage.turn((now += 1000 / 60)); await new Promise(setImmediate); } }, asked = () => card.programs.length;
  assert.equal(asked(), 5, "asked for the moment the page starts"); stage.iris.mesh.visible = true; assert.ok(stage.iris.mesh.geometry.index?.count > 1000, "the round gate has no triangles"); await app.go("home"); await run(0.1); assert.equal(asked(), 5, "the first picture needs one that was not prepared"); assert.equal(card.used.size, 5, "one was prepared for nothing");
  stage.warm(true); const all = asked(); assert.ok(all <= 8, all + " in all");
  Object.assign(keep.own("gus"), { gifts: ["siren", "paint", "jet", "fist", "gold"], hat: 1, jobs: 3, trip: 3 }); await app.go("workshop"); await run(1); assert.equal(asked(), all, "the workshop with all his gifts");
  for (const place of ["beach", "ice", "jungle", "moon"]) { await app.go("drive", { place, from: "workshop" }); await run(2); assert.equal(asked(), all, place); } await app.go("home"); await run(1); assert.equal(asked(), all, "home");
  for (const id of Object.keys(GAMES).filter((id) => id !== "home")) { await app.go(id); await run(1.5); assert.equal(asked(), all, id + ": a paint nobody prepared: InstancedMesh without colours (take Many), a shape without normals, see-through on both sides without forceSinglePass"); } app.leave();
});
test("a device that was too slow once gets the better picture again a day later", async () => {
  const { Stage } = await import("../next/engine/stage.js"), look = (kept_) => { kept.clear(); if (kept_) kept.set("aury-look", kept_); return new Stage(canvas).quality; };
  assert.deepEqual([look(), look(`2 ${Date.now() - 3600e3}`), look(`2 ${Date.now() - 90000e3}`), look(`0 ${Date.now() - 90000e3}`), look("9 x")], [0, 2, 1, 0, 3]);
  const s = new Stage(canvas); s.quality = 1; for (let i = 0; i < 95; i++) s.watch(33); assert.equal(s.quality, 2); assert.match(kept.get("aury-look"), /^2 \d{13}$/);
});
