/* Plays a game inside the page of a real browser (real.cjs starts it): the same plays as without one, but with the real drawing, touch events, sounds and round buttons.
   The clock runs by hand and faster than real, so a whole game takes seconds; what a line takes to be said is counted as in scripts/play.mjs. */
import { dice, hands } from "./hands.mjs";
const settle = (i) => (i % 4 ? new Promise((f) => { const c = new MessageChannel(); c.port1.onmessage = f; c.port2.postMessage(0); }) : new Promise((f) => requestAnimationFrame(f)));
export async function play(file, game, env) {
  const app = window.app, stage = app.stage, turn = stage.turn.bind(stage), W = innerWidth, H = innerHeight, out = { log: [], pictures: [], bad: [], silent: [], stops: [], slow: 0, peak: 0, seconds: 0 };
  window.process = { env }; if (env.SEED) dice(env.SEED);
  let now = performance.now(), drawn = 0, ears = null; stage.turn = () => {}; // From here on time goes by only when the play says so.
  const say = (...a) => out.log.push(`${stage.time.toFixed(1).padStart(5)} s ${a.map(String).join(" ")}`), s = app.sound, was = { say: s.say.bind(s), letter: s.letter.bind(s), play: s.play.bind(s), fetch: s.fetch.bind(s) };
  const listen = () => { const c = s.ctx; if (!c || !s.out) return; if (!ears) { ears = c.createAnalyser(); ears.fftSize = 2048; ears.data = new Float32Array(2048); s.out.top.connect(ears); } ears.getFloatTimeDomainData(ears.data); for (const v of ears.data) out.peak = Math.max(out.peak, Math.abs(v)); };
  async function run(seconds) { for (let i = 0, k = Math.max(1, Math.round(seconds * 60)); i < k; i++) { now += 1000 / 60; const t = performance.now(); turn(now); { const took = performance.now() - t; out.slow = Math.max(out.slow, took); if (took > 20) out.stops.push(`${took.toFixed(0)} ms at ${stage.time.toFixed(1)} s${app.id === "home" ? " at home" : ""}`); } if (++drawn % 30 === 0) listen(); await settle(i); } }
  s.fetch = (url) => { const j = was.fetch(url); j.catch((e) => out.bad.push("sound " + url.replace(/.*\/sounds\//, "") + ": " + e.message)); return j; };
  s.say = (x, how) => { say(`says “${x}”`); was.say(x, how); return stage.film.wait(0.35 + x.split(" ").length * 0.32); };
  s.letter = (l) => { say("letter", l); was.letter(l); return stage.film.wait(0.5); };
  s.play = (x, how) => { say("sound", x); return was.play(x, how); };
  s.knows = async (l) => l; s.has = () => env.VOICE === "1";
  const warn = console.warn; console.warn = (...a) => { const m = /^no voice for: (.*)/.exec(a[0]); if (m) out.silent.push(m[1]); else warn(...a); };
  const tried = app.keep.tried.bind(app.keep), star = app.keep.star.bind(app.keep); app.keep.tried = (t) => { say("tried", JSON.stringify(t)); return tried(t); }; app.keep.star = (...a) => { say("star", a.join(" ")); return star(...a); };
  const send = (e, p, finger = 1) => stage.canvas.dispatchEvent(new PointerEvent(e, { clientX: p.x, clientY: p.y, pointerId: finger, pointerType: "touch", width: 30, height: 30, button: 0, bubbles: true, cancelable: true })), fingers = hands({ stage, wide: W, high: H, send, say, run });
  const buttons = { *[Symbol.iterator]() { for (const b of document.querySelectorAll("#ui button:not(.gone)")) yield { label: b.getAttribute("aria-label"), on: () => b.click() }; } };
  const press = async (label) => { const b = [...buttons].find((x) => x.label === label); if (!b) return say("NO SUCH BUTTON:", label); say("presses", label); b.on(); await run(0.1); };
  // Drawn once more and read in the same moment, before the browser throws the picture away.
  const shot = () => { stage.renderer.render(stage.scene, stage.camera); return stage.canvas.toDataURL("image/jpeg", 0.8); }, picture = (name, list = [shot()]) => { out.pictures.push([name, list]); return name; };
  addEventListener("unhandledrejection", (e) => { if (!e.reason?.left) out.bad.push(String(e.reason?.stack || e.reason).slice(0, 400)); });
  const count = () => ({ ...stage.renderer.info.memory, programs: stage.renderer.info.programs.length }), open = async (id) => { const was = app.now; app.go(id); for (let i = 0; i < 1200 && (!app.now || app.now === was); i++) await run(1 / 60); return app.now && app.now !== was; };
  // Which shapes are on the graphics card, since which visit, and who made them.
  const { Part } = await import("/next/engine/shape.js"), build = Part.prototype.build, there = new Map(); let visit = 0, P = Object.getPrototypeOf(stage.iris.mesh.geometry); while (!Object.hasOwn(P, "addEventListener")) P = Object.getPrototypeOf(P);
  Part.prototype.build = function (...a) { const g = build.apply(this, a); g.made = new Error().stack.split("\n").filter((l) => /\/next\//.test(l) && !/engine\/shape/.test(l)).slice(0, 3).map((l) => l.replace(/.*\/next\/([^?]*?:\d+):\d+.*/, "$1")).join(" < "); return g; };
  const listenTo = P.addEventListener; P.addEventListener = function (type, f) { if (type === "dispose" && this.isBufferGeometry && !there.has(this)) { there.set(this, visit); listenTo.call(this, "dispose", () => there.delete(this)); } return listenTo.call(this, type, f); };
  await run(1); out.before = count(); visit = 1;
  const home = app.id === "home" && game !== "home"; if (home || game === "home") { app.games.it = app.games[game]; if (!(await open("it"))) out.bad.push("it did not open"); }
  if (/storm/.test(file) && game !== "home") app.games.home = async () => ({ default: { open: async () => ({ close() {} }) } }); // As without a browser: at home nothing sounds, so whatever does is left over from the game.
  try { if (app.now) await (await import(file)).default({ app, stage, run, ...fingers, shot, picture, log: say, env, press, buttons, wide: W, high: H }); } catch (e) { out.bad.push(String(e.stack || e).slice(0, 500)); }
  if (app.id !== "home") await open("home"); await run(2); out.after = count();
  // Once more in and out: what grows again was forgotten on the graphics card; what does not was kept on purpose.
  visit = 2; await open("it"); await run(3); await open("home"); visit = 3; await run(2); out.again = count(); out.left = [...there].filter(([, v]) => v === 2).map(([g]) => `${g.attributes.position?.count} points, ${g.made || g.type}`); out.kinds = stage.renderer.info.programs.map((p) => p.name + " " + p.cacheKey.split(",").slice(2).join(",").slice(0, 900)); out.seconds = stage.time; out.heap = performance.memory?.usedJSHeapSize; return out;
}
