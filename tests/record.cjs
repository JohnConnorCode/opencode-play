/* The recording sitting: its order, the page's flow with a made-up microphone, and the server at home. node --test tests/record.cjs */
const { test } = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), os = require("node:os"), path = require("node:path"), vm = require("node:vm"), { spawn } = require("node:child_process");
const P = require("../learn-path.js"), W = require("../data/reading-words.js"), Own = require("../own-sounds.js"), root = path.join(__dirname, ".."), TRUE = P.sitting(W).flat(), left = [...P.STAND_IN, ...P.LATER];
// From here on as if nothing were recorded yet, so that these tests stay the same while the lists get shorter.
const one = (n) => P.STEPS[n].letters.map(P.heard).filter((l) => !n || !P.STEPS[0].letters.includes(l)), words = (n) => W.ready.filter((w) => P.stepOf(w) === n);
P.STAND_IN.splice(0, 999, ...one(0), ...words(1), ...W.BOOK, ...W.TODO);
P.LATER.splice(0, 999, ...new Set(one(1)), ...words(2), ...W.NEXT, ...new Set([2, 3, 4].flatMap(one).filter((l) => !one(1).includes(l))));
const ALL = P.sitting(W).flat();
const pause = (ms) => new Promise((r) => setTimeout(r, ms)), until = async (f, what, times = 400) => { for (let i = 0; i < times; i++) { if (f()) return; await pause(10); } assert.fail("never: " + what); };

test("every missing recording is asked for once, and what opens the most comes first", () => {
  assert.deepEqual([...TRUE].sort(), left.sort());
  assert.deepEqual([...ALL].sort(), [...P.STAND_IN, ...P.LATER].sort());
  const [sounds, said, lines, ...rest] = P.sitting(W);
  assert.equal(sounds.join(" "), "s a t p i n m d g o k e u r h b f l j v w x y z sh ch th", "every sound, in the order he meets them");
  assert.deepEqual([sounds.length, said.length, lines.length, rest.length], [27, 32, 25, 0]);
  assert.ok(said.every((w, i) => W.ready.includes(w) && P.stepOf(w) >= P.stepOf(said[i - 1] || w)) && lines.every((l) => l.endsWith(".")));
});

test("a recording as a sound file", () => {
  const b = new DataView(Own.wav({ rate: 48000, data: Float32Array.from([0, 1, -1, 2]) }));
  assert.equal(b.byteLength, 52);
  assert.deepEqual([b.getUint32(24, true), b.getUint32(40, true), b.getInt16(44, true), b.getInt16(46, true), b.getInt16(48, true), b.getInt16(50, true)], [48000, 8, 0, 32767, -32767, 32767]);
});

// The page without a browser: only what record.js touches. The microphone is made up: a quiet room, and for each press the next of `heard`:
// how many seconds of the right sound, or { long, air, loud } when it should be wrong. 0 is silence, "never": it does not stop.
const RATE = 48000, AIR = ["s", "t", "p", "k", "h", "f", "x", "sh", "ch", "th"];
function page(heard, { kept = {}, allowed = true, search = "" } = {}) {
  const els = {}, on = {}, el = () => {
    const e = { style: { setProperty() {} }, dataset: {}, attrs: {}, kids: [], textContent: "", hidden: false, childElementCount: 0, append(...k) { e.kids.push(...k); }, replaceChildren(...k) { e.kids = k; e.children = k; e.childElementCount = k.length; }, setAttribute(k, v) { e.attrs[k] = v; }, focus() {}, close() {}, showModal() { e.open = true; } };
    return e;
  };
  const store = { ...kept }, asked = [], played = [], say = [], p = { els, store, asked, played, say, allowed, mics: 0 };
  let r = 7, tape = null, open = false, rum = 0;
  const noise = () => ((r = (r * 16807) % 2147483647) / 2147483647) * 2 - 1;
  class Ctx {
    constructor() { Object.assign(this, { state: "running", destination: {}, sampleRate: RATE, currentTime: 0, audioWorklet: { addModule: async () => {} } }); }
    async resume() {}
    async decodeAudioData() { return { sampleRate: RATE, getChannelData: () => new Float32Array(4800).fill(0.1) }; }
    createMediaStreamSource() { return { connect() {}, disconnect() {} }; }
    createBiquadFilter() { return { frequency: {}, connect() {}, disconnect() {} }; }
    createBufferSource() { const n = { connect() {}, start() { played.push(n.buffer.length / RATE); setTimeout(() => n.onended?.(), 2); }, stop() { n.onended?.(); } }; return n; }
    createBuffer(_, length) { return { length, copyToChannel() {} }; }
  }
  class Tape { constructor() { this.port = {}; tape = this; } connect() {} disconnect() {} }
  const body = el(), document = { hidden: false, body, getElementById: (id) => (els[id] ||= el()), createElement: el, querySelector: () => null, addEventListener: (k, f) => (on[k] = f), fonts: { ready: Promise.resolve() } };
  // A hundredth of a second at a time, as fast as it goes.
  let was = "", at = 0, now = null;
  const turn = () => {
    if (!open) return;
    if (body.dataset.now === "listen" && was !== "listen") { const next = heard.length ? heard.shift() : 0, name = els.what.textContent; asked.push(name); now = { long: next.long ?? (next === "never" ? 99 : next), air: next.air ?? AIR.includes(name), loud: next.loud ?? 0.1 }; at = 0; }
    was = body.dataset.now;
    const x = new Float32Array(480);
    for (let i = 0; i < x.length; i++) {
      rum += 0.013 * (noise() - rum);
      const s = (at++) / RATE - 0.2, sound = was === "listen" && now && s >= 0 && s < now.long;
      x[i] = rum * 0.012 + noise() * 0.00015 + (!sound ? 0 : now.air ? noise() * now.loud : [1, 2, 3, 4, 5, 6].reduce((v, k) => v + Math.sin(2 * Math.PI * 120 * k * s) / k, 0) * now.loud * 0.5);
    }
    tape?.port.onmessage?.({ data: x });
    setImmediate(turn);
  };
  p.hide = () => { document.hidden = true; on.visibilitychange(); document.hidden = false; };
  const w = { LearnPath: P, ReadingWords: W, AudioContext: Ctx, AudioWorkletNode: Tape, OwnSounds: { ...Own, all: async () => ({ ...store }), put: async (n, t) => { store[n] = t; } } }, said = (els.said = el());
  Object.defineProperty(said, "textContent", { get: () => say.at(-1) || "", set: (t) => say.push(t) });
  const media = { getUserMedia: async () => { p.mics++; if (!p.allowed) throw Object.assign(new Error(), { name: "NotAllowedError" }); if (!open) { open = true; setImmediate(turn); } const track = { stop() { open = false; } }; return { get active() { return open; }, getTracks: () => [track] }; } };
  vm.runInNewContext(fs.readFileSync(path.join(root, "record.js"), "utf8"), { window: w, document, navigator: { mediaDevices: media }, location: { search }, matchMedia: () => ({ matches: true }), addEventListener() {}, setTimeout: (f, ms) => (ms >= 5000 ? setTimeout(f, ms).unref() : setTimeout(f, Math.min(ms, 1))), clearTimeout, setInterval() {}, requestAnimationFrame: () => 1, URL: { createObjectURL: () => "" }, Blob: class {}, Float32Array, Int16Array, Uint8Array, console });
  p.end = () => (open = false);
  p.is = (s, why = "") => until(() => body.dataset.now === s, s + " " + why + ": " + JSON.stringify([body.dataset.now, say.at(-1)]));
  p.record = async (then = "heard") => { const n = asked.length; els[body.dataset.now === "heard" ? "again" : "rec"].onclick(); await until(() => asked.length > n, "it listens: " + say.at(-1)); await p.is(then); await pause(5); return say.at(-1); };
  p.next = async () => { els.next.onclick(); await pause(5); };
  return p;
}
const gone = { rate: RATE, data: new Float32Array(10), long: 1 }, all = (l) => Object.fromEntries(l.map((n) => [n, gone]));

test("every sound says how it sounds, with a word that has it, and never only its name", async () => {
  const p = page([]), [sounds] = P.sitting(W);
  await p.is("ready");
  p.els.open.onclick();
  const buttons = p.els.list.kids[1].kids.map((li) => li.kids[0]);
  assert.equal(buttons.length, 27);
  for (const [i, n] of sounds.entries()) {
    buttons[i].onclick();
    await until(() => p.els.what.textContent === n, n);
    const marked = p.els.as.kids.filter((k) => k.kids?.length === 1).map((k) => k.kids[0]);
    assert.equal(marked.at(-1), n, n + " is marked in its word");
    assert.match(marked[0], /^“.+”$/, "and written the way it sounds");
    assert.equal(p.els.how.kids[0].kids[0], P.LONG.includes(n) ? "Hold it for 2 seconds." : "Very short.");
    if (n.length === 1) assert.match(p.els.how.kids[1], /[Nn]ot .*“/, n + ": what it is not");
  }
});
test("one button: it hears the sound, ends by itself, saves it, plays it back at once, and waits for him", async () => {
  const p = page([1.6, 1.6, 0.06]);
  await p.is("ready");
  assert.equal(p.els.what.textContent, "s");
  assert.equal(p.els.left.textContent, "27 sounds, about 5 minutes");
  assert.equal(await p.record(), "Good. Saved.");
  assert.deepEqual([p.asked, Object.keys(p.store), p.els.left.textContent], [["s"], ["s"], "1 of 27 sounds, about 4 minutes left"]);
  assert.ok(p.played.length === 1 && p.played[0] > 1.55 && p.played[0] < 1.8, "the silence is cut off: " + p.played);
  await pause(30);
  assert.equal(p.asked.length, 1, "nothing goes on by itself");
  await p.next();
  assert.equal(p.els.what.textContent, "a");
  assert.equal(await p.record(), "Good. Saved.");
  await p.next();
  assert.equal(await p.record(), "Good. Saved.", "a t is short");
  assert.deepEqual([p.asked, p.mics], [["s", "a", "t"], 1], "the microphone is asked for once");
  p.end();
});
test("a take with a fault: it says which, keeps nothing by itself, and Again is the bigger button", async () => {
  const p = page([0.5, { long: 1.6, loud: 0.0008 }, { long: 0.4, air: false }, "never", { long: 1.6, loud: 1.3 }, 1.6, 0.4]);
  await p.is("ready");
  for (const [what, says] of [["short", /^Too short/], ["far away", /^Too quiet/], ["its name", /your voice in it/], ["endless", /^The end is missing/], ["too near", /^Too loud/]]) {
    assert.match(await p.record(), says, what);
    assert.deepEqual(p.store, {}, what + ": nothing is kept");
    assert.equal(p.els.what.textContent, "s", what + ": still the same one");
  }
  assert.match(p.els.again.className, /lead/);
  assert.equal(p.els.nextSays.textContent, "Keep it");
  assert.equal(await p.record(), "Good. Saved.");
  const long = p.store.s.long;
  assert.match(await p.record(), /^Too short.*The one before is still saved\.$/);
  assert.equal(p.store.s.long, long, "a good one is never lost to a bad one");
  assert.equal(p.els.nextSays.textContent, "Next");
  await p.next();
  assert.equal(p.els.what.textContent, "a");
  p.end();
});
test("he may keep one all the same", async () => {
  const p = page([0.5]);
  await p.is("ready");
  await p.record();
  await p.next();
  assert.deepEqual([Object.keys(p.store), p.els.what.textContent], [["s"], "a"]);
  p.end();
});
test("silence: it says so, and nothing is lost", async () => {
  const p = page([1.6, 0, 1.6]);
  await p.is("ready");
  await p.record();
  await p.next();
  assert.match(await p.record("ready"), /^I heard nothing/);
  assert.equal(p.els.what.textContent, "a");
  assert.equal(await p.record(), "Good. Saved.");
  assert.deepEqual(Object.keys(p.store), ["s", "a"]);
  p.end();
});
test("a break in the middle: the page goes away, the microphone closes, and the same sound is asked again", async () => {
  const p = page([1.6, "never", 1.6]);
  await p.is("ready");
  await p.record();
  await p.next();
  p.els.rec.onclick();
  await p.is("listen");
  p.hide();
  await p.is("ready");
  assert.match(p.say.at(-1), /interrupted/);
  assert.deepEqual([Object.keys(p.store), p.els.what.textContent], [["s"], "a"]);
  assert.equal(await p.record(), "Good. Saved.");
  assert.equal(p.mics, 2, "it was closed, and opens again");
  p.end();
});
test("a new start: what is there is not asked again", async () => {
  const p = page([1.6], { kept: all(["s", "a", "t"]) });
  await p.is("ready");
  assert.equal(p.els.what.textContent, "p");
  assert.equal(p.say.at(-1), "Welcome back. 3 are saved, go on here.");
  assert.match(p.els.left.textContent, /^3 of 27 sounds/);
});
test("after the last sound: thanks, and the words only if he wants", async () => {
  const [sounds, said] = P.sitting(W), p = page([1.6], { kept: all(sounds.slice(0, -1)) });
  await p.is("ready");
  assert.equal(p.els.what.textContent, "th");
  await p.record();
  assert.equal(p.els.nextSays.textContent, "Done");
  await p.next();
  await p.is("done");
  assert.deepEqual([p.els.what.textContent, p.els.as.textContent], ["Thank you!", "All 27 sounds are in."]);
  assert.match(p.els.how.textContent, /^Next: 32 words, about \d minutes\. Now or another day\.$/);
  await p.next();
  assert.deepEqual([p.els.what.textContent, p.els.left.textContent.slice(0, 8)], [said[0], "32 words"]);
  p.end();
  const later = page([], { kept: all(sounds) });
  await later.is("done", "the next day");
  assert.equal(later.els.as.textContent, "All 27 sounds are in.");
  const last = page([], { kept: all(ALL) });
  await last.is("done");
  assert.deepEqual([last.els.as.textContent, last.els.next.hidden], ["Everything is in.", true]);
});
test("no microphone allowed: it says what to do, and goes on as soon as it may", async () => {
  const p = page([1.6], { allowed: false });
  await p.is("ready");
  p.els.rec.onclick();
  await until(() => /microphone is blocked/.test(p.say.at(-1)), "the reason");
  await p.is("ready");
  p.allowed = true;
  assert.equal(await p.record(), "Good. Saved.");
  p.end();
});
test("practice: everything works and nothing is kept", async () => {
  const p = page([1.6], { search: "?try" });
  await p.is("ready");
  assert.equal(p.els.left.textContent, "Practice: nothing is kept.");
  assert.equal(await p.record(), "Good.");
  await p.next();
  assert.deepEqual([p.store, p.els.what.textContent], [{}, "a"]);
  p.end();
});

test("the server at home: this page only, only with the secret word, and each recording as a file", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aury-")), port = 20000 + (process.pid % 20000);
  const run = spawn("python3", [path.join(root, "scripts/record-server.py"), "--mac"], { env: { ...process.env, AURY_TAKES: dir + "/takes", AURY_KEEP: dir + "/keep", AURY_PORT: String(port) } });
  try {
    let out = "";
    run.stdout.on("data", (d) => (out += d));
    run.stderr.on("data", (d) => (out += d));
    await until(() => /record\.html\n/.test(out), "its address", 3000); // It asks the Mac for a picture first: slow while the Mac is busy.
    const at = out.match(/http:\S+/)[0].replace("record.html", ""), get = (p) => fetch(at + p), html = await (await get("record.html")).text();
    assert.ok(html.includes('name="takes"') && !html.includes("adventures.js") && !html.includes("report.html"));
    for (const [, f] of html.matchAll(/(?:src|href)="([^"]+)"/g)) assert.equal((await get(f)).status, 200, f);
    for (const f of ["index.html", "learn-core.js", "takes/s.wav", "takes/../word.wav", ".git/config", "%2e%2e/x"]) assert.equal((await get(f)).status, 404, f);
    assert.equal((await fetch(`http://127.0.0.1:${port}/record.html`)).status, 404, "without the word");
    const put = (n, body) => fetch(at + `takes/${n}.wav`, { method: "PUT", body }), wav = Own.wav({ rate: 48000, data: new Float32Array(100) });
    assert.equal((await put("s", wav)).status, 204);
    assert.equal((await put("dot-got-a-cap", wav)).status, 204);
    assert.equal((await put("nonsense", wav)).status, 400);
    assert.equal((await put("a", "x".repeat(99))).status, 400, "not a sound");
    fs.mkdirSync(dir + "/takes/again");
    fs.writeFileSync(dir + "/takes/again/t.wav", "");
    assert.deepEqual(await (await get("takes")).json(), { there: ["dot-got-a-cap", "s"], again: ["t"] });
    assert.equal((await (await get("takes/s.wav")).arrayBuffer()).byteLength, 244);
    assert.deepEqual(fs.readdirSync(dir + "/takes").sort(), ["again", "dot-got-a-cap.wav", "s.wav"]);
  } finally {
    run.kill();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
