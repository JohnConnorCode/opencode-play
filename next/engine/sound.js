/* All sound of the new app: one mixing desk, voice in front, the world quietly under it. Sounds are fetched ahead, so they land with the touch.
   sound.play("clunk", { gain, rate, pan })   one of next/sounds/*.mp3 (made by scripts/build-sounds.py from real recordings)
   sound.loop("engine")                       runs until .stop(); .set({ gain, rate }) while it runs
   sound.say("big rig")                       a spoken word or line; the last one said wins. Returns a promise: true when it was said to its end. { slow: true }: the word once more, spoken slowly, where there is such a recording. Several lines, one after the other: sound.say(["two hundred", "forty"]), or a number: sound.say(numbers(240)) (words.js)
   sound.letter("r")                          the sound of a letter, as his parent recorded it. Not recorded yet: the soft knock, the same for every letter, never its name */
const HERE = new URL("../", import.meta.url).href, VOICE = new URL("../audio/learn/voice/", HERE).href; // The app's own folder, wherever it lies; the words spoken for the version before this one lie beside it.
const once = (f) => { let v; return () => (v ??= f()); };

export class Sound {
  constructor() {
    this.kept = new Map();
    this.own = {};
    this.on = { voice: true, sound: true, ...this.settings() };
    const wake = () => this.wake();
    for (const e of ["pointerdown", "pointerup", "keydown"]) addEventListener(e, wake, { capture: true, passive: true });
    addEventListener("pageshow", (e) => { if (e.persisted) Object.assign(this.on, { voice: true, sound: true }, this.settings()); }); // Back from the grown-ups' page, where the switches are.
    document.addEventListener("visibilitychange", () => (document.hidden ? this.ctx?.suspend() : this.wake()));
    // The voice clips by their words: { "big rig": "9f19d2a3a16c" }; "n/…" lies in next/sounds/voice.
    this.words = once(async () => { const r = await fetch(HERE + "sounds/words.json").catch(() => null); return r?.ok ? r.json() : {}; });
    this.recorded();
  }
  settings() { try { const s = JSON.parse(localStorage.getItem("learn-settings")) || {}; return { voice: s.voice !== false, sound: s.sound !== false }; } catch (_) { return {}; } }
  desk() {
    const A = window.AudioContext || window.webkitAudioContext;
    if (this.ctx || !A) return this.ctx;
    if (navigator.audioSession) navigator.audioSession.type = "playback"; // iPhone: also with the ring switch off.
    const c = (this.ctx = new A({ latencyHint: "interactive" })), gain = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
    const glue = Object.assign(c.createDynamicsCompressor()); glue.threshold.value = -10; glue.ratio.value = 4; glue.attack.value = 0.004; glue.release.value = 0.2;
    // The last thing before the loudspeaker: up to 0.7 as it is, louder and louder ever more softly, never over 1. Without it many sounds at once crackle.
    const top = c.createWaveShaper(); top.curve = Float32Array.from({ length: 2049 }, (_, i) => { const x = i / 512 - 2, a = Math.abs(x); return a < 0.7 ? x : Math.sign(x) * (0.7 + 0.28 * Math.tanh((a - 0.7) / 0.28)); });
    top.connect(c.destination); glue.connect(gain(0.5, top)); // The curve reaches from -2 to 2.
    this.out = { voice: gain(1, glue), fx: gain(0.8, glue), top };
    return c;
  }
  wake() { const c = this.desk(); if (c && c.state !== "running" && !document.hidden) c.resume().catch(() => {}); }
  /** May he hear something already? Before the first touch a browser keeps still. */
  get awake() { return this.ctx?.state === "running"; }
  fetch(url) {
    if (!this.kept.has(url)) { const job = fetch(url).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error("no sound " + url)))).then((b) => this.desk().decodeAudioData(b)); job.catch(() => this.kept.delete(url)); this.kept.set(url, job); }
    return this.kept.get(url);
  }
  /** Fetch these now, so they come at once later. */
  ready(...names) { return Promise.allSettled(names.flat().map((n) => this.fetch(this.file(n)))); }
  file(name) { return `${HERE}sounds/${name}.mp3`; }
  start(buffer, { gain = 1, rate = 1, pan = 0, loop = false, to = "fx", at = 0 } = {}) {
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = buffer; if (loop) { s.loop = true; s.loopStart = 0.2; s.loopEnd = 0.2 + Math.floor(buffer.duration); } // A round of whole seconds and a little of the next: no seam.
    s.playbackRate.value = rate; g.gain.value = gain; s.connect(g);
    let end = g; if (pan && c.createStereoPanner) { end = c.createStereoPanner(); end.pan.value = pan; g.connect(end); }
    end.connect(this.out[to]); s.start(c.currentTime + at);
    return { s, g };
  }
  async play(name, how) { if (!this.on.sound) return; try { const b = await this.fetch(this.file(name)); if (this.awake) this.start(b, how); } catch (_) {} }
  /** Sounds on and on until stop(); its loudness and pitch can follow what happens. */
  loop(name, how = {}) {
    let run = null, over = false, want = { gain: how.gain ?? 0, rate: how.rate ?? 1 };
    if (this.on.sound) this.fetch(this.file(name)).then((b) => { if (!over && this.ctx) { run = this.start(b, { ...how, ...want, loop: true }); } }).catch(() => {});
    const set = ({ gain = want.gain, rate = want.rate }) => { want = { gain, rate }; if (run) { const t = this.ctx.currentTime; run.g.gain.setTargetAtTime(gain, t, 0.05); run.s.playbackRate.setTargetAtTime(rate, t, 0.05); } };
    const it = { set, stop: () => { over = true; this.loops.delete(it); if (run) { run.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06); run.s.stop(this.ctx.currentTime + 0.4); run = null; } } };
    this.loops.add(it); return it;
  }
  loops = new Set();
  /** He goes somewhere else: whatever still sounds, stops. */
  quiet() { this.turn = {}; this.hush(); for (const l of [...this.loops]) l.stop(); }
  hush() { const v = this.talking; this.talking = null; if (v) { v.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02); v.s.stop(this.ctx.currentTime + 0.12); v.done(false); } }
  speak(buffer, how) {
    this.hush();
    return new Promise((done) => { const v = { ...this.start(buffer, { to: "voice", ...how }), done }; this.talking = v; v.s.onended = () => { if (this.talking === v) { this.talking = null; done(true); } }; });
  }
  /** Which of these can be said: a game asks nobody for a word he can not hear. */
  async knows(lines) { const w = await this.words(); return lines.filter((x) => w[x]); }
  async say(line, how) {
    if (!this.on.voice) return false; if (Array.isArray(line)) { for (const x of line) if (!(await this.say(x, how))) return false; return true; }
    const turn = (this.turn = {}), all = await this.words(), list = takes(all, line);
    if (!list.length) { console.warn("no voice for: " + line); return false; }
    try {
      const sounds = await Promise.all(list.map((k) => { const id = (how?.slow && all["~" + k]) || all[k]; return this.fetch(id.startsWith("n/") ? `${HERE}sounds/voice/${id.slice(2)}.mp3` : `${VOICE}${id}.mp3`); }));
      for (const b of sounds) if (!this.awake || this.turn !== turn || !(await this.speak(b, how))) return false;
      return true;
    } catch (_) { return false; }
  }
  // His parent's own recordings: { s: { data, rate } } in this browser's store, straight from the recording page, or finished files, listed in sounds/letters.json (scripts/use-recordings.py).
  recorded() {
    fetch(`${HERE}sounds/letters.json`).then((r) => r.json()).then((l) => { for (const x of l) this.own[x] ||= { file: `${HERE}sounds/letters/${x}.mp3` }; }).catch(() => {});
    try {
      const q = indexedDB.open("aury-sounds", 1); // The same store, made the same way, as own-sounds.js.
      q.onupgradeneeded = () => q.result.createObjectStore("own");
      q.onsuccess = () => { const db = q.result; try { const r = db.transaction("own").objectStore("own").openCursor(); r.onsuccess = () => { const c = r.result; if (c) { this.own[c.key] = c.value; c.continue(); } else db.close(); }; } catch (_) { db.close(); } };
    } catch (_) {}
  }
  /** Is there a true recording of this letter's sound? Games ask before they build a help on it. */
  has(letter) { return !!this.own[SAME[letter] || letter]; }
  async letter(letter) {
    const o = this.own[SAME[letter] || letter], c = this.desk();
    if (!o || !c) return void this.play("knock");
    if (o.file) try { o.buffer ||= await this.fetch(o.file); } catch (_) { return void this.play("knock"); }
    if (!o.buffer) { const d = o.data instanceof Float32Array ? o.data : Float32Array.from(o.data, (v) => (Math.abs(v) > 1 ? v / 32768 : v)); o.buffer = c.createBuffer(1, d.length, o.rate || 48000); o.buffer.copyToChannel(d, 0); }
    return this.awake ? this.speak(o.buffer) : false;
  }
}
/** What is played so that he hears this line: its recording, or until there is one its words, one after the other. Empty: it cannot be said. */
export const takes = (all, line) => { const k = line.toLowerCase().replace(/[^a-z0-9' ]/g, "").trim(), w = k.split(/ +/); return all[k] ? [k] : w.every((x) => all[x]) ? w : []; };
const SAME = { k: "c", ck: "c", ff: "f", ll: "l", ss: "s", zz: "z", gg: "g" }; // One sound, one recording.
