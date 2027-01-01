/* Shared by Spell, Read and Numbers: sound, voice, stars, settings and the top bar. */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const get = (key, fallback) => {
    try {
      const v = JSON.parse(localStorage.getItem(key));
      return v && typeof v === typeof fallback && Array.isArray(v) === Array.isArray(fallback) ? v : fallback;
    } catch (_) {
      return fallback;
    }
  };
  const put = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {} // Private windows still play; nothing is kept.
  };
  function el(tag, props = {}, ...kids) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === "class") node.className = v;
      else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
      else if (k in node && k !== "list") node[k] = v;
      else node.setAttribute(k, v);
    }
    node.append(...kids.filter((x) => x !== null && x !== undefined));
    return node;
  }
  const picture = (word, alt = "") => el("img", { src: `learn-art/${word}.webp`, alt, draggable: false });
  const settings = Object.assign({ voice: true, sound: true, ambience: true, capitals: false }, get("learn-settings", {}));
  const levels = get("learn-levels", {});

  // ---------- one mixing desk: voice in front, effects behind it, the world quietly under both ----------
  // Everything is decoded ahead of time, so sound lands with the touch and never clicks when cut short.
  let desk = null;
  const buffers = new Map();
  function open() {
    if (desk || !(window.AudioContext || window.webkitAudioContext)) return desk;
    if (navigator.audioSession) navigator.audioSession.type = "playback"; // iPhone: play with the ring switch off.
    const ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "interactive" });
    const gain = (v, to) => {
      const g = ctx.createGain();
      g.gain.value = v;
      g.connect(to);
      return g;
    };
    const glue = ctx.createDynamicsCompressor();
    Object.entries({ threshold: -12, knee: 10, ratio: 4, attack: 0.004, release: 0.18 }).forEach(([k, v]) => (glue[k].value = v));
    glue.connect(ctx.destination);
    const voice = gain(1, glue), fx = gain(0.75, glue), world = gain(0.5, glue);
    // A small warm room, so played notes ring instead of beeping.
    const room = ctx.createConvolver(), n = ctx.sampleRate * 1.3, ir = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      let low = 0;
      for (let i = 0; i < n; i++) d[i] = low += ((Math.random() * 2 - 1) * (1 - i / n) ** 3.2 - low) * 0.35;
    }
    room.buffer = ir;
    room.connect(gain(0.32, fx));
    desk = { ctx, voice, fx, world, room };
    return desk;
  }
  function wakeAudio() {
    const d = open();
    if (d && d.ctx.state !== "running" && !document.hidden) d.ctx.resume().catch(() => {});
  }
  let shut = false; // The phone keeps the sound until he touches something: tried once, then not again before a touch.
  ["pointerdown", "pointerup", "keydown"].forEach((e) => addEventListener(e, () => ((shut = false), wakeAudio()), { capture: true, passive: true }));
  // Can he hear a page that opens by itself? With all sound switched off there is nothing to wait for.
  function awake() {
    if ((!settings.voice && !settings.sound) || !open()) return true;
    wakeAudio();
    return desk.ctx.state === "running";
  }
  function buffer(url) {
    if (!buffers.has(url)) {
      const d = open();
      const job = fetch(url).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(url)))).then((b) => d.ctx.decodeAudioData(b));
      job.catch(() => buffers.delete(url)); // A dropped download can be tried again.
      buffers.set(url, job);
      if (buffers.size > 160) buffers.delete(buffers.keys().next().value);
    }
    return buffers.get(url);
  }
  function duck(on) {
    if (!desk) return;
    const t = desk.ctx.currentTime;
    desk.fx.gain.setTargetAtTime(on ? 0.3 : 0.75, t, on ? 0.04 : 0.25);
    desk.world.gain.setTargetAtTime(on ? 0.22 : 0.5, t, on ? 0.08 : 0.5);
  }

  // ---------- voice ----------
  const clips = window.LearnVoice || { clips: {}, slow: {}, times: {} };
  const normal = (t) => t.toLowerCase().replace(/[.,!?]/g, "").replace(/\s+/g, " ").trim();
  let speaking = null, turn = 0;
  function hush() {
    turn++;
    const s = speaking;
    speaking = null;
    if (!s) return;
    const t = desk.ctx.currentTime;
    s.gain.gain.setTargetAtTime(0, t, 0.015); // Fade, never chop.
    s.node.stop(t + 0.09);
    s.done("canceled");
    duck(false);
  }
  const clipUrl = (text, o = {}) => {
    const key = o.letter ? "@letter:" + o.letter.toUpperCase() : normal(text);
    const id = (o.slow && clips.slow[key]) || clips.clips[key];
    return id && `audio/learn/voice/${id}.mp3`;
  };
  const preload = (texts, o) => texts.forEach((t) => { const u = clipUrl(t, o); if (u && settings.voice && open()) buffer(u).catch(() => {}); });
  // Where own-sounds.js is loaded, a letter a parent recorded is said by its sound, not by its name.
  let own = {};
  window.OwnSounds?.all().then((o) => { own = o; if (!get("learn-levels", {}).letter) delete levels.letter; }); // own-sounds.js may have started it anew.
  async function say(text, o = {}) {
    hush();
    const mine = turn, key = window.OwnSounds && o.letter && window.LearnPath.heard(o.letter.toLowerCase());
    if (!settings.voice || document.hidden || !open()) return "disabled";
    const built = key && window.LearnPath.recorded().includes(key);
    if (key && !own[key]) { // Not read yet, or recorded in another tab just now. Never its name instead.
      own = await window.OwnSounds.all();
      if (mine !== turn) return "canceled";
      if (!own[key] && !built) return "failed";
    }
    const take = key && own[key], url = take ? "own" : built ? `audio/path/${key}.mp3` : o.file || clipUrl(text, o);
    if (!url) return "failed";
    wakeAudio();
    let sound;
    try {
      sound = take ? (take.buffer ||= window.OwnSounds.buffer(desk.ctx, take)) : await buffer(url);
    } catch (_) {
      return mine === turn ? "failed" : "canceled";
    }
    if (mine !== turn) return "canceled";
    // The first touch wakes the sound, which takes a moment: wait for it, or the first words are lost. Some phones let a page speak at once when he came from the start page: so it is always tried.
    if (desk.ctx.state !== "running" && !shut) {
      await Promise.race([desk.ctx.resume().catch(() => {}), new Promise((r) => setTimeout(r, 400))]);
      if (mine !== turn) return "canceled";
    }
    if (desk.ctx.state !== "running") return (shut = true), "failed"; // Nothing has been touched yet.
    return new Promise((resolve) => {
      const node = desk.ctx.createBufferSource(), gain = desk.ctx.createGain();
      node.buffer = sound;
      node.connect(gain).connect(desk.voice);
      const me = (speaking = { node, gain, at: desk.ctx.currentTime, done: resolve });
      node.onended = () => {
        if (speaking !== me) return;
        speaking = null;
        duck(false);
        resolve("ended");
      };
      duck(true);
      node.start();
    });
  }
  // A part like "@b" is the name of that letter.
  async function saySeq(parts) {
    preload(parts.map(String).filter((p) => p[0] !== "@"));
    let silent = parts.length > 0;
    for (const part of parts) {
      const end = await (part[0] === "@" ? say(part[1], { letter: part[1] }) : say(String(part)));
      if (end === "canceled") return end;
      silent &&= end === "failed";
    }
    return silent ? "failed" : "ended"; // Not one word was heard.
  }

  // ---------- showing him how: after two wrong tries a hand does it slowly while the voice says it, then it is his turn ----------
  // steps: [{ at: () => a node or { x, y }, say: [words], tap }]. A step without a place is only said.
  // Until it ends he can only watch, or leave by the bar. True when it was shown to the end.
  let lesson = null, slipped = ["", 0];
  // A small hand taps twice: the same wrong thing again within a moment is one try, not two.
  function hasty(what) {
    const now = performance.now(), same = slipped[0] === what && now - slipped[1] < 700;
    if (!same) slipped = [what, now];
    return same;
  }
  function unguide() {
    lesson?.remove();
    lesson = null;
  }
  for (const e of ["click", "keydown"]) addEventListener(e, (event) => lesson && !event.target.closest?.(".bar, .to-menu, dialog") && (event.preventDefault(), event.stopImmediatePropagation()), true);
  async function guide(steps) {
    unguide();
    const hand = el("i", {}), sheet = (lesson = el("div", { class: "guide", "aria-hidden": "true" }, hand)), rest = (ms) => new Promise((done) => setTimeout(done, ms));
    const said = (words, least) => Promise.all([rest(least), Promise.race([saySeq(words), rest(5000)])]); // A voice that hangs does not hold him up.
    const quick = steps.length > 6; // Counting to ten must not take half a minute.
    hand.innerHTML = '<svg viewBox="0 0 60 84" width="60" height="84"><path d="M19 8a8 8 0 0 1 16 0v26l12 3c6 2 9 6 8 12l-3 18c-1 8-6 13-14 13H26c-6 0-10-3-13-8L4 55c-3-6 4-11 9-6l6 6z" fill="#fff" stroke="#17324d" stroke-width="5" stroke-linejoin="round"/></svg>';
    document.body.append(sheet);
    await said(["look"], 600);
    for (const { at, say: words = [], tap, look } of steps) {
      if (lesson !== sheet) return false;
      let p = at?.();
      if (look && p) { // Only named: a ring, and the hand stays out of it.
        hand.classList.remove("on");
        window.LearnPath?.ring?.(at, sheet);
        p = null;
      }
      if (p?.getBoundingClientRect) {
        const r = p.getBoundingClientRect();
        p = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      }
      if (p) {
        hand.style.translate = `${p.x}px ${p.y}px`;
        hand.classList.add("on");
        await rest(quick ? 480 : 800);
        if (lesson !== sheet) return false;
        hand.firstChild.animate?.([{ transform: "none" }, { transform: "scale(.78)" }, { transform: "none" }], 380);
      }
      tap?.();
      await said(words, quick ? 420 : 700);
    }
    if (lesson !== sheet) return false;
    await said(["your", "turn"], 500);
    if (lesson !== sheet) return false;
    unguide();
    return true;
  }

  // ---------- effects: real recordings where they exist, a wooden marimba for the rest ----------
  function clip(name, vol = 1, delay = 0) {
    if (!settings.sound || document.hidden || !open()) return;
    buffer(`audio/learn/fx/${name}.mp3`).then((b) => {
      const node = desk.ctx.createBufferSource(), g = desk.ctx.createGain();
      node.buffer = b;
      g.gain.value = vol;
      node.connect(g).connect(desk.fx);
      node.start(desk.ctx.currentTime + delay);
    }, () => {});
  }
  const CRY = { cat: "cat", dog: "dog", pig: "pig", cow: "cow", hen: "hen", rooster: "rooster", chick: "bird", bird: "bird", sheep: "sheep", ram: "sheep", frog: "frog", bee: "bee", mosquito: "bee", baby: "baby", bus: "bus", car: "bus", van: "bus", taxi: "bus", truck: "truck", tractor: "truck", train: "train", plane: "plane", helicopter: "helicopter", police: "police", ambulance: "police", clock: "clock", bell: "bell", door: "door", storm: "thunder", fish: "splash", whale: "splash", dolphin: "splash", duck: "splash", clown: "baby" };
  const cry = (word, delay = 0) => CRY[word] && clip(CRY[word], 0.9, delay);
  const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26].map((n) => 392 * 2 ** (n / 12)); // Pentatonic: any order sounds good.
  function sfx(name, n = 0) {
    if (!settings.sound || document.hidden || !open() || desk.ctx.state !== "running") return;
    const { ctx, fx, room } = desk, now = ctx.currentTime;
    const bar = (f, at = 0, vol = 0.3, ring = 0.5) => {
      [[1, 1, ring], [3.93, 0.28, ring * 0.35], [9.2, 0.09, ring * 0.12]].forEach(([m, v, len]) => {
        const o = ctx.createOscillator(), g = ctx.createGain(), t = now + at;
        o.frequency.value = f * m;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(vol * v, t + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0004, t + len);
        o.connect(g);
        g.connect(fx);
        g.connect(room);
        o.start(t);
        o.stop(t + len + 0.02);
      });
    };
    const air = (at, len, from, to, vol, q = 0.8) => {
      const size = Math.ceil(ctx.sampleRate * len), b = ctx.createBuffer(1, size, ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < size; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / size) ** 2;
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = b;
      f.type = "bandpass";
      f.Q.value = q;
      f.frequency.setValueAtTime(from, now + at);
      f.frequency.exponentialRampToValueAtTime(to, now + at + len);
      g.gain.value = vol;
      s.connect(f).connect(g).connect(fx);
      s.start(now + at);
    };
    const thud = (f, vol, len = 0.2) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(f, now);
      o.frequency.exponentialRampToValueAtTime(f * 0.4, now + len);
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.0004, now + len);
      o.connect(g).connect(fx);
      o.start();
      o.stop(now + len);
    };
    ({
      note: () => bar(SCALE[((n % 12) + 12) % 12]),
      pop: () => (bar(SCALE[5], 0, 0.16, 0.18), thud(420, 0.1, 0.06)),
      tap: () => bar(SCALE[Math.floor(Math.random() * 5) + 5], 0, 0.07, 0.3),
      land: () => thud(130, 0.3),
      boom: () => (thud(95, 0.75, 0.5), air(0, 0.5, 260, 90, 0.5)),
      boing: () => (bar(196, 0, 0.28, 0.25), bar(174.6, 0.13, 0.28, 0.35)),
      whoosh: () => air(0, 0.42, 380, 1700, 0.45),
      fire: () => (clip("fire", 0.9), air(0, 0.8, 900, 300, 0.5)),
      zap: () => [0, 0.17, 0.34, 0.51].forEach((a, i) => { const o = ctx.createOscillator(), g = ctx.createGain(), t = now + a; o.frequency.setValueAtTime(1250 + (i % 2) * 180, t); o.frequency.exponentialRampToValueAtTime(260, t + 0.15); g.gain.setValueAtTime(0.0004, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0004, t + 0.16); o.connect(g); g.connect(fx); g.connect(room); o.start(t); o.stop(t + 0.18); }),
      clack: () => (air(0, 0.08, 1500 + n * 160, 1300, 0.45, 3), bar(SCALE[((n % 12) + 12) % 12] / 2, 0, 0.1, 0.13)), // One part of a toy falls into place: the further, the higher.
      robot: () => [0, 0.1, 0.22, 0.36].forEach((a, i) => (air(a, 0.09, 2200 - i * 300, 900, 0.4, 3), bar([196, 247, 294, 392][i], a, 0.12, 0.16))),
      wind: () => clip("wind", 1.6),
      thunder: () => clip("thunder", 1.2),
      munch: () => [0, 0.16, 0.32].forEach((a) => air(a, 0.09, 1900, 700, 0.6, 1.4)),
      splash: () => clip("splash", 1.2),
      magic: () => SCALE.slice(2, 11).forEach((f, i) => bar(f, i * 0.05, 0.13, 0.7)),
      win: () => [0, 2, 3, 5].forEach((k, i) => bar(SCALE[k + 2], i * 0.1, 0.32, i === 3 ? 1.1 : 0.5)),
      engine: () => clip("truck", 0.8),
      plane: () => (clip("plane", 0.7), air(0, 0.9, 300, 1500, 0.35)),
      // A deep voice that growls: two tones that shake, brighter while his mouth is open.
      roar: () => [[118, 0.2], [176, 0.09]].forEach(([tone, vol], i) => {
        const o = ctx.createOscillator(), shake = ctx.createOscillator(), much = ctx.createGain(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = now + 0.24;
        o.type = "sawtooth";
        o.frequency.setValueAtTime(tone * 0.7, t);
        o.frequency.linearRampToValueAtTime(tone, t + 0.18);
        o.frequency.exponentialRampToValueAtTime(tone * 0.45, t + 1.3);
        shake.frequency.value = 27;
        much.gain.value = tone * 0.15;
        f.type = "lowpass";
        f.frequency.setValueAtTime(300, t);
        f.frequency.linearRampToValueAtTime(1100, t + 0.25);
        f.frequency.exponentialRampToValueAtTime(240, t + 1.3);
        g.gain.setValueAtTime(0.0004, t);
        g.gain.exponentialRampToValueAtTime(vol, t + 0.12);
        g.gain.setValueAtTime(vol, t + 0.7);
        g.gain.exponentialRampToValueAtTime(0.0004, t + 1.35);
        shake.connect(much).connect(o.frequency);
        o.connect(f).connect(g);
        g.connect(fx);
        g.connect(room);
        for (const x of [o, shake]) { x.start(t); x.stop(t + 1.4); }
        if (!i) air(0.24, 1.1, 520, 170, 0.35);
      }),
      cheer: () => (clip("clap", 0.7), window.Cheer?.wild() === false || clip("fireworks", 0.6, 0.2)),
    })[name]?.();
  }

  // ---------- the quiet sound of each place ----------
  const PLACE = { farm: "birds", jungle: "crickets", ocean: "waves", snow: "wind", magic: "crickets", feast: "birds", canyon: "wind" };
  const beds = {};
  function bed(name, vol) {
    if (!open()) return;
    const old = beds[name];
    if (old) return old.gain.gain.setTargetAtTime(vol, desk.ctx.currentTime, 0.6);
    if (!vol) return;
    const gain = desk.ctx.createGain();
    gain.gain.value = 0;
    gain.connect(desk.world);
    beds[name] = { gain };
    gain.gain.setTargetAtTime(vol, desk.ctx.currentTime, 0.8);
    buffer(`audio/learn/fx/${name}.mp3`).then((b) => {
      const node = desk.ctx.createBufferSource();
      node.buffer = b;
      node.loop = true;
      node.loopStart = 0.25; // The recording repeats its own first second at the end,
      node.loopEnd = 4.25; //   so these two points meet without a seam.
      node.connect(gain);
      node.start(0, 0.25);
    }, () => delete beds[name]);
  }
  let place = "", weatherBed = "";
  function ambience(world = place, weather = weatherBed) {
    place = world;
    weatherBed = weather;
    if (!desk) return;
    const want = settings.ambience ? { [PLACE[world] || ""]: world === "ocean" ? 1 : 0.6, ...(weather ? { [weather]: 1 } : {}) } : {};
    for (const name of new Set([...Object.keys(beds), ...Object.keys(want)])) if (name) bed(name, want[name] || 0);
  }
  addEventListener("pointerup", () => ambience());
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      hush();
      desk?.ctx.suspend();
    } else if (desk) desk.ctx.resume().catch(() => {});
  });
  const praise = () => window.LearnLines.yes[Math.floor(Math.random() * window.LearnLines.yes.length)];

  // A sentence he can tap word by word, that lights up while it is read to him.
  function sentence(host, text) {
    const spans = [];
    let reading = 0; // Only the latest reading may touch the lights.
    host.replaceChildren();
    for (const bit of text.split(/(\s+)/)) {
      if (!/[a-z]/i.test(bit)) {
        host.append(bit);
        continue;
      }
      const spoken = window.LearnRead.tokens(bit);
      const b = el("button", { class: "word", type: "button", onclick: () => {
        stop();
        const mine = ++reading;
        b.classList.add("lit");
        say(spoken.join(" ")).then(() => mine === reading && b.classList.remove("lit"));
        host.dispatchEvent(new Event("wordhelp"));
      } }, bit);
      spoken.forEach(() => spans.push(b));
      host.append(b);
    }
    let timer = 0;
    function stop() {
      cancelAnimationFrame(timer);
      spans.forEach((s) => s.classList.remove("lit"));
    }
    return {
      stop,
      async read() {
        stop();
        const mine = ++reading, times = clips.times[normal(text)];
        const done = say(text);
        const tick = () => {
          const at = speaking ? desk.ctx.currentTime - speaking.at : 0;
          let now = -1;
          if (times) for (let i = 0; i < times.length; i++) if (at >= times[i] - 0.04) now = i;
          spans.forEach((s) => s.classList.remove("lit"));
          spans[now]?.classList.add("lit");
          timer = requestAnimationFrame(tick);
        };
        if (times && settings.voice) tick();
        const end = await done;
        if (mine === reading) stop();
        return end;
      },
    };
  }

  // ---------- stars, shared with the rest of the app ----------
  function award(stars, fields = {}) {
    const total = Math.max(0, Number(get("kid-stars", 0)) || 0) + stars;
    put("kid-stars", total);
    const log = get("aury-activity", {}), d = new Date();
    const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const entry = log[day] && typeof log[day] === "object" ? log[day] : {};
    for (const [k, v] of Object.entries({ stars, ...fields })) entry[k] = (Number(entry[k]) || 0) + v;
    log[day] = entry;
    put("aury-activity", log);
    const chip = $("starCount");
    if (chip) {
      chip.textContent = total;
      if (stars) chip.parentElement.animate?.([{ transform: "scale(1)" }, { transform: "scale(1.3) rotate(-6deg)" }, { transform: "scale(1)" }], 450);
    }
  }
  // Shown how to do it, he needed help: that is no mistake, and not yet on his own.
  // How far he is comes from the one scale all games share (next/engine/grow.js), where the game stands on it. Only how many he did in a row is the game's own.
  const Grow = window.Grow;
  const SORT = { rhyme: "sound", start: "sound", beats: "sound", letter: "letters", road: "letters", catch: "letters" }, diary = window.LearnLogic.diary(window);
  function grade(skill, clean, max, helped) {
    clean &&= !helped;
    const kind = Grow?.kindOf(skill);
    diary(SORT[skill] || { numbers: "count", reading: "read", spelling: "spell" }[kind], helped ? 1 : clean ? 0 : 2);
    const before = level(skill, 99), run = levels[skill]?.run || 0;
    if (Grow?.has(skill)) {
      Grow.saw(skill, before, helped ? "helped" : clean ? "alone" : "missed");
      const now = level(skill, 99);
      levels[skill] = { level: now, run: now !== before ? 0 : clean ? Math.max(0, run) + 1 : Math.min(0, run) - 1 };
    } else levels[skill] = window.LearnLogic.adapt(levels[skill] || {}, clean, max);
    put("learn-levels", levels);
    const marks = get("learn-marks", {}), m = (marks[skill] ||= [0, 0]); // Tries, right first time, and shown how. For the report.
    m[0]++;
    if (clean) m[1]++;
    if (helped) m[2] = (m[2] || 0) + 1;
    put("learn-marks", marks);
    // The same, day by day for a month: what he has not had for longest comes back, and the grown-up page shows the week.
    const week = get("learn-week", {}), d = ((week[today()] ||= {})[skill] ||= [0, 0]);
    d[0]++;
    if (clean) d[1]++;
    if (helped) d[2] = (d[2] || 0) + 1;
    for (const k of Object.keys(week)) if (!(k > today() - 30)) delete week[k];
    put("learn-week", week);
    return levels[skill].level - before;
  }
  const standing = (skill) => (Grow?.has(skill) ? { level: level(skill, 99), run: levels[skill]?.run || 0 } : levels[skill]); // From memory, so it holds without storage too.
  const level = (skill, max) => Math.min(max, Grow?.has(skill) ? Grow.level(skill) : Math.max(1, levels[skill]?.level || 1));

  // ---------- top bar and grown-up settings ----------
  function shell({ page, skills = [], back, changed }) {
    // His own page: the sum on the progress page is asked again.
    addEventListener("pageshow", () => { try { sessionStorage.removeItem("learn-grownup"); } catch (_) {} });
    const tabs = [["spell", "Spell", "wand"], ["read", "Read", "book"], ["numbers", "Math", "bridge"]];
    const dialog = el("dialog", { class: "sheet", "aria-label": "For grown-ups" });
    const fill = () => {
      const toggle = (key, title, note) =>
        el("label", { class: "toggle" }, el("span", {}, el("strong", {}, title), el("small", {}, note)),
          el("input", { type: "checkbox", checked: settings[key], onchange: (e) => {
            settings[key] = e.target.checked;
            const now = get("learn-settings", {}); put("learn-settings", { ...now, ...settings, cheer: now.cheer }); // How much is celebrated is chosen on the grown-ups' page.
            if (key === "voice") hush();
            if (key === "ambience") ambience();
            document.body.classList.toggle("capitals", settings.capitals);
            changed?.();
          } }));
      dialog.replaceChildren(
        el("header", {}, el("h2", {}, "For grown-ups"), el("button", { class: "round", type: "button", "aria-label": "Close", onclick: () => dialog.close() }, "✕")),
        toggle("voice", "Voice", "Words and stories read aloud"),
        toggle("sound", "Sound effects", "Pops, splashes and thunder"),
        toggle("ambience", "Background sounds", "Birds, waves and wind behind the game"),
        toggle("capitals", "Capital letters", "Books use small letters, so that is the default"),
        ...(Grow ? [Grow.view()] : []).map((v) => { // One setting for everything: next/engine/grow.js. Math, reading or spelling alone: on the grown-ups' page.
          const button = (label, text, d, end) => el("button", { type: "button", "aria-label": label, disabled: end, onclick: () => { Grow.nudge(d); fill(); changed?.(); } }, text);
          return el("div", { class: "toggle" }, el("span", {}, el("strong", {}, "His level"), ...v.map((x) => el("small", {}, `${{ numbers: "Math", reading: "Reading", spelling: "Spelling" }[x.kind]}: ${x.like}`)), el("small", {}, "Moves by itself as he plays. A press changes every game")),
            el("span", { class: "steps", role: "group", "aria-label": "His level" }, button("Easier", "−", -1, v.every((x) => x.step <= 1)), button("Harder", "+", 1, v.every((x) => x.step >= x.of))));
        }),
        ...skills.filter(([key]) => !Grow?.has(key)).map(([key, title, max]) =>
          el("div", { class: "toggle" }, el("span", {}, el("strong", {}, title), el("small", {}, "Moves by itself as he plays")),
            el("span", { class: "steps", role: "group", "aria-label": `${title} level` },
              ...Array.from({ length: max }, (_, i) =>
                el("button", { type: "button", "aria-pressed": String(level(key, max) === i + 1), "aria-label": `Level ${i + 1}`, onclick: () => {
                  levels[key] = { level: i + 1, run: 0 };
                  put("learn-levels", levels);
                  fill();
                  changed?.();
                } }, i + 1))))),
        window.Offline?.panel() || "",
        el("p", {}, el("a", { href: "report.html" }, "Progress report"), " · ", el("a", { href: "words.html#trace" }, "Letter tracing"), " · ", el("a", { href: "audio/learn/credits.html" }, "Credits")),
      );
    };
    const bar = el("header", { class: "bar" },
      el("nav", { "aria-label": "Games" }, ...tabs.map(([key, title, art]) =>
        el("a", { href: `${key}.html`, class: "tab", ...(key === page ? { "aria-current": "page", onclick: (e) => { hush(); if (back?.()) e.preventDefault(); } } : {}) }, picture(art), el("span", {}, title)))),
      el("a", { class: "stars", href: "report.html", "aria-label": "Stars earned. Open the report" }, picture("star"), el("b", { id: "starCount" }, get("kid-stars", 0))),
      el("button", { class: "round", type: "button", "aria-label": "Settings for grown-ups", onclick: () => { fill(); dialog.showModal(); } }, "⚙︎"),
    );
    document.body.classList.toggle("capitals", settings.capitals);
    document.body.prepend(bar);
    // Four squares, the same picture as in the races: the menu, for choosing with the eyes.
    const all = el("button", { class: "to-menu", type: "button", "aria-label": "All games", onclick: () => { hush(); back?.(); } });
    all.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h6v6H4zM14 5h6v6h-6zM4 15h6v5H4zM14 15h6v5h-6z" /></svg>';
    document.body.append(all, dialog);
    return bar;
  }
  // Keep the world clear of the bar above and the tray below.
  function fit(stage, bar, trays) {
    window.Learn.stage = stage;
    const measure = () => {
      const open = trays.find((t) => !t.hidden); // Its height, not its place: it may still be sliding in.
      // On a phone held sideways the tray stands at the right and takes no height from the scene.
      const side = window.matchMedia?.("(orientation: landscape) and (max-height: 520px)").matches && open?.id !== "magic";
      stage.setInsets({ top: bar.offsetHeight, bottom: open && !side ? Math.max(0, open.offsetHeight - 18) : 0 });
    };
    const watch = new ResizeObserver(measure);
    trays.forEach((t) => watch.observe(t));
    addEventListener("resize", measure);
    return measure;
  }
  // ---------- today's adventure: the same friends in all three games ----------
  // One session a day. Words, letters and sums that are due today are mixed in, and then it is done.
  const STEPS = { spell: ["wand", "Spell them"], read: ["book", "Read about them"], words: ["pencil", "Trace your letters"], numbers: ["bridge", "Do their math"] };
  const legs = window.LearnLogic.legs, today = window.LearnLogic.today;
  const goTo = (leg) => `${leg}.html?trip${leg === "words" ? "#trace" : ""}`;
  const trip = {
    get() {
      const t = get("learn-trip", {}), { by } = window.LearnWords;
      const sound = Array.isArray(t.words) && t.words.length && t.words.every((w) => by[w]) && Array.isArray(t.pals) && t.pals.length && Array.isArray(t.missions) && t.missions.length && t.missions.every((m) => window.LearnRead.MISSIONS.some((x) => x.t === m)) && t.step >= 0 && t.step <= legs(t).length
        && Array.isArray(t.back) && t.back.every((w) => by[w]) && Array.isArray(t.letters) && t.letters.every((l) => /^[A-Z]$/.test(l));
      // Yesterday's is over, unless he is in the middle of it at midnight.
      return sound && (t.day === today() || (trip.asked && t.step > 0 && t.step < legs(t).length && t.day === today() - 1)) ? t : trip.fresh();
    },
    fresh() {
      const { by } = window.LearnWords, t = { step: 0, day: today(), ...window.LearnLogic.trip(window.LearnRead.MISSIONS, by, level("do", 4)) };
      Object.assign(t, window.LearnLogic.due(window.LearnLogic.met(get("learn-spell", {}), get("aury-words", {})), by, t.words, get("word-rocket-mastery", {}).letters, t.day));
      put("learn-trip", t);
      return t;
    },
    finish(page) {
      const t = trip.get(), at = legs(t).indexOf(page), first = t.step === at;
      if (first) put("learn-trip", { ...t, step: at + 1 });
      return first; // Playing it again earns no second prize.
    },
    asked: new URLSearchParams(location.search).has("trip"),
    // The way on from this page.
    link(page) {
      const all = legs(trip.get()), leg = all[all.indexOf(page) + 1];
      return el("a", { class: "big", href: goTo(leg) }, picture(STEPS[leg][0]), STEPS[leg][1]);
    },
    card() {
      const t = trip.get(), all = legs(t), leg = all[t.step];
      return el("a", { class: "trip", href: leg ? goTo(leg) : "spell.html?world" },
        el("span", { class: "cast" }, ...t.words.slice(0, 4).map((w) => picture(w))),
        el("span", { class: "about" }, el("strong", {}, !leg ? "All done today!" : t.step ? "Keep going!" : "Today's adventure"), el("small", {}, leg ? STEPS[leg][1] : "See your world")),
        el("span", { class: "steps3" }, ...all.map((l, i) => el("i", { class: i < t.step ? "done" : i === t.step ? "now" : "" }, picture(STEPS[l][0])))));
    },
  };

  // ---------- a true thing about a friend ----------
  function tell(word) {
    document.querySelector(".fact")?.remove();
    const text = window.LearnFacts?.[word];
    if (!text) return false;
    const p = el("p", {}), node = el("div", { class: "fact", role: "status" }, picture(word), p, el("button", { class: "round", type: "button", "aria-label": "Close", onclick: () => { hush(); node.remove(); } }, "✕"));
    document.body.append(node);
    const line = sentence(p, text);
    line.read().then((end) => setTimeout(() => node.remove(), end === "ended" ? 3500 : end === "canceled" ? 5000 : 9000));
    return true;
  }
  // First tap: its name and its voice. Second tap: its secret.
  let met = "", metAt = 0;
  function meet(it) {
    const again = met === it.w && performance.now() - metAt < 7000;
    [met, metAt] = again ? ["", 0] : [it.w, performance.now()];
    if (again && tell(it.w)) return void window.Learn.stage?.focus(it, 6); // The camera comes close for the secret.
    sfx("pop");
    say(it.w).then((end) => end !== "canceled" && cry(it.w));
  }
  function shout(text, small = "") {
    document.querySelectorAll(".shout").forEach((n) => n.remove());
    const node = el("div", { class: "shout", "aria-live": "polite" }, ...(Array.isArray(text) ? text.map((t, i) => el("span", { style: `--i:${i}` }, t)) : [el("span", { style: "--i:0" }, text)]), small ? el("small", {}, small) : null);
    document.body.append(node);
    setTimeout(() => node.remove(), 2300);
  }
  function shake(node) {
    node.animate?.([0, -9, 9, -6, 6, 0].map((x) => ({ transform: `translateX(${x}px)` })), 320);
  }
  // Coming back with the browser's back button can thaw an old page with old progress in it.
  addEventListener("pageshow", (e) => e.persisted && location.reload());
  window.Learn = { diary, desk: open, awake, hasty, guide, unguide, standing, $, el, get, put, picture, settings, sfx, cry, ambience, preload, say, saySeq, hush, praise, sentence, award, grade, level, shell, fit, shout, shake, trip, tell, meet };
})();
