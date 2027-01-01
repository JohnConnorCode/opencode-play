/* Rules with no screen: which word next, which tiles, which bridge. Tested in tests/learn.cjs. */
(function (root) {
  "use strict";
  const randInt = (r, a, b) => a + Math.floor(r() * (b - a + 1));
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  function shuffle(items, r = Math.random) {
    const a = [...items];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
  const TENS = ", , twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
  function numberWord(n) {
    if (n < 20) return ONES[n];
    if (n === 100) return "one hundred";
    return TENS[Math.floor(n / 10)] + (n % 10 ? " " + ONES[n % 10] : "");
  }

  // The same for any number to 9,999, in the recordings that say it: ["three", "hundred", "forty two"].
  function said(n) {
    if (n <= 100) return [numberWord(n)];
    const t = Math.floor(n / 1000), h = Math.floor(n / 100) % 10, rest = n % 100;
    return [...(t ? [numberWord(t), "thousand"] : []), ...(h === 1 ? ["one hundred"] : h ? [ONES[h], "hundred"] : []), ...(rest ? [numberWord(rest)] : [])];
  }

  // Letters that work as one sound share a joined slot: sh-i-p, not s-h-i-p.
  const TEAMS = ["igh", "sh", "ch", "th", "ck", "ng", "wh", "ph", "qu", "ee", "oo", "ea", "ai", "ay", "oa", "ow", "ou", "oi", "ar", "or", "er", "ir", "ll", "ss", "gg", "dd", "bb", "zz", "rr", "nn", "tt", "ff", "pp"];
  function chunks(word) {
    const out = [];
    for (let i = 0; i < word.length; ) {
      const team = TEAMS.find((t) => word.startsWith(t, i));
      out.push(team || word[i]);
      i += (team || "x").length;
    }
    return out;
  }
  const LOOKALIKE = { a: "eo", b: "dp", c: "ks", d: "bp", e: "ai", f: "vt", g: "jq", h: "nu", i: "ey", j: "gy", k: "cx", l: "ir", m: "nw", n: "mu", o: "ua", p: "bq", q: "pg", r: "lw", s: "zc", t: "fd", u: "oa", v: "fw", w: "mv", x: "ks", y: "ie", z: "sx" };
  function tiles(word, level, r = Math.random) {
    const extra = new Set();
    const want = [0, 1, 2, 3, 4][level] ?? 4;
    const pool = shuffle([...new Set([...word].flatMap((c) => [...LOOKALIKE[c]]))], r).filter((c) => !word.includes(c));
    for (const c of [...pool, ...shuffle([..."etaoinshrdlu"], r)]) if (extra.size < want && !word.includes(c)) extra.add(c);
    let out;
    do out = shuffle([...word, ...extra], r);
    while (out.join("").startsWith(word)); // Never hand over the answer in order.
    return out;
  }
  // ---------- memory: a word comes back after 1, 2, 4, 8 days... and sooner when it was hard ----------
  const today = (now = new Date()) => Math.floor((now.getTime() - now.getTimezoneOffset() * 6e4) / 864e5);
  function remember(k, clean, day) {
    const gap = !clean ? 1 : !k?.gap ? 1 : k.due > day ? k.gap : Math.min(64, k.gap * 2); // Twice in one day is not twice as sure.
    return { n: (k?.n || 0) + 1, gap, due: Math.max(day + gap, (clean && k?.due) || 0), ...(clean ? {} : { hard: 1 }) };
  }
  const waiting = (known, by, day) => Object.keys(known).filter((w) => by[w] && known[w] && (known[w].due || 0) <= day)
    .sort((a, b) => (known[b].hard || 0) - (known[a].hard || 0) || (known[a].due || 0) - (known[b].due || 0));
  // Every word he has spelled: broken entries dropped, words from the older games counted once.
  function met(spell, older) {
    const known = Object.fromEntries(Object.entries(spell || {}).filter(([, k]) => k && typeof k === "object"));
    for (const w of Object.keys(older || {})) known[w.toLowerCase()] ||= { n: 1 };
    return known;
  }
  // The sounds he misses most, worst first: { sh: [right, wrong] }.
  const tricky = (sounds) => Object.entries(sounds).filter(([, s]) => Array.isArray(s)).filter(([, [ok, no]]) => no >= 2 && no / (ok + no) >= 0.25)
    .sort((a, b) => b[1][1] / (b[1][0] + b[1][1]) - a[1][1] / (a[1][0] + a[1][1])).map(([c]) => c);
  // New words near his level first, two at most that are due again, and a nudge toward sounds he is learning.
  function quest(list, known, level, size = 6, r = Math.random, day = today(), hard = []) {
    const score = (x) => {
      const k = known[x.w], help = chunks(x.w).some((c) => hard.includes(c)) ? -2 : 0;
      return Math.abs(x.tier - level) * 3 + (k ? 4 + (k.n || 1) : 0) + help + r() * 1.5;
    };
    const due = waiting(known, Object.fromEntries(list.map((x) => [x.w, x])), day).slice(0, 2);
    const rest = list.filter((x) => !due.includes(x.w)).map((x) => [score(x), x]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
    return [...list.filter((x) => due.includes(x.w)), ...rest].slice(0, size).sort((a, b) => a.w.length - b.w.length);
  }

  // ---------- switch: one new letter makes a new word ----------
  const swapAt = (a, b) => {
    if (a.length !== b.length) return -1;
    const off = [...a].map((c, i) => (c === b[i] ? -1 : i)).filter((i) => i >= 0);
    return off.length === 1 ? off[0] : -1;
  };
  // Runs of words, each one letter from the last. Easy levels stay with three letters.
  function chain(words, level, turns = 5, r = Math.random) {
    const pool = words.filter((w) => (level < 3 ? w.length === 3 : w.length > 3)), used = new Set(), runs = [];
    const next = (w) => pool.filter((x) => !used.has(x) && swapAt(w, x) >= 0);
    let left = turns;
    for (const first of shuffle(pool, r)) {
      if (!left) break;
      if (used.has(first) || !next(first).length) continue;
      const run = [first];
      used.add(first);
      for (let w = first; left && next(w).length; left--) {
        w = pick(r, next(w));
        used.add(w);
        run.push(w);
      }
      runs.push(run);
    }
    return runs;
  }
  function swapTiles(from, to, level, r = Math.random) {
    const right = to[swapAt(from, to)], near = shuffle([...LOOKALIKE[right], ..."bcdfghlmnprst"], r);
    const same = near.filter((c) => "aeiou".includes(c) === "aeiou".includes(right));
    const extra = [...new Set("aeiou".includes(right) ? shuffle([..."aeiou"], r) : same)].filter((c) => c !== right && !from.includes(c));
    return shuffle([right, ...extra.slice(0, level + 1)], r);
  }
  // Three clean answers move up; two hard ones move down.
  function adapt(s, clean, max) {
    const next = { level: s.level || 1, run: s.run || 0 };
    next.run = clean ? Math.max(0, next.run) + 1 : Math.min(0, next.run) - 1;
    if (next.run >= 3 && next.level < max) return { level: next.level + 1, run: 0 };
    if (next.run <= -2 && next.level > 1) return { level: next.level - 1, run: 0 };
    return next;
  }
  // Level 1 has two halves, told apart by the run of clean answers. First he is helped: the letters
  // stand in their slots, the name is called out, few toys wait. Then three clean answers alone, and he climbs.
  // One slip brings the help back. The level itself stays 1 for the report and the settings.
  const HELP = { spell: 6, do: 5, match: 5, bridge: 3, jump: 3, share: 3 };
  const helped = (skill, s) => (s?.level || 1) === 1 && (s?.run || 0) < HELP[skill];
  const top = (skill, s, max) => ((s?.level || 1) === 1 && (s?.run || 0) < HELP[skill] + 2 ? 1 : max); // How high the next clean answer may take him.

  // The first missions keep the toys he needs and those the sentence names, and one more if that leaves no choice.
  const bare = (name) => name.replace(/^(big|small) /, "");
  function few(m, r = Math.random) {
    const told = m.t.toLowerCase().match(/[a-z]+/g), need = m.s.filter((n) => m.go.includes(n) || told.includes(bare(n)));
    return new Set(need).size > 1 ? need : [...need, pick(r, m.s.filter((n) => !need.includes(n)))];
  }
  // Name match: toys that look alike never stand together. At level 1 every name starts with its own letter;
  // later many start the same, so the first letter is not enough.
  const SAME = [["house", "hut", "shop"], ["rat", "mouse"], ["ship", "boat", "canoe"], ["car", "van", "taxi", "police"], ["pine", "tree"], ["bug", "worm"], ["leopard", "tiger"], ["ram", "sheep", "goat"], ["hen", "rooster", "chick"], ["crocodile", "lizard"], ["prince", "princess", "crown"], ["nut", "coconut"], ["cup", "cocoa", "tea", "soup"], ["coin", "money"], ["boot", "shoe"], ["hat", "cap"], ["lemon", "mango"]];
  function owners(list, level, size, r = Math.random) {
    const pool = shuffle(list.filter((x) => x.tier === level && x.kind !== "sky"), r), lead = pool[0].w[0], words = [];
    if (level > 1) pool.sort((a, b) => (b.w[0] === lead) - (a.w[0] === lead));
    for (const { w } of pool) {
      if (words.length === size) break;
      if (level === 1 && words.some((x) => x[0] === w[0])) continue;
      if (!SAME.some((s) => s.includes(w) && s.some((x) => words.includes(x)))) words.push(w);
    }
    return words;
  }

  function distance(a, b) {
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i), prior;
    for (let i = 1; i <= a.length; i++) {
      const row = [i];
      for (let j = 1; j <= b.length; j++) {
        row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] !== b[j - 1]));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], prior[j - 2] + 1);
      }
      prior = prev;
      prev = row;
    }
    return prev[b.length];
  }
  function nearest(typed, words) {
    const limit = typed.length > 5 ? 2 : 1;
    let best = null, d = limit + 1;
    for (const w of words) {
      const k = distance(typed, w);
      if (k < d || (k === d && best && w[0] === typed[0] && best[0] !== typed[0])) [best, d] = [w, k];
    }
    return d <= limit && typed.length > 1 ? best : null;
  }

  // ---------- numbers ----------
  const BRIDGE_LEVELS = 9, JUMP_LEVELS = 9, SHARE_LEVELS = 8;
  // The very first puzzles count to three or five and can not go wrong: blocks dropped into the gap one by one,
  // a frog that jumps once for each tap, one for you and one for me.
  function steps(kind = "bridge", r = Math.random) {
    const hops = randInt(r, 1, 3);
    if (kind === "jump") return { step: 1, hops, back: false, start: 0, end: hops, pads: [0, 1, 2, 3].slice(0, hops + 1), ask: "land", steps: true };
    if (kind === "share") return { groups: 2, each: hops, total: hops * 2, kind: "deal", steps: true };
    const target = randInt(r, 2, 5), ones = Array(target).fill(1);
    return { kind: "make", target, given: 0, need: ones, rods: [...ones], steps: true };
  }
  // Past the first six: two big parts, then a missing part and whole hundreds, then thousands. Blocks to fit, two that do not.
  function bigBridge(level, r) {
    let need, given = 0;
    if (level === 7) {
      const a = randInt(r, 1, 6) * 10 + randInt(r, 1, 5), b = randInt(r, 1, 3) * 10 + randInt(r, 1, 4);
      need = [a, b];
    } else {
      const unit = level === 8 ? 100 : 1000, all = randInt(r, 3, level === 8 ? 10 : 9), part = randInt(r, 1, all - 1);
      need = [part * unit, (all - part) * unit];
      if (level === 8 && r() < 0.5) [given, need] = [need[0], [need[1]]];
    }
    const target = given + need.reduce((a, n) => a + n, 0), unit = level === 7 ? 10 : level === 8 ? 100 : 1000, rods = [...need];
    for (let i = 0; rods.length < need.length + 2 && i < 60; i++) {
      const n = level === 7 ? randInt(r, 11, 75) : randInt(r, 1, 9) * unit;
      if (!rods.includes(n) && n !== target) rods.push(n);
    }
    return { kind: given ? "missing" : "make", target, given, need, rods: shuffle(rods, r) };
  }
  function bridge(level, r = Math.random) {
    if (level > 6) return bigBridge(level, r);
    if (level === 5) {
      const size = randInt(r, 2, 6), count = randInt(r, 2, 6);
      const near = shuffle([count - 1, count + 1, count + 2, count - 2].filter((n) => n > 0), r).slice(0, 3);
      return { kind: "groups", target: size * count, size, answer: count, choices: [...near, count].sort((a, b) => a - b) };
    }
    const range = { 1: [3, 5], 2: [6, 10], 3: [6, 10], 4: [11, 20], 6: [21, 99] }[level];
    const target = randInt(r, ...range);
    let need, given = 0;
    if (level === 6) {
      const tens = Math.floor(target / 10) * 10, ones = target % 10;
      need = ones ? [tens, ones] : [tens - 10, 10];
      if (!need[0]) need = [5, 5];
    } else if (level === 4) need = [10, target - 10];
    else if (level === 3) {
      given = randInt(r, 1, target - 1);
      need = [target - given];
    } else {
      const a = randInt(r, 1, target - 1);
      need = [a, target - a];
    }
    const rods = [...need];
    const decoy = () => (level === 6 ? (r() < 0.5 ? randInt(r, 1, 9) * 10 : randInt(r, 1, 9)) : randInt(r, 1, Math.min(10, target)));
    for (let i = 0; rods.length < need.length + (level === 1 ? 1 : 3) && i < 60; i++) {
      const n = decoy();
      if (!rods.includes(n) && n !== target) rods.push(n);
    }
    return { kind: given ? "missing" : "make", target, given, need, rods: shuffle(rods, r) };
  }
  // 7: ten more or ten less. 8: several tens, on and back. 9: hundreds to 1,000.
  function jump(level, r = Math.random) {
    const step = level === 4 || level === 7 || level === 8 ? 10 : level === 9 ? 100 : level === 5 ? pick(r, [2, 5]) : 1;
    const hops = level === 7 ? 1 : randInt(r, level === 1 ? 1 : 2, level <= 2 ? 4 : 5);
    const back = level === 1 ? false : level === 5 ? false : r() < 0.5;
    const top = level === 1 ? 10 : level === 4 || level === 7 || level === 8 ? 100 : level === 9 ? 1000 : level === 5 ? 60 : 20;
    const span = step * hops;
    const start = level === 5 ? 0 : back ? randInt(r, span, top) : randInt(r, 0, top - span);
    const end = start + (back ? -span : span);
    // Nine pads fit a phone; at first six, so that they are large. Keep both ends of the jump on them.
    const many = level === 1 ? 6 : 9;
    const low = Math.min(start, end), offset = low % step;
    const most = Math.floor((top + (level === 5 ? 20 : 0) - offset) / step);
    const lead = randInt(r, 0, many - 1 - hops);
    const first = Math.max(0, Math.min((low - offset) / step - lead, Math.max(0, most - many + 1)));
    const pads = Array.from({ length: many }, (_, i) => offset + (first + i) * step);
    const p = { step, hops, back, start, end, pads, ask: level === 6 ? "hops" : "land" };
    if (p.ask === "hops") p.choices = [...new Set([hops, hops + 1, Math.max(1, hops - 1), hops + 2])].sort((a, b) => a - b);
    return p;
  }
  // 6 and 8 share whole tens and hundreds, 7 counts groups of tens. unit: what one piece is worth; each and total count pieces.
  function bigShare(level, r) {
    const unit = level === 8 ? 100 : 10, kind = level === 7 ? "total" : "each";
    const groups = randInt(r, 2, level === 7 ? 5 : 3), each = randInt(r, level === 7 ? 2 : 1, level === 7 ? 4 : 3), total = groups * each;
    const answer = (kind === "each" ? each : total) * unit, choices = [answer - unit, answer, answer + unit, answer + 2 * unit].filter((n) => n > 0).slice(0, 4);
    return { groups, each, total, unit, kind, answer, choices };
  }
  function share(level, r = Math.random) {
    if (level > 5) return bigShare(level, r);
    const groups = level === 1 ? 2 : level === 2 ? randInt(r, 2, 3) : randInt(r, 2, 5);
    const each = level === 1 ? randInt(r, 1, 4) : level === 2 ? randInt(r, 2, 4) : randInt(r, 2, level > 3 ? 6 : 4);
    const total = groups * each;
    const p = { groups, each, total, kind: level <= 3 ? "deal" : level === 4 ? "each" : "total" };
    if (p.kind !== "deal") {
      const right = p.kind === "each" ? each : total, by = p.kind === "each" ? 1 : groups;
      p.answer = right;
      p.choices = [...new Set([right, right + by, right - by, right + (p.kind === "each" ? 2 : 1)])].filter((n) => n > 0).sort((a, b) => a - b);
    }
    return p;
  }
  // ---------- sentences the toys can act out ----------
  const SHOW = {
    who: ["cat", "dog", "pig", "hen", "fox", "bear", "duck", "frog", "lion", "panda", "tiger", "robot", "monkey", "rabbit", "wizard", "dragon", "elephant", "dinosaur"],
    size: ["big", "small"],
    does: ["sleeps", "spins", "bounces"],
    eats: ["pie", "egg", "cake", "corn", "pizza", "apple", "carrot", "banana"],
    carries: ["hat", "box", "bone", "book", "drum", "fish", "clock", "trophy"],
    sky: ["rain", "snow", "dark"],
  };
  // Parts he chooses are { is, w }; the small words between them come by themselves.
  function scene(level, r = Math.random) {
    const from = (is) => ({ is, w: pick(r, SHOW[is]) });
    const thing = level > 2 ? pick(r, ["eats", "carries"]) : "";
    const parts = ["The", ...(level > 1 ? [from("size")] : []), from("who"), thing ? { is: "does", w: thing } : from("does")];
    if (thing) parts.push("the", { is: thing, w: pick(r, SHOW[thing]) });
    if (level > 3) parts.push("in", "the", from("sky"));
    return parts;
  }
  const others = (part, parts) => part.is === "does" ? (parts.some((p) => p.is === "eats" || p.is === "carries") ? ["eats", "carries"] : SHOW.does) : SHOW[part.is];
  // The words to choose from: every right one, and one wrong one of the same sort for each.
  const sceneTiles = (parts, r = Math.random) => shuffle(parts.filter((p) => p.is).flatMap((p) => [p.w, pick(r, others(p, parts).filter((w) => w !== p.w && !parts.some((q) => q.w === w)))]), r);

  // One adventure through all three games: spell these friends, read what they do, do their math.
  // At level 1 it is short: two missions, and two or three short words.
  function trip(missions, by, level, r = Math.random) {
    const most = level === 1 ? 2 : 3, room = level === 1 ? 3 : 5;
    const words = (m) => [...new Set(m.go.slice(1).map(bare))];
    const alive = (w) => ["walk", "hop", "fly", "swim", "person"].includes(by[w]?.kind);
    const fits = missions.filter((m) => words(m).every((w) => by[w] && by[w].kind !== "sky" && (level > 1 || w.length < 5)));
    const near = shuffle(fits, r).sort((a, b) => Math.abs(a.l - level) - Math.abs(b.l - level)).slice(0, 9);
    const picked = [], cast = new Set();
    const take = (m) => {
      if (!m || picked.includes(m) || picked.length === most) return;
      const all = new Set([...cast, ...words(m)]);
      if (all.size > room) return;
      picked.push(m);
      all.forEach((w) => cast.add(w));
    };
    shuffle(near.filter((m) => words(m).some(alive)), r).slice(0, 2).forEach(take);
    shuffle(near, r).forEach(take);
    shuffle(fits, r).forEach(take);
    const pals = [...cast].filter(alive);
    if (picked.length < most || cast.size < 2 || !pals.length) return trip(missions, by, level, r); // An unlucky draw: draw again.
    return { words: [...cast].sort((a, b) => a.length - b.length), missions: picked.map((m) => m.t), pals };
  }
  // What today's session adds to the adventure: words and hard letters that are due. About ten minutes in all.
  const due = (known, by, words, letters, day) => ({
    back: waiting(known, by, day).filter((w) => !words.includes(w)).slice(0, Math.max(0, Math.min(2, 6 - words.length))),
    letters: Object.keys(letters || {}).filter((l) => /^[A-Z]$/.test(l) && letters[l]?.hard && letters[l].due <= day).slice(0, 3),
  });
  // The pages of a session, in order. Tracing only when a hard letter is due.
  const legs = (t) => ["spell", "read", ...(t?.letters?.length ? ["words"] : []), "numbers"];
  // A small diary for the grown-ups' page (learn-diary): by day, what was done alone (0), with help (1) or missed (2), and real minutes:
  // the page is in front and he touched something within the last minute. One for each page: const diary = LearnLogic.diary(window); diary("read", 0).
  function diary(root) {
    const SKILLS = ["count", "read", "spell", "sound", "letters"];
    let touched = -Infinity, ticked = Date.now(), spent = 0, ticks = 0;
    function page(change) {
      try {
        const kept = JSON.parse(root.localStorage.getItem("learn-diary")) || {}, days = kept.v === 1 && kept.days ? kept.days : {}, now = today(), day = (days[now] ||= { ms: 0 });
        for (const s of SKILLS) day[s] ||= [0, 0, 0];
        change(day);
        for (const k of Object.keys(days)) if (!(k > now - 60)) delete days[k];
        root.localStorage.setItem("learn-diary", JSON.stringify({ v: 1, days }));
      } catch (_) {}
    }
    const tally = () => { const now = Date.now(); if (!root.document.hidden && now - touched < 60000) spent += Math.min(2000, now - ticked); ticked = now; };
    const write = () => { if (spent) page((day) => (day.ms += spent)); spent = 0; };
    for (const e of ["pointerdown", "keydown"]) root.addEventListener?.(e, () => (touched = Date.now()), { capture: true, passive: true });
    root.addEventListener?.("pagehide", () => (tally(), write()));
    if (typeof setInterval === "function" && root.document) setInterval(() => (tally(), ++ticks % 15 || write()), 1000).unref?.();
    return (skill, how) => SKILLS.includes(skill) && [0, 1, 2].includes(how) && page((day) => day[skill][how]++);
  }
  const api = { diary, said, helped, top, few, owners, met, due, legs, SHOW, scene, others, sceneTiles, today, remember, waiting, tricky, swapAt, chain, swapTiles, trip, shuffle, numberWord, chunks, tiles, quest, adapt, distance, nearest, steps, bridge, jump, share, BRIDGE_LEVELS, JUMP_LEVELS, SHARE_LEVELS };
  if (typeof module === "object") module.exports = api;
  else root.LearnLogic = api;
})(this);
