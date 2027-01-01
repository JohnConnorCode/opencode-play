/* How far he is: one scale for numbers, one for reading, one for spelling. Every game goes by it, the earlier ones and the new ones, so what he shows in one game counts in all.
   STEPS says on which step each level of a game stands. A game asks level(game) before a puzzle and says saw(game, level, "alone" | "helped" | "missed") after it.
   - Nobody is asked how old he is. He begins at BEGIN; three independent answers in the same game earn the first step. From then on the steps are small, and larger again when it has been easy for a while.
   - A miss takes him back one step of practice. So he does about three of four alone: hard enough to grow, easy enough to go on.
   - What is far below or above his place says nothing about it.
   - Half of what one game shows goes to all games, half stays with that game (off): one that is harder for him gets easier without making the others dull.
   - A grown-up can put him on a step, and hold him there (put).
   Kept on this device under "learn-scale". No import and no export, because the earlier pages load it as it is: everything hangs on the global Grow. Tested in tests/grow.cjs. */
(function () {
  "use strict";
  const SCALE = {
    numbers: [["Counts to 5", "4 balls"], ["Counts to 10", "find the 8"], ["Numbers to 20", "13 is ten and 3"], ["Adds and takes away to 5", "3 + 2"], ["Tens and ones to 50", "34"], ["Adds to 10, numbers to 100", "6 + 3"], ["Takes away to 10, adds to 20", "9 − 4, 8 + 7"],
      ["Whole tens, ten more, counting in twos, fives and tens", "30 + 40"], ["Hundreds, big and small", "300, 43 + 5"], ["Big sums, groups, sharing", "43 + 25, 3 × 4"], ["Thousands", "2,314"]],
    reading: [["Hears sounds and rhymes", "cat, hat"], ["The first letter sounds", "s a t p i n"], ["Reads the first words", "sit, pan, tin"], ["Reads short words", "cat, dog, map"], ["More letters", "hen, sun, duck"], ["All letters, little words", "fox, web, van"], ["Two letters, one sound", "ship, frog, truck"], ["Reads a line", "a cat on a mat"], ["Reads a little story", "The van is in the mud."]],
    spelling: [["The first sound", "sun begins with s"], ["Three letters", "cat, dog, pig"], ["More letters", "hen, sun, bug"], ["Four sounds", "frog, truck"], ["Two letters, one sound", "ship, sheep, horse"], ["Long words", "rocket, elephant"]],
  };
  // The step of every level of every game, never going down. Roads of the races: one number for each race, as they stand in learn-run.js.
  const many = (...n) => n.flatMap((times, i) => Array(times).fill(i + 1));
  const STEPS = {
    numbers: {
      pop: [1, 1, 2, 2, 3, 5, 6, 6, 9], feed: [1, 1, 1, 2, 3, 5, 6], ride: [1, 4, 5, 6, 7, 8, 9, 10], snow: [1, 4, 6, 7, 7, 8, 9, 10], same: [1, 3, 5, 7, 7, 8], tower: [1, 1, 2, 3, 5, 8], blocks: [1, 2, 3, 5, 6],
      bridge: [1, 3, 5, 6, 8, 9, 10, 10, 11], jump: [1, 4, 6, 8, 8, 9, 9, 10, 10], share: [1, 4, 6, 9, 10, 10, 10, 11],
      "road:numbers": many(4, 6, 2, 2, 4, 6, 6, 6, 6, 7, 8), count: [1, 2, 2, 3, 4, 4, 5, 7, 9],
    },
    reading: { rhyme: [1, 1, 2, 3], start: [1, 1, 2, 3], beats: [1, 1, 2, 3], letter: [2, 3, 4, 5], match: [4, 5, 6, 7], hide: [4, 4, 5, 6], act: [7, 7, 8, 8], lines: [8, 8, 8], do: [8, 8, 9, 9], tell: [8, 8, 8, 9], "road:words": many(6, 1, 8, 8, 7, 5, 3, 1), read: [3, 4, 5, 6, 7, 8, 9], sound: [2, 3, 4, 5, 7], ear: [1, 3, 5, 7] },
    spelling: { road: [1, 1, 2], spell: [2, 4, 5, 6], catch: [2, 3, 4, 5], switch: [2, 3, 4], "road:spell": many(2, 5, 4, 1, 1), write: [1, 2, 3, 4, 5, 6] },
  };
  const KINDS = Object.keys(SCALE), BEGIN = { numbers: 1, reading: 1, spelling: 1 }, KEY = "learn-scale", SMALL = 0.25, EASY = 5, LOW = -5, HIGH = 3;
  // Levels of one step come one after the other within it: 2 and 2 are 2 and 2.5.
  const AT = Object.fromEntries(Object.values(STEPS).flatMap((games) => Object.entries(games).map(([g, l]) => [g, g.startsWith("road:") ? l : l.map((s, i) => s + (i - l.indexOf(s)) / l.filter((x) => x === s).length)])));
  const kindOf = (game) => KINDS.find((k) => STEPS[k][game]), top = (kind) => SCALE[kind].length, num = (x, or) => (Number.isFinite(x) ? x : or), clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  function clean(x) {
    const s = x && typeof x === "object" && x.v === 1 ? x : {}, of = (name, f) => Object.fromEntries(KINDS.map((k) => [k, f(num(s[name]?.[k], null), k)]));
    return { v: 1, proof: of("proof", (n) => clamp(n ?? 0, 0, 2)), practice: Object.fromEntries(KINDS.map(k => [k, typeof s.practice?.[k] === "string" ? s.practice[k] : ""])), at: of("at", (n, k) => clamp(n ?? BEGIN[k], 1, top(k) + 0.99)), leap: of("leap", (n) => clamp(n ?? 1, SMALL, 1)), run: of("run", (n) => n ?? 0), stay: of("stay", (n) => (n ? 1 : 0)), off: Object.fromEntries(Object.entries(s.off && typeof s.off === "object" ? s.off : {}).filter(([g, n]) => kindOf(g) && Number.isFinite(n)).map(([g, n]) => [g, clamp(n, LOW, HIGH)])) };
  }
  // Where he stands in this game, and the highest level of it that is not above that.
  const spot = (s, game) => clamp(s.at[kindOf(game)] + (s.off[game] || 0) + 1e-6, 1, top(kindOf(game)) + 0.99), place = (s, game) => Math.floor(spot(s, game));
  const level = (s, game) => { const at = spot(s, game); let l = 1; AT[game].forEach((x, i) => { if (x <= at) l = i + 1; }); return l; };

  // Moves him by d, in this game and, by half or while his place is still looked for wholly, in all of them.
  function move(s, game, d, most = Infinity) {
    const kind = kindOf(game), was = s.at[kind] + (s.off[game] || 0), to = clamp(was + d, 1, Math.min(top(kind) + 0.99, Math.max(was, most))), part = s.leap[kind] >= 0.5 ? 1 : 0.5, at = clamp(s.at[kind] + (to - was) * part, 1, top(kind) + 0.99);
    return { ...s, at: { ...s.at, [kind]: at }, off: { ...s.off, [game]: clamp(to - at, LOW, HIGH) } };
  }
  // It went well, or it did not: longer steps, or shorter ones.
  function pace(s, kind, well) {
    const run = well ? Math.max(0, s.run[kind]) + 1 : 0, easy = run >= EASY;
    return { ...s, run: { ...s.run, [kind]: easy ? 0 : run }, leap: { ...s.leap, [kind]: well ? (easy ? Math.min(1, s.leap[kind] * 2) : s.leap[kind]) : Math.max(SMALL, s.leap[kind] / 2) } };
  }
  function saw(s, game, l, how) {
    const kind = kindOf(game), steps = AT[game], mine = level(s, game), here = spot(s, game), last = l >= steps.length && steps[l - 1] < Math.floor(here); // The last level of a game that he has outgrown.
    if (s.stay[kind] || l < mine || last || (how === "missed" && (l > mine || steps[l - 1] >= here + 1))) return s;
    // At the first two steps require a full round. Above that, still require two independent answers.
    const needed = here < 3 ? 3 : 2;
    const n = how === "alone" ? (s.practice[kind] === game ? s.proof[kind] : 0) + 1 : 0;
    s = { ...s, practice: { ...s.practice, [kind]: game }, proof: { ...s.proof, [kind]: n % needed } };
    if (how === "alone") return n < needed ? s : pace(move(s, game, s.leap[kind], Math.max(here, steps[l - 1]) + 1), kind, true);
    return how !== "missed" ? s : pace(move(s, game, -s.leap[kind]), kind, false);
  }
  // A race has a finer list of its own (learn-run.js) and finds his place there; the scale goes along to the step of that race. well: all at the first try; badly: a third or less.
  function raced(s, road, step, well, badly) {
    const game = "road:" + road, kind = kindOf(game), now = s.at[kind] + (s.off[game] || 0);
    if (s.stay[kind]) return s;
    const next = move(s, game, clamp(now, step, step + 0.99) - now);
    return well || badly ? pace(next, kind, well) : next;
  }
  // A grown-up says: here. In a game that is harder for him than the others he starts again with them.
  function put(s, kind, step, stay = false) {
    const off = Object.fromEntries(Object.entries(s.off).filter(([g]) => kindOf(g) !== kind));
    return { ...s, proof: { ...s.proof, [kind]: 0 }, off, at: { ...s.at, [kind]: clamp(step, 1, top(kind) + 0.99) }, leap: { ...s.leap, [kind]: 0.5 }, run: { ...s.run, [kind]: 0 }, stay: { ...s.stay, [kind]: stay ? 1 : 0 } };
  }
  // How many steps of letters (learn-path.js) somebody knows who stands here: reading "cat, dog, map" takes the first two.
  const letters = (s) => clamp(Math.floor(s.at.reading) - 2, 1, 5);

  // ---------- on this device ----------
  let box = null;
  const store = () => { try { return box || globalThis.localStorage; } catch (_) { return null; } };
  const read = (key) => { try { return JSON.parse(store().getItem(key)); } catch (_) { return null; } };
  // Before there was one scale each game had a level of its own. He starts at the best he had shown, never below BEGIN.
  function first() {
    const s = clean(null), up = (kind, step) => { if (step > s.at[kind]) s.at[kind] = step; }, { spell: write, ...rest } = read("aury-keep")?.level || {}; // "spell" is a ladder there and a game here.
    for (const [g, v] of [...Object.entries({ ...rest, write }), ...Object.entries(read("learn-levels") || {})]) { const kind = kindOf(g), l = v?.level ?? v; if (kind && l > 1) up(kind, STEPS[kind][g][Math.min(l, STEPS[kind][g].length) - 1]); }
    for (const [road, i] of Object.entries(read("learn-run")?.at || {})) { const kind = kindOf("road:" + road); if (kind) up(kind, STEPS[kind]["road:" + road][i] || 1); }
    return s;
  }
  let kept = null; // Without storage it holds as long as the page.
  const load = () => { const x = read(KEY); return (kept = x?.v === 1 ? clean(x) : kept || first()); };
  const save = (s) => { kept = s; try { store().setItem(KEY, JSON.stringify(s)); } catch (_) {} return s; };
  globalThis.Grow = {
    SCALE, STEPS, BEGIN, KINDS, KEY, top, kindOf,
    rules: { clean, level, place, saw, raced, put, letters },
    has: (game) => !!kindOf(game),
    level: (game) => level(load(), game),
    place: (game) => place(load(), game),
    saw(game, l, how) { const s = load(), was = level(s, game), next = save(saw(s, game, l, how)); return level(next, game) - was; },
    raced: (...a) => void save(raced(load(), ...a)),
    put: (kind, step, stay) => void save(put(load(), kind, step, stay)),
    nudge: (d) => void save(KINDS.reduce((s, kind) => put(s, kind, Math.floor(s.at[kind] + 1e-6) + d, !!s.stay[kind]), load())), // The one setting: numbers, reading and spelling a step easier or harder at once.
    set: (game, l, stay) => void save(put(load(), kindOf(game), AT[game][clamp(Math.round(l), 1, AT[game].length) - 1], stay)), // By the level of one game.
    use(store) { box = store; kept = null; }, // Another place to keep it, for tests.
    letters: () => letters(load()),
    // For the grown-ups: where he stands on each scale, and what comes next.
    view() { const s = load(); return KINDS.map((kind) => { const step = Math.floor(s.at[kind] + 1e-6); return { kind, step, of: top(kind), name: SCALE[kind][step - 1][0], like: SCALE[kind][step - 1][1], next: SCALE[kind][step]?.[0] || "", stay: !!s.stay[kind], looking: s.leap[kind] >= 0.5 }; }); },
  };
})();

/* How much is celebrated: one setting for every game, next to his level on the grown-ups' page.
   10  everything, as it was first.
   7   what everybody has. Just as glad, with colour, movement and sound at every right answer, but only with what he has just done. Out goes what comes from nowhere: a visitor who runs across the screen, bursts
       anywhere, everything jumping at once; and what makes him dizzy: the picture that swings, shakes or flashes. Of what flies, two thirds.
   Cheer.wild() is true at 10 · Cheer.some(n) how many small things fly · Cheer.level() · Cheer.set(7 or 10). Kept with the other switches under "learn-settings". Tested in tests/cheer.cjs. */
globalThis.Cheer = (() => {
  const KEY = "learn-settings";
  let box;
  const store = () => box ?? globalThis.localStorage, all = () => { try { const s = JSON.parse(store().getItem(KEY)); return s && typeof s === "object" && !Array.isArray(s) ? s : {}; } catch (_) { return {}; } };
  const level = () => (all().cheer === 10 ? 10 : 7);
  return {
    level, wild: () => level() === 10, some: (n) => (level() === 10 ? n : Math.ceil((n * 2) / 3)),
    set(n) { try { store().setItem(KEY, JSON.stringify({ ...all(), cheer: n === 10 ? 10 : 7 })); } catch (_) {} return level(); },
    use(s) { box = s; }, // Another place to keep it, for tests.
  };
})();
