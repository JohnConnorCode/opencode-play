/* A parent records the sounds, words and lines that are still missing: one on each screen, in the order he meets them.
   One button. It hears the sound, ends by itself, cuts it, plays it back and says what is wrong with it. Then: again, or next.
   A good one is saved at once; one with a fault only when he keeps it. Where: own-sounds.js, and on the Mac as well when
   scripts/record-server.py serves this page (<meta name="takes">). record.html?try keeps nothing: to try the page out.
   The page is behind the lock of the progress page (adventures.js). Tested in tests/record.cjs and tests/grownups.browser.cjs. */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id), { STEPS, LONG, sitting } = window.LearnPath, Own = window.OwnSounds;
  const PARTS = sitting(window.ReadingWords).filter((p) => p.length), ALL = PARTS.flat(), SOUNDS = new Set(STEPS.flatMap((s) => s.letters));
  const kind = (n) => (n.endsWith(".") ? "line" : !SOUNDS.has(n) ? "word" : LONG.includes(n) ? "hold" : "short");
  // How each one sounds: the way it is said, a word that has it (between the stars), and what it is not.
  const HOW = {
    s: ["ssss", "*s*un", "Like a snake. Not its name, “ess”."],
    a: ["aaa", "*a*pple", "Mouth wide open. Not its name, “ay”."],
    t: ["t", "*t*op", "Whisper it. Not “tee”, not “tuh”."],
    p: ["p", "*p*an", "Whisper it, one small puff. Not “pee”, not “puh”."],
    i: ["ih", "*i*gloo", "Not its name, “eye”."],
    n: ["nnnn", "*n*ose", "Hum it through your nose. Not “en”."],
    m: ["mmmm", "*m*oon", "As if it tastes good. Not “em”."],
    d: ["d", "*d*og", "Not “dee”, not “duh”."],
    g: ["g", "*g*oat", "Not “gee”, not “guh”."],
    o: ["ah", "*o*ctopus", "Not its name, “oh”."],
    k: ["k", "*k*ite", "Whisper it. It is the sound of c and ck too. Not “kay”, not “kuh”."],
    e: ["eh", "*e*lephant", "Not its name, “ee”."],
    u: ["uh", "*u*mbrella", "Not its name, “you”."],
    r: ["rrrr", "*r*un", "Like a growl. Not “ar”."],
    h: ["h", "*h*at", "Only breath, as if you warm your hands. Not “aitch”, not “huh”."],
    b: ["b", "*b*all", "Not “bee”, not “buh”."],
    f: ["ffff", "*f*ish", "Only air, teeth on your lip. Not “eff”."],
    l: ["llll", "*l*eg", "Tongue behind your top teeth. Not “el”."],
    j: ["j", "*j*am", "Not “jay”, not “juh”."],
    v: ["vvvv", "*v*an", "Like a motor. Not “vee”."],
    w: ["w", "*w*et", "Round lips. Not “double u”, not “wuh”."],
    x: ["ks", "bo*x*", "Whisper it. Not its name, “ex”."],
    y: ["y", "*y*es", "Not “why”, not “yuh”."],
    z: ["zzzz", "*z*oo", "Like a bee. Not “zee”."],
    sh: ["shhh", "*sh*ip", "As if a baby sleeps."],
    ch: ["ch", "*ch*in", "Whisper it. Not “chuh”."],
    th: ["thhh", "*th*umb", "Only air, tongue between your teeth. Not as in “the”."],
  };
  const AIR = ["s", "t", "p", "k", "h", "f", "x", "sh", "ch", "th"]; // No voice in it. If there is one, it is the letter's name, or an "uh" after it.
  const SAY = { hold: "Now. Hold it until the ring is full.", short: "Now. Say it once.", word: "Now. Say the word.", line: "Now. Read the line." };
  const FAULT = {
    early: "You began a moment too early. Wait for “Now”.",
    cut: "The end is missing. Say it again, then wait a moment.",
    loud: "Too loud, it crackles. Move back a little.",
    quiet: "Too quiet. Come closer, or find a quieter spot.",
    voice: "I hear your voice in it. This one is only air.",
    short: (k) => (k === "hold" ? "Too short. Hold it until the ring is full." : "Too short. Is all of it there?"),
    long: (k) => (k === "short" ? "Too long. Is there an “uh” at the end?" : "Too long. Say it once, without a pause."),
  };
  const NO = {
    NotAllowedError: "The microphone is blocked. Tap the icon beside the address, allow the microphone, then load the page again. Nothing is lost.",
    NotFoundError: "I find no microphone here. Try it on your phone.",
    NotReadableError: "Another app is using the microphone. Close it, then press Record.",
  };
  const NOTHING = "I heard nothing. Come closer, then press Record.";
  const PRACTICE = /[?&]try\b/.test(location.search), mac = !PRACTICE && !!document.querySelector("meta[name=takes]"), CALM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // state: wait, ready, open (the microphone starts), listen, heard, done. turn: what runs now; anything older gives up.
  let own = {}, at = ALL[0], state = "wait", turn = null, take = null, bad = "", ctx = null, mic = null, ear = null, wires = [], asking = null, resting = 0, playing = null, sending = false;
  const unsent = new Set(), slug = (n) => n.toLowerCase().replace(/[^a-z]+/g, "-").replace(/-$/, ""), wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const missing = (list = ALL) => list.filter((n) => !own[n]), part = () => PARTS.find((p) => p.includes(at)) || [], name = (p) => ({ word: "words", line: "lines" })[kind(p[0])] || "sounds";
  // About how long it takes: read it, say it, hear it, and now and then once more.
  const time = (list) => { const m = Math.max(1, Math.round(list.reduce((s, n) => s + { hold: 11, short: 9, word: 8, line: 14 }[kind(n)], 0) / 60)); return `about ${m} minute${m > 1 ? "s" : ""}`; };
  const say = (text, tone = "") => { $("said").textContent = text; document.body.dataset.tone = $("said").dataset.tone = tone; };
  const now = (s) => { document.body.dataset.now = state = s; delete document.body.dataset.full; };
  const el = (tag, ...kids) => { const e = document.createElement(tag); e.append(...kids); return e; };

  // ---------- the screen ----------
  function head() {
    const p = part(), left = missing(p), pips = $("pips"), n = p.length - left.length;
    $("left").textContent = PRACTICE ? "Practice: nothing is kept." : !left.length ? `All ${p.length} ${name(p)} are in.` : n ? `${n} of ${p.length} ${name(p)}, ${time(left)} left` : `${p.length} ${name(p)}, ${time(left)}`;
    if (pips.childElementCount !== p.length) pips.replaceChildren(...p.map(() => el("i")));
    p.forEach((x, i) => (pips.children[i].className = x === at && state !== "done" ? "at" : own[x] ? "in" : ""));
  }
  function fill() {
    const k = kind(at), [sound, word, how] = HOW[at] || [];
    document.body.dataset.kind = k;
    $("star").hidden = true;
    $("what").textContent = at;
    $("as").replaceChildren(...(sound ? [el("b", `“${sound}”`), " as in ", ...word.split("*").map((s, i) => (i % 2 ? el("mark", s) : s))] : []));
    $("how").replaceChildren(...(sound ? [el("b", k === "hold" ? "Hold it for 2 seconds." : "Very short."), " " + how] : [k === "word" ? "The way you say it to him." : "Read the whole line, a little slowly, the way you read to him."]));
  }
  // The old one goes to the left, the new one comes from the right.
  async function turnTo(draw) {
    const s = $("sheet");
    if (state === "wait" || CALM || !s.animate) return draw();
    const mine = (turnTo.now = {}), out = s.animate({ opacity: 0, translate: "-46px" }, { duration: 140, easing: "ease-in", fill: "forwards" });
    await out.finished.catch(() => {});
    if (turnTo.now !== mine) return;
    draw();
    s.animate([{ opacity: 0, translate: "46px" }, { opacity: 1, translate: "0" }], { duration: 300, easing: "cubic-bezier(.2,.9,.3,1)" });
    out.cancel();
  }
  function show(n) {
    stop();
    at = n;
    turnTo(fill);
    now("ready");
    head();
    bars.length = 0;
    say("");
    $("rec").focus({ preventScroll: true });
  }
  function done() {
    stop();
    const p = part(), rest = missing(), next = PARTS.find((x) => missing(x).length), more = next && missing(next);
    turnTo(() => {
      delete document.body.dataset.kind;
      $("star").hidden = false;
      $("what").textContent = "Thank you!";
      $("as").textContent = rest.length ? `All ${p.length} ${name(p)} are in.` : "Everything is in.";
      $("how").textContent = rest.length ? `Next: ${more.length} ${name(next)}, ${time(more)}. Now or another day.` : "You can close this page.";
    });
    now("done");
    head();
    say("");
    $("nextSays").textContent = rest.length ? `Go on with the ${name(next)}` : "";
    $("next").hidden = !rest.length;
    $("next").className = "big lead";
    $("next").focus({ preventScroll: true });
  }
  // After it is recorded: what counts is the bigger button.
  function heard(text) {
    now("heard");
    $("next").hidden = false;
    $("nextSays").textContent = bad && !own[at] ? "Keep it" : missing(part()).length ? "Next" : "Done";
    $("next").className = bad ? "big" : "big lead";
    $("again").className = bad ? "big lead" : "big";
    say(text, bad ? "bad" : "good");
    head();
    $(bad ? "again" : "next").focus({ preventScroll: true });
  }

  // ---------- the wave: what the microphone hears, then the finished sound ----------
  const bars = [], MANY = 52, size = (v) => Math.max(0, Math.min(1, (20 * Math.log10(v + 1e-6) + 62) / 50));
  let peak = 0, beat = 0, glow = 0, frame = 0;
  function meter(level, long) {
    peak = Math.max(peak, level);
    if (state !== "listen") return;
    if (++beat % 3 === 0) { bars.push(size(peak)); if (bars.length > MANY) bars.shift(); peak = 0; }
    document.body.style.setProperty("--held", kind(at) === "hold" ? Math.min(1, long / 2) : Math.min(1, long * 9));
    if (kind(at) === "hold" && long >= 2 && !("full" in document.body.dataset)) { document.body.dataset.full = ""; say("That is long enough."); }
  }
  function shape(data) {
    const n = data.length / MANY, l = Array.from({ length: MANY }, (_, i) => { let e = 0; const to = Math.floor((i + 1) * n); for (let k = Math.floor(i * n); k < to; k++) e += data[k] * data[k]; return Math.sqrt(e / n); }), top = Math.max(...l, 1e-6);
    bars.splice(0, bars.length, ...l.map((v) => Math.pow(v / top, 0.7)));
  }
  function paint() {
    const c = $("wave"), g = c.getContext?.("2d"), far = playing?.from ? Math.min(1, (ctx.currentTime - playing.from) / playing.long) : -1;
    const loud = state === "listen" ? bars.at(-1) || 0 : far >= 0 && far < 1 ? bars[Math.floor(far * bars.length)] || 0 : 0;
    glow += (loud - glow) * 0.25;
    $("sheet").style.setProperty("--v", glow.toFixed(3));
    if (g) {
      const by = devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight, step = w / MANY;
      if (c.width !== Math.round(w * by) || c.height !== Math.round(h * by)) { c.width = Math.round(w * by); c.height = Math.round(h * by); }
      g.setTransform(by, 0, 0, by, 0, 0);
      g.clearRect(0, 0, w, h);
      for (let i = 0; i < MANY; i++) {
        const v = bars[state === "listen" ? i - MANY + bars.length : i], tall = Math.max(4, (v || 0) * h);
        g.fillStyle = v === undefined ? "#ffffff26" : state === "listen" ? "#ffc93c" : far < 0 || i / MANY <= far ? "#2fd3c2" : "#2fd3c255";
        g.beginPath();
        g[g.roundRect ? "roundRect" : "rect"](i * step + step * 0.18, (h - tall) / 2, step * 0.64, tall, step * 0.32);
        g.fill();
      }
    }
    frame = state === "listen" || state === "open" || playing || glow > 0.01 ? requestAnimationFrame(paint) : 0;
  }
  const draw = () => { if (!frame) frame = requestAnimationFrame(paint); };

  // ---------- the microphone ----------
  // The sound as it comes, nothing packed or lost: the same on a phone and on the Mac.
  const TAPE = `registerProcessor("tape", class extends AudioWorkletProcessor { process([[x]]) { if (x) this.port.postMessage(x.slice()); return true; } })`;
  async function wake() {
    if (ctx && ctx.state !== "running") {
      await Promise.race([ctx.resume().catch(() => {}), wait(800)]);
      if (ctx.state !== "running") { shut(); ctx.close().catch(() => {}); ctx = null; } // After a call a phone may keep it asleep for good.
    }
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    ctx.resume().catch(() => {});
  }
  const session = (type) => { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch (_) {} }; // iPhone: also heard when the ringer is off.
  async function open() {
    if (!navigator.mediaDevices?.getUserMedia || !window.AudioWorkletNode) throw new Error("old");
    session("play-and-record");
    await wake();
    if (mic?.active) return;
    if (!ctx.tape) { await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([TAPE], { type: "text/javascript" }))); ctx.tape = true; }
    // The usual clean-up for calls would wipe out a long ssss, so it stays off. One question at a time, however often he taps.
    mic = await (asking ||= navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } }).finally(() => (asking = null)));
    mic.getTracks().forEach((t) => (t.onended = lost));
    const tape = new window.AudioWorkletNode(ctx, "tape"), hears = (ear = Own.ear(ctx.sampleRate, meter));
    tape.port.onmessage = (e) => hears.feed(e.data);
    // Below 100 Hz there is only the rumble of the room and of the hand.
    const low = [0, 0].map(() => Object.assign(ctx.createBiquadFilter(), { type: "highpass" }));
    low.forEach((f) => (f.frequency.value = 100));
    wires = [ctx.createMediaStreamSource(mic), ...low, tape];
    [...wires, ctx.destination].reduce((a, b) => (a.connect(b), b)); // The tape gives no sound itself; without a way out it would not run.
  }
  // The microphone does not stay on when nobody records.
  function shut() {
    clearTimeout(resting);
    ear = null;
    wires.splice(0).forEach((w) => w.disconnect());
    mic?.getTracks().forEach((t) => { t.onended = null; t.stop(); });
    mic = null;
    session("playback");
  }
  const rest = () => { clearTimeout(resting); resting = setTimeout(shut, 60000); };
  // Whatever runs now ends, without a trace.
  function stop() {
    turn = null;
    ear?.drop();
    hush();
    take = null;
    bad = "";
  }
  // The page went away, a call came, the microphone was pulled out.
  function lost() {
    const busy = state === "listen" || state === "open";
    if (busy) { ready(); say("That one was interrupted. Press Record to say it again.", "bad"); }
    shut();
  }

  async function record() {
    if (state === "listen") return ear?.stop(); // He may also end it himself.
    if (!["ready", "heard"].includes(state)) return;
    stop();
    clearTimeout(resting);
    const n = at, k = kind(n), mine = (turn = {}), on = () => turn === mine;
    bars.length = 0;
    document.body.style.setProperty("--held", 0);
    now("open");
    head();
    $("recSays").textContent = "One moment";
    say("");
    draw();
    const asks = setTimeout(() => on() && say("Your browser asks for the microphone. Please allow it."), 900);
    let heardAs;
    try {
      await open();
      if (!on()) return;
      heardAs = await new Promise((yes) => ear.listen({ least: { hold: 0.3, short: 0.03 }[k] || 0.12, rest: k === "line" ? 1 : 0.6, most: k === "line" ? 9 : 5, now() { now("listen"); $("recSays").textContent = "Listening"; say(SAY[k]); draw(); } }, (tape, why) => yes({ tape, why })));
    } catch (e) {
      if (!on()) return;
      ready();
      return say(NO[e.name] || (e.message === "old" ? (window.isSecureContext === false ? "The microphone needs the safe address, the one with https." : "This browser can not record. Try Safari or Chrome.") : "That did not work. Press Record again."), "bad");
    } finally {
      clearTimeout(asks);
    }
    if (!on()) return;
    rest();
    const t = heardAs.why === "nothing" ? null : Own.tidy(heardAs.tape, ctx.sampleRate, k === "line" ? 110 : 30);
    if (!t) { ready(); return say(heardAs.why === "nothing" ? NOTHING : FAULT.quiet, "bad"); }
    take = t;
    bad = heardAs.why === "full" ? "cut" : Own.fault(t, k, AIR.includes(n));
    shape(t.data);
    const f = FAULT[bad], safe = !bad && keep(n, t);
    heard(!bad ? "Good." : (typeof f === "function" ? f(k) : f) + (own[n] ? " The one before is still saved." : ""));
    hear(t);
    const kept = safe && good(await safe);
    if (kept && on() && state === "heard") say(kept, "good");
  }
  const good = (safe) => PRACTICE ? "Good." : !safe ? "Good. But this browser keeps nothing: open “See all” and save a file before you leave." : unsent.size ? "Good. Saved here. The Mac does not answer yet, I keep trying." : "Good. Saved.";
  function ready() { stop(); bars.length = 0; now("ready"); head(); $("recSays").textContent = "Record"; }

  // ---------- hearing it, keeping it ----------
  async function hear(t) {
    hush();
    const mine = (playing = {});
    await wake().catch(() => {});
    if (playing !== mine) return;
    const n = (mine.node = ctx.createBufferSource());
    n.buffer = Own.buffer(ctx, t);
    n.connect(ctx.destination);
    if (ear) ear.deaf = true;
    mine.long = t.data.length / t.rate;
    mine.from = ctx.currentTime;
    draw();
    await new Promise((end) => { n.onended = end; n.start(); setTimeout(end, mine.long * 1000 + 700); });
    if (playing === mine) hush();
  }
  function hush() {
    try { playing?.node?.stop(); } catch (_) {}
    playing = null;
    const e = ear;
    if (e?.deaf) setTimeout(() => { if (!playing) e.deaf = false; }, 200);
  }
  // Saved at once: in this browser, and on the Mac. false: nowhere.
  async function keep(n, t) {
    own[n] = t;
    if (PRACTICE) return true;
    let safe = mac;
    await Own.put(n, t).then(() => (safe = true), () => {});
    if (mac) { unsent.add(n); await send(); }
    navigator.storage?.persist?.().catch(() => {});
    return safe;
  }
  async function send() {
    if (sending) return;
    sending = true;
    for (const n of [...unsent]) {
      const ok = await fetch(`takes/${slug(n)}.wav`, { method: "PUT", headers: { "Content-Type": "audio/wav" }, body: Own.wav(own[n]) }).then((r) => r.ok, () => false);
      if (!ok) break;
      unsent.delete(n);
    }
    sending = false;
  }
  async function next() {
    if (state === "done") return show(missing()[0]);
    if (state !== "heard") return;
    if (bad && !own[at]) keep(at, take);
    const left = missing(part());
    if (left.length) show(left[0]); else done();
  }
  // One from the list: he hears it, or it is the next to record.
  async function choose(n) {
    $("all").close();
    show(n);
    if (!own[n]) return;
    const up = wake(), mine = (turn = {}), t = !own[n].far ? own[n] : await fetch(`takes/${slug(n)}.wav`).then((r) => r.arrayBuffer()).then(async (b) => { await up; return ctx.decodeAudioData(b); }).then((b) => ({ rate: b.sampleRate, data: b.getChannelData(0) }), () => null);
    if (turn !== mine) return;
    if (!t) return say("The Mac does not answer. Try again in a moment.", "bad");
    take = t;
    shape(t.data);
    heard("This one is saved. Again replaces it.");
    hear(t);
  }
  function list() {
    $("list").replaceChildren(...PARTS.flatMap((p) => {
      const w = name(p), ol = el("ol", ...p.map((n) => {
        const b = el("button", n);
        Object.assign(b, { type: "button", className: own[n] ? "in" : "", onclick: () => choose(n) });
        b.setAttribute("aria-label", `${w.slice(0, -1)} ${n}${own[n] ? ", saved" : ""}`);
        if (n === at) b.setAttribute("aria-current", "true");
        return el("li", b);
      }));
      return [el("h3", `The ${w}: ${p.length - missing(p).length} of ${p.length}`), ol];
    }));
    $("save").disabled = !Object.values(own).some((t) => !t.far);
    $("all").showModal();
  }
  // One file with every sound, as plain numbers: 16 bit, one channel.
  function save() {
    const sounds = {};
    for (const [n, t] of Object.entries(own).filter(([, t]) => !t.far)) {
      const bytes = new Uint8Array(Int16Array.from(t.data, (v) => Math.round(Math.max(-1, Math.min(1, v)) * 32767)).buffer);
      let s = "";
      for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
      sounds[n] = { rate: t.rate, pcm: btoa(s) };
    }
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([JSON.stringify({ app: "aury-sounds", sounds })], { type: "application/json" })), download: "letter-sounds.json" });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  $("rec").onclick = $("again").onclick = record;
  $("next").onclick = next;
  $("play").onclick = () => take && state === "heard" && hear(take);
  $("open").onclick = () => { if (state === "listen" || state === "open") ready(); hush(); list(); };
  $("close").onclick = () => $("all").close();
  $("save").onclick = save;
  // What is there already, here and on the Mac. again: it did not come out well, so it is asked for once more.
  async function look() {
    if (!mac) return;
    const said = await fetch("takes").then((r) => r.json()).catch(() => null);
    if (said) for (const n of ALL) if (said.there.includes(slug(n))) own[n] ||= { far: true }; else if (said.again.includes(slug(n)) || own[n]?.far) delete own[n]; else if (own[n]) unsent.add(n);
    await send();
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) return lost();
    if (state === "ready") look().then(() => { if (state !== "ready") return; if (own[at] && missing(part()).length) show(missing(part())[0]); else head(); }); // He may have gone on at another device.
  });
  addEventListener("pagehide", shut);
  if (mac) setInterval(() => unsent.size && send(), 5000);
  (async () => {
    if (!PRACTICE) own = await Own.all();
    await look();
    const first = missing()[0], before = PARTS[PARTS.findIndex((p) => p.includes(first)) - 1];
    at = first || ALL.at(-1);
    const some = part().length - missing(part()).length;
    if (first) fill();
    head();
    draw();
    await Promise.race([document.fonts?.ready, wait(1200)]);
    if (!first) return done();
    if (before && !some) { at = before[0]; return done(); } // A new part begins: thank him for the last one first.
    now("ready");
    head();
    say(some ? `Welcome back. ${some} ${some === 1 ? "is" : "are"} saved, go on here.` : "A quiet room, close to the microphone. Press Record, then say it.");
    $("rec").focus({ preventScroll: true });
  })();
})();
