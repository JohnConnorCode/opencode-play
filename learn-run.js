/* The runs: three roads (numbers, words, spelling), each a row of runs from very easy to far ahead. What is asked at each wall, when the next
   run opens, points, levels and what a level brings. Nothing here draws or speaks: that is run.js. Tested in tests/learn-run.cjs. */
(function (root) {
  "use strict";
  const node = typeof module === "object", Path = node ? require("./learn-path.js") : root.LearnPath, Know = node ? require("./learn-know.js") : root.LearnKnow, Ears = node ? require("./sound-play.js") : root.SoundPlay, Worlds = node ? require("./data/learn-worlds.js") : root.LearnWorlds;
  const STOPS = 6, OPEN = 5; // Walls in a run; so many right at the first try open the next run.
  const int = (r, a, b) => a + Math.floor(r() * (b - a + 1)), one = (r, list) => list[int(r, 0, list.length - 1)];
  const mix = (r, list) => { const l = [...list]; for (let i = l.length - 1; i > 0; i--) { const j = int(r, 0, i); [l[i], l[j]] = [l[j], l[i]]; } return l; };

  // ---------- numbers ----------
  const SMALL = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" "), TENS = "zero ten twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
  // The number as the storyteller says it, in one or two recordings.
  const under = (n) => (n < 20 ? SMALL[n] : TENS[Math.floor(n / 10)] + (n % 10 ? " " + SMALL[n % 10] : ""));
  function name(n) {
    const t = Math.floor(n / 1000), h = Math.floor(n / 100) % 10, rest = n % 100;
    return [...(t ? [under(t), "thousand"] : []), ...(h === 1 ? ["one hundred"] : h ? [SMALL[h], "hundred"] : []), ...(rest || !n ? [under(rest)] : [])];
  }
  const SUM = ["how many are there altogether"], KINDS = ["ball", "star", "gem", "cog"];
  // Three numbers in their order, n somewhere among them, `by` apart.
  const near = (r, n, by = 1, low = 1) => { const first = Math.max(low, n - by * int(r, 0, 2)); return [0, 1, 2].map((i) => first + i * by); };
  // n and two that are easily taken for it: the digits the wrong way round, ten more or less, one more or less.
  const twins = (r, n, top = 99) => { const [a, b] = [Math.floor(n / 10), n % 10], bad = [b * 10 + a, n + 10, n - 10, n + 1, n - 1].filter((x, i, l) => x !== n && x > 9 && x <= top && l.indexOf(x) === i), first = bad[0] === b * 10 + a && b ? [bad[0]] : []; return [n, ...first, ...mix(r, bad.slice(first.length))].slice(0, 3).sort((x, y) => x - y); };
  // n and two that look like it: two of its digits have changed places. As often smaller as bigger, or he could tell by the order of the walls.
  function swaps(r, n) {
    const d = [...String(n)], out = new Set(), low = int(r, 0, 2);
    for (let i = 0; i < d.length; i++) for (let j = 0; j < i; j++) { const e = [...d]; [e[i], e[j]] = [e[j], e[i]]; if (e[0] !== "0") out.add(+e.join("")); }
    const all = mix(r, [...out]), less = [...all.filter((x) => x < n), n - 10, n - 100].slice(0, low), more = [...all.filter((x) => x > n), n + 10, n + 100].slice(0, 2 - low);
    return [n, ...less, ...more].sort((x, y) => x - y);
  }
  const apart = (r, k) => { const l = mix(r, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, k); return Number(l.join("")); }; // k digits, all of them different.
  const digits = (list, n) => ({ faces: list.map((t) => ({ text: String(t) })), right: list.indexOf(n), yes: name(n), n });
  const count = (r, n, more = {}) => ({ say: SUM, board: { show: "group", n, kind: one(r, KINDS), color: int(r, 0, 4), ...more }, ...digits(near(r, n), n), help: "count" });
  const tens = (r, n, top) => ({ say: SUM, board: { show: "blocks", n }, ...digits(twins(r, n, top), n), help: "count" });
  // He hears a number and finds it. If it was not that one, he sees how much it is.
  const find = (r, n, list) => ({ say: ["find", ...name(n)], board: { show: "ear", n, kind: one(r, KINDS), color: int(r, 0, 4) }, ...digits(list, n), help: "count" });
  const plus = (r, a, b, list = near(r, a + b)) => ({ say: [...name(a), "and", ...name(b)], then: SUM, board: { show: "plus", a, b, kind: one(r, KINDS), color: int(r, 0, 4) }, ...digits(list, a + b), help: "count" });
  const minus = (r, a, b) => ({ say: [...name(a), "take", "away", ...name(b)], board: { show: "minus", a, b, kind: one(r, KINDS), color: int(r, 0, 4) }, ...digits(near(r, a - b), a - b), help: "count" });
  // The same with rods of ten and cubes, for numbers too big to count.
  const big = (q, list) => ({ ...q, board: { show: q.board.show, a: q.board.a, b: q.board.b, blocks: true }, ...digits(list, q.n) });
  // A row of numbers with one missing: hole is its place. The others are never numbers he sees in the row.
  const row = (r, from, by, hole, long = 4) => { const all = Array.from({ length: long }, (_, i) => from + i * by), n = all[hole], turned = (n % 10) * 10 + Math.floor(n / 10), out = [...(n > 9 && n < 100 && n % 10 ? [turned] : []), ...mix(r, [all[long - 1] + by, all[long - 1] + 2 * by, from - by])].filter((x, i, l) => x > 0 && !all.includes(x) && l.indexOf(x) === i).slice(0, 2); return { say: [...all.slice(Math.max(0, hole - 2), hole).flatMap(name), "what", "comes", "next"], board: { show: "path", list: all.map((x, i) => (i === hole ? null : x)), hole, n }, ...digits(mix(r, [n, ...out]), n), help: "path" }; };
  const two = (r, low, high) => { const a = int(r, low, high - 1), b = int(r, low, high - 1); return [a, b < a ? b : b + 1]; }; // Never the same.
  const bigger = (r, a, b) => { const l = r() < 0.5 ? [a, b] : [b, a], n = Math.max(a, b); return { say: ["which", "is", "bigger"], board: { show: "bigger", list: l }, ...digits(l, n), help: "bigger" }; };
  const least = (r, l) => { const n = Math.min(...l); return { say: ["which", "is", "the", "smallest"], board: { show: "bigger", small: true, list: l }, ...digits(l, n), help: "bigger" }; };
  // So many for each of k: all things are dealt out, and everyone has the same.
  const share = (r, k, each) => ({ say: [...name(k * each), "shared by", ...name(k)], then: ["how many will each one get"], board: { show: "share", n: k * each, k, kind: one(r, KINDS), color: int(r, 0, 4) }, ...digits(near(r, each), each), help: "count" });
  const groups = (r, k, n) => ({ say: SUM, board: { show: "groups", k, n, kind: one(r, KINDS), color: int(r, 0, 4), blocks: n > 5 }, ...digits(near(r, k * n, n, n), k * n), help: "count" });
  const more = (r, a, b) => { const kind = one(r, KINDS), color = int(r, 0, 4), l = r() < 0.5 ? [a, b] : [b, a], n = Math.max(a, b); return { say: ["which", "is", "more"], board: { show: "bigger" }, faces: l.map((k) => ({ group: k, kind, color })), right: l.indexOf(n), yes: name(n), n, help: "groups" }; };
  // He builds the number that stands on the wall: ones, tens, hundreds and thousands go up to the board until it is so many. Then he drives (run.js).
  const matchGroup = (r, n, top) => {
    const other = n === top || (n > 1 && r() < 0.5) ? n - 1 : n + 1;
    const q = more(r, n, other);
    return { ...q, n, right: q.faces.findIndex(f => f.group === n), board: { show: "target", n }, say: ["find", ...name(n)], yes: name(n) };
  };
  const load = (r, n, worths = [1, 10]) => ({ say: ["make", ...name(n)], board: { show: "load", n, worths, kind: one(r, ["ball", "star"]), color: 0 }, faces: [{ text: String(n) }], right: 0, yes: name(n), n, help: "load" });
  // k digits, none too big to be loaded one by one; now and then a zero in the middle or at the end: 305, 250.
  const parts = (r, k, top) => { const d = Array.from({ length: k }, () => int(r, 1, top)); if (r() < 0.35) d[int(r, 1, k - 1)] = 0; return Number(d.join("")); };

  const NUMBERS = [
    ["look", "One, two, three at a glance", (r) => { const n = int(r, 1, 3); return { ...count(r, n, { dice: true }), ...digits([1, 2, 3], n) }; }],
    ["count5", "Count to 5", (r) => count(r, int(r, 2, 5))],
    ["more", "Which is more", (r) => { const a = int(r, 1, 4); return more(r, a, int(r, a + 2, 7)); }],
    ["load5", "Find the matching group up to 5", (r) => matchGroup(r, int(r, 2, 5), 5)],
    ["find10", "Hear a number, find it: to 10", (r) => { const n = int(r, 1, 10); return find(r, n, near(r, n)); }],
    ["count10", "Count to 10", (r) => count(r, int(r, 5, 10))],
    ["load10", "Find the matching group up to 10", (r) => matchGroup(r, int(r, 5, 10), 10)],
    ["next10", "What comes next, to 10", (r) => row(r, int(r, 1, 7), 1, 3)],
    ["onemore", "One more", (r) => plus(r, int(r, 1, 7), 1)],
    ["back10", "Count back from 10", (r) => row(r, int(r, 5, 10), -1, 3)],
    ["teens", "Ten and some: 11 to 19", (r) => { const n = int(r, 11, 19); return { ...tens(r, n), ...digits(near(r, n, 1, 10), n) }; }],
    ["find20", "Hear a number, find it: 13 or 30", (r) => { const n = int(r, 11, 20), l = [n, n === 20 ? 12 : n % 10 === 1 ? 10 : (n % 10) * 10]; return find(r, n, [...l, mix(r, [n - 1, n + 1]).find((x) => !l.includes(x))].sort((x, y) => x - y)); }],
    ["add5", "Put together, to 5", (r) => { const a = int(r, 1, 4); return plus(r, a, int(r, 1, 5 - a)); }],
    ["take5", "Take away, to 5", (r) => { const n = int(r, 1, 4), a = int(r, Math.max(3, n + 1), 5); return minus(r, a, a - n); }], // 1 to 4 are left, each as often as the others.
    ["tens", "Count in tens to 100", (r) => { const n = int(r, 2, 10) * 10; return { ...tens(r, n), ...digits(near(r, n, 10, 10), n) }; }],
    ["loadtens", "Build with tens: 30, 60, 90", (r) => load(r, int(r, 2, 9) * 10)],
    ["to50", "Tens and ones to 50", (r) => tens(r, int(r, 2, 4) * 10 + int(r, 1, 9))],
    ["load50", "Build with tens and ones: 23", (r) => load(r, int(r, 1, 4) * 10 + int(r, 1, 6))],
    ["make10", "What makes ten: 7 and 3", (r) => { const a = int(r, 1, 9); return { say: [...name(a), "and", "what", "makes", "ten"], board: { show: "frame", n: a, kind: one(r, KINDS), color: int(r, 0, 4) }, ...digits(near(r, 10 - a), 10 - a), help: "count" }; }],
    ["double", "Two of the same: 4 and 4", (r) => { const a = int(r, 1, 5); return plus(r, a, a); }],
    ["add10", "Put together, to 10", (r) => { const a = int(r, 2, 7); return plus(r, a, int(r, 2, 10 - a)); }],
    ["find100", "Hear a number, find it: to 100", (r) => { const n = int(r, 2, 9) * 10 + int(r, 1, 9); return find(r, n, twins(r, n)); }],
    ["bigger", "Which number is bigger, to 100", (r) => { const [a, b] = two(r, 1, 9); return r() < 0.5 ? bigger(r, a * 10 + b, b * 10 + a) : bigger(r, ...two(r, 11, 99)); }],
    ["next100", "What comes next, to 100", (r) => { const hole = int(r, 1, 3); return row(r, int(r, 12, 96), 1, hole); }],
    ["take10", "Take away, to 10", (r) => { const a = int(r, 6, 10); return minus(r, a, int(r, 2, a - 1)); }],
    ["to100", "Tens and ones to 100", (r) => tens(r, int(r, 5, 9) * 10 + int(r, 1, 9))],
    ["load100", "Build with tens and ones: 75", (r) => { const z = int(r, 5, 9); return load(r, z * 10 + int(r, 1, 12 - z)); }],
    ["smallest", "The smallest of three", (r) => { let l; do l = [int(r, 1, 99), int(r, 1, 99), int(r, 1, 99)]; while (new Set(l).size < 3); return least(r, l); }],
    ["share", "Share: everyone gets the same", (r) => { const k = int(r, 2, 3); return share(r, k, int(r, k === 2 ? 2 : 1, k === 2 ? 5 : 4)); }],
    ["add20", "Put together, to 20", (r) => { const a = int(r, 6, 9); return plus(r, a, int(r, 11 - a, 9)); }],
    ["skip", "Count in twos, fives and tens", (r) => { const by = one(r, [2, 5, 10]); return row(r, by * int(r, 1, 6), by, 3); }],
    ["addtens", "Tens and tens: 30 + 40", (r) => { const a = int(r, 1, 7), b = int(r, 1, 9 - a); return big(plus(r, a * 10, b * 10), near(r, (a + b) * 10, 10, 10)); }],
    ["taketens", "Take tens away: 60 − 20", (r) => { const a = int(r, 3, 9), b = int(r, 1, a - 1); return big(minus(r, a * 10, b * 10), near(r, (a - b) * 10, 10, 10)); }],
    ["tenmore", "Ten more", (r) => { const a = int(r, 1, 8) * 10 + int(r, 1, 9); return big(plus(r, a, 10), twins(r, a + 10)); }],
    ["tenless", "Ten less", (r) => { const a = int(r, 2, 9) * 10 + int(r, 1, 9); return big(minus(r, a, 10), twins(r, a - 10)); }],
    ["back100", "Count back, to 100", (r) => row(r, int(r, 14, 99), -1, int(r, 2, 3))],
    ["hundreds", "Count in hundreds to 1,000", (r) => { const n = int(r, 2, 10) * 100; return { ...tens(r, n, 1000), ...digits(near(r, n, 100, 100), n) }; }],
    ["loadhundreds", "Build with hundreds: 400", (r) => load(r, int(r, 2, 9) * 100, [1, 10, 100])],
    ["addones", "Big numbers and small ones: 43 + 5", (r) => { const a = int(r, 2, 9) * 10 + int(r, 1, 5), b = int(r, 2, 4); return big(plus(r, a, b), near(r, a + b)); }],
    ["takeones", "Small ones away from big ones: 47 − 5", (r) => { const o = int(r, 4, 9), a = int(r, 2, 9) * 10 + o, b = int(r, 2, o - 1); return big(minus(r, a, b), near(r, a - b)); }],
    ["groups", "Groups that are the same: 3 fours", (r) => groups(r, int(r, 2, 4), int(r, 2, 5))],
    ["find1000", "Hear a number, find it: to 1,000", (r) => { const n = apart(r, 3); return find(r, n, swaps(r, n)); }],
    ["addbig", "Big numbers and tens: 43 + 20", (r) => { const a = int(r, 1, 6) * 10 + int(r, 1, 9), b = int(r, 1, Math.min(3, 9 - Math.floor(a / 10))) * 10; return big(plus(r, a, b), twins(r, a + b)); }],
    ["to1000", "Hundreds, tens and ones", (r) => { let n; do n = apart(r, 3); while (n > 699 || n % 100 > 69); return { ...tens(r, n, 999), ...digits(swaps(r, n), n) }; }],
    ["load1000", "Build with hundreds, tens and ones: 342", (r) => load(r, parts(r, 3, 4), [1, 10, 100])],
    ["times", "Twos, fives and tens in groups", (r) => { const n = one(r, [2, 5, 10]); return groups(r, int(r, 3, n === 5 ? 4 : 6), n); }],
    ["over10", "Over the ten: 47 + 5", (r) => { const o = int(r, 6, 9), a = int(r, 1, 8) * 10 + o, b = int(r, 11 - o, 6); return big(plus(r, a, b), near(r, a + b)); }],
    ["bigger1000", "Which number is bigger, to 1,000", (r) => { const h = int(r, 1, 9) * 100; return bigger(r, ...(r() < 0.6 ? two(r, 11, 99).map((x) => h + x) : two(r, 101, 999))); }],
    ["addbig2", "Two big numbers: 43 + 25", (r) => { const [a, b] = [int(r, 1, 5), int(r, 1, 5)], [c, d] = [int(r, 1, 5), int(r, 1, 4)], n = (a + c) * 10 + b + d; return big(plus(r, a * 10 + b, c * 10 + d), twins(r, n)); }],
    ["next1000", "What comes next, to 1,000", (r) => { const h = int(r, 1, 9) * 100; return row(r, r() < 0.4 ? h + 100 - int(r, 1, 2) : h + int(r, 5, 95), 1, int(r, 2, 3)); }],
    ["hundredmore", "A hundred more", (r) => { let n; do n = apart(r, 3); while (n > 499 || n % 100 > 69); return big(plus(r, n, 100), swaps(r, n + 100)); }],
    ["addhundreds", "Hundreds and hundreds: 300 + 400", (r) => { const a = int(r, 1, 7), b = int(r, 1, 9 - a); return big(plus(r, a * 100, b * 100), near(r, (a + b) * 100, 100, 100)); }],
    ["thousands", "Count in thousands to 10,000", (r) => { const n = int(r, 2, 10) * 1000; return { ...tens(r, n, 10000), ...digits(near(r, n, 1000, 1000), n) }; }],
    ["to10000", "Thousands, hundreds, tens, ones", (r) => { let n; do n = apart(r, 4); while (n > 3999 || n % 1000 > 499 || n % 100 > 59); return { ...tens(r, n, 9999), ...digits(swaps(r, n), n) }; }],
    ["load10000", "Build with thousands: 2,314", (r) => load(r, parts(r, 4, 3), [1, 10, 100, 1000])],
    ["find10000", "Hear a number, find it: to 10,000", (r) => { const n = apart(r, 4); return find(r, n, swaps(r, n)); }],
    ["bigger10000", "Which number is bigger, to 10,000", (r) => { const k = int(r, 1, 9) * 1000; return bigger(r, ...(r() < 0.6 ? two(r, 101, 999).map((x) => k + x) : two(r, 1001, 9999))); }],
  ];

  // ---------- words ----------
  // What can be shown, by the step at which he can read it: NOUNS. The first ones are made in 3D (lesson-gift.js) or drawn: THINGS. The rest are pictures.
  const THINGS = ["ant", "pan", "pin", "tin", "tap", "mat", "map", "cap", "mop", "pot", "sock"];
  const { NOUNS } = Path;
  // Words to hear, not to read: from every day to rare. Beside the right one stand two of its own kind.
  const HEAR = [
    ["cat dog pig cow hen duck fish frog bear lion", "car bus truck train bike boat plane tractor", "apple banana egg bread cheese carrot cake milk", "ball bed door chair book shoe hat cup"],
    ["tiger zebra monkey rabbit giraffe elephant penguin turtle snake sheep", "rocket van taxi scooter helicopter police ambulance ship", "tomato potato lemon strawberry pineapple pumpkin corn grapes", "hammer ladder umbrella clock lamp broom bucket pencil"],
    ["lobster octopus dolphin whale shark seal jellyfish shrimp squid crab", "castle bridge tower volcano mountain fountain island", "guitar violin trumpet drum piano radio", "crown sword shield dragon wizard princess unicorn robot"],
    ["hedgehog raccoon beaver otter flamingo peacock crocodile gorilla leopard rhino", "telescope satellite astronaut planet comet galaxy moon rocket", "microscope magnet compass battery computer camera flashlight gear", "broccoli avocado cucumber mushroom coconut mango onion beans"],
  ].map((level) => level.map((g) => g.split(" ")));
  // To listen to: real sounds. "!cow" is the recording audio/learn/fx/cow.mp3; the short ones are heard twice.
  const NOISE = ["cat dog pig cow hen rooster sheep frog bee baby", "train truck plane helicopter police clock bell"].map((s) => s.split(" ")), SHORT = "cat dog bee clock plane bell".split(" ");
  // Riddles: what is said, what it is, and two that it is not.
  const RIDDLES = [[
    "i have eight legs and i spin a web who am i|spider|octopus bird", "this animal has black and white stripes tap it|zebra|tiger horse", "tap the thing that you put on your foot|shoe|hat glove",
    "feed the monkey it likes the long yellow one|banana|lemon carrot", "it is raining give the baby something to keep dry|umbrella|kite sock", "it is dark tap the thing that gives us light|lamp|chair spoon",
    "tap the thing that you can not eat|hammer|apple pizza", "the bees made something sweet and sticky bring it to the hungry bear|honey|fish carrot",
    "someone left a mess on the floor what do we need to clean it up|broom|guitar kite",
  ], [
    "the farmer woke up before the sun what made all that noise|rooster|snail fish", "this hunter has rows and rows of sharp teeth and it lives in the sea|shark|lion whale", "the wizard can not do magic without this give it to him|wand|spoon pencil",
    "nobody could see in the cave so the explorer switched on her bright trusty tool|flashlight|hammer compass", "this creature begins life as a tiny egg becomes a caterpillar and then grows wings|butterfly|bird bee",
    "the scientist wanted to study a very small bug which tool makes tiny things look large|microscope|telescope ladder", "the sailor was lost he needed the tool with a needle that always points north|compass|clock anchor",
    "the prince needs something to protect him from the dragon's fire give it to him|shield|crown wand", "the enormous animal lifted water with its trunk and sprayed the thirsty tree bring the animal to the tree|elephant|hippo giraffe",
    "the chef has bread and tomato but something is missing from the pizza find it|cheese|banana cake",
  ]].map((l) => l.map((x) => x.split("|")));
  // Letters that look alike, and little words that stand in every line, by the step at which he can read them.
  const LOOK = "bdpq mnuh aoec iltj vwyx fktr sagq zsx".split(" "), LITTLE = ["in it at an", "on and can not got did am", "up red big run hot get but let him"].map((s) => s.split(" "));
  // Who sits on what, in a line that he reads.
  const WHO = "ant cat dog pig rat ram duck hen bug frog fish chick crab skunk sloth shrimp".split(" "), ON = "mat map cap mop pot sock pan tin hut log bed bus box van hat shop truck sled tent brick".split(" ");
  const face = (w) => (THINGS.includes(w) ? { thing: w } : { picture: w });
  const pick = (r, c, list) => (list.includes(c.want) ? c.want : one(r, list.filter((x) => !c.used.includes(x))) || one(r, list)); // Something new while there is something new. want: what has to come back today.
  const hear = (k) => (r, c) => { const g = HEAR[k].find((x) => x.includes(c.want)) || one(r, HEAR[k]), w = pick(r, c, g), l = mix(r, [w, ...mix(r, g.filter((x) => x !== w)).slice(0, 2)]); return { say: ["find", "the", w], board: { show: "ear" }, faces: l.map((x) => ({ picture: x })), right: l.indexOf(w), yes: [w], key: w, know: ["h:" + w], help: "again" }; };
  const noise = (k) => (r, c) => { const w = pick(r, c, NOISE[k]), l = mix(r, [w, ...mix(r, NOISE[k].filter((x) => x !== w)).slice(0, 2)]), s = "!" + w; return { say: SHORT.includes(w) ? [s, s] : [s], then: k ? ["what", "is", "it"] : ["who", "am", "i"], board: { show: "ear" }, faces: l.map((x) => ({ picture: x })), right: l.indexOf(w), yes: [w], key: w, know: ["h:" + w], help: "again" }; };
  const riddle = (k) => (r, c) => { const w = pick(r, c, RIDDLES[k].map((x) => x[1])), [q, , not] = RIDDLES[k].find((x) => x[1] === w), l = mix(r, [w, ...not.split(" ")]); return { say: [q], board: { show: "ear" }, faces: l.map((x) => ({ picture: x })), right: l.indexOf(w), yes: [w], key: w, know: ["h:" + w], help: "again" }; };
  // Only by its look: no sound is needed for it. Of the three, two look much like the third. big: the capital stands on the board.
  const same = (list, big) => (r, c) => { const l = pick(r, c, [...list]), f = mix(r, [l, ...mix(r, [...new Set(LOOK.filter((g) => g.includes(l)).join(""))].filter((x) => x !== l)).slice(0, 2)]); return { say: ["find", "the", "same"], board: { show: "letter", text: big ? l.toUpperCase() : l }, faces: f.map((x) => ({ text: x })), right: f.indexOf(l), yes: c.can(Path.heard(l)) ? ["@" + l] : ["the", "same"], key: l, help: "same" }; };
  const print = (r, c) => { const all = NOUNS.flat(), w = pick(r, c, all), l = Path.choices(w, all, r); return { say: ["find", "the", "same"], board: { show: "print", word: w }, faces: l.map((x) => ({ text: x })), right: l.indexOf(w), yes: [w], key: w, help: "same" }; };
  const ears = (kind, level) => (r, c) => { const q = Ears[kind](level, c.before, r); c.before.push(q); return { say: Ears.ASK[kind], then: [q.lead], board: { show: "picture", word: q.lead, speaks: true }, faces: q.names.map((x) => ({ picture: x, speaks: true })), right: q.names.indexOf(q.want), yes: [q.lead, q.want], key: q.want, help: "listen" }; };
  // The letters of a step, by their sound. Beside them one he may mix up, when he has met it.
  const letter = (r, c) => { const l = pick(r, c, c.letters), pool = mix(r, c.met.filter((x) => x.length === 1 && Path.heard(x) !== Path.heard(l))), alike = pool.find((x) => Ears.alike(x, l)), list = mix(r, [l, ...[alike, ...pool.filter((x) => x !== alike)].filter(Boolean).slice(0, 2)]); return { say: ["find"], then: ["@" + l], board: { show: "ear" }, faces: list.map((x) => ({ text: x })), right: list.indexOf(l), yes: ["@" + l], key: l, know: ["l:" + l], help: "again" }; };
  // New letters: he sees and hears one, then he only hears it, and at the end he tells the two apart. After a wrong wall it stands on the board.
  const meet = (r, c) => {
    const n = c.used.length % 6, [a, b] = c.letters, l = [a, a, b, b, a, b][n], see = n === 0 || (n === 2 && c.fresh.includes(b)), like = LOOK.filter((g) => g.includes(l)).join("");
    const pool = mix(r, c.met.filter((x) => Path.heard(x) !== Path.heard(l) && !Ears.alike(x, l) && !like.includes(x))), f = mix(r, [...new Set([l, ...(n > 2 ? [l === a ? b : a] : []), ...pool])].slice(0, 3));
    return { id: `${l}${n}`, know: see ? [] : ["l:" + l], meets: c.fresh.includes(l) ? l : "", say: see ? ["@" + l, "find", "the", "same"] : ["find"], then: ["@" + l], board: { show: see ? "letter" : "ear", text: l }, faces: f.map((x) => ({ text: x })), right: f.indexOf(l), yes: ["@" + l], key: l, help: see ? "again" : "look" };
  };
  // Two for one run, that neither look nor sound alike: both new, or the new one and the last he met.
  const pair = (fresh, known) => { const [a] = fresh, fit = (x) => Path.heard(x) !== Path.heard(a) && !Ears.alike(x, a) && !LOOK.some((g) => g.includes(a) && g.includes(x)), b = fresh.find(fit); return { fresh: b ? [a, b] : [a], letters: [a, b || [...known].reverse().find(fit)] }; };
  const next = (r, c) => pick(r, c, c.words);
  // He reads the word and finds what it says; or he sees it and finds the word. The others look as much like it as they can.
  const LOOK_AT = ["look", "find", "it"]; // What to do, never what it says.
  const read = (r, c) => { const w = next(r, c), l = Path.choices(w, c.all, r); return { say: LOOK_AT, board: { show: "word", word: w }, faces: l.map(face), right: l.indexOf(w), yes: [w], key: w, know: ["r:" + w], help: "sounds" }; };
  const seek = (r, c) => { const w = next(r, c), l = Path.choices(w, c.all, r); return { say: [w], board: { show: "picture", word: w, speaks: true }, faces: l.map((x) => ({ text: x })), right: l.indexOf(w), yes: [w], key: w, know: ["r:" + w], help: "sounds" }; };
  const small = (r, c) => { const w = next(r, c), l = Path.choices(w, c.all, r); return { say: [w], board: { show: "ear" }, faces: l.map((x) => ({ text: x })), right: l.indexOf(w), yes: [w], key: w, know: ["r:" + w], help: "sounds" }; };
  // He reads a whole line and finds its picture. In each of the other two one word is different, so that he has to read both.
  const line = (r, c) => {
    const who = c.all.filter((w) => WHO.includes(w)), on = c.all.filter((w) => ON.includes(w));
    let a, b;
    do [a, b] = [one(r, who), one(r, on)]; while (![a, b].some((w) => c.words.includes(w)));
    const all = mix(r, [[a, b], [a, one(r, on.filter((x) => x !== b))], [one(r, who.filter((x) => x !== a)), b]]), words = [/^[aeiou]/.test(a) ? "an" : "a", a, "on", "a", b];
    return { say: LOOK_AT, board: { show: "line", words }, faces: all.map((p) => ({ pair: p })), right: all.findIndex((p) => p[0] === a && p[1] === b), yes: words, key: `${a} ${b}`, know: ["r:" + a, "r:" + b], help: "line" };
  };
  // What a run with letters needs: `step` of the reading path; at least so many words or letters that he has met and that can be heard.
  const WORDS = [
    ["hear1", "Hear a word, find it: every day", hear(0)],
    ["noise1", "Listen: who is that?", noise(0)],
    ["start1", "Begins the same", ears("start", 2)],
    ["same1", "Find the same letter", same("abcdefghijklmnopqrstuvwxyz")],
    ["hear2", "Hear a word, find it: more words", hear(1)],
    ["rhyme1", "Rhymes", ears("rhyme", 2)],
    ["letters1", "The sounds of s a t p i n", letter, { step: 1, letters: true, sound: true }],
    ["little1", "Little words: in, it, at", small, { step: 1, little: true }],
    ["read1", "Read a word, find the thing", read, { step: 1 }],
    ["noise2", "Listen: what is it?", noise(1)],
    ["same2", "Find the same word", print],
    ["hear3", "Hear a word, find it: sea, music, castle", hear(2)],
    ["seek1", "See a thing, find the word", seek, { step: 1 }],
    ["riddle1", "Riddles", riddle(0)],
    ["start2", "Begins the same, sounds that are close", ears("start", 3)],
    ["meet2", "New letters: m, d, g, o, c, k", meet, { step: 2, meet: true }],
    ["letters2", "The sounds of m d g o c k", letter, { step: 2, letters: true, sound: true }],
    ["big1", "Big letters and small letters", same("abdefghijlmnqrty", true)],
    ["little2", "Little words: on, and, not", small, { step: 2, little: true }],
    ["read2", "Read: cat, dog, map", read, { step: 2 }],
    ["rhyme2", "Rhymes, one is a trick", ears("rhyme", 3)],
    ["seek2", "Find the word: cat, dog, map", seek, { step: 2 }],
    ["hear4", "Hear a word, find it: rare words", hear(3)],
    ["line2", "Read a line: a cat on a mat", line, { step: 2, line: true }],
    ["riddle2", "Riddles, harder", riddle(1)],
    ["meet3", "New letters: e, u, r, h, b, f, l", meet, { step: 3, meet: true }],
    ["letters3", "The sounds of e u r h b f l", letter, { step: 3, letters: true, sound: true }],
    ["little3", "Little words: up, red, big", small, { step: 3, little: true }],
    ["read3", "Read: hen, sun, duck", read, { step: 3 }],
    ["seek3", "Find the word: hen, sun, duck", seek, { step: 3 }],
    ["line3", "Read a line: a hen on a log", line, { step: 3, line: true }],
    ["meet4", "New letters: j, v, w, x, y, z", meet, { step: 4, meet: true }],
    ["letters4", "The sounds of j v w x y z", letter, { step: 4, letters: true, sound: true }],
    ["read4", "Read: fox, web, van", read, { step: 4 }],
    ["seek4", "Find the word: fox, web, van", seek, { step: 4 }],
    ["meet5", "New letters: sh, ch, th", meet, { step: 5, meet: true }],
    ["read5", "Read: ship, frog, truck", read, { step: 5 }],
    ["seek5", "Find the word: ship, frog, truck", seek, { step: 5 }],
    ["line5", "Read a line: a frog on a truck", line, { step: 5, line: true }],
  ];

  // ---------- spelling ----------
  // One wall for each sound. Beside the right letter stand two others he has met; for the vowel another vowel first.
  function wall(r, c, l, more) {
    const vowel = (x) => Path.VOWELS.includes(x), pool = mix(r, c.met.filter((x) => x.length === 1 && Path.heard(x) !== Path.heard(l) && x !== l)), same = pool.filter((x) => vowel(x) === vowel(l)), list = mix(r, [l, ...[...same.slice(0, vowel(l) ? 2 : 1), ...pool.filter((x) => !same.includes(x)), ...same.slice(1)].filter((x, i, a) => a.indexOf(x) === i).slice(0, 2)]);
    return { faces: list.map((x) => ({ text: x })), right: list.indexOf(l), yes: ["@" + l], help: "sound", ...more };
  }
  // The whole word, letter by letter, or only one place in it.
  const spell = (r, c) => { const w = next(r, c), parts = Path.sounds(w); return parts.map((l, i) => wall(r, c, l, { say: i ? [] : [w], board: { show: "slots", word: w, parts, at: i, plain: c.little }, last: i === parts.length - 1, key: w, know: ["s:" + w], ...(i === parts.length - 1 ? { yes: ["@" + l, w] } : {}) })); };
  // Only its first or its last sound, of any toy he knows by name: he need not be able to read the rest. By ear and by letter: kite ends with neither.
  const vowels = { a: "ant apple axe anchor ambulance astronaut", e: "egg elephant elf", o: "octopus otter", u: "umbrella" }, FIRST = { ...Object.fromEntries(Object.entries(Ears.START).filter(([l]) => l.length === 1)), ...Object.fromEntries(Object.entries(vowels).map(([l, w]) => [l, w.split(" ")])) };
  const LAST = Object.fromEntries(Object.entries({ t: "cat hat bat rat goat boat nut robot rocket carrot parrot basket", p: "cup map cap ship sheep lamp soup shop", n: "sun pan hen pen van moon train crown lion dragon penguin dolphin", s: "bus octopus cactus", d: "bed bread bird cloud sled", g: "dog pig frog bug bag", m: "drum broom worm", k: "duck sock clock truck book milk shark", b: "crab web", l: "owl seal snail", r: "bear star tiger car" }).map(([l, w]) => [l, w.split(" ")]));
  const edge = (list, where) => (r, c) => {
    const at = (l) => (list[Path.heard(l)] || []).filter((w) => (where === "last" ? w.endsWith(l) : w.startsWith(l))), can = c.letters.filter((l) => at(l).length), fresh = can.filter((l) => !c.used.slice(-2).some((w) => at(l).includes(w))), l = one(r, fresh.length ? fresh : can), w = one(r, at(l).filter((x) => !c.used.includes(x))) || one(r, at(l));
    return wall(r, c, l, { say: [w], board: { show: "slots", word: w, parts: [l], at: 0, where }, key: w, know: ["l:" + l], yes: ["@" + l, w] });
  };
  // The vowel in the middle.
  const middle = (r, c) => { const w = next(r, c), parts = Path.sounds(w), at = parts.findIndex((l) => Path.VOWELS.includes(l)); return wall(r, c, parts[at], { say: [w], board: { show: "slots", word: w, parts, at, full: true }, key: w, know: ["l:" + parts[at]], yes: ["@" + parts[at], w] }); };
  const SPELL = [
    ["first1", "The first sound: sun, tiger, ant", edge(FIRST, "first"), { step: 1, letters: true }],
    ["last1", "The last sound: cat, bus, sun", edge(LAST, "last"), { step: 1, letters: true }],
    ["little1", "Spell: in, it, at", spell, { step: 1, stops: 3, little: true }],
    ["spell1", "Spell: pan, tin, ant", spell, { step: 1, stops: 3 }],
    ["first2", "The first sound: moon, dog, key", edge(FIRST, "first"), { step: 2, letters: true }],
    ["middle2", "The sound in the middle: map, mop, pig", middle, { step: 2 }],
    ["spell2", "Spell: cat, dog, map", spell, { step: 2, stops: 3 }],
    ["first3", "The first sound: hat, robot, fish", edge(FIRST, "first"), { step: 3, letters: true }],
    ["middle3", "The sound in the middle: hen, sun, duck", middle, { step: 3 }],
    ["little3", "Spell: up, red, big", spell, { step: 3, stops: 3, little: true }],
    ["spell3", "Spell: hen, sun, duck", spell, { step: 3, stops: 3 }],
    ["spell4", "Spell: fox, web, van", spell, { step: 4, stops: 3 }],
    ["spell5", "Spell: ship, frog, truck", spell, { step: 5, stops: 3 }],
  ];
  const ROADS = { numbers: NUMBERS, words: WORDS, spell: SPELL }, key = (road, i) => `${road}:${road === "world" ? i : ROADS[road]?.[i][0] || "today"}`;

  // ---------- what he can play ----------
  const twin = (l) => l.length === 2 && l[0] === l[1]; // ff sounds and looks like f: it comes with it.
  // The letters he has met after a run brought new ones.
  function learned(store, letters) {
    const met = [...Path.met(store), ...letters];
    return [...new Set([...(Array.isArray(store.met) ? store.met : []), ...letters, ...Path.LETTERS.filter((l) => twin(l) && met.includes(l[0]))])];
  }
  // What he has met, which of it can be heard, and whether a word is made of letters he has met. To read or to spell a word nobody has to have recorded its sounds; a question asked by a sound alone needs them.
  function knows(store, can) {
    const met = Path.met(store), hears = (l) => Path.STEPS[0].letters.includes(l) || can(Path.heard(l));
    return { met, hears, known: met.filter((l) => l.length === 1), fits: (w) => Path.sounds(w).every((l) => met.includes(l)) };
  }
  // store: what the lessons keep (learn-path): the letters he has met. can(letter): its sound can be heard.
  // sound: it asks by the sound alone, so a person has to have recorded it. Without the letters a run is not there yet. The lessons bring those of the first two steps, a word at a time, and so do the runs with
  // new letters. Such a run is there when he has all of the step before, a person has recorded them, and nothing else was new today (metDay).
  function needs(road, i, store = {}, can = () => false) {
    const n = ROADS[road][i][3];
    if (!n) return {};
    const { met, hears, known, fits } = knows(store, can);
    if (n.meet) {
      const fresh = Path.STEPS[n.step - 1].letters.filter((l) => !met.includes(l) && !twin(l) && hears(l));
      return fresh.length && !(store.today && store.metDay === store.today) && Path.STEPS.slice(0, n.step - 1).every((s) => s.letters.every((l) => met.includes(l))) ? { met: known, ...pair(fresh, known), meet: true } : null;
    }
    const from = n.little ? LITTLE : NOUNS, all = from.slice(0, n.step).flat().filter(fits), words = from[n.step - 1].filter(fits), letters = Path.STEPS[n.step - 1].letters.filter((l) => l.length === 1 && (!n.sound || can(Path.heard(l))) && known.includes(l) && (!n.sound || can(Path.heard(l))));
    const line = !n.line || (["o", "n"].every((l) => known.includes(l)) && [WHO, ON].every((l) => all.filter((w) => l.includes(w)).length > 1));
    return line && (n.letters ? letters.length >= 3 : words.length >= 3) ? { met: known, all, words, letters, little: !!n.little } : null;
  }
  // The six walls of a run, or the three words. In the later runs two of them come back from before.
  function make(road, i, { store, can, r = Math.random } = {}) {
    // Hear a number and find the group, then count the same quantities in a new order.
    if (road === "numbers" && i === 0) {
      const first = mix(r, [1, 2, 3]), again = mix(r, [1, 2, 3]);
      return [...first.map(n => matchGroup(r, n, 3)), ...again.map(n => ({ ...count(r, n, { dice: true }), ...digits(mix(r, [1, 2, 3]), n) }))].map(q => ({ ...q, know: ["n:look"] }));
    }
    const [, , f, n] = ROADS[road][i], stops = n?.stops || STOPS, own = { used: [], before: [], can: can || (() => false), ...needs(road, i, store, can) }, out = [], seen = new Set();
    let last = "";
    const old = road === "numbers" && i > 1 ? mix(r, [1, 2, 3, 4, 6].filter((d) => i - d >= 0)).slice(0, 2).map((d) => i - d) : [], at = old.length ? [2, 4] : [];
    for (let s = 0; s < stops; s++) {
      const back = at.indexOf(s), g = back >= 0 && old[back] !== undefined ? ROADS[road][old[back]][2] : f;
      let q, tries = 0;
      do q = g(r, own); while (++tries < 60 && (id(q) === last || (tries < 30 && seen.has(id(q))))); // Never the same twice while there is something else, and never at once.
      seen.add((last = id(q)));
      const first = Array.isArray(q) ? q[0] : q;
      if (first.key) own.used.push(first.key);
      out.push(...[].concat(q).map((x) => (road === "numbers" ? { ...x, know: ["n:" + (g === f ? ROADS[road][i] : ROADS[road][old[back]])[0]] } : x)));
    }
    return out;
  }
  // ---------- the worlds he picks (data/learn-worlds.js) ----------
  // Once found it stays found, whatever he misses later.
  const found = (all, w) => ["h:", "r:", "s:"].some((k) => all[k + w]);
  // He hears a thing and finds it between two others of its world, first those he has found already. None of the three can be mistaken for another.
  function inWorld(r, x, { words }, all) {
    const l = [x];
    for (const y of [...mix(r, words.filter((y) => found(all, y))), ...mix(r, words.slice(0, 12)), ...words]) if (l.length < 3 && !l.some((z) => z === y || Worlds.alike.some((g) => g.includes(y) && g.includes(z)))) l.push(y);
    const f = mix(r, l);
    return { say: ["find", "the", x], board: { show: "ear" }, faces: f.map((y) => ({ picture: y })), right: f.indexOf(x), yes: [x], key: x, know: ["h:" + x], help: "again" };
  }
  // Six stops in one world. Up to four things he does not know there yet, what he missed first, then from every day to rare; more only while he knows too few.
  // In between what he knows: its name, its real sound, a riddle; with his letters he reads two of them, and spells one that he has read.
  function world(w, all, store, can, day, r = Math.random) {
    const { known, fits } = knows(store, can), n = (k, x) => all[`${k}:${x}`]?.[0] || 0, low = (k) => (a, b) => n(k, a) - n(k, b), words = NOUNS.flat().filter(fits), c = (x) => ({ used: [], before: [], can, met: known, words, all: words, want: x });
    const knew = mix(r, w.words.filter((x) => n("h", x) || n("r", x) || n("s", x))), mine = words.length < 3 ? [] : knew.filter((x) => words.includes(x));
    const writes = mine.filter((x) => n("r", x)).sort(low("s")).slice(0, 1), reads = mine.filter((x) => !writes.includes(x)).sort(low("r")).slice(0, 2), room = STOPS - writes.length - reads.length;
    const waits = (x) => (all["h:" + x]?.[2] <= day ? 0 : 1), old = knew.filter((x) => !writes.includes(x) && !reads.includes(x)).sort((a, b) => waits(a) - waits(b) || low("h")(a, b));
    const left = w.words.filter((x) => !knew.includes(x)), fresh = [...left.filter((x) => found(all, x)), ...left.filter((x) => !found(all, x))].slice(0, Math.min(room, Math.max(4, room - old.length)));
    const again = (x) => { const k = NOISE.findIndex((l) => l.includes(x)), m = RIDDLES.findIndex((l) => l.some((y) => y[1] === x)); return one(r, [() => inWorld(r, x, w, all), ...(k < 0 ? [] : [() => noise(k)(r, c(x))]), ...(m < 0 || n("h", x) <= m ? [] : [() => riddle(m)(r, c(x))])])(); };
    const easy = [...mix(r, [...old.slice(0, room - fresh.length).map(again), ...reads.map((x) => (r() < 0.5 ? read : seek)(r, c(x)))]), ...writes.map((x) => spell(r, c(x)).map((q) => ({ ...q, road: "spell" })))], news = fresh.map((x) => inWorld(r, x, w, all)), out = [];
    while (easy.length || news.length) out.push(...[].concat(easy.shift() || []), ...[].concat(news.shift() || []));
    return out.map((q) => ({ road: "words", ...q }));
  }
  // Today's race: what he missed and what has waited long enough (learn-know.js) comes back, wherever he met it: a sound, a word to read, to spell or to
  // understand, a kind of sum. At most three that he missed, each after one that he can do, and one word to spell. With fewer than three waiting there is no race.
  function today(all, store, can, day, r = Math.random) {
    const { known, fits } = knows(store, can), little = LITTLE.flat(), waits = Know.due(all, day), out = [], own = { used: [], before: [], can, met: known };
    let spelled = false;
    // One question for it, as it was asked before. Nothing while it can not be asked.
    function again(id) {
      const kind = id[0], want = id.slice(2), [road, name] = kind === "n" ? ["numbers", want] : all[id][3].split(":"), i = ROADS[road]?.findIndex((x) => x[0] === name) ?? -1, c = { ...own, want };
      if (kind === "l") return known.includes(want) ? [letter(r, { ...c, letters: [want] })] : [];
      if (kind === "h" && i < 0) { const w = Worlds.find((x) => x.words.includes(want)); return w ? [inWorld(r, want, w, all)] : []; } // Found in a world.
      if (kind === "h" || kind === "n") return i < 0 ? [] : [ROADS[road][i][2](r, c)];
      const words = (little.includes(want) ? little : NOUNS.flat()).filter(fits);
      if (!words.includes(want) || words.length < 3 || (kind === "s" && spelled)) return [];
      return kind === "s" ? ((spelled = true), spell(r, { ...c, words, little: little.includes(want) })) : [(little.includes(want) ? small : r() < 0.5 ? read : seek)(r, { ...c, words, all: words })];
    }
    // So many of them, one kind after the other.
    function take(ids, n) {
      const kinds = [..."lrnsh"].map((k) => ids.filter((id) => id[0] === k)), list = [];
      for (let i = 0; i < ids.length && list.length < n; i++) for (const k of kinds) if (k[i] && list.length < n) { const q = again(k[i]); if (q.length) list.push(q.map((x) => ({ ...x, know: [k[i]], road: { n: "numbers", s: "spell" }[k[i][0]] || "words" }))); }
      return list;
    }
    const missed = take(waits.filter((id) => !all[id][0]), 3), old = take(waits.filter((id) => all[id][0]), STOPS - missed.length);
    if (missed.length + old.length < 3) return null;
    old.push(...take(mix(r, Object.keys(all).filter((id) => all[id][0] && !waits.includes(id))), STOPS - missed.length - old.length)); // What he can do, in between.
    while (missed.length || old.length) out.push(...(old.shift() || []), ...(missed.shift() || []));
    return out;
  }
  const id = (q) => { const f = Array.isArray(q) ? q[0] : q; return f.id || f.key || JSON.stringify([f.n, f.board.show, f.board.a, f.board.list]); };

  // ---------- points, stars, levels ----------
  // runs: { "numbers:look": [times, most right at the first try, day of the last full prize] }.
  const clean = (s) => { const o = s && typeof s === "object" && !Array.isArray(s) ? s : {}, runs = {}; for (const [k, v] of Object.entries(o.runs && typeof o.runs === "object" ? o.runs : {})) if (Array.isArray(v) && v.length === 3 && v.every((x) => Number.isInteger(x) && x >= 0)) runs[k] = v; return { points: Number.isInteger(o.points) && o.points > 0 ? o.points : 0, seen: Number.isInteger(o.seen) && o.seen > 1 ? o.seen : 1, toy: typeof o.toy === "string" ? o.toy : "max", paint: Object.fromEntries(Object.entries(o.paint || {}).filter(([, c]) => /^#[0-9a-f]{6}$/.test(c))), ...Object.fromEntries(["ahead", "at", "leap"].map((x) => [x, Object.fromEntries(Object.entries(o[x] || {}).filter(([k, n]) => ROADS[k] && Number.isInteger(n)))])), runs }; };
  const stars = (s, k) => { const m = s.runs[k]?.[1]; return m === undefined ? 0 : m >= STOPS ? 3 : m >= OPEN ? 2 : 1; };
  const done = (s, k) => stars(s, k) > 1 || (s.runs[k]?.[0] || 0) >= 3; // Went well, or often enough.
  // His place on each road (at), and how far his next step goes (leap). Nobody is asked how far he is: he starts at BEGIN, and his driving does the rest.
  // All right at the first try: on, and twice as far each time. Five: the next one, and half as far. Three or four: the same once more, three times at the most.
  // Two or fewer, as many as by luck: back to easier ones, further each time.
  const BEGIN = { numbers: "look", words: "rhyme1", spell: "first1" }, MOST = 8;
  function place(road, s) {
    if (Number.isInteger(s.at?.[road])) return s.at[road];
    return Math.max(ROADS[road].findIndex(([k]) => k === BEGIN[road]), ...ROADS[road].map((_, i) => (done(s, key(road, i)) ? i + 1 : 0))); // He drove here before there were places.
  }
  // The scale all games share (Grow, next/engine/grow.js) says at which step he goes on. Is his place on another step, because another game took him on or back, then he goes on at the first race
  // of the new one; in reading at the one where he reads. After a race the scale goes along with him.
  const READS = { 3: "read1", 4: "read2", 5: "read3", 6: "read4", 7: "read5" };
  const Grow = () => (node ? globalThis : root).Grow, steps = (road) => { const G = Grow(), game = "road:" + road; return G ? G.STEPS[G.kindOf(game)][game] : null; }, stepAt = (road, i) => steps(road)[Math.min(i, steps(road).length - 1)];
  function along(s) {
    if (!Grow()) return s;
    const at = { ...s.at };
    for (const road of Object.keys(ROADS)) {
      const l = steps(road), i = place(road, s);
      if (!Number.isInteger(at[road]) && stepAt(road, i) > Grow().place("road:" + road)) Grow().raced(road, stepAt(road, i)); // What he drove before there was one scale counts.
      const step = Grow().place("road:" + road), near = Math.max(...l.filter((x) => x <= step));
      if (stepAt(road, i) !== near) at[road] = road === "words" && READS[near] ? ROADS.words.findIndex(([k]) => k === READS[near]) : l.indexOf(near);
    }
    return { ...s, at };
  }
  function tell(road, i, right, s) {
    if (!Grow() || !ROADS[road]) return;
    const his = Grow().place("road:" + road), step = stepAt(road, i);
    Grow().raced(road, stepAt(road, place(road, s)), right >= STOPS && step >= his, right < 3 && step <= his);
  }
  function onto(s, road, i, right, store, can) {
    const leap = s.leap?.[road] || 2, at = place(road, s), l = ROADS[road].map((_, n) => n).filter((n) => n === i || needs(road, n, store, can)), p = l.indexOf(i);
    let by = 0, next = 1;
    if (road === "numbers" && i < 4 && right >= OPEN) by = 1;
    else if (right >= STOPS) { by = Math.max(1, leap); next = Math.min(MOST, by * 2); }
    else if (right >= OPEN || (right > 2 && s.runs[key(road, i)]?.[0] >= 3)) { by = 1; next = Math.max(1, leap >> 1); }
    else if (right < 3) { by = leap < 0 ? leap : -Math.max(2, leap >> 1); next = Math.max(-MOST, by * 2); }
    const news = by > 1 ? l.slice(p + 1, p + by).find((n) => ROADS[road][n][3]?.meet) : undefined, to = news ?? (by < 0 ? l[Math.max(0, p + by)] : l[p + by] ?? l.at(-1) + 1); // New letters are never leapt over.
    return { ...s, at: { ...s.at, [road]: by > 0 ? Math.max(at, to) : by < 0 ? Math.min(at, to) : at }, leap: { ...s.leap, [road]: next } };
  }
  // The runs of a road: [{ i, key, title, stars, there, done, open }]. A run whose letters he has not met is passed over. ahead: how far a grown-up has opened the road.
  function map(road, s, store, can) {
    const far = Math.max(place(road, s), s.ahead?.[road] ?? -1);
    return ROADS[road].map(([, title], i) => { const k = key(road, i), need = needs(road, i, store, can); return { i, key: k, title, stars: stars(s, k), there: !!need, done: done(s, k) && !need?.meet, open: !!need && (i <= far || !!s.runs[k]) }; });
  }
  // Where he goes on: at his place. Beyond the last one that is there, among the last eight the one he drove least.
  function onward(road, s, store, can) {
    const l = map(road, s, store, can).filter((m) => m.there), at = place(road, s);
    return (l.find((m) => m.i >= at) || l.slice(-8).sort((a, b) => (s.runs[a.key]?.[0] || 0) - (s.runs[b.key]?.[0] || 0))[0])?.i ?? null;
  }
  // The roads in turn, numbers every second time: [road, i]. So one way leads through all of it.
  const TURN = ["numbers", "words", "numbers", "spell"];
  function follows(s, store, can) {
    const n = Object.entries(s.runs).reduce((sum, [k, v]) => sum + (ROADS[k.split(":")[0]] ? v[0] : 0), 0), road = TURN[n % TURN.length];
    return [road, onward(road, s, store, can) ?? 0];
  }
  const prize = (first) => (first ? 10 : 4), ENDS = 10, ALL = 20;
  // right: how many of STOPS at the first try. earned: the points of the walls. The same run a second time today brings only the finish, unless there was something new in it.
  function finish(s, k, right, earned, day, more = k === key("mix"), store = {}, can = () => false) {
    const old = s.runs[k] || [0, 0, 0], full = old[2] !== day, points = (full || more ? earned + (right >= STOPS ? ALL : 0) : 0) + ENDS, was = level(s.points);
    const [road, run] = k.split(":"), i = ROADS[road]?.findIndex((x) => x[0] === run) ?? -1, ran = { ...s, points: s.points + points, runs: { ...s.runs, [k]: [old[0] + 1, Math.max(old[1], right), day] } }, now = i < 0 ? ran : onto(ran, road, i, right, store, can);
    return { store: now, points, up: level(now.points) - was, stars: right >= STOPS ? 3 : right >= OPEN ? 2 : 1 };
  }
  const from = (n) => 30 * (n - 1) * n; // Level 2 after 60 points, one good run; then 180, 360, 600 …
  const level = (points) => { let n = 1; while (from(n + 1) <= points) n++; return n; };
  const part = (points) => { const n = level(points); return (points - from(n)) / (from(n + 1) - from(n)); };
  // What each level brings. A toy, more colours for all of them, a trick.
  const GIFTS = [{ level: 1, toy: "max" }, { level: 2, toy: "dragon" }, { level: 3, paint: ["#e23b2e", "#2f7fd6", "#ffb81f"] }, { level: 4, toy: "jet" }, { level: 5, paint: ["#35a95b", "#8c5fd0"] }, { level: 6, toy: "rex" }, { level: 7, paint: ["#ff7fae", "#22b8c4"] }, { level: 8, toy: "scoop" }, { level: 9, paint: ["#2b2f3a", "#f2f4f7"] }, { level: 11, paint: ["#d9a521"] }, { level: 13, paint: ["#0f6b4f", "#5a2fd0"] }, { level: 15, paint: ["#ff3d8b", "#7be0d0"] }];
  const toys = (n) => GIFTS.filter((g) => g.toy && g.level <= n).map((g) => g.toy), paints = (n) => GIFTS.filter((g) => g.paint && g.level <= n).flatMap((g) => g.paint);
  // After a wrong wall they count together, and how many it is he says himself: the last step stays silent when it is the answer. A number he only has to find was said to him already.
  const counted = (q, steps) => steps.map((s, i) => (i === steps.length - 1 && q.know?.[0]?.startsWith("n:") && q.board.show !== "ear" && s.say.join(" ") === q.yes.join(" ") ? { ...s, say: [] } : s));
  const api = { STOPS, OPEN, ROADS, today, world, found, counted, NOUNS, LITTLE, RIDDLES, NOISE, THINGS, HEAR, GIFTS, key, name, make, needs, clean, stars, done, place, along, tell, stepAt, map, onward, follows, prize, finish, learned, from, level, part, toys, paints };
  if (node) module.exports = api;
  else root.LearnRun = api;
})(this);
