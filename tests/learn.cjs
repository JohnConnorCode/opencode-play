/* Content and rules for Spell, Read and Numbers. Run: node --test tests/learn.cjs */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const root = path.resolve(__dirname, "..");
const { list, by, MIXES } = require("../data/learn-words.js");
const { MISSIONS, STORIES, tokens } = require("../data/learn-read.js");
const lines = require("../data/learn-lines.js"), facts = require("../data/learn-facts.js");
const L = require("../learn-logic.js");
const bare = (s) => s.replace(/^(big|small) /, "");
const many = (fn, n = 400) => { for (let i = 0; i < n; i++) fn(); };

test("every word is unique, spellable and has a picture", () => {
  assert.ok(list.length >= 300);
  assert.equal(new Set(list.map((x) => x.w)).size, list.length);
  for (const x of list) {
    assert.match(x.w, /^[a-z]{3,12}$/);
    assert.ok(fs.statSync(path.join(root, "learn-art", x.w + ".webp")).size > 300, x.w);
    assert.equal(L.chunks(x.w).join(""), x.w);
  }
  MIXES.flat().forEach((w) => assert.ok(by[w], w));
});
test("tiles always spell the word and never arrive solved", () =>
  list.forEach((x) => [0, 1, 2, 3, 4].forEach((level) => {
    const t = L.tiles(x.w, level), left = [...t];
    assert.equal(t.length, x.w.length + level, x.w);
    for (const c of x.w) left.splice(left.indexOf(c), 1);
    assert.equal(left.length, level);
    assert.ok(!t.join("").startsWith(x.w));
  })));
test("while he is helped a quest is four short words, in every world", () => {
  for (const world of new Set(list.map((x) => x.world))) many(() => {
    const q = L.quest(list.filter((x) => x.world === world && x.w.length < 5), {}, 1, 4);
    assert.equal(new Set(q.map((x) => x.w)).size, 4, world);
  }, 20);
});
test("the help at level 1 fades after clean answers and one slip brings it back", () => {
  for (const [skill, need] of [["spell", 6], ["do", 5], ["match", 5]]) {
    let s, clean = 0;
    const answer = (ok) => (s = L.adapt(s || {}, ok, L.top(skill, s, 4)));
    assert.ok(L.helped(skill, undefined) && L.helped(skill, { level: 1, run: -3 }));
    for (; L.helped(skill, s); clean++) answer(true);
    assert.equal(clean, need);
    answer(false);
    assert.ok(L.helped(skill, s));
    while (L.helped(skill, s)) answer(true);
    for (let i = 0; i < 3; i++) { assert.equal(s.level, 1); answer(true); }
    assert.deepEqual(s, { level: 2, run: 0 });
    assert.ok(!L.helped(skill, s));
    assert.equal(L.top(skill, s, 4), 4);
  }
  assert.ok(!L.helped("tell", undefined)); // Always said to him at level 1; it climbs as before.
  assert.equal(L.top("tell", undefined, 4), 4);
});
test("first missions keep what he needs, with a choice", () => {
  for (const m of MISSIONS.filter((x) => x.l === 1)) many(() => {
    const s = L.few(m);
    m.go.slice(1).forEach((g) => assert.ok(s.includes(g), m.t));
    assert.ok(new Set(s).size >= 2 && new Set(s).size <= 3, m.t);
    if (m.go[0] === "all") assert.equal(s.filter((n) => n === m.go[1]).length, m.s.filter((n) => n === m.go[1]).length);
  }, 20);
});
test("name match never sets a trap, and at level 1 every name starts with its own letter", () => {
  for (const [level, size] of [[1, 2], [1, 3], [2, 5], [3, 6], [4, 7]]) many(() => {
    const words = L.owners(list, level, size);
    assert.equal(new Set(words).size, size);
    if (level === 1) assert.equal(new Set(words.map((w) => w[0])).size, size, words.join());
    assert.ok(!(words.includes("car") && words.includes("van")));
  }, 150);
});
test("all he is told at the easy levels has a recording", () => {
  const window = {};
  new Function("window", fs.readFileSync(path.join(root, "data/learn-voice-manifest.js"), "utf8"))(window);
  const { clips, times } = window.LearnVoice, key = (t) => t.toLowerCase().replace(/[.,!?]/g, "").replace(/\s+/g, " ").trim();
  for (const t of ["find", "the", lines.spell, lines.match, ...list.map((x) => x.w)]) assert.ok(clips[key(t)], t);
  for (const m of MISSIONS) {
    assert.equal(times[key(m.t)]?.length, tokens(m.t).length, "each word lights up: " + m.t);
    m.s.flatMap((n) => n.split(" ")).forEach((w) => assert.ok(clips[w], w)); // What he touched by mistake.
  }
  for (const s of Object.values(STORIES)) for (const p of Object.values(s.pages)) {
    assert.ok(clips[key(p.t)], p.t);
    (p.go || []).forEach(([label]) => assert.ok(clips[key(label)], label));
  }
});
test("quests are six different words, new ones first", () => {
  const farm = list.filter((x) => x.world === "farm");
  many(() => {
    const q = L.quest(farm, { cat: { n: 3, due: 9e9 }, dog: { n: 3, due: 9e9 } }, 1);
    assert.equal(new Set(q.map((x) => x.w)).size, 6);
    assert.ok(!q.some((x) => x.w === "cat"));
  }, 100);
});
test("a word comes back later each time he knows it, and tomorrow when he does not", () => {
  let k, day = 100;
  const gaps = [];
  for (let i = 0; i < 5; i++) { k = L.remember(k, true, day); gaps.push(k.due - day); day = k.due; }
  assert.deepEqual(gaps, [1, 2, 4, 8, 16]);
  const again = L.remember(k, true, day - 1); // Early practice never brings a word back sooner, or later.
  assert.equal(again.due, k.due + k.gap - 1);
  const slip = L.remember(k, false, day);
  assert.deepEqual([slip.due - day, slip.hard, slip.gap], [1, 1, 1]);
  assert.equal(L.remember(slip, true, day + 1).hard, undefined);
  assert.deepEqual(L.waiting({ cat: { n: 1 }, dog: { due: 5, hard: 1 }, pig: { due: 11 }, nonsense: {} }, by, 10), ["dog", "cat"]);
});
test("quests bring back two waiting words and lean toward hard sounds", () => {
  const known = Object.fromEntries(list.slice(0, 12).map((x) => [x.w, { n: 1, due: 5 }]));
  const farm = list.filter((x) => x.world === "farm");
  many(() => assert.equal(L.quest(farm, known, 1, 6, Math.random, 9).filter((x) => known[x.w]).length, 2), 60);
  assert.deepEqual(L.tricky({ sh: [2, 3], a: [9, 1], c: [0, 1], ee: [3, 2] }), ["sh", "ee"]);
  let leaned = 0, plain = 0;
  many(() => {
    leaned += L.quest(list, {}, 2, 6, Math.random, 9, ["sh"]).filter((x) => x.w.includes("sh")).length;
    plain += L.quest(list, {}, 2, 6, Math.random, 9).filter((x) => x.w.includes("sh")).length;
  }, 100);
  assert.ok(leaned > plain * 2, `${leaned} ${plain}`);
});
test("every switch is one letter, once, and can be done", () => {
  const words = list.map((x) => x.w);
  for (const level of [1, 2, 3]) many(() => {
    const runs = L.chain(words, level), flat = runs.flat();
    assert.equal(runs.reduce((n, r) => n + r.length - 1, 0), 5);
    assert.equal(new Set(flat).size, flat.length);
    for (const run of runs) for (let i = 1; i < run.length; i++) {
      const at = L.swapAt(run[i - 1], run[i]), tiles = L.swapTiles(run[i - 1], run[i], level);
      assert.ok(at >= 0 && by[run[i]]);
      assert.ok(tiles.includes(run[i][at]) && new Set(tiles).size === tiles.length && tiles.length >= 3, tiles.join());
      assert.ok(!tiles.includes(run[i - 1][at]));
    }
  }, 150);
  assert.equal(L.swapAt("cat", "coat"), -1);
  assert.equal(L.swapAt("cat", "dog"), -1);
});
test("every sentence can be acted, said and built", () => {
  global.window = {};
  require("../data/learn-voice-manifest.js");
  const { clips } = window.LearnVoice;
  Object.entries(L.SHOW).forEach(([is, words]) => words.forEach((w) => {
    assert.ok(clips[w], `${w} has a voice`);
    if (!["size", "does", "sky"].includes(is)) assert.ok(by[w], w);
  }));
  ["the", "in", "eats", "carries"].forEach((w) => assert.ok(clips[w], w));
  for (const level of [1, 2, 3, 4]) many(() => {
    const parts = L.scene(level), open = parts.filter((p) => p.is), tiles = L.sceneTiles(parts);
    assert.equal(open.length, [2, 3, 4, 5][level - 1]);
    assert.equal(tiles.length, open.length * 2);
    assert.equal(new Set(tiles).size, tiles.length, tiles.join());
    open.forEach((p) => assert.ok(tiles.includes(p.w)));
  }, 200);
});
test("the offline copy names files that exist", () => {
  const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8"), stamp = require("../scripts/stamp-offline.cjs");
  assert.ok(sw.includes(`RELEASE = "${stamp.release(sw)}"`), "run: node scripts/stamp-offline.cjs");
  for (const [, p] of sw.slice(sw.indexOf("["), sw.indexOf("];")).matchAll(/"(\/[^"]*)"/g)) {
    const file = p === "/" ? "index.html" : p.includes(".") ? p : p + ".html";
    assert.ok(fs.existsSync(path.join(root, file)), file);
  }
  for (const page of ["index", "spell", "read", "numbers", "words", "math", "report", "run", "garage"])
    for (const [, f] of fs.readFileSync(path.join(root, page + ".html"), "utf8").matchAll(/(?:script (?:defer )?src|stylesheet" href)="([^"]+)"/g)) assert.ok(sw.includes(`"/${f}"`), `${page} needs ${f}`);
});
test("levels climb after three clean answers and ease after two hard ones", () => {
  let s = { level: 1 };
  for (let i = 0; i < 3; i++) s = L.adapt(s, true, 4);
  assert.deepEqual(s, { level: 2, run: 0 });
  s = L.adapt(L.adapt(s, false, 4), false, 4);
  assert.equal(s.level, 1);
  assert.equal(L.adapt({ level: 4, run: 2 }, true, 4).level, 4);
});
test("invented spellings find the real word", () => {
  const words = list.map((x) => x.w);
  assert.equal(L.nearest("elefant", words), "elephant");
  assert.equal(L.nearest("katt", words), null);
  assert.equal(L.nearest("dgo", words), "dog");
  assert.equal(L.nearest("rabit", words), "rabbit");
});
test("missions can be done with what is on screen", () => {
  for (const m of MISSIONS) {
    m.s.forEach((s) => assert.ok(by[bare(s)], s));
    m.go.slice(1).forEach((g) => assert.ok(m.s.includes(g), m.t));
    if (m.go[0] === "give") assert.equal(m.go.length, 3);
  }
});
test("every story page is reachable and every path ends", () => {
  for (const [id, story] of Object.entries(STORIES)) {
    const seen = new Set(), queue = ["start"];
    while (queue.length) {
      const at = queue.pop();
      if (seen.has(at)) continue;
      seen.add(at);
      const page = story.pages[at];
      assert.ok(page, `${id}/${at}`);
      page.in.forEach((c) => assert.ok(by[c.split(" ")[0]], c));
      (page.go || []).forEach(([, to]) => queue.push(to));
      if (!page.go) page.ask.slice(1).forEach((w) => assert.ok(by[w], w));
    }
    assert.equal(seen.size, Object.keys(story.pages).length, id);
  }
});
test("number problems are always solvable", () => {
  for (let level = 1; level <= 6; level++)
    many(() => {
      const b = L.bridge(level), first = L.steps();
      assert.ok(first.target >= 2 && first.target <= 5 && first.need.length === first.target && first.need.every((n) => n === 1));
      if (level === 1) assert.equal(b.rods.length <= 3, true);
      if (b.kind === "groups") {
        assert.equal(b.size * b.answer, b.target);
        assert.ok(b.choices.includes(b.answer) && new Set(b.choices).size === b.choices.length);
      } else {
        assert.equal(b.given + b.need.reduce((a, n) => a + n, 0), b.target);
        const left = [...b.rods];
        b.need.forEach((n) => { assert.ok(n > 0 && left.includes(n)); left.splice(left.indexOf(n), 1); });
        assert.ok(b.rods.length >= 3 || b.target < 5, JSON.stringify(b));
      }
      const j = L.jump(level);
      assert.equal(j.pads.length, level === 1 ? 6 : 9);
      const hop = L.steps("jump"), deal = L.steps("share");
      assert.ok(hop.hops >= 1 && hop.hops <= 3 && hop.pads.at(-1) === hop.hops && hop.pads.length === hop.hops + 1);
      assert.ok(deal.each >= 1 && deal.each <= 3 && deal.total === deal.each * 2);
      assert.ok(j.pads.includes(j.start) && j.pads.includes(j.end), JSON.stringify(j));
      assert.ok(j.pads.every((n) => n >= 0 && n <= 100), JSON.stringify(j));
      assert.equal(Math.abs(j.end - j.start), j.step * j.hops);
      if (j.choices) assert.ok(j.choices.includes(j.hops));
      const s = L.share(Math.min(level, 5));
      assert.equal(s.groups * s.each, s.total);
      if (s.choices) assert.ok(s.choices.includes(s.answer) && s.choices.length >= 2);
    });
});
test("the linked adventure always has friends, words and missions that exist", () => {
  for (let level = 1; level <= 4; level++)
    many(() => {
      const t = L.trip(MISSIONS, by, level);
      assert.equal(new Set(t.missions).size, level === 1 ? 2 : 3); // Short while he is small.
      assert.ok(t.words.length >= 2 && t.words.length <= (level === 1 ? 3 : 5) && t.words.every((w) => by[w] && (level > 1 || w.length < 5)), t.words.join());
      assert.ok(t.pals.length && t.pals.every((w) => t.words.includes(w)));
    });
});
test("a session mixes in what is due, and stays short", () => {
  const day = 100, known = { cat: { n: 1, gap: 1, due: 99 }, hat: { n: 1, gap: 1, due: 90 }, ship: { n: 1, gap: 1, due: 95, hard: 1 }, dog: { n: 1, gap: 1, due: 101 } };
  const letters = { S: { due: 99, hard: 1 }, A: { due: 99 }, B: { due: 101, hard: 1 }, C: { due: 100, hard: 1 }, D: { due: 1, hard: 1 }, E: { due: 1, hard: 1 }, "<b>": { due: 1, hard: 1 }, F: null };
  assert.deepEqual(L.due(known, by, ["cat", "cow"], letters, day), { back: ["ship", "hat"], letters: ["S", "C", "D"] });
  assert.equal(L.due(known, by, ["cow", "pig", "bee", "sun", "bus"], {}, day).back.length, 1);
  assert.deepEqual(L.due({}, by, ["cat"], undefined, day), { back: [], letters: [] });
  assert.deepEqual(L.legs({ letters: ["S"] }), ["spell", "read", "words", "numbers"]);
  assert.deepEqual(L.legs({}), ["spell", "read", "numbers"]);
});
test("home, Spell and the report count the same words", () => {
  assert.deepEqual(L.met({ cat: { n: 2 }, dog: true, sun: null }, { CAT: true, PIG: true }), { cat: { n: 2 }, pig: { n: 1 } });
  assert.deepEqual(L.met(null, null), {});
});
test("facts belong to words he can make and are short enough to follow", () => {
  for (const [w, t] of Object.entries(facts)) {
    assert.ok(by[w], w);
    assert.ok(tokens(t).length <= 18 && /^[A-Z].*\.$/.test(t), t);
  }
});
test("every sound effect the games ask for exists", () => {
  const core = fs.readFileSync(path.join(root, "learn-core.js"), "utf8");
  const names = new Set([...core.matchAll(/clip\("(\w+)"/g)].map((m) => m[1]));
  for (const table of ["CRY", "PLACE"]) for (const m of core.match(new RegExp("const " + table + " = \\{(.*?)\\}"))[1].matchAll(/: "(\w+)"/g)) names.add(m[1]);
  assert.ok(names.size > 20);
  for (const n of names) assert.ok(fs.statSync(path.join(root, "audio/learn/fx", n + ".mp3")).size > 1500, n);
});
test("every spoken line has a recording", { skip: !fs.existsSync(path.join(root, "data/learn-voice-manifest.js")) }, () => {
  const window = {};
  new Function("window", fs.readFileSync(path.join(root, "data/learn-voice-manifest.js"), "utf8"))(window);
  const pack = window.LearnVoice;
  const key = (t) => t.toLowerCase().replace(/[.,!?]/g, "").replace(/\s+/g, " ").trim();
  const need = new Set(list.map((x) => x.w));
  for (let i = 0; i <= 100; i++) need.add(L.numberWord(i));
  const say = (t) => { need.add(t); tokens(t).forEach((w) => need.add(w)); };
  MISSIONS.forEach((m) => say(m.t));
  Object.values(STORIES).forEach((s) => Object.values(s.pages).forEach((p) => { say(p.t); (p.go || []).forEach((g) => say(g[0])); if (p.ask) say(p.ask[0]); }));
  Object.values(facts).forEach(say);
  Object.values(lines).flat().forEach((t) => need.add(t));
  for (const t of need) {
    const clip = pack.clips[key(t)];
    assert.ok(clip, t);
    assert.ok(fs.statSync(path.join(root, "audio/learn/voice", clip + ".mp3")).size > 900, t);
  }
  for (const c of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") assert.ok(pack.clips["@letter:" + c]);
  for (const x of list) assert.ok(fs.existsSync(path.join(root, "audio/learn/voice", pack.slow[x.w] + ".mp3")), "slow " + x.w);
  for (const [t, starts] of Object.entries(pack.times)) assert.ok(starts.every((n, i) => n >= 0 && (!i || n >= starts[i - 1])), t);
});

test("the diary keeps what was done alone, with help or missed, for sixty days", () => {
  const fs = require("node:fs"), vm = require("node:vm"), kept = {}, day = require("../learn-logic.js").today();
  kept["learn-diary"] = JSON.stringify({ v: 1, days: { [day - 60]: { ms: 5 }, [day - 59]: { ms: 7 } } });
  const box = { addEventListener: () => {}, localStorage: { getItem: (k) => kept[k] ?? null, setItem: (k, v) => (kept[k] = String(v)) }, document: { addEventListener: () => {}, getElementById: () => null } };
  Object.assign(box, { window: box, URLSearchParams, location: { search: "" }, LearnLogic: require("../learn-logic.js") });
  vm.runInNewContext(fs.readFileSync(require.resolve("../learn-core.js"), "utf8"), box);
  box.Learn.diary("count", 0);
  box.Learn.diary("count", 2);
  box.Learn.diary("nonsense", 0);
  const { v, days } = JSON.parse(kept["learn-diary"]);
  assert.equal(v, 1);
  assert.deepEqual(Object.keys(days).map(Number), [day - 59, day]);
  assert.deepEqual(days[day], { ms: 0, count: [1, 0, 1], read: [0, 0, 0], spell: [0, 0, 0], sound: [0, 0, 0], letters: [0, 0, 0] });
});
