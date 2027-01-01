/* The rules of the reading path. Run: node --test tests/learn-path.cjs */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const P = require("../learn-path.js"), { THEMES, all, built, ready, upTo } = require("../data/reading-words.js"), root = path.resolve(__dirname, "..");

const { BOOK, NEXT, TODO, parts, who, where, pictures, pages } = require("../data/reading-words.js");
test("what the lesson offers has its recording, and each letter has one or is marked as missing", () => {
  assert.ok(built.length > 1);
  const missing = [...P.STAND_IN, ...P.LATER], letters = P.LETTERS.map(P.heard);
  for (const n of [...letters, ...ready]) assert.ok(fs.existsSync(path.join(root, "audio/path", n + ".mp3")) || (letters.includes(n) && missing.includes(n)), n);
  for (const n of missing) assert.ok(letters.includes(n) || ready.includes(n) || BOOK.includes(n) || TODO.includes(n) || NEXT.includes(n), n);
  assert.ok(P.STAND_IN.every((n) => n.endsWith(".") || n.length === 1 || P.stepOf(n) === 1) && P.LATER.every((n) => letters.includes(n) || NEXT.includes(n) || P.stepOf(n) === 2), "only the first step holds up a release");
  for (const l of [...BOOK, ...NEXT, ...TODO]) assert.ok(fs.existsSync(path.join(root, "audio/path", l.toLowerCase().replace(/[^a-z]+/g, "-").replace(/-$/, "") + ".mp3")), l);
});
test("each word of a built theme has its pose", () => {
  global.window = undefined;
  const S = require("../lesson-robot.js"), poses = { pup: S.POSES, robots: S.robot.POSES, go: require("../lesson-truck.js").truck.POSES, home: require("../lesson-gift.js").gift.POSES, dinos: require("../lesson-dino.js").dino.POSES, diggers: require("../lesson-digger.js").digger.POSES, animals: require("../lesson-barn.js").barn.POSES };
  for (const t of built) for (const w of upTo(t.key, t.ready)) assert.ok(poses[t.key][w], `${t.key}: ${w}`);
});
test("the games with letters ask only for what he has met and can hear; what is built in counts like what this device has", () => {
  const later = [...P.LATER], first = [...P.STAND_IN];
  try {
    P.STAND_IN.splice(0, 99, ..."satpin");
    P.LATER.splice(0, 99, "m", "k", "e");
    assert.deepEqual(P.voiced({}, []), [], "nothing is recorded");
    assert.deepEqual(P.voiced({}, ["s", "a", "e"]), ["s", "a"], "he has not met the e");
    assert.deepEqual(P.voiced({ met: ["c", "m", "ck"] }, ["k"]), ["c"], "the c sounds like the k");
    P.STAND_IN.length = 0;
    assert.deepEqual(P.voiced(null, null), [..."satpin"], "built in");
  } finally { P.LATER.splice(0, 99, ...later); P.STAND_IN.splice(0, 99, ...first); }
});
test("every word of every theme stands at the first step where he has met all its sounds", () => {
  for (const t of THEMES) {
    assert.equal(t.words.length, P.STEPS.length, t.key);
    t.words.forEach((l, i) => l.forEach((w) => assert.equal(P.stepOf(w), i + 1, `${t.key}: ${w}`)));
    assert.equal(new Set(t.words.flat()).size, t.words.flat().length, t.key + " says no word twice");
    assert.ok(t.words[0].length > 1 || t.words[1].length > 2, t.key + " opens with enough to choose from");
  }
  assert.ok(all.length >= 150);
  assert.equal(P.stepOf("robot"), 0, "a name of a theme is said and shown, not asked");
});
test("a word falls into its sounds, and one sound has one recording", () => {
  assert.deepEqual([P.sounds("sock"), P.sounds("ship"), P.sounds("spin")], [["s", "o", "ck"], ["sh", "i", "p"], ["s", "p", "i", "n"]]);
  assert.deepEqual(["c", "ck", "k", "ll", "sh"].map(P.heard), ["k", "k", "k", "l", "sh"]);
});
test("the first letter alone is never enough: one other word begins or ends the same", () => {
  for (const t of built) for (const w of upTo(t.key, t.ready)) for (let i = 0; i < 50; i++) {
    const l = P.choices(w, [...upTo(t.key, t.ready), ...(t.also || [])]);
    assert.ok(t.key !== "pup" || w !== "sit" || !["tap", "cap"].some((x) => l.includes(x)), "Pip sits at his drum and with his cap too, so that picture would be right as well");
    assert.equal(new Set(l).size, 3);
    assert.ok(l.includes(w));
    assert.ok(l.some((x) => x !== w && P.sounds(x).some((c, k) => c === P.sounds(w)[k])), l.join());
  }
});
test("a lesson opens with a sound that can be held, and what he missed comes early", () => {
  for (const t of built) for (let words = upTo(t.key, t.ready), missed = words.find((w) => !P.LONG.includes(w[0])), i = 0; i < 100; i++) {
    const l = P.order(words, { [missed]: 0, sit: 1 });
    assert.deepEqual([...l].sort(), [...words].sort());
    assert.ok(P.LONG.includes(l[0][0]));
    assert.equal(l[1], missed);
  }
});
// Plays three weeks: each day one lesson; what comes back from right() is whether he read it alone.
function weeks(key, right, can = () => true, store = {}, days = 40) {
  const words = upTo(key, 2), seen = [];
  for (let day = 100; day < 100 + days; day++) {
    const { list, add, known } = P.plan(words, store, day, can);
    seen.push({ day, list, add });
    assert.equal(new Set(list).size, list.length);
    assert.ok(list.length <= 5 && list.length >= 4, list.join());
    for (const w of list) if (w !== add) assert.ok(!P.news(w, P.met(store)).length && known.includes(w), "a word with a letter he has not met: " + w);
    if (add) { assert.equal(list[1], add); store.met = [...(store.met || []), ...P.news(add, P.met(store))]; store.metDay = day; store.newest = add; }
    let n = 0;
    for (const w of list) { const ok = right(w, day); n += ok; (store.last ||= {})[w] = +ok; }
    store.days = P.record(store.days, day, n, list.length);
    if (add) assert.equal(P.plan(words, store, day, can).add, null, "one new letter a day is enough");
  }
  return { seen, store };
}
test("new letters come one by one, after three good days, and only when the last one sits", () => {
  for (const key of ["pup", "robots", "go", "home", "diggers"]) {
    const { seen, store } = weeks(key, () => true), fresh = seen.filter((s) => s.add);
    assert.equal(fresh[0].day, 103, "three days of the first six sounds");
    assert.deepEqual(upTo(key, 2).filter((w) => P.news(w, P.met(store)).length), [], key + ": in the end every word is open");
    assert.ok(fresh.length >= 3);
    for (const w of upTo(key, 2)) assert.ok(seen.slice(-14).some((s) => s.list.includes(w)), `${key}: ${w} still comes back`);
  }
  // Missed at Pip, it also holds back the other games; met and never read, it comes next time; a day from a wrong clock and broken days stop nothing.
  const yes = () => true, held = { met: ["m"], metDay: 100, newest: "mat", last: { mat: 0 }, days: [[90, 4, 4], [91, 4, 4], [92, 4, 4]] };
  for (const key of ["pup", "robots", "go", "home"]) assert.equal(P.plan(upTo(key, 2), held, 101, yes).add, null, key);
  assert.ok(P.plan(upTo("robots", 2), { ...held, last: { mat: 1 } }, 101, yes).add);
  assert.ok(P.plan(upTo("robots", 2), held, 101, (n) => n !== "mat").add, "a lost recording holds nothing back");
  for (let i = 0; i < 100; i++) assert.ok(P.plan(upTo("robots", 2), { met: P.STEPS[1].letters, newest: "cog", metDay: 100 }, 101, yes).list.includes("cog"));
  assert.ok(P.plan(upTo("pup", 2), { ...held, metDay: 900, last: { mat: 1 } }, 101, yes).add);
  assert.equal(P.plan(upTo("pup", 2), { days: [null], drive: [null, 3] }, 101, yes).add, null);
  assert.ok(weeks("robots", (w, d) => w !== "pop" || d > 110).seen.filter((s) => s.add && s.day <= 111).length === 1, "while he can not read the new word, nothing new comes");
  assert.ok(weeks("robots", (w, d) => w !== "pop" || d > 110).seen.every((s) => s.day < 104 || s.day > 111 || s.list.includes("pop")), "and it comes again each day");
  assert.equal(weeks("go", (w, d) => (d + w.length + w.charCodeAt(0)) % 3 > 0).seen.filter((s) => s.add).length, 0, "two of three right is not enough to go on");
});
test("nothing new without a person's voice, and a broken store does no harm", () => {
  assert.equal(weeks("robots", () => true, (n) => P.STEPS[0].letters.includes(n) || P.stepOf(n) === 1).seen.filter((s) => s.add).length, 0);
  const only = weeks("robots", () => true, (n) => ["o", "pop", "k", "pick"].includes(n)).seen.filter((s) => s.add).map((s) => s.add);
  assert.deepEqual(only.sort(), ["pick", "pop"]);
  assert.equal(P.plan(upTo("pup", 2), { met: "x", days: 4, last: null }, 5, () => true).list.length, 4);
});
test("letter catch: only words whose letters he has met and a person has recorded", () => {
  const toys = require("../data/learn-words.js").list.map((x) => x.w), all = P.NOUNS.flat(), game = all.filter((w) => toys.includes(w) && P.sounds(w).length === w.length);
  assert.deepEqual(game.filter((w) => P.stepOf(w) < 3).sort(), [...P.CATCH].sort(), "the day's plan counts on the toys the game has");
  for (const w of ["ski", "gem", "car", "cow", "owl", "jar", "key", "ball", "bird", "ring", "baby"]) assert.ok(toys.includes(w) && !all.includes(w), w + ": a letter does not say its own sound");
  assert.deepEqual(P.able(P.CATCH, {}, [..."satpinmdgok"]), ["ant", "pan"]);
  assert.deepEqual(P.able(P.CATCH, { met: ["m", "c"] }, [..."satpinmk"]), ["ant", "pan", "cat", "map", "cap"]);
  assert.deepEqual(P.able(P.CATCH, { met: ["m", "c"] }, []), []);
  assert.deepEqual(P.able(["dragon", "sock"], { met: P.STEPS[1].letters }, [..."satpinmdgok"]), ["sock"]);
});
test("he moves on after three days at 85 of a hundred, not before", () => {
  let d = [];
  d = P.record(d, 1, 4, 4);
  d = P.record(d, 2, 4, 4);
  assert.equal(P.ready(d), false, "two days are not three");
  assert.equal(P.ready(P.record(d, 3, 3, 4)), true, "11 of 12");
  assert.equal(P.ready(P.record(d, 3, 2, 4)), false, "10 of 12");
  assert.deepEqual(P.record(d, 2, 1, 4).at(-1), [2, 5, 8], "the same day counts together");
  assert.deepEqual(P.record("broken", 5, 1, 4), [[5, 1, 4]]);
  assert.equal(P.ready(undefined), false);
});
test("the lesson page never names a picture: a word is not in its own label", () => {
  const js = fs.readFileSync(path.join(root, "lesson.js"), "utf8"), labels = Object.fromEntries([...js.matchAll(/^    (\w+): \{ name.*?says: (\{[^}]*\})/gm)].map((m) => [m[1], m[2]]));
  assert.equal(Object.keys(labels).length, built.length);
  built.forEach((t) => upTo(t.key, t.ready).forEach((w) => {
    const label = labels[t.key].match(new RegExp(`\\b${w}: "[^,]*, ([^"]*)"`));
    assert.ok(label, `${t.key}: ${w} has a label`);
    assert.ok(!new RegExp(`\\b${w}`).test(label[1]), w);
  }));
});
test("the first book: only sounds he has met, and neither the first nor the last word gives the picture away", () => {
  for (const line of [...BOOK, ...TODO]) {
    const l = parts(line);
    assert.ok(["pip", "ant", "pin"].includes(who(line)) && ["pan", "tin", "tap"].includes(where(line)));
    assert.ok(l.length >= 4 && l.length <= 6 && l.every((w) => P.stepOf(w) === 1), line);
    if (BOOK.includes(line)) for (let i = 0; i < 40; i++) {
      const c = pictures(line);
      assert.equal(new Set(c).size, 3);
      assert.ok(c.includes(line) && c.some((x) => x !== line && who(x) === who(line)) && c.some((x) => x !== line && where(x) === where(line)), c.join());
    }
  }
  // Tock, Tim and Dot: 4 to 6 words of the first two steps, each line with its own recording, and a picture for every pair.
  assert.equal(NEXT.length, 9);
  for (const line of NEXT) {
    const l = parts(line);
    assert.ok(l.length >= 4 && l.length <= 6 && l.every((w) => [1, 2].includes(P.stepOf(w))) && l.some((w) => P.stepOf(w) === 2), line);
    for (let i = 0; i < 40; i++) { const c = pictures(line); assert.ok(new Set(c).size === 3 && c.every((x) => NEXT.includes(x)) && c.some((x) => x !== line && who(x) === who(line)) && c.some((x) => x !== line && where(x) === where(line)), c.join()); }
  }
  const missed = "A pin sat in a tin.";
  for (let i = 0; i < 40; i++) {
    const p = pages({ [missed]: 0 });
    assert.equal(new Set(p).size, 5);
    assert.equal(who(p[0]), "pip");
    assert.equal(p[1], missed);
  }
});
test("the next lines wait for good days, for every letter, and for a person's voice", () => {
  const yes = () => true, met = P.STEPS[1].letters, good = [[1, 5, 5], [2, 5, 5], [3, 5, 5]], some = (store, can = yes) => P.lines(NEXT, store, can);
  assert.deepEqual(some({ met }), [], "the first book comes first");
  assert.deepEqual(some({ book: good }), [], "no letter he has not met");
  assert.deepEqual(some({ met, book: good }, (n) => P.STEPS[0].letters.includes(n) || BOOK.includes(n)), [], "nothing unrecorded");
  assert.deepEqual(some({ met: ["m"], book: good }), ["Tim sat in a pit."], "with only the m, this one line opens");
  assert.equal(some({ met, book: good }).length, 2, "two new ones at most");
  assert.ok(some({ met, book: good }, (n) => n !== "k").every((l) => !/Tock|can|cap/.test(l)), "no k, c or ck without its sound");
  const store = { met, book: [[1, 0, 5]], lines: { [NEXT[0]]: 0 } };
  assert.ok(some(store).includes(NEXT[0]) && some(store).length === 3, "once begun, a hard day does not take them away");
  for (let i = 0; i < 50; i++) { const p = pages({}, Math.random, [...BOOK, ...some({ met, book: good })]); assert.ok(p.length === 5 && who(p[0]) === "pip" && p.filter((l) => NEXT.includes(l)).length <= 2); }
});
test("letters to spell with: its own, one other vowel, one other consonant, never lying in the right order", () => {
  const met = P.STEPS[0].letters;
  for (const word of ["sit", "nap", "sip", "tap", "tin", "tip"]) for (let i = 0; i < 200; i++) {
    const t = P.tiles(word, met), extra = t.filter((c) => !word.includes(c));
    assert.equal(t.length, 5);
    assert.ok([...word].every((c) => t.includes(c)) && t.every((c) => met.includes(c)));
    assert.equal(extra.filter((c) => P.VOWELS.includes(c)).length, 1);
    assert.notEqual(t.filter((c) => word.includes(c)).join(""), word);
  }
  const all = [...met, ...P.STEPS[1].letters];
  for (const word of ["pack", "pop", "cap", "dock", "kit"]) for (let i = 0; i < 200; i++) {
    const t = P.tiles(word, all), own = P.sounds(word), extra = [...t];
    for (const s of own) { assert.ok(extra.includes(s), word); extra.splice(extra.indexOf(s), 1); }
    assert.ok(extra.every((c) => !own.map(P.heard).includes(P.heard(c))), "never a second letter for a sound it has: " + t);
  }
});
