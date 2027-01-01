/* A small stand-in for the browser: the real stage, touch, app and home place, without any drawing.
     const s = await open({ wide, high, only: ["workshop", "train"], keep: { "aury-keep": "…" }, from: "train", how: { who: "rex" }, first: "ship", calm: true, when: "2026-07-15T12:00" });
     await s.tap(x, y); await s.drag([x, y], [x2, y2], 0.25); const f = await s.press(x, y); await f.move(x, y); await f.up(); await s.run(2); s.close();
   Time is the stage's own clock, never real time (also for what the app puts off with setTimeout). Every call of open() starts from nothing.
   s.log: [{ t, kind, what, … }]  kind: play, letter, say, mute (a line with no recorded voice), loop, open (a game or place), page (location.assign), ways, title
   The voice is true to the app: a line is heard only if next/sounds/words.json has it; a sound only if its file is there. */
import { existsSync, readFileSync } from "node:fs";

const N = new URL("../next/", import.meta.url);
export const WORDS = JSON.parse(readFileSync(new URL("sounds/words.json", N), "utf8"));
export const voiced = (line) => !!WORDS[line.toLowerCase().replace(/[^a-z0-9' ]/g, "").trim()]; // As sound.js looks it up.
export const FETCHED = new Set(); // Every page asked for ahead, by any open(): the app asks for each once only.
const RealDate = Date, realTimeout = setTimeout, noop = () => {};
let modules = null, now = 0, later = [], clock = () => 0;

// A browser puts things off by real time; here they wait on the stage's clock.
globalThis.setTimeout = (fn, ms = 0, ...a) => (ms < 100 ? realTimeout(fn, ms, ...a) : later.push({ at: clock() + ms / 1000, fn: () => fn(...a) }));

function browser({ wide, high, kept, calm, dpr }) {
  const listen = () => { const heard = new Map(); return { heard, addEventListener: (e, f) => (heard.get(e) || heard.set(e, new Set()).get(e)).add(f), removeEventListener: (e, f) => heard.get(e)?.delete(f) }; };
  Object.assign(globalThis, {
    innerWidth: wide, innerHeight: high, devicePixelRatio: dpr, matchMedia: () => ({ matches: calm, addEventListener: noop }), addEventListener: noop, dispatchEvent: noop, requestAnimationFrame: noop,
    localStorage: { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) },
    document: { hidden: false, addEventListener: noop, getElementById: () => null, createElement: () => ({ style: {}, append: noop, addEventListener: noop }) },
  });
  return { style: {}, setPointerCapture: noop, ...listen() };
}

// The page's second worker (next/engine/forge-work.js), here on the same core: so places and lands come just as the page gets them, with their light shapes for far away.
globalThis.BESIDE = true; globalThis.onmessage = null;
globalThis.Worker = class { constructor(url) { globalThis.postMessage = (data) => this.onmessage({ data }); this.up = import(url).then(() => { this.run = globalThis.onmessage; }); } postMessage(data) { this.up.then(() => this.run({ data })); } };
export async function open({ wide = 820, high = 1180, keep: stored = {}, only = ["workshop", "train"], from, how, calm = false, when = "2026-07-15T12:00:00", dpr = 2, settle = true, first = "home", referrer = "", ahead = false, warm = noop, level = 0 } = {}) {
  const kept = new Map(Object.entries(stored).map(([k, v]) => [k, typeof v === "string" ? v : JSON.stringify(v)])), canvas = browser({ wide, high, kept, calm, dpr });
  const at = new RealDate(when).getTime(), born = RealDate.now();
  globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [at + (RealDate.now() - born)])); } };
  globalThis.location = { origin: "https://aury.test", href: "https://aury.test/", hash: "", protocol: "https:", search: "", assign: (url) => note("page", new URL(url, "https://aury.test/").pathname) };
  globalThis.document.referrer = referrer; globalThis.fetch = async (url) => (FETCHED.add(new URL(url, "https://aury.test/").pathname), { text: async () => "" }); // A page fetched ahead.
  modules ||= await Promise.all(["engine/stage.js", "engine/touch.js", "engine/keep.js", "app.js", "engine/three.js"].map((f) => import(new URL(f, N))));
  const [{ Stage }, { Touch }, { Keep }, { App, GAMES }, three] = modules, log = [], drawn = { ratio: 0, clear: [], frames: 0 };
  const stage = new Stage(canvas, { shadowMap: {}, setPixelRatio: (k) => (drawn.ratio = k), setSize: noop, setClearColor: (c) => drawn.clear.push(c), render: (scene, camera) => { scene.updateMatrixWorld(); if (!camera.parent) camera.updateMatrixWorld(); drawn.frames++; } }); // As the real one does before it draws.
  clock = () => stage.time; later = []; now = 0;
  const note = (kind, what, more = {}) => log.push({ t: stage.time, kind, what, ...more }), shut = stage.iris.shut.bind(stage.iris); stage.iris.shut = async (p) => { await shut(p); note("shut", "gate"); }; // The round gate is closed: from here on the next place is built.
  const sound = {
    awake: true, on: {}, ready: async () => {}, knows: async (lines) => lines.filter(voiced),
    play: async (name, how) => note("play", name, { how, missing: !existsSync(new URL(`sounds/${name}.mp3`, N)) }),
    loop: (name) => { note("loop", name); const it = { name, set: noop, stop: () => sound.loops.delete(it) }; sound.loops.add(it); return it; }, loops: new Set(),
    say: async (line) => { if (Array.isArray(line)) { for (const x of line) if (!(await sound.say(x))) return false; return true; } if (!voiced(line)) return note("mute", line), false; note("say", line); await stage.film.wait(0.6); return true; },
    quiet: () => { for (const l of [...sound.loops]) l.stop(); }, hush: noop,
    has: () => false, letter: async (l) => { note("letter", l); await stage.film.wait(0.4); }, words: async () => WORDS, fetch: async () => null,
  };
  const stub = (id) => async () => ({ default: { ahead: (how) => note("ahead", id, { how }), open: async (_, how) => (note("open", id, { how }), { close: noop }) } });
  const games = { home: stub("home"), space: GAMES.space }; // The start page (first: "home") is the real one, his round world: tests/next-home.mjs.
  for (const id of only) if (id !== "rocket") games[id] = stub(id);
  games[first] = GAMES[first]; // first: "home", any id of next/games.js, or "space": that real screen.
  const buttons = new Set(), ui = {
    button: (b) => { const it = { ...b, won: null, remove: () => buttons.delete(it), nudge: noop, count: (n) => (it.won = n || it.won) }; buttons.add(it); return it; },
    title: (text) => note("title", text), faces: (list, now) => (ui.row = { list, now, shown: true, buttons: [], show: (yes) => (ui.row.shown = yes), mark: (id) => (ui.row.now = id), remove: noop }), ways: (list) => (note("ways", list.map((w) => w.label)), (ui.list = list)), clear: () => { buttons.clear(); ui.list = null; }, list: null,
  };
  const keep = new Keep(localStorage); if (level) for (const skill of GAMES[first]?.skills || []) keep.setLevel(skill, level, true); // level: this one in every skill of the game, and it stays.
  const app = new App({ stage, touch: new Touch(stage), sound, keep, ui, games });
  const send = (type, x, y, id = 1) => { for (const f of [...(canvas.heard.get(type) || [])]) f({ type, clientX: x, clientY: y, pointerId: id, pointerType: "touch", width: 30, height: 30, button: 0, preventDefault: noop }); };
  const frame = async () => {
    now += 1000 / 60; stage.turn(now);
    for (const job of later.filter((j) => j.at <= stage.time)) { later.splice(later.indexOf(job), 1); job.fn(); }
    await new Promise(setImmediate);
  };
  const run = async (seconds) => { for (let i = 0, n = Math.max(1, Math.round(seconds * 60)); i < n; i++) await frame(); };
  /** Runs until test() is true, at most so many seconds of the stage: gives back whether it came true. */
  const until = async (test, seconds = 10) => { for (let i = 0; i < seconds * 60; i++) { if (test()) return true; await frame(); } return !!test(); };
  const press = async (x, y, id = 1) => { // id: another finger.
    send("pointerdown", x, y, id); await frame(); let last = [x, y];
    return {
      move: async (x2, y2) => { last = [x2, y2]; send("pointermove", x2, y2, id); await frame(); },
      up: async () => { send("pointerup", ...last, id); await frame(); },
      /** The finger is taken away without a tap. */
      cancel: async () => { send("pointercancel", ...last, id); await frame(); },
    };
  };
  const drag = async (a, b, seconds = 0.25, { hold = 0 } = {}) => {
    const finger = await press(...a), n = Math.max(2, Math.round(seconds * 60));
    for (let i = 1; i <= n; i++) await finger.move(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n);
    if (hold) for (let i = 0; i < hold * 60; i++) await finger.move(...b);
    await finger.up();
  };
  const spot = (v) => { stage.scene.updateMatrixWorld(true); stage.camera.updateMatrixWorld(true); return stage.spot(v); };
  /** What three really hands to the graphics chip for one picture: what the camera sees, and what the sun sees for the shadows. */
  const draws = () => {
    const { Frustum, Matrix4 } = three, sun = stage.sun, eye = sun.shadow.camera; stage.scene.updateMatrixWorld(true); eye.position.setFromMatrixPosition(sun.matrixWorld); eye.lookAt(sun.target.getWorldPosition(new three.Vector3())); eye.updateMatrixWorld(true);
    const [cam, light] = [stage.camera, eye].map((c) => new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(c.projectionMatrix, new Matrix4().copy(c.matrixWorld).invert()))), n = { draws: 0, shadows: 0, triangles: 0, list: [] }, by = new Map(), called = (o) => { for (let p = o; p; p = p.parent) if (p.name || p.userData.name || p.geometry?.userData?.name) return p.name || p.userData.name || p.geometry.userData.name; return "?"; };
    stage.scene.traverseVisible((o) => { if (!o.isMesh || !(o.layers.mask & 1)) return; const in_ = (f) => !o.frustumCulled || f.intersectsObject(o), g = o.geometry; if (in_(cam)) { n.draws++; const k = (Math.min(g.drawRange.count, g.index?.count ?? g.attributes.position?.count ?? 0) / 3) * (o.isInstancedMesh ? o.count : 1), w = called(o); n.triangles += k; by.set(w, (by.get(w) || 0) + k); n.list.push([o, k, o.castShadow && in_(light)]); } if (o.castShadow && in_(light)) n.shadows++; });
    n.most = [...by].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${k} ${(v / 1000).toFixed(0)}k`).join(", "); return n;
  };
  const s = {
    app, stage, draws, keep, log, buttons, ui, kept, drawn, three, wide, high, run, until, press, drag, spot, canvas,
    get home() { return app.now; },
    tap: async (x, y) => { const finger = await press(x, y); await frame(); await finger.up(); },
    key: async (key) => { for (const f of [...(canvas.heard.get("keydown") || [])]) f({ key, preventDefault: noop }); await frame(); },
    /** Everything of one kind that happened, from the time t on. */
    all: (kind, t = 0) => log.filter((e) => e.kind === kind && e.t >= t),
    /** He turns the tablet. */
    resize: async (w, h) => { globalThis.innerWidth = s.wide = w; globalThis.innerHeight = s.high = h; stage.size(); await run(0.5); },
    close() { app.leave(); globalThis.Date = RealDate; later = []; },
  };
  if (ahead) { const t = performance.now(); await games[first]().then((m) => m.default.ahead?.(how || {}, app)); warm(performance.now() - t); }
  app.go(first, from || how ? { ...how, ...(from && { from }) } : undefined);
  if (!(await until(() => app.now, 30))) throw new Error("it did not open");
  if (settle && app.now.all) { let done = false; app.now.all.then(() => (done = true)); if (!(await until(() => done, 60))) throw new Error("not all places came"); }
  return s;
}
