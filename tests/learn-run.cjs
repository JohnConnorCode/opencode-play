/* The runs: every question has one right answer that can be said and shown; runs open one after the other; points and levels add up. */
"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
global.window = globalThis;
require("../data/learn-voice-manifest.js");
const L = require("../learn-run.js"), Path = require("../learn-path.js"), K = require("../learn-know.js"), Ears = require("../sound-play.js"), V = globalThis.LearnVoice.clips, ROOT = path.join(__dirname, "..");
const art = new Set(fs.readdirSync(path.join(ROOT, "learn-art")).map((f) => f.replace(".webp", ""))), everything = { met: Path.STEPS.slice(1).flatMap((s) => s.letters) }, can = () => true;
const seeded = (n) => () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646, heard = (s) => s[0] === "@" || (s[0] === "!" ? fs.existsSync(path.join(ROOT, `audio/learn/fx/${s.slice(1)}.mp3`)) : V[s]) || fs.existsSync(path.join(ROOT, `audio/path/${s}.mp3`));
// A run with new letters is only there before he has met them.
const storeOf = (road, i) => (L.ROADS[road][i][3]?.meet ? { met: Path.STEPS.slice(1, L.ROADS[road][i][3].step - 1).flatMap((s) => s.letters) } : everything);
// Forty of each run, made once for all the tests.
const ALL = Object.keys(L.ROADS).flatMap((road) => L.ROADS[road].flatMap(([name], i) => Array.from({ length: 40 }, (_, n) => [L.make(road, i, { store: storeOf(road, i), can, r: seeded((n + 1) * 97 + i) }), road, name])));
const each = (f) => ALL.forEach((x) => f(...x));

test("every question has one right answer, and everything in it can be said and shown", () => {
  each((run, road, name) => {
    const at = `${road} ${name}`;
    assert.ok(run.length >= L.STOPS || L.ROADS[road].find(([k]) => k === name)[3].stops === 3, at);
    for (const q of run) {
      assert.ok(q.board.show === "load" ? q.faces.length === 1 : q.faces.length === 2 || q.faces.length === 3, at);
      assert.equal(new Set(q.faces.map((f) => JSON.stringify(f))).size, q.faces.length, `${at}: two walls are the same`);
      assert.ok(q.faces[q.right], at);
      for (const s of [...q.say, ...(q.then || []), ...q.yes]) assert.ok(heard(s), `${at}: nobody can say "${s}"`);
      for (const w of [q.board.plain ? "" : q.board.word, ...q.faces.flatMap((f) => f.pair || f.picture)].filter(Boolean)) assert.ok(art.has(w) || L.THINGS.includes(w), `${at}: no picture of ${w}`);
    }
  });
});

test("numbers: the right wall holds the answer", () => {
  each((run, road, name) => {
    if (road !== "numbers") return;
    for (const { board: b, faces, right, n, yes } of run) {
      const sum = { target: b.n, group: b.n, blocks: b.n, plus: b.a + b.b, minus: b.a - b.b, groups: b.k * b.n, share: b.n / b.k, frame: 10 - b.n, ear: b.n, path: b.n, bigger: n, load: b.n }[b.show];
      assert.equal(sum, n, name);
      assert.equal(faces[right].group ?? Number(faces[right].text), n, name);
      assert.deepEqual(yes, L.name(n));
      assert.ok(n >= 1 && n <= 10000 && Number.isInteger(n));
      if (b.show === "ear" || b.show === "target") assert.deepEqual(run.find((q) => q.board === b).say, ["find", ...L.name(n)]);
      if (b.show === "bigger") assert.equal(Math[b.small ? "min" : "max"](...faces.map((f) => f.group ?? +f.text)), n);
      if (b.show === "path") {
        const step = b.list.filter((x) => x !== null), d = b.hole > 1 ? b.list[1] - b.list[0] : b.list[3] - b.list[2];
        b.list.forEach((x, i) => assert.equal(x ?? n, b.list[0] === null ? x ?? n : b.list[0] + i * d));
        for (const f of faces) assert.ok(!step.includes(+f.text), "a number of the row on a wall");
      }
    }
  });
  assert.deepEqual([0, 7, 40, 47, 100, 152, 352, 600, 1000, 1107, 2345, 10000].map((n) => L.name(n).join(" ")), ["zero", "seven", "forty", "forty seven", "one hundred", "one hundred fifty two", "three hundred fifty two", "six hundred", "one thousand", "one thousand one hundred seven", "two thousand three hundred forty five", "ten thousand"]);
});

test("a number to build: the pieces are there, never more than twelve touches, and every number on the way has a voice", () => {
  const sizes = {};
  each((run, road, name) => {
    for (const { board: b, n, faces, say } of run) {
      if (b.show !== "load") continue;
      assert.deepEqual([faces[0].text, say], [String(n), ["make", ...L.name(n)]]);
      let left = n, taps = 0;
      for (const w of [...b.worths].sort((x, y) => y - x)) for (; left >= w; left -= w, taps++) for (const s of L.name(n - left + w)) assert.ok(heard(s), s);
      assert.equal(left, 0);
      assert.ok(taps > 1 && taps <= 12, `${name}: ${n}`);
      if (name.startsWith("load")) (sizes[name] ||= []).push(n);
    }
  });
  const most = L.ROADS.numbers.map(([k]) => k).filter((k) => k.startsWith("load") && !["load5", "load10"].includes(k)).map((k) => Math.max(...sizes[k]));
  assert.deepEqual(most.map((n) => String(n).length), [2, 2, 2, 3, 3, 4], "from race to race the numbers grow");
});

test("the right wall is not always in the same place", () => {
  const where = {};
  each((run, road, name) => run.forEach((q) => ((where[`${road} ${name} ${q.faces.length}`] ||= Array(q.faces.length).fill(0))[q.right]++)));
  for (const [k, list] of Object.entries(where)) { const n = list.reduce((a, b) => a + b); if (n > 60) for (const x of list) assert.ok(x / n > 0.12, `${k}: ${list}`); }
});

test("no question comes twice at once, and hardly ever twice in a run", () => {
  each((run, road, name) => {
    const ids = run.filter((q) => !(q.board.at > 0 && q.board.parts?.length > 1 && q.board.word && q.say.length === 0)).map((q) => q.id || q.key || JSON.stringify([q.n, q.board.show, q.board.a, q.board.list]));
    ids.forEach((x, i) => i && assert.notEqual(x, ids[i - 1], `${road} ${name}: ${x} twice`));
    if (!["look"].includes(name) && !/1$/.test(name)) assert.ok(new Set(ids).size >= ids.length - 2, `${road} ${name}: ${ids}`);
  });
});

test("the scale of all games takes his place along, and a race takes the scale along", () => {
  const kept = {}; globalThis.localStorage = { getItem: (k) => kept[k] ?? null, setItem: (k, v) => (kept[k] = v) }; require("../next/engine/grow.js"); const G = globalThis.Grow, name = (s, road) => L.ROADS[road][L.place(road, s)][0];
  try {
    let s = L.along(L.clean({})); assert.deepEqual(["numbers", "words", "spell"].map((r) => name(s, r)), ["look", "rhyme1", "first1"], "where he begins");
    G.put("numbers", 8); s = L.along(s); assert.equal(name(s, "numbers"), "skip", "another game took him on"); assert.equal(name(s, "words"), "rhyme1");
    const i = s.at.numbers + 2; s = { ...s, at: { ...s.at, numbers: i } }; assert.equal(L.along(s).at.numbers, i, "on the same step he stays at his race");
    const out = L.finish(s, L.key("numbers", i), 6, 60, 1, false, {}, () => false).store; L.tell("numbers", i, 6, out); assert.equal(L.along(out).at.numbers, out.at.numbers); assert.equal(G.place("road:numbers"), L.stepAt("numbers", out.at.numbers)); assert.ok(G.view()[0].step >= 8);
    const bad = L.finish(out, L.key("numbers", out.at.numbers), 1, 10, 1, false, {}, () => false).store; L.tell("numbers", out.at.numbers, 1, bad); assert.ok(bad.at.numbers < out.at.numbers); assert.equal(L.along(bad).at.numbers, bad.at.numbers);
    kept["learn-scale"] = "null"; const old = L.along(L.clean({ runs: { "numbers:hundreds": [1, 6, 5] } })); assert.equal(name(old, "numbers"), "loadhundreds", "what he drove before there was one scale counts");
  } finally { delete globalThis.Grow; delete globalThis.localStorage; }
});
test("letters: only what he has met; a question asked by a sound alone only when a person has recorded it", () => {
  const start = { met: [] }, none = () => false, one = { met: ["m", "d", "g", "o"] };
  for (const [store, ok, allowed] of [[start, none, "satpin"], [one, (l) => l !== "g", "satpinmdog"]]) for (const road of ["words", "spell"]) L.ROADS[road].forEach(([name, , , needs], i) => {
    const has = L.needs(road, i, store, ok);
    if (!has) return;
    for (let n = 1; n < 40; n++) for (const q of L.make(road, i, { store, can: ok, r: seeded(n) })) {
      if (!needs) continue;
      if (needs.sound) assert.ok(ok(q.yes[0].slice(1)), `${name}: nobody has recorded ${q.yes[0]}`);
      for (const f of q.faces) for (const c of f.text || "") assert.ok(allowed.includes(c) || has.fresh?.includes(c), `${name}: ${f.text}`); // fresh: what this very run brings him.
      if (q.board.show === "word") for (const c of q.board.word) assert.ok(allowed.includes(c), `${name}: ${q.board.word}`);
    }
  });
  const at = (road, name) => L.ROADS[road].findIndex(([k]) => k === name);
  for (const [road, name] of [["words", "read2"], ["words", "little2"], ["words", "line2"], ["spell", "spell2"]]) assert.equal(L.needs(road, at(road, name), start, none), null, `${name} before he met its letters`);
  for (const [road, name] of [["words", "read1"], ["words", "little1"], ["spell", "little1"], ["spell", "spell1"]]) assert.ok(L.needs(road, at(road, name), start, none), `${name} is there from the start`);
  const six = { met: ["m", "d", "g", "c", "k", "o"] };
  for (const name of ["read2", "line2", "little2"]) assert.ok(L.needs("words", at("words", name), six, none), name + " waits for recorded sounds");
  assert.equal(L.needs("words", at("words", "letters2"), six, none), null, "asked by a sound that nobody has recorded");
  // The words of a step can be read at that step, not before.
  L.NOUNS.forEach((list, i) => list.forEach((w) => assert.equal(Path.stepOf(w), i + 1, w)));
  L.LITTLE.forEach((list, i) => list.forEach((w) => assert.equal(Path.stepOf(w), i + 1, w)));
});

test("spelling: the walls of a word bring its letters in order", () => {
  for (const name of ["little1", "spell1", "spell2", "little3"]) {
    const i = L.ROADS.spell.findIndex(([k]) => k === name);
    for (let n = 1; n < 60; n++) {
      let word = "", words = 0;
      for (const q of L.make("spell", i, { store: everything, can, r: seeded(n) })) {
        if (!q.board.at) { word = ""; assert.deepEqual(q.say, [q.board.word]); }
        word += q.faces[q.right].text;
        assert.equal(q.last, word === q.board.word);
        if (q.last) { words++; assert.equal(q.yes.at(-1), word); }
      }
      assert.equal(words, 3);
    }
  }
});

test("he starts by counting up to three, and never gets stuck", () => {
  let s = L.clean(null);
  const N = (name) => L.ROADS.numbers.findIndex(([k]) => k === name), drive = (i, right, day = 10) => (s = L.finish(s, L.key("numbers", i), right, right * 10, day).store);
  assert.equal(L.onward("numbers", s), N("look"));
  const qs = L.make("numbers", 0);
  assert.deepEqual(qs.map(q => q.board.show), ["target","target","target","group","group","group"]);
  for (const half of [qs.slice(0,3), qs.slice(3)]) assert.deepEqual(half.map(q => q.n).sort(), [1,2,3]);
  for (let i=0; i<10; i++) for (const q of L.make("numbers", i)) assert.ok(q.faces.length >= 2 && !q.board.worths);
  drive(0, 6); assert.equal(L.onward("numbers", s), 1);
  drive(1, 6); assert.equal(L.onward("numbers", s), 2);
  assert.ok(N("teens") > N("count10"));
  drive(N("teens"), 5);
  assert.equal(L.onward("numbers", s), N("teens") + 1, "five of six: the next one");
  // Three or four of six: the same once more, and after three times the next one opens anyway.
  for (let i = 0; i < 3; i++) { assert.equal(L.onward("numbers", s), N("teens") + 1); drive(N("teens") + 1, 3); }
  assert.equal(L.onward("numbers", s), N("teens") + 2);
  // Runs with letters he has not met are passed over, not in the way, and there is always one for him.
  let w = L.clean(null);
  for (let i = 0; i < 40; i++) { const at = L.onward("words", w, {}, () => false); assert.ok(L.needs("words", at, {}, () => false)); w = L.finish(w, L.key("words", at), 6, 60, i, false, {}, () => false).store; }
  assert.ok(!w.runs["words:read2"] && !w.runs["words:letters1"] && Object.keys(w.runs).length >= 8, "and none that asks by a sound nobody has recorded");
});

test("the app finds how far he is from how he drives, up and down, and goes on growing with him", () => {
  // Each child can do every race up to one, most of the three after it, and beyond that only by luck.
  for (const can of [0, 3, 8, 14, 25, 40, 56]) {
    const founds = [], half = (l) => l.sort((a, b) => a - b)[Math.floor(l.length / 2)];
    for (let seed = 1; seed < 60; seed++) {
    const r = seeded(seed * 97);
    let s = L.clean(null);
    const way = [];
    for (let day = 0; day < 40; day++) {
      const i = L.onward("numbers", s), sure = i <= can ? 0.97 : i <= can + 3 ? 0.6 : 0.34, right = Array.from({ length: 6 }, () => +(r() < sure)).reduce((a, b) => a + b, 0);
      s = L.finish(s, L.key("numbers", i), right, right * 10, day).store;
      way.push(i);
    }
    const found = way.findIndex((i) => Math.abs(i - can) <= 6);
    founds.push(found < 0 ? 99 : found);
    assert.ok(half(way.slice(20).map((i) => Math.abs(i - can))) <= 5, `can ${can}, and stays near it: ${way}`);
    }
    assert.ok(half(founds) <= 15 && Math.max(...founds) <= 28, `can ${can}: ${founds}`);
  }
  // All right again and again: faster and faster. Then it is too much: back, not to the start.
  let s = L.clean(null);
  const way = [6, 6, 6, 1, 6, 5].map((right, day) => { const i = L.onward("numbers", s); s = L.finish(s, L.key("numbers", i), right, 0, day).store; return i; });
  assert.deepEqual(way, [0, 1, 2, 3, 1, 2]);
  // An easy one in between, picked from the list, does not throw him back, and a hard one that went wrong neither.
  const at = L.place("numbers", s);
  for (const [i, right] of [[2, 6], [at + 9, 1]]) assert.equal(L.place("numbers", L.finish(s, L.key("numbers", i), right, 0, 9).store), at);
  // The roads take turns, numbers every second time.
  s = L.clean(null);
  const roads = Array.from({ length: 8 }, (_, day) => { const [road, i] = L.follows(s, {}, () => false); s = L.finish(s, L.key(road, i), 5, 0, day).store; return road; });
  assert.deepEqual(roads, ["numbers", "words", "numbers", "spell", "numbers", "words", "numbers", "spell"]);
});

test("new letters: two in a run, one run a day, and only what a person recorded; ff comes with f", () => {
  const at = (name) => L.ROADS.words.findIndex(([k]) => k === name), i = at("meet3");
  let store = { met: Path.STEPS[1].letters.slice(0, -1) };
  assert.equal(L.needs("words", i, store, can), null, "first all letters of the step before");
  store = { met: Path.STEPS[1].letters, newest: "dock", metDay: 99, today: 100 };
  assert.equal(L.needs("words", i, store, (l) => !"eurhbfl".includes(l)), null, "nobody has said them yet");
  assert.deepEqual(L.needs("words", i, store, (l) => l !== "e").fresh, ["u", "b"], "one that is missing is passed over, and u comes without r and h, that look like it");
  assert.equal(L.needs("words", i, { ...store, metDay: 100 }, can), null, "one new thing a day");
  const met = Path.met(store), qs = L.make("words", i, { store, can, r: seeded(7) });
  assert.deepEqual(qs.map((q) => q.meets), ["e", "e", "r", "r", "e", "r"]);
  assert.deepEqual(qs.map((q) => q.board.show), ["letter", "ear", "letter", "ear", "ear", "ear"], "seen and heard once, then only heard");
  for (const q of qs) for (const f of q.faces) assert.ok([...met, "e", "r"].includes(f.text), f.text);
  assert.ok(qs.slice(3).every((q) => q.faces.some((f) => f.text === (q.meets === "e" ? "r" : "e"))), "at the end he tells them apart");
  // Day after day, from the first new one to the last.
  const all = [];
  store = { met: [], newest: "dock" };
  for (let day = 100; day < 130; day++) {
    const k = ["meet2", "meet3", "meet4", "meet5"].map(at).find((n) => L.needs("words", n, { ...store, today: day }, can));
    if (k === undefined) break;
    const { fresh, letters } = L.needs("words", k, { ...store, today: day }, can), had = Path.met(store);
    assert.ok(fresh.length && fresh.every((l) => !had.includes(l)));
    assert.ok(letters.length === 2 && letters.every((l) => fresh.includes(l) || had.includes(l)) && Path.heard(letters[0]) !== Path.heard(letters[1]) && !Ears.alike(...letters), `${letters}`);
    for (const q of L.make("words", k, { store: { ...store, today: day }, can, r: seeded(day) })) assert.ok(!q.meets || fresh.includes(q.meets), "an old one is not new");
    all.push(...fresh);
    store = { ...store, met: L.learned(store, fresh), metDay: day };
    assert.equal(new Set(store.met).size, store.met.length);
    assert.equal(store.newest, "dock", "the rest stays as it was");
  }
  assert.deepEqual([...all].sort(), Path.LETTERS.filter((l) => !Path.STEPS[0].letters.includes(l) && !(l.length === 2 && l[0] === l[1])).sort());
  assert.deepEqual([...Path.met(store)].sort(), [...new Set(Path.LETTERS)].sort());
  assert.ok(L.needs("words", at("read5"), store, can) && L.needs("spell", L.ROADS.spell.length - 1, store, can), "and then he can read ship and frog");
});

test("a run with new letters waits for him on the road, and holds nothing up", () => {
  const at = (name) => L.ROADS.words.findIndex(([k]) => k === name), store = { met: L.learned({ met: Path.STEPS[1].letters }, ["e", "u"]), metDay: 5, today: 6 };
  // However fast he goes, new letters are never leapt over.
  let s = L.clean({ at: { words: at("meet3") - 2 }, leap: { words: 8 } });
  s = L.finish(s, L.key("words", at("meet3") - 2), 6, 60, 1, false, store, can).store;
  assert.equal(L.onward("words", s, store, can), at("meet3"));
  s = L.finish(s, L.key("words", at("meet3")), 6, 60, 6, false, store, can).store;
  assert.equal(L.map("words", s, store, can)[at("meet3")].done, false, "there are more letters to come");
  assert.notEqual(L.onward("words", s, { ...store, metDay: 6 }, can), at("meet3"), "but not today");
});

test("what he drove before there were places counts; a grown-up can say where he goes on", () => {
  const open = (s) => L.map("numbers", s).filter((m) => m.open).map((m) => m.i), old = L.clean({ points: 700, runs: Object.fromEntries(L.ROADS.numbers.slice(0, 15).map(([k]) => ["numbers:" + k, [1, 5, 3]])) });
  assert.equal(L.onward("numbers", old), 15, "behind the last one that went well");
  assert.equal(open(old).length, 16);
  assert.equal(L.onward("numbers", L.clean({ runs: { "numbers:look": [1, 6, 3] } })), 1, "the next count after the small groups");
  const s = L.clean({ ...old, ahead: { numbers: 20, nothing: 3, words: "x" }, at: { numbers: 7 }, leap: { numbers: 1, words: null } });
  assert.deepEqual([s.ahead, s.at, s.leap], [{ numbers: 20 }, { numbers: 7 }, { numbers: 1 }]);
  assert.equal(open(s).length, 21);
  assert.equal(L.onward("numbers", s), 7);
});

test("lines: he has to read both things in them", () => {
  for (const name of ["line2", "line3", "line5"]) {
    const i = L.ROADS.words.findIndex(([k]) => k === name), step = +name.at(-1);
    for (let n = 1; n < 40; n++) for (const q of L.make("words", i, { store: everything, can, r: seeded(n * 51) })) {
      const [a, b] = q.faces[q.right].pair, bad = q.faces.filter((_, k) => k !== q.right).map((f) => f.pair);
      assert.deepEqual(q.board.words.filter((_, k) => k % 3 === 1 || k === 4), [a, b]);
      assert.ok(bad.some((p) => p[0] === a && p[1] !== b) && bad.some((p) => p[0] !== a && p[1] === b));
      assert.ok([a, b].some((w) => Path.stepOf(w) === step), `${a} ${b}`);
    }
  }
});

test("a world: from every day to rare, new things among known ones, never two that could both be right", () => {
  const Worlds = require("../data/learn-worlds.js"), Know = require("../learn-know.js"), words = Worlds.flatMap((w) => w.words), letters = { met: Path.STEPS.slice(1).flatMap((s) => s.letters) };
  assert.equal(new Set(words).size, words.length, "each thing lives in one world");
  assert.ok(Worlds.alike.flat().every((w) => words.includes(w)));
  for (const [w, store] of Worlds.flatMap((w) => [[w, {}], [w, letters]])) {
    let all = {}, day = 9, n = 0;
    const first = L.world(w, all, store, () => true, day);
    assert.deepEqual(first.map((q) => q.key), w.words.slice(0, 6), "all six are new the first time");
    for (; w.words.some((x) => !L.found(all, x)); n++) {
      assert.ok(n < 14, `${w.key} never ends`);
      const qs = L.world(w, all, store, () => true, day), stops = qs.filter((q) => q.last !== false), tally = {}, fresh = stops.filter((q) => !L.found(all, q.key)).length;
      assert.equal(stops.length, 6);
      if (n > 1) assert.ok(fresh <= 4, `${fresh} new ones at once`);
      for (const q of qs) {
        assert.ok(w.words.includes(q.key), q.key);
        if (q.board.show === "ear" && q.say[0] === "find") assert.ok(!Worlds.alike.some((g) => q.faces.filter((f) => g.includes(f.picture)).length > 1), JSON.stringify(q.faces));
        if ("rs".includes(q.know[0][0])) assert.ok(L.found(all, q.key) && Path.sounds(q.key).every((l) => Path.met(store).includes(l)), `${q.key}: he reads only what he knows, with his letters`);
        tally[q.know[0]] = [1, 1, L.key("world", w.key)];
      }
      if (n) assert.equal(L.found(all, qs[0].key), true, "it begins with one that he knows");
      all = Know.add(all, tally, day++);
    }
    // What he found here comes back in the race of the day.
    assert.ok(L.today(all, store, () => true, day + 1).every((q) => words.includes(q.key)));
  }
});
test("today's race: what he missed and what is due comes back, each after something he can do", () => {
  const race = (more = {}) => K.add({}, { "l:m": [0, 1, "words:letters2"], "n:take5": [2, 6, "numbers:take5"], "s:dog": [0, 1, "spell:spell2"], "s:cat": [0, 1, "spell:spell2"], "h:spider": [0, 1, "words:riddle1"],
    "r:cat": [1, 1, "words:read2"], "h:cow": [1, 1, "words:noise1"], "n:to100": [6, 6, "numbers:to100"], "r:in": [1, 1, "words:little1"], "r:sat": [0, 1, ""], ...more }, 99);
  for (let n = 1; n < 30; n++) {
    const run = L.today(race(), everything, can, 100, seeded(n * 71)), things = [...new Set(run.map((q) => q.know[0]))], missed = things.filter((id) => ["l:m", "n:take5", "s:dog", "s:cat", "h:spider"].includes(id));
    assert.equal(things.length, 6);
    assert.ok(missed.length === 3 && !missed.includes(things[0]) && !missed.some((x, i) => i && things.indexOf(x) - things.indexOf(missed[i - 1]) < 2), String(things));
    assert.ok(things.filter((id) => id[0] === "s").length <= 1, "one word to spell");
    for (const q of run) {
      assert.ok(["numbers", "words", "spell"].includes(q.road) && q.faces[q.right]);
      const w = q.know[0].slice(2);
      if (q.know[0][0] !== "n") assert.ok(q.key === w || q.board.word === w, `${q.know[0]} asks for ${q.key}`);
      for (const s of [...q.say, ...(q.then || []), ...q.yes]) assert.ok(heard(s), s);
    }
  }
  assert.equal(L.today(race(), everything, can, 99), null, "not on the same day");
  assert.equal(L.today({}, everything, can, 100), null);
  assert.equal(L.today(K.add({}, { "l:m": [0, 1, "words:letters2"], "r:cat": [0, 1, "words:read2"], "r:sat": [0, 1, ""] }, 99), everything, can, 100), null, "too little waits");
  const few = L.today(race(), {}, () => false, 100, seeded(3)).map((q) => q.know[0]);
  assert.ok(!few.some((id) => ["l:m", "r:cat", "s:dog", "s:cat"].includes(id)), `letters he has not met: ${few}`);
  const s = L.finish(L.finish(L.clean(null), L.key("mix"), 6, 60, 5).store, L.key("mix"), 6, 60, 5);
  assert.deepEqual([s.points, s.store.at.numbers], [90, undefined], "every one of them pays, and his places stay");
});

test("what a race tells about what he knows: letters he saw first do not count, a line counts for both its words", () => {
  const ids = (road, name, store = everything) => new Set(L.make(road, L.ROADS[road].findIndex(([k]) => k === name), { store, can, r: seeded(5) }).flatMap((q) => q.know || []));
  assert.ok([...ids("words", "line2")].every((x) => /^r:/.test(x)) && ids("words", "line2").size > 3);
  assert.deepEqual([...ids("words", "same1")], []);
  assert.deepEqual([...ids("words", "meet2", {})].sort(), ["l:d", "l:m"]);
  assert.ok(ids("numbers", "take5").has("n:take5") && [...ids("numbers", "take5")].every((x) => /^n:/.test(x)));
  const meet = L.make("words", L.ROADS.words.findIndex(([k]) => k === "meet2"), { store: {}, can, r: seeded(5) });
  assert.deepEqual(meet.map((q) => q.know.length), [0, 1, 0, 1, 1, 1]);
});

test("points: full prize once a day, a good run brings the first new toy", () => {
  const k = L.key("numbers", 0), one = L.finish(L.clean(null), k, 6, 60, 5);
  assert.deepEqual([one.points, one.up, one.stars], [90, 1, 3]);
  assert.deepEqual(L.toys(L.level(one.store.points)), ["max", "dragon"]);
  const two = L.finish(one.store, k, 6, 60, 5);
  assert.equal(two.points, 10, "a second time the same day");
  assert.equal(L.finish(two.store, k, 4, 48, 6).points, 58);
  assert.equal(L.stars(L.finish(two.store, k, 1, 30, 7).store, k), 3, "his best stays");
  assert.deepEqual([0, 59, 60, 179, 180, 600, 2700].map(L.level), [1, 1, 2, 2, 3, 5, 10]);
  assert.deepEqual([0, 30, 60, 120].map(L.part), [0, 0.5, 0, 0.5]);
});

test("what was stored may be old or broken", () => {
  for (const bad of [null, 7, "x", [], { points: -4, runs: [1], paint: [] }, { points: "9", runs: { a: 1, "numbers:look": [1, 2] } }]) {
    const s = L.clean(bad);
    assert.deepEqual([s.points, s.toy, s.runs], [0, "max", {}]);
    assert.ok(L.map("numbers", s)[0].open);
  }
});
