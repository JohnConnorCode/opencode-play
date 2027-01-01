/* The sounds a parent recorded: heard, cut to the sound itself, judged, and kept in this browser only. Nothing is sent anywhere.
   record.js puts them in, lesson.js plays them instead of its stand-ins. ear(), tidy() and fault() are tested in tests/own-sounds.cjs. */
(function (root) {
  "use strict";
  // How loud each hundredth of a second is, the way an ear hears it: the rumble of a room counts little, the hiss of an f much.
  function loudness(each, step) {
    let sum = 0, raw = 0, n = 0, was = 0;
    return (x) => { for (const v of x) { const d = v - 0.9 * was; was = v; sum += d * d; raw += v * v; if (++n === step) { const a = Math.sqrt(sum / n), b = Math.sqrt(raw / n); sum = raw = n = 0; each(a, b); } } };
  }
  // An ear for the microphone. feed() takes what it hears, piece by piece, as long as it is open: so it knows how loud the empty room is.
  // listen() waits for one sound and ends by itself after it. done(tape, why): "heard", "nothing" (eight seconds of silence), "full" (it never stopped) or "stopped".
  // tell(level, long) comes every hundredth of a second; long: how much of the sound there is, in seconds. deaf: something is played just now, that is not the room.
  function ear(rate, tell = () => {}) {
    const step = Math.round(rate / 100), calm = [], me = { deaf: false };
    let job = null;
    // The room when nobody speaks: the quietest tenth of a second of the last two seconds.
    const room = () => { let least = 1; for (let i = 0; i + 10 <= calm.length; i++) least = Math.min(least, calm.slice(i, i + 10).reduce((s, v) => s + v, 0) / 10); return least < 1 ? least : 0; };
    function end(why) {
      const j = job, tape = new Float32Array(j.tape.reduce((s, x) => s + x.length, 0));
      job = null;
      j.tape.reduce((i, x) => (tape.set(x, i), i + x.length), 0);
      j.done(tape, why);
    }
    const hear = loudness((v, raw) => {
      const j = job;
      if (!j || j.skip) {
        if (v && !me.deaf) { calm.push(v); if (calm.length > 200) calm.shift(); }
        tell(raw, 0);
        if (j && !--j.skip) { j.edge = Math.max(0.0004, room() * 3); j.now?.(); }
        return;
      }
      j.at++;
      j.last = [v, ...j.last.slice(0, 2)];
      if (v > Math.max(j.edge, j.top * 0.06)) {
        if (++j.run > 1) { j.on += j.run === 2 ? 2 : 1; j.still = 0; j.from ||= j.at; j.top = Math.max(j.top, Math.min(...j.last)); } // One hundredth alone is a click.
      } else { j.run = 0; j.still += j.on ? 1 : 0; }
      tell(raw, j.on / 100);
      // After a breath or a click it waits longer: the real sound may still come.
      if (j.on && j.still > (j.on < j.least * 100 ? 150 : j.rest * 100)) end("heard");
      else if (j.on ? j.at - j.from > j.most * 100 : j.at > 800) end(j.on ? "full" : "nothing");
    }, step);
    return Object.assign(me, {
      feed(x) { if (job && !job.skip) job.tape.push(x); hear(x); },
      // The tap on the button passes first. least: shorter than this may be only a breath.
      listen({ least = 0.03, rest = 0.6, most = 5, now }, done) { job = { least, rest, most, now, done, skip: calm.length < 30 ? 50 : 25, at: 0, on: 0, run: 0, still: 0, top: 0, from: 0, last: [0, 0, 0], tape: [] }; },
      stop() { if (job) end("stopped"); },
      drop() { job = null; },
    });
  }
  // From everything the microphone heard to one clean sound, or null when there was none.
  function tidy(data, rate, gap = 30) {
    const step = Math.round(rate / 100), loud = [];
    loudness((v) => loud.push(v), step)(data);
    const top = Math.max(0, ...loud), quiet = [...loud].sort((a, b) => a - b)[Math.floor(loud.length / 10)] || 0;
    if (top < 0.0006 || (top < quiet * 2 && top < 0.02)) return null; // Only the room.
    const line = Math.max(top * 0.06, Math.min(quiet * 2.5, top * 0.4));
    // Stretches of sound. A gap of up to 0.3 s still belongs to one: the silence before the t of a slow "sit". In a whole line it may be longer: a breath.
    // The one with the most sound in it wins, so a knock on the table does not, however loud.
    let a = 0, b = -1, most = 0;
    for (let i = 0, from = -1, last = 0, sum = 0; i <= loud.length; i++) {
      if (from >= 0 && (i === loud.length || i - last > gap)) { if (sum > most) [a, b, most] = [from, last, sum]; from = -1; sum = 0; }
      if (loud[i] > line) { if (from < 0) from = i; last = i; sum += loud[i]; }
    }
    const from = Math.max(0, (a - 2) * step), out = data.slice(from, Math.min(data.length, (b + 6) * step));
    let peak = 0, sum = 0;
    for (const v of out) { peak = Math.max(peak, Math.abs(v)); sum += v * v; }
    const gain = Math.min(0.95 / peak, 0.16 / Math.sqrt(sum / out.length)), soft = Math.round(rate * 0.006);
    for (let i = 0; i < out.length; i++) out[i] *= gain * Math.min(1, i / soft, (out.length - 1 - i) / soft);
    // What fault() goes by: how far it stands above the room, and whether the tape began or ended in the middle of it, or was overloaded.
    let level = 0, hits = 0;
    for (let i = a; i <= b; i++) level = Math.max(level, loud[i]);
    for (let i = a * step; i < (b + 1) * step; i++) hits += Math.abs(data[i]) > 0.985 ? 1 : 0;
    return { rate, data: out, long: ((b - a + 1) * step) / rate, clear: level / (quiet || 1e-5), cut: a < 2 ? "start" : b + 6 > loud.length ? "end" : "", over: hits > rate * 0.001 };
  }
  // The longest stretch with somebody's voice in it, in seconds: there the sound repeats itself 70 to 400 times a second. Air does not.
  function voice({ rate, data }) {
    const by = Math.max(1, Math.round(rate / 8000)), r = rate / by, y = new Float32Array(Math.floor(data.length / by)), w = Math.round(r * 0.025), loud = [];
    for (let i = 0; i < y.length; i++) { for (let k = 0; k < by; k++) y[i] += data[i * by + k]; y[i] /= by; }
    for (let i = 0; i + w <= y.length; i += Math.round(r / 100)) { let e = 0; for (let k = i * by; k < (i + w) * by; k++) e += data[k] * data[k]; loud.push(e / by); }
    const top = Math.max(0, ...loud);
    let run = 0, most = 0;
    for (let j = 0, i = 0; j < loud.length; j++, i += Math.round(r / 100)) {
      let e = 0, best = 0;
      for (let k = i; k < i + w; k++) e += y[k] * y[k];
      if (e > top * 0.01) for (let lag = Math.floor(r / 400); lag <= r / 70 && i + w + lag <= y.length; lag++) { let c = 0, f = 0; for (let k = i; k < i + w; k++) { c += y[k] * y[k + lag]; f += y[k + lag] * y[k + lag]; } best = Math.max(best, c / Math.sqrt(e * f + 1e-12)); }
      run = best > 0.5 ? run + 1 : 0;
      most = Math.max(most, run);
    }
    return most / 100;
  }
  // What is wrong with a recording, or "". Only what can be measured; whether it is the right sound, a person has to hear.
  // kind: hold (ssss), short (t), word or line. air: it has no voice in it, so a voice is the letter's name or an "uh" after it.
  const LENGTH = { hold: [1, 4.9], short: [0, 0.3], word: [0.18, 1.8], line: [1, 8] };
  function fault(t, kind, air) {
    if (t.cut) return t.cut === "start" ? "early" : "cut";
    if (t.over) return "loud";
    if (t.clear < (air ? 6 : 10)) return "quiet";
    if (air && voice(t) >= 0.05) return "voice";
    return t.long < LENGTH[kind][0] ? "short" : t.long > LENGTH[kind][1] + (air && kind === "short" ? 0.2 : 0) ? "long" : ""; // A breath may be longer than a d.
  }
  const box = () => new Promise((yes, no) => {
    const r = indexedDB.open("aury-sounds", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("own");
    r.onsuccess = () => yes(r.result);
    r.onerror = r.onblocked = () => no(r.error);
  });
  // The names alone, where every page can read them at once: a game that needs real sounds waits for them.
  const built = () => root.LearnPath?.recorded() || []; // And those built into the app.
  const list = (all) => { try {
    // "Find the letter" used to ask for letter names. What he did then says nothing about sounds: it starts anew with the third one, and what he had is kept beside it.
    if (!localStorage.getItem("learn-own-anew") && new Set([...all, ...built()].filter(single)).size > 2) {
      localStorage.setItem("learn-own-anew", "1");
      for (const k of ["learn-levels", "learn-marks"]) { const s = JSON.parse(localStorage.getItem(k)); if (s?.letter) { localStorage.setItem(k + "-by-name", JSON.stringify(s.letter)); delete s.letter; localStorage.setItem(k, JSON.stringify(s)); } }
    }
    localStorage.setItem("learn-own", JSON.stringify(all)); } catch (_) {} };
  const here = () => { try { return [...JSON.parse(localStorage.getItem("learn-own"))]; } catch (_) { return []; } }, names = () => [...new Set([...here(), ...built()])], single = (n) => /^[a-z]$/.test(n), letters = () => names().filter(single);
  async function put(name, take) {
    const db = await box();
    await new Promise((yes, no) => { const t = db.transaction("own", "readwrite"); t.objectStore("own").put(take, name); t.oncomplete = yes; t.onerror = t.onabort = () => no(t.error); });
    db.close();
    list([...new Set([...here(), name])]);
  }
  // Every sound by its name. None at all when the browser keeps nothing.
  async function all() {
    try {
      const db = await box(), own = {};
      await new Promise((yes, no) => { const r = db.transaction("own").objectStore("own").openCursor(); r.onsuccess = () => { const c = r.result; if (!c) return yes(); own[c.key] = c.value; c.continue(); }; r.onerror = () => no(r.error); });
      db.close();
      list(Object.keys(own));
      return own;
    } catch (_) { list([]); return {}; } // They can not be played now, so no game counts on them.
  }
  // As a sound file: 16 bit, one channel.
  function wav({ rate, data }) {
    const b = new DataView(new ArrayBuffer(44 + data.length * 2)), text = (at, s) => [...s].forEach((c, i) => b.setUint8(at + i, c.charCodeAt(0)));
    text(0, "RIFF"); b.setUint32(4, 36 + data.length * 2, true); text(8, "WAVEfmt "); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
    b.setUint32(24, rate, true); b.setUint32(28, rate * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); text(36, "data"); b.setUint32(40, data.length * 2, true);
    data.forEach((v, i) => b.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, v)) * 32767), true));
    return b.buffer;
  }
  const buffer = (ctx, take) => { const b = ctx.createBuffer(1, take.data.length, take.rate); b.copyToChannel(take.data, 0); return b; };
  const api = { ear, tidy, voice, fault, wav, put, all, buffer, names, letters };
  if (typeof module === "object") module.exports = api;
  else root.OwnSounds = api;
})(this);
