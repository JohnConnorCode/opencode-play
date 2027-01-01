/* The reading path: which sounds and words come when, and when he may move on. Why it is so: docs/reading-path.md.
   Nothing here draws or speaks. Tested in tests/learn-path.cjs. */
(function (root) {
  "use strict";
  // Sounds by step; two letters that make one sound stand together. A word is only offered when he has met every sound in it.
  // The words, by theme: data/reading-words.js.
  const STEPS = [
    { letters: ["s", "a", "t", "p", "i", "n"] },
    { letters: ["m", "d", "g", "o", "c", "k", "ck"] },
    { letters: ["e", "u", "r", "h", "b", "f", "l", "ff", "ll", "ss", "gg"] },
    { letters: ["j", "v", "w", "x", "y", "z", "zz"] },
    { letters: ["sh", "ch", "th"], long: true }, // From here on also four and five sounds: s-p-i-n.
  ];
  // The sounds of a word, as he puts them together: s-o-ck.
  const PAIRS = STEPS.flatMap((s) => s.letters).filter((l) => l.length > 1);
  function sounds(word) {
    const out = [];
    for (let i = 0; i < word.length; i += out[out.length - 1].length) out.push(PAIRS.includes(word.slice(i, i + 2)) ? word.slice(i, i + 2) : word[i]);
    return out;
  }
  // c, k and ck are one sound, and so are f and ff: one recording for each sound.
  const heard = (l) => ({ c: "k", ck: "k" })[l] || (l.length > 1 && l[0] === l[1] ? l[0] : l);
  // The first step at which he can read it: 1 to 5, or 0 for never. Only words of one beat: "robot" does not sound the way its letters do.
  function stepOf(word) {
    const parts = sounds(word), met = new Set();
    if (parts.filter((p) => VOWELS.includes(p)).length !== 1) return 0;
    return STEPS.findIndex((s) => { s.letters.forEach((l) => met.add(l)); return parts.every((p) => met.has(p)) && (s.long || parts.length <= 3); }) + 1;
  }
  const LETTERS = STEPS.flatMap((s) => s.letters);
  const VOWELS = "aeiou", LONG = ["a", "e", "i", "o", "u", "s", "f", "l", "r", "m", "n", "v", "z", "sh", "th"]; // Sounds that can be held, so that one runs into the next.
  const STAND_IN = ["s", "a", "t", "p", "i", "n", "nap", "sip", "tin", "tip", "pit", "pin",
    "Pip sat in a pan.", "Pip sat in a tin.", "Pip sat at a tap.", "An ant sat in a pan.", "An ant sat in a tin.", "An ant sat at a tap.", "A pin sat in a pan.", "A pin sat in a tin.",
    "Sit Pip in a pan.", "Sit Pip in a tin.", "Sit Pip at a tap.", "Sit an ant in a pan.", "Sit an ant in a tin.", "Sit an ant at a tap.", "Tip a pin in a pan.", "Tip a pin in a tin."]; // Not yet recorded by a person. Empty before a release.
  // The same for the second step. Nothing of it is offered to him before its real recording is there, so a release need not wait for these.
  const LATER = ["m", "d", "g", "o", "k", "mat", "dig", "nod", "kick", "pick", "pack", "cog", "gap", "kit", "sack", "dock", "mop", "pot", "dam",
    "Tock can nap on a mat.", "Tim can nap on a mat.", "Dot can nap on a mat.", "Tock got a cap.", "Tim got a cap.", "Dot got a cap.", "Tock sat in a pit.", "Tim sat in a pit.", "Dot sat in a pit.",
    "e", "u", "r", "h", "b", "f", "l", "j", "v", "w", "x", "y", "z", "sh", "ch", "th"]; // The last ones open the races with new letters (learn-run.js).
  const ENOUGH = 0.85, DAYS = 3;

  const shuffle = (list, r) => { const l = [...list]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  // What a word is told apart from: the words most like it, so that the first letter alone is not enough.
  const like = (a, b, x = sounds(a), y = sounds(b)) => x.filter((c, i) => c === y[i]).length;
  const choices = (word, words, r = Math.random) => shuffle([word, ...words.filter((w) => w !== word).sort((a, b) => like(b, word) - like(a, word)).slice(0, 2)], r);
  // The letters to spell it with: its own, one other vowel and one other consonant he has met. They never lie in the right order.
  function tiles(word, letters, r = Math.random) {
    const own = sounds(word), same = own.map(heard), spare = shuffle(letters.filter((l) => l.length === 1 && !same.includes(heard(l))), r), vowel = (c) => VOWELS.includes(c); // Never another letter for a sound of its own.
    const extra = [spare.find(vowel), spare.find((c) => !vowel(c))].filter(Boolean);
    let list;
    do list = shuffle([...own, ...extra], r); while (list.filter((c) => own.includes(c)).join("") === word);
    return list;
  }
  // What was missed last time comes first, but never opens the lesson: that begins with a word that starts with a held sound.
  function order(words, last = {}, r = Math.random) {
    const l = shuffle(words, r).sort((a, b) => (last[a] === 0 ? 0 : 1) - (last[b] === 0 ? 0 : 1)), first = l.findIndex((w) => LONG.includes(w[0]) && last[w] !== 0);
    return first > 0 ? [l[first], ...l.filter((_, i) => i !== first)] : l;
  }
  // One entry for each day: [words read alone at the first try, words]. Twice in one day counts together.
  function record(days, day, right, of) {
    const old = (Array.isArray(days) ? days : []).filter((d) => Array.isArray(d) && d.length === 3 && d.every(Number.isInteger)), same = old.find((d) => d[0] === day);
    return [...old.filter((d) => d !== same), [day, (same?.[1] || 0) + right, (same?.[2] || 0) + of]].slice(-30);
  }
  function ready(days) {
    const last = (Array.isArray(days) ? days : []).slice(-DAYS), sum = (k) => last.reduce((n, d) => n + d[k], 0);
    return last.length === DAYS && sum(1) / Math.max(1, sum(2)) >= ENOUGH;
  }
  // ---------- new letters ----------
  // store: what lesson.js keeps. met: letters he met after the first step; metDay, newest: the day of the last new one and the word it came with.
  const met = (store) => [...new Set([...STEPS.slice(0, root.Grow?.letters() || 1).flatMap((s) => s.letters), ...(Array.isArray(store.met) ? store.met : [])])], news = (word, letters) => [...new Set(sounds(word))].filter((l) => !letters.includes(l));
  // The word that brings something new today, or none. One a day; the last one he must have read alone; and a new step begins
  // after three good days in one of the reading games. can(name): there is a real recording of it.
  function fresh(words, store, day, can) {
    const letters = met(store), at = steps(store), since = store.metDay <= day ? store.metDay : 0, days = (k) => (Array.isArray(store[k]) ? store[k] : []).filter((d) => Array.isArray(d) && d[0] > since); // A clock that was once ahead stops nothing.
    if (at === STEPS.length || day <= since || (store.newest && can(store.newest) && store.last?.[store.newest] !== 1)) return null;
    if (!STEPS[at].letters.some((l) => letters.includes(l)) && !["days", "drive", "gift"].some((k) => ready(days(k)))) return null;
    const may = words.filter((w) => stepOf(w) <= at + 1 && can(w) && news(w, letters).length && news(w, letters).every((l) => can(heard(l))));
    return may.sort((a, b) => news(a, letters).length - news(b, letters).length)[0] || null;
  }
  // The words of one lesson, at most five: what he missed (or met and never got to read), the new one as the second, and of the rest as many young words as old ones.
  function plan(words, store, day, can, { last = store.last || {}, meet = true, r = Math.random } = {}) {
    const letters = met(store), known = words.filter((w) => !news(w, letters).length && (stepOf(w) === 1 || can(w))), add = meet ? fresh(words, store, day, can) : null, top = Math.max(1, ...known.map(stepOf));
    const left = meet && known.find((w) => w === store.newest && !(w in last)), missed = known.filter((w) => last[w] === 0), rest = shuffle(known.filter((w) => last[w] !== 0 && w !== left), r), young = rest.filter((w) => stepOf(w) === top), old = rest.filter((w) => stepOf(w) < top), mixed = [];
    for (let i = 0; i < rest.length; i++) mixed.push(...young.slice(i, i + 1), ...old.slice(i, i + 1));
    const list = order([...[left].filter(Boolean), ...shuffle(missed, r).slice(0, 3), ...mixed].slice(0, add ? 4 : 5), last, r);
    if (add) list.splice(1, 0, add);
    return { known, add, list };
  }
  // Things he can read, by step: each letter says its own sound. (In "ski", "gem", "car" and "ball" one does not.) The races and letter catch take their words from here.
  const NOUNS = [
    "ant pan pin tin tap", "mat map cap mop pot sock cat dog pig", "rat ram duck hen bug egg bell log hut sun bat nut bus bag bed pen hat elf cup lock", "fox web van box",
    "chick plant milk nest sloth skunk frog fish shrimp crab ship shell mask truck shop tent drum lamp gift clock brick dress bath sled",
  ].map((s) => s.split(" "));
  // The words he can spell by ear: he has met their letters, and a person has recorded each sound. CATCH: the toys of the first two steps, for the day's plan (learn-flow.js).
  const CATCH = ["ant", "pan", "cat", "dog", "pig", "map", "cap"];
  const able = (words, store, own) => words.filter((w) => stepOf(w) && !news(w, met(store || {})).length && sounds(w).every((l) => own.includes(heard(l))));
  // The letters whose sound a person recorded and that are built into the app.
  const recorded = () => [...new Set(LETTERS.map(heard))].filter((l) => !STAND_IN.includes(l) && !LATER.includes(l));
  // The single letters he has met whose sound can be heard: recorded on this device (own: their names) or built in.
  const voiced = (store, own) => { const l = [...(Array.isArray(own) ? own : []), ...recorded()]; return met(store || {}).filter((x) => x.length === 1 && l.includes(heard(x))); };
  // What a person records, what opens the most first: [every sound, in the order he meets them; the words; the lines]. The storyteller of the other games says some of the words already.
  const sitting = ({ ready, BOOK, NEXT, TODO }) => [[...new Set(LETTERS.map(heard))], [...ready].sort((a, b) => stepOf(a) - stepOf(b)), [...BOOK, ...TODO, ...NEXT]].map((p) => p.filter((n) => STAND_IN.includes(n) || LATER.includes(n)));
  // The next lines of the book: once the first ones go well, with letters he has met, recorded by a person, and at most two he never saw.
  function lines(list, store, can, r = Math.random) {
    const seen = (l) => l in (store.lines || {}), words = (l) => l.toLowerCase().replace(".", "").split(" ");
    if (!ready(store.book) && !list.some(seen)) return [];
    const may = list.filter((l) => can(l) && words(l).every((w) => !news(w, met(store)).length && sounds(w).every((s) => can(heard(s)))));
    return [...may.filter(seen), ...shuffle(may.filter((l) => !seen(l)), r).slice(0, 2)];
  }
  // The steps whose letters he has all met: 1 at the start.
  const steps = (store) => { const l = met(store), at = STEPS.findIndex((s) => s.letters.some((x) => !l.includes(x))); return at < 0 ? STEPS.length : at; };
  const api = { met, steps, able, NOUNS, CATCH, lines, sitting, recorded, voiced, news, fresh, plan, LATER, LETTERS, STEPS, sounds, heard, stepOf, VOWELS, LONG, STAND_IN, ENOUGH, DAYS, choices, tiles, order, record, ready };

  // ---------- for a child alone: a voice and a hand where a page had none ----------
  if (root.document) {
    const doc = root.document, rest = (ms) => new Promise((done) => setTimeout(done, ms));
    let ctx = null, node = null, turn = 0, list = null, hand = null, move = 0;
    const away = () => { move++; hand?.remove(); hand = null; };
    const wake = () => { const A = root.AudioContext || root.webkitAudioContext; if (A) (ctx ||= new A()).resume().catch(() => {}); };
    for (const e of ["pointerdown", "keydown"]) root.addEventListener(e, () => { wake(); away(); hush(); }, { capture: true, passive: true });
    const on = () => { try { return JSON.parse(root.localStorage.getItem("learn-settings"))?.voice !== false; } catch (_) { return true; } };
    const hush = () => { turn++; try { node?.stop(); } catch (_) {} node = null; };
    // Recorded words, one after the other, on a page that has no voice of its own. Silent until he has touched it.
    async function tell(words) {
      hush();
      const mine = turn;
      if (!on() || doc.hidden) return "failed";
      wake();
      if (ctx && ctx.state !== "running") await Promise.race([ctx.resume().catch(() => {}), rest(300)]);
      if (mine !== turn || ctx?.state !== "running") return "failed";
      if (!root.LearnVoice) await (list ||= new Promise((done) => doc.head.append(Object.assign(doc.createElement("script"), { src: "data/learn-voice-manifest.js", onload: done, onerror: done }))));
      for (const w of words) {
        const id = root.LearnVoice?.clips[w];
        if (!id) continue;
        const sound = await fetch(`audio/learn/voice/${id}.mp3`).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)).catch(() => null);
        if (mine !== turn) return "canceled";
        if (!sound) continue;
        await new Promise((done) => { node = Object.assign(ctx.createBufferSource(), { buffer: sound, onended: done }); node.connect(ctx.destination); node.start(); });
        if (mine !== turn) return "canceled";
      }
      return "ended";
    }
    // A hand that taps one thing after another and never stands in his way. targets: nodes, { x, y }, or what gives one.
    // A soft yellow ring round a thing, as big as the thing, and it stays with it: for naming or visiting. The hand is only for what is right to touch.
    function ring(target, into) {
      const n = doc.createElement("i"), put = () => {
        let t = typeof target === "function" ? target() : target, w = 96, h = 96;
        if (t?.getBoundingClientRect) { const r = t.getBoundingClientRect(); if (!r.width) return false; [w, h, t] = [Math.max(76, r.width + 12), Math.max(76, r.height + 12), { x: r.left + r.width / 2, y: r.top + r.height / 2 }]; }
        if (!t) return false;
        Object.assign(n.style, { left: `${t.x - w / 2}px`, top: `${t.y - h / 2}px`, width: `${w}px`, height: `${h}px`, borderRadius: `${Math.min(w, h) / 2.4}px` });
        return true;
      };
      n.className = "ring";
      n.style.cssText = "position:fixed;box-sizing:border-box;border:7px solid #ffd21f;box-shadow:0 0 16px 4px #ffd21fb0,inset 0 0 12px #ffd21f90;pointer-events:none;opacity:1;translate:none";
      if (!put()) return null;
      into.append(n);
      n.animate?.([{ scale: 1, opacity: 1 }, { scale: 1.1, opacity: 0.55 }], { duration: 650, iterations: Infinity, direction: "alternate" });
      const id = root.setInterval?.(() => (n.isConnected ? put() : root.clearInterval(id)), 100);
      return n;
    }
    // One thing: the hand. Several: a ring round each. trace: the hand goes along a way, place by place.
    async function point(targets, trace) {
      away();
      if (targets.length > 1 && !trace) {
        const mine = move, sheet = (hand = doc.createElement("div"));
        sheet.className = "pointing";
        sheet.setAttribute("aria-hidden", "true");
        sheet.style.cssText = "position:fixed;inset:0;z-index:6;pointer-events:none";
        doc.body.append(sheet);
        for (const t of targets) {
          ring(t, sheet);
          await rest(450);
          if (mine !== move) return false;
        }
        await rest(1600);
        if (mine !== move) return false;
        away();
        return true;
      }
      const mine = move, n = (hand = doc.createElement("div"));
      n.className = "pointing";
      n.setAttribute("aria-hidden", "true");
      n.style.cssText = "position:fixed;left:0;top:0;z-index:6;pointer-events:none;margin:-4px 0 0 -28px;transition:translate .6s ease;translate:50vw 100vh;filter:drop-shadow(0 6px 5px #0006)";
      n.innerHTML = '<svg viewBox="0 0 60 84" width="68" height="95" style="display:block"><path d="M19 8a8 8 0 0 1 16 0v26l12 3c6 2 9 6 8 12l-3 18c-1 8-6 13-14 13H26c-6 0-10-3-13-8L4 55c-3-6 4-11 9-6l6 6z" fill="#fff" stroke="#17324d" stroke-width="5" stroke-linejoin="round"/></svg>';
      doc.body.append(n);
      n.getBoundingClientRect();
      for (let t of targets) {
        if (typeof t === "function") t = t();
        if (t?.getBoundingClientRect) { const r = t.getBoundingClientRect(), [a, b] = t.classList?.contains("hero") ? [0.82, 0.3] : [0.5, 0.5]; t = r.width ? { x: r.left + r.width * a, y: r.top + r.height * b } : null; } // On the big first card it stands beside the picture and the name.
        if (!t) continue;
        n.style.translate = `${t.x}px ${t.y}px`;
        await rest(700);
        if (mine !== move) return false;
        n.firstChild.animate?.([{ transform: "none" }, { transform: "scale(.78)" }, { transform: "none" }], 380);
        await rest(500);
        if (mine !== move) return false;
      }
      away();
      return true;
    }
    // While here() holds: after `first` he hears what to do and the hand shows where; again when he does nothing, and later now and then. Any touch starts the wait anew.
    function invite(here, targets, speak, first = 700, wait = 9000, trace = false, busy) {
      let n = 0, id = 0;
      const stop = () => { clearTimeout(id); root.removeEventListener("pointerdown", touched, true); };
      const later = (ms) => { clearTimeout(id); id = setTimeout(go, ms); };
      const go = () => {
        if (!here()) return stop();
        if (doc.hidden || busy?.() || doc.querySelector("dialog[open], .door, .guide")) return later(2000);
        speak?.();
        point(targets(), trace);
        later(++n < 3 ? wait : 30000);
      };
      const touched = () => { n = 0; later(wait); };
      root.addEventListener("pointerdown", touched, true);
      later(first);
      return stop;
    }
    // A touched picture says its name, and only then does what it does.
    let leaving = false;
    function named(say, word, then) {
      if (leaving) return;
      leaving = true;
      Promise.race([say(word), rest(900)]).then(() => { leaving = false; then(); });
    }
    Object.assign(api, { tell, hush, point, ring, away, invite, named });
  }
  if (typeof module === "object") module.exports = api;
  else root.LearnPath = api;
})(this);
