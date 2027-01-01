/* Plays a game without a browser: the real stage, clock, touch, memory and levels; only the drawing, the sound and the round buttons are stand-ins.
   node scripts/play.mjs next/games/bridge.js a-try.mjs out-folder [width height]
   a-try.mjs: export default async ({ app, run, tap, drag, hold, picture, log, buttons, press }) => {
     await run(2);                               // two seconds go by, picture by picture
     await tap(p); await drag(p, q, 0.6);        // p, q: a Vector3, [x, y, z] in the world, a function giving one, or { x, y } on the screen
     const up = await hold(p); up.to(q); await run(0.5); await up.off();   // hold(p, 2): a second finger; off("pointercancel"): the system took it away
     picture("after the first plank");           // out-folder/01-after-the-first-plank.png
     await press("Done");                        // a round button, by its label
     edges(mesh);                                // its left, top, right and bottom on the screen, in points
   }
   PLAIN=1 before it: without drawing.
   What the game says and plays is printed as it happens; every keep.tried() too. It ends with the slowest picture (without drawing). */
import fs from "node:fs";
import path from "node:path";
// PLAIN=1: nothing is drawn, only the rules, the stars and the endings are played; it needs no place in the row and stays small.
const plain = process.env.PLAIN === "1", { draw, png, turn } = plain ? { draw: () => ({ faces: 0, draws: 0, plain: true }), png() {}, turn: async () => {} } : await import("./draw.mjs");
if (plain) await (await import("./slots.mjs")).slot("plays", 3); // Several checks at once start many plays: three at a time keep this machine quick.
const [game, script, out = "out", w = "820", h = "1180"] = process.argv.slice(2), W = +w, H = +h, kept = new Map(), heard = new Map();
Object.assign(globalThis, { innerWidth: W, innerHeight: H, devicePixelRatio: 1, matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener() {}, dispatchEvent() {}, requestAnimationFrame() {}, localStorage: { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) }, document: { hidden: false, addEventListener() {} } });
const { Stage } = await import("../next/engine/stage.js"), { Touch } = await import("../next/engine/touch.js"), { Keep } = await import("../next/engine/keep.js"), { App, GAMES } = await import("../next/app.js"), { Vector3 } = await import("../next/engine/three.js"), { dice, hands } = await import("../tests/plays/hands.mjs");
if (process.env.SEED) dice(process.env.SEED);
fs.mkdirSync(out, { recursive: true });
const canvas = { style: {}, addEventListener: (e, f) => (heard.get(e) || heard.set(e, []).get(e)).push(f), removeEventListener: (e, f) => { const l = heard.get(e), i = l ? l.indexOf(f) : -1; if (i >= 0) l.splice(i, 1); }, setPointerCapture() {} }, say = (...a) => console.log(`  ${stage.time.toFixed(1).padStart(5)} s`, ...a);
const stage = new Stage(canvas, { shadowMap: {}, setPixelRatio() {}, setSize() {}, setClearColor(c) { this.back = c; }, render(scene, camera) { scene.updateMatrixWorld(); if (!camera.parent) camera.updateMatrixWorld(); } }); // As the real one does before it draws: a finger meets what is drawn where it now stands.
let now = 0, slow = 0, when = 0, n = 0; const slows = [];
const settle = () => new Promise(setImmediate), buttons = new Set();
const sound = { awake: true, on: { voice: true, sound: true }, ready: async () => {}, knows: async (l) => l, play: async (x, how = {}) => say("sound", x, how.rate ? "rate " + how.rate.toFixed(2) : ""), loops: new Set(), loop: (x) => { say("loop", x); const it = { name: x, set() {}, stop: () => { if (sound.loops.delete(it)) say("loop ends", x); } }; sound.loops.add(it); return it; }, hush() {}, quiet() { for (const l of [...sound.loops]) l.stop(); }, has: () => process.env.VOICE === "1", letter: async (l) => (say("letter", l), stage.film.wait(0.5)), say: async (line) => { if (Array.isArray(line)) { for (const x of line) await sound.say(x); return true; } say(`says “${line}”`); await stage.film.wait(0.35 + line.split(" ").length * 0.32); return true; } };
const keep = new Keep(localStorage), tried = keep.tried.bind(keep), star = keep.star.bind(keep);
keep.tried = (t) => { const r = tried(t); say("tried", JSON.stringify(t), r.up ? "level up" : r.down ? "level down" : ""); return r; };
keep.star = (...a) => { const r = star(...a); say("star", a.join(" "), r ? "new" : "had it"); return r; };
const ui = { button: (b) => { const it = { ...b, remove: () => buttons.delete(it), nudge() {} }; it.count = (n) => say("stars on the button:", n); buttons.add(it); say("button", b.label); return it; }, title() {}, faces: (list, now) => (ui.row = { list, now, shown: true, buttons: [], show: (yes) => (ui.row.shown = yes), mark: (id) => (ui.row.now = id), remove() {} }), ways(l) { say("ways " + l.length); }, clear: () => buttons.clear() };
const app = new App({ stage, touch: new Touch(stage), sound, keep, ui, games: { ...GAMES, it: () => import(path.resolve(game)), home: async () => ({ default: { open: async () => (say("goes home"), { close() {} }) } }) } });
async function run(seconds) { for (let i = 0, k = Math.max(1, Math.round(seconds * 60)); i < k; i++) { now += 1000 / 60; const t = performance.now(); stage.turn(now); const took = performance.now() - t; if (took > slow) { slow = took; when = now; } if (took > 4) slows.push(`${(now / 1000).toFixed(1)}:${took.toFixed(1)}`); await settle(); } }
const send = (e, p, finger = 1) => { for (const f of heard.get(e) || []) f({ clientX: p.x, clientY: p.y, pointerId: finger, pointerType: "touch", width: p.wide || 30, height: p.wide || 30, button: 0, preventDefault() {} }); };
const { spot, hold, tap, drag, edges } = hands({ stage, wide: W, high: H, send, say, run });
/** One picture of this moment; picture() writes one, or some next to each other, into the folder. */
function shot() {
  const l = stage.place?.light || {}, e = stage.eye, sky = l.sky ? new (stage.scene.children[0].color.constructor)(l.sky[1]) : null, s = stage.sun, big = Math.max(W, H), f = Math.min(1, 900 / big), c = s.color, k = s.intensity;
  return draw(stage.scene, stage.camera, { w: Math.round(W * f), h: Math.round(H * f), ss: 1, flags: true, at: new Vector3(e.x.x, e.y.x, e.z.x), half: stage.half, light: { sun: stage.from?.toArray() || l.sun?.[2] /* where a game has moved it (stage.tone) */, power: [c.r * k, c.g * k, c.b * k], back: sky && [sky.r, sky.g, sky.b], floor: null, env: l.sky ? l : null, air: stage.scene.environmentIntensity } });
}
function picture(name, list = [shot()]) {
  const p = list[0], file = `${String(++n).padStart(2, "0")}-${name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.png`;
  if (plain) say(`(picture ${file})`); else { png(path.join(out, file), list); say(`picture ${file}: ${Math.round(p.faces / 1000)}k triangles, ${p.draws} draws`); } return path.resolve(out, file);
}
const press = async (label) => { const b = [...buttons].find((x) => x.label === label); if (!b) return say("NO SUCH BUTTON:", label, "| there are:", [...buttons].map((x) => x.label).join(", ")); say("presses", label); b.on(); await run(0.1); };
if (!process.env.HAND && !plain) await turn(); // Played by hand it mostly waits: no place in the row needed.
let bad = 0;
process.on("unhandledRejection", (e) => { if (e?.left) return; bad++; console.log("FAILED", e.stack?.split("\n").slice(0, 4).join("\n")); });
// How much slower than a quiet Mac this one is right now: a fixed piece of work, 3.9 ms on a quiet M-series Mac. The opening time is told as on a quiet one.
const yard = () => { const t = performance.now(), m = new Map(), a = new Float32Array(3e5); for (let i = 0; i < 1e5; i++) { const p = [Math.sin(i), Math.cos(i), i % 7]; a[i * 3] = p[0] * p[1]; m.set(`${i % 9000}`, p); } return performance.now() - t; };
const busy = () => Math.max(1, Array.from({ length: 13 }, yard).sort((a, b) => a - b)[6] / 3.9), before = busy();
const t0 = performance.now(); app.go("it"); for (let i = 0; i < 400 && !app.now && !bad; i++) await run(1 / 60);
const took = performance.now() - t0, load = (before + busy()) / 2; say(`open after ${Math.round(took / load)} ms of work (${Math.round(took)} now, the Mac is ${load.toFixed(1)} times slower than when quiet)`); slow = slows.length = 0;
try { await (await import(path.resolve(script))).default({ app, stage, run, tap, drag, hold, shot, picture, log: say, env: process.env, press, buttons, spot, edges, wide: W, high: H }); } catch (e) { bad++; console.log("FAILED", e.stack?.split("\n").slice(0, 5).join("\n")); }
if (process.env.SLOWS) console.log(`over 4 ms of thinking: ${slows.join(" ")}`);
console.log(`slowest picture ${slow.toFixed(1)} ms of thinking, at ${(when / 1000).toFixed(1)} s; ${bad ? bad + " FAILED" : "no errors"}`);
process.exit(bad ? 1 : 0);
