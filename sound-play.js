/* Four listening games in Read: he hears, and answers with his hands.
   "Rhyme time": he hears cat, and finds the toy that sounds like it: hat.
   "Same start": he hears ball, and finds the toy that begins the same: bear.
   "Word drum": he taps a drum once for each beat of a word: but-ter-fly.
   "Find the letter": a parrot says the sound of a letter, and he finds it. Only letters he has met, whose sound a parent recorded (own-sounds.js):
   nothing else pretends to be a letter sound, and without them this game is not offered.
   The rules and whole games are tested in tests/sound-play.cjs; all waiting is counted in stage frames. */
(function (root) {
  "use strict";
  // Grouped by ear, not by spelling: cat and key begin the same, chick does not. Blends (frog, train) are left out.
  const START = {
    b: "ball bear bee bug bus bed bird boat book bat box bag bike bell banana balloon bucket bone",
    p: "pig pie pear panda pen penguin pizza pan peach parrot potato pumpkin",
    d: "dog duck deer door dolphin donut dinosaur", t: "tiger turtle taxi tent teddy tomato turkey taco tower",
    k: "cat cow car cake cup corn camel key candy cookie coat kite kiwi koala cap kangaroo", g: "goat gift guitar ghost gorilla",
    s: "sun sock seal soup soap salt", sh: "sheep ship shell shoe shirt shark", ch: "chick chair cheese cherry",
    j: "jar juice jellyfish giraffe", f: "fox fish feather", v: "van violin vampire volcano", h: "hen horse hat house hippo hut helicopter heart",
    m: "mouse moon monkey map milk mask melon mushroom", n: "nest nut noodles ninja", l: "lion log leaf lamp lemon ladder lock lobster",
    r: "rat rocket rabbit robot rose ring", w: "wolf web worm wave waffle wizard",
  };
  for (const s in START) START[s] = START[s].split(" ");
  // Sounds of one family are easily taken for each other.
  const FAMILY = [["b", "p", "d", "t", "k", "g"], ["s", "sh", "ch", "j", "f", "v", "h"], ["m", "n", "l", "r", "w"]];
  // Toys that rhyme, by ear: bear and chair do, bear and gear do not. The key is the vowel they share and the sound after it.
  const RHYME = {
    "a t": "cat hat bat rat", "o g": "dog frog log", "ar r": "car star jar", "ee -": "bee tree key tea", "e n": "hen pen", "o x": "fox box",
    "oa t": "goat boat coat", "ow s": "mouse house", "oo n": "moon spoon balloon raccoon", "o k": "sock clock lock", "ay k": "cake snake",
    "e l": "bell shell", "e d": "bed sled bread", "ay n": "train rain plane", "air r": "bear chair pear", "oa n": "bone phone", "a p": "cap map",
    "u t": "nut hut", "ee l": "seal wheel", "u k": "duck truck", "ay l": "snail whale mail", "i s": "ice rice",
  };
  for (const k in RHYME) RHYME[k] = RHYME[k].split(" ");
  // Letters that look alike, and letters whose sounds are alike. c, k and q have one sound: never two of them in one turn.
  const SOUNDS = ["bpdtgckj", "fvszx", "mnl", "aeiou", "rwy"], ONE = "ckq", SMALL = ["bdpqg", "aceos", "hnmru", "iljtf", "vwyxkz", "sz", "mw", "gj"], CAPITAL = ["bdpr", "cgoq", "efl", "ilt", "hmnw", "uvyw", "kxy", "sz", "ah"];
  const alike = (a, b, big) => [...SOUNDS, ...(big ? CAPITAL : SMALL)].some((g) => g.includes(a) && g.includes(b));
  // Only words whose beats nobody argues about: no camera, no orange, no chocolate.
  const BEATS = [[],
    ["cat", "dog", "pig", "cow", "bus", "sun", "ball", "fish", "duck", "bear", "car", "boat", "hat", "moon", "frog"],
    ["tiger", "monkey", "rabbit", "rocket", "robot", "panda", "zebra", "penguin", "taxi", "pizza", "balloon", "apple", "turtle", "dragon", "candle"],
    ["banana", "dinosaur", "elephant", "butterfly", "kangaroo", "potato", "tomato", "ladybug", "umbrella", "astronaut", "pineapple", "unicorn", "octopus", "gorilla"],
    ["helicopter", "avocado"]];
  const COUNTS = [[], [1, 2], [1, 2, 3], [1, 2, 3], [2, 3, 4]];
  const STEP = [0, 0.4, 0.42, 0.38, 0.34]; // Seconds from beat to beat in the slow recordings.
  const VAGUE = ["teddy", "taxi", "hen", "rat", "ship", "koala", "parrot", "coat", "cup", "lobster", "web", "van", "pan", "plane", "log", "lock", "sled", "cap", "hut", "tea", "mail"]; // He may call it bear, car, chicken: not where he has to name it himself.
  const TWINS = [["rat", "mouse"], ["house", "hut"]]; // Pictures too much alike for one turn.
  const PAUSE = 1.3; // So long without a tap, and he has finished.
  const ASK = { rhyme: ["which", "one", "sounds", "like"], start: ["which", "one", "begins", "the", "same"], beats: ["tap", "the", "drum"], letter: ["find"] };
  const pick = (list, r) => list[Math.floor(r() * list.length)];

  // Same start: 1 two toys far apart, 2 three, 3 one of them sounds alike, 4 four that all do, and he names them himself.
  function start(level, before = [], r = Math.random) {
    const sound = pick(Object.keys(START).filter((s) => !before.slice(-3).some((q) => q.sound === s)), r);
    const clear = (w) => level < 4 || !VAGUE.includes(w);
    const lead = pick(START[sound], r), want = pick(START[sound].filter((w) => w !== lead && clear(w)), r);
    const family = FAMILY.find((f) => f.includes(sound)), used = [sound], names = [want];
    for (let i = 0; i < [1, 2, 2, 3][level - 1]; i++) {
      const near = level === 4 || (level === 3 && !i), s = pick(Object.keys(START).filter((x) => !used.includes(x) && family.includes(x) === near), r);
      used.push(s);
      names.push(pick(START[s].filter((w) => w.slice(-2) !== lead.slice(-2) && clear(w)), r)); // cat and hat are alike in another way.
    }
    for (let i = names.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [names[i], names[j]] = [names[j], names[i]];
    }
    return { kind: "start", level, sound, lead, want, names };
  }
  // Rhyme time: 1 two toys, 2 three, 3 one of them begins like the word but does not rhyme, 4 four, and he names them himself.
  function rhyme(level, before = [], r = Math.random) {
    const clear = (w) => level < 4 || !VAGUE.includes(w), wants = (k, lead) => RHYME[k].filter((w) => w !== lead && clear(w));
    // Another vowel and another end, so that nothing else nearly rhymes.
    const far = (a, b) => a.split(" ").every((part, i) => part !== b.split(" ")[i]);
    const others = (k) => Object.keys(RHYME).filter((x) => far(x, k)).flatMap((x) => RHYME[x].filter(clear).map((w) => [w, x]));
    const begins = (k, lead) => others(k).filter(([w]) => !TWINS.some((t) => t.includes(w) && t.includes(lead)) && Object.values(START).some((l) => l.includes(lead) && l.includes(w)));
    const leads = (k) => RHYME[k].filter((w) => wants(k, w).length && (level < 3 || begins(k, w).length));
    const sound = pick(Object.keys(RHYME).filter((k) => !before.slice(-3).some((q) => q.sound === k) && leads(k).length), r);
    const lead = pick(leads(sound), r), want = pick(wants(sound, lead), r), names = [want], used = [sound];
    const twins = (w) => TWINS.some((t) => t.includes(w) && [lead, ...names].some((x) => x !== w && t.includes(x)));
    for (let i = 0; i < [1, 2, 2, 3][level - 1]; i++) {
      const free = others(sound).filter(([w, k]) => !used.includes(k) && !twins(w)), near = level > 2 && !i ? begins(sound, lead).filter(([w]) => !twins(w)) : [];
      const [w, k] = pick(near.length ? near : free, r);
      used.push(k);
      names.push(w);
    }
    for (let i = names.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [names[i], names[j]] = [names[j], names[i]];
    }
    return { kind: "rhyme", level, sound, lead, want, names };
  }
  // Find the letter: 1 two that differ to the eye and the ear, 2 three, 3 one of them alike, 4 all four alike. A missed one comes back.
  const ABC = [..."abcdefghijklmnopqrstuvwxyz"];
  function letter(level, before = [], r = Math.random, big = false, abc = ABC) {
    const back = before.at(-2), late = before.slice(-Math.min(6, abc.length - 1));
    const sound = back?.miss && abc.includes(back.sound) ? back.sound : pick(abc.filter((c) => !late.some((q) => q.sound === c)), r), used = [sound];
    for (let i = 0; i < [1, 2, 2, 3][level - 1]; i++) {
      const near = level === 4 || (level === 3 && !i), free = abc.filter((c) => !used.includes(c) && !(ONE.includes(c) && used.some((u) => ONE.includes(u))));
      if (!free.length) break;
      const fit = free.filter((c) => alike(c, sound, big) === near);
      used.push(pick(fit.length ? fit : free, r));
    }
    for (let i = used.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [used[i], used[j]] = [used[j], used[i]];
    }
    return { kind: "letter", level, sound, lead: "parrot", say: "@" + sound, want: "@" + sound, names: used.map((c) => "@" + c) };
  }
  // Word drum: he hears the word and finds its beats by himself: 1 up to two, 2 and 3 up to three, 4 longer words at full speed.
  // After a mistake the toy hops them, and after the second one a ring waits for each.
  function beats(level, before = [], r = Math.random) {
    const [a, b] = before.slice(-2), n = pick(COUNTS[level].filter((c) => !(a?.n === c && b?.n === c)), r);
    const fresh = BEATS[n].filter((w) => !before.slice(-6).some((q) => q.lead === w));
    return { kind: "beats", level, n, lead: pick(fresh.length ? fresh : BEATS[n], r), names: ["drum"] };
  }

  function game(kit) {
    const { stage, say, sfx } = kit, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const before = { rhyme: [], start: [], beats: [], letter: [] };
    let q = null, talking = 0;

    // ---------- where the toys stand: worked out each frame, so turning the screen is harmless ----------
    // Upright, the word toy stands behind and the others in front. On a wide screen it stands on the left.
    const at = (x, z, px) => ({ x, z, size: px / stage.place({ x, y: 0, z, size: 1 }).s });
    function plan() {
      const ceiling = q.kind === "beats" ? 140 : 80, high = stage.floor - ceiling, n = q.toys.length, back = 0.12, front = 0.78;
      if (stage.W < high && n > 3) { // Four or more, upright: two rows, so that each is as big as a small finger needs.
        const per = Math.ceil(n / 2), y = [0, 0.5, 0.96].map((z) => stage.place({ x: 0.5, y: 0, z, size: 1 }).y), px = clamp(Math.min((stage.W * 0.82) / per, (y[2] - y[1]) * 1.08), 60, 220);
        const spot = (i) => { const front = i >= per, many = front ? n - per : per; return at((((front ? i - per : i) + 0.5) / many) * 0.84 + 0.08, front ? 0.96 : 0.5, px); };
        return { lead: at(0.5, 0, clamp(Math.min(stage.W * 0.46, (y[0] - ceiling) * 0.8, y[1] - px - ceiling + 30), 60, 260)), spot };
      }
      if (stage.W < high * 1.25) {
        const y1 = stage.place({ x: 0.5, y: 0, z: back, size: 1 }).y, y2 = stage.place({ x: 0.5, y: 0, z: front, size: 1 }).y;
        const big = clamp(Math.min(stage.W * 0.46, (y1 - ceiling) * 0.74), 60, 260), px = clamp(Math.min((stage.W * 0.9) / n, y2 - y1 + big * 0.1), 60, 220);
        return { lead: at(0.5, back, big), spot: (i) => at(((i + 0.5) / n) * 0.92 + 0.04, front, px) };
      }
      const y = stage.place({ x: 0.5, y: 0, z: 0.5, size: 1 }).y, px = clamp(Math.min((y - ceiling) * (q.kind === "beats" ? 0.92 : 0.74), (stage.W * 0.9) / (n + 1.6)), 60, 280), small = Math.min(px, ((stage.W * 0.64) / n) * 0.78); // Long ones, a goat or a sled, stay clear of each other.
      return { lead: at(q.kind === "beats" ? 0.32 : 0.15, 0.5, px), spot: (i) => (q.kind === "beats" ? at(0.68, 0.5, px) : at(0.32 + ((i + 0.5) / n) * 0.64, 0.5, small)) };
    }
    const hop = (t) => t && (t.up = 1), lift = (t) => Math.sin(t.up * Math.PI) * t.it.size * (kit.calm?.() ? 0.12 : 0.34);
    function place(dt) {
      const p = plan(), S = stage.view ? stage.view.S : stage.W / stage.U, won = q.toys.find((t) => t.w === q.want && t.go > 0);
      for (const t of [q.toy, ...q.toys]) {
        t.up = Math.max(0, t.up - dt / 0.38);
        t.no = Math.max(0, t.no - dt / 0.5);
        if (t.home) t.go = Math.min(1, t.go + dt / 0.6);
      }
      // The two that begin the same end side by side.
      const g = won ? won.go * won.go * (3 - 2 * won.go) : 0, dx = (p.lead.size * 0.56) / S, x = clamp(p.lead.x, dx * 1.9, 1 - dx * 1.9);
      Object.assign(q.toy.it, p.lead, { x: p.lead.x + (x - dx - p.lead.x) * g, y: lift(q.toy) });
      q.toys.forEach((t, i) => {
        const a = p.spot(i), k = t === won ? g : 0, mix = (key, to) => a[key] + (to - a[key]) * k;
        Object.assign(t.it, { x: mix("x", x + dx), z: mix("z", p.lead.z), size: mix("size", p.lead.size), y: lift(t) + Math.sin(Math.PI * k) * 0.8, rot: Math.sin(t.no * Math.PI * 4) * 0.2 * t.no });
      });
    }

    // ---------- the voice: a newer one ends an older one ----------
    async function talk(list) {
      const mine = ++talking;
      let end = "failed";
      Object.assign(q, { busy: true, since: 0 });
      for (const [w, toy, slow] of list) {
        if (toy === q.toy && q.kind === "beats") Object.assign(q, { demo: q.show ? { t: 0, i: 0 } : null, open: true });
        else hop(toy);
        const said = await (w[0] === "@" ? say(w[1], { letter: w[1] }) : say(w, slow ? { slow: true } : {}));
        if (mine !== talking) return "canceled";
        if (said === "canceled") return said;
        if (said !== "failed") end = said;
      }
      if (q) Object.assign(q, { idle: 0, busy: false, heard: true });
      return end;
    }
    function ask() {
      if (!q || q.over) return Promise.resolve("ended");
      Object.assign(q, { idle: 0, asked: true, count: 0, open: false });
      const first = (q.first || q.kind === "rhyme") && !q.miss ? ASK[q.kind].map((w) => [w]) : [];
      if (q.kind === "beats") {
        q.show = q.miss > 0; // Then the toy hops the beats while the word is said.
        return talk([...first, [q.lead, q.toy, q.level < 4 || q.show || q.again > 0]]);
      }
      if (q.kind === "letter") return talk([...first, [q.say, q.toy]]); // Never the names of the others: that would only muddle him.
      const both = q.kind === "rhyme" ? [...first, [q.lead, q.toy]] : [[q.lead, q.toy], ...(kit.sounds?.().includes(q.sound) ? [["@" + q.sound, q.toy]] : []), ...first]; // Which one sounds like cat? Sun, sss: which one begins the same?
      return talk([...both, ...(q.level < 4 || q.again ? q.toys.map((t) => [t.w, t]) : [])]);
    }

    // ---------- one turn ----------
    function begin(kind, level, first) {
      const make = () => ({ rhyme, start, beats, letter })[kind](level, before[kind], Math.random, !!kit.capitals?.(), kit.letters?.());
      const next = kit.bring && kind !== "beats" ? kit.bring(kind === "letter" ? "l" : "w", make, (p) => [item(p)], (id) => kind === "letter" ? (kit.letters?.() || ABC).includes(id[1]) : Object.values(kind === "rhyme" ? RHYME : START).some((l) => l.includes(id.slice(1)))) : make();
      const toy = (w) => ({ w, up: 0, no: 0, go: 0, home: false, it: Object.assign(stage.add(w[0] === "@" && kit.capitals?.() ? w.toUpperCase() : w, { still: true, pop: true, ...(w[0] === "@" ? { kind: "drop" } : {}) }), { fixed3: true }) });
      q = { say: next.lead, ...next, first, miss: 0, again: 0, idle: 0, time: 0, since: 0, count: 0, tap: -9, rings: false };
      q.toy = toy(q.lead);
      q.toys = q.names.map(toy);
      if (kind !== "beats") q.toys.forEach((t) => (t.it.pad = true));
      before[kind].push(q); // With its mistakes: a missed letter comes back.
      if (kind === "start" || kind === "rhyme") q.toy.it.glow = true;
      place(0);
    }
    function finish(left, list) {
      q.over = true;
      q.left = left;
      q.demo = null;
      talk(list);
    }
    // What he is asked for, as learn-back.js keeps it.
    const item = (p) => (p.kind === "letter" ? "l" + p.sound : "w" + p.want);
    function choose(t) {
      if (t.w === q.want) {
        t.home = true;
        t.go = 0.01;
        sfx("whoosh");
        return finish(2, q.kind === "letter" ? [[t.w, t]] : [[q.lead, q.toy], [t.w, t]]);
      }
      t.no = 1;
      sfx("tap");
      if (!q.heard && q.time < 12) return; // Before he has heard the question a wrong one is only play.
      if (q.slip?.t === t && q.time - q.slip.at < 0.7) return; // A hasty second tap is the same mistake.
      q.slip = { t, at: q.time };
      q.miss++;
      const right = q.toys.find((x) => x.w === q.want), mine = q;
      if (q.miss % 2 === 0 && kit.guide) { // Slowly: this one, the one we have, and the one that goes with it.
        const spot = (x) => () => { const o = stage.place({ ...x.it, y: 0 }); return { x: o.x, y: o.y - o.s * 0.45 }; };
        talking++;
        Object.assign(q, { busy: true, since: -20, idle: -20 });
        return void kit.guide([{ say: [t.w] }, ...(q.kind === "letter" ? [] : [{ look: true, at: spot(q.toy), say: [q.lead], tap: () => hop(q.toy) }]), { at: spot(right), say: [q.want], tap: () => hop(right) }], [item(q)])
          .then((here) => here && q === mine && Object.assign(q, { busy: false, idle: 0 }));
      }
      talk([[t.w], [q.say, q.toy], ...(q.miss > 1 ? [[q.want, right]] : [])]);
    }
    function beat() {
      if (q.time - q.tap < 0.12) return; // Two hands at once are one beat.
      q.tap = q.time;
      hop(q.toys[0]);
      if (!q.open && q.since < 4) return void sfx("note", 0); // He has not heard the word yet: that is only drumming.
      if (q.rings) q.demo = null; // With the rings he taps along from the start.
      if (!q.count) q.early = !!q.demo || q.busy;
      sfx("note", Math.min(q.count++, 6));
      hop(q.toy);
      if (q.rings && q.count === q.n) finish(1.5, [[q.lead]]);
    }
    function pressed(t) {
      if (!q || q.over) return;
      q.idle = 0;
      if (t === q.toy) q.count = 0;
      if (t === q.toy) return void talk([[q.say, t, q.kind === "beats"]]);
      return q.kind === "beats" ? beat() : choose(t);
    }
    function down(_, x, y) {
      if (!q || q.over) return;
      let best = null, close = 1;
      for (const t of [...q.toys, q.toy]) {
        const o = stage.place({ ...t.it, y: 0 }), d = Math.max(Math.abs(x - o.x), Math.abs(y - (o.y - o.s / 2))) / (o.s * 0.5 + Math.max(24, o.s * 0.2));
        if (d < close) [best, close] = [t, d];
      }
      if (best) pressed(best);
    }

    // ---------- every frame ----------
    function frame(c, dt) {
      if (!q) return;
      place(dt);
      if (q.kind === "beats") dots(c);
      if (q.over) {
        if (q.paid || (q.left -= dt) > 0) return;
        q.paid = true;
        return kit.won(!q.miss, !q.miss);
      }
      q.time += dt;
      q.since += dt;
      const busy = q.busy && q.since < 12; // A voice that hangs does not hold him up for ever.
      if (!busy) q.idle += dt;
      if (q.demo) {
        const d = q.demo;
        d.t += dt;
        if (d.i < q.n && d.t >= d.i * STEP[q.n]) {
          d.i++;
          hop(q.toy);
          hop(q.toys[0]);
        }
        if (d.t > q.n * STEP[q.n] + 0.6) q.demo = null;
      }
      if (!q.asked) return void (q.time > 0.7 && kit.ask());
      if (q.count && !q.rings && (q.count > q.n + 2 || (q.time - q.tap > PAUSE && !busy))) {
        if (q.count === q.n) return finish(1.5, [[q.lead]]);
        if (q.early) return void (q.count = 0); // Tapped into the word: that was trying out, not an answer.
        q.miss++;
        q.rings = q.miss > 1; // Now one ring waits for each beat, and the toy does it first.
        if (q.rings) kit.guided?.();
        return void kit.ask();
      }
      if (q.idle > 7 && q.again < 3) {
        q.again++; // He waits: he hears the question again, and nothing is given away.
        kit.ask();
      }
    }
    // One dot for each beat, high enough for every head.
    function dots(c) {
      const lit = q.demo ? q.demo.i : q.count, n = Math.max(q.rings ? q.n : 0, Math.min(lit, q.n + 2)), r = clamp(stage.W / 20, 15, 22);
      for (let i = 0; i < n; i++) {
        c.beginPath();
        c.arc(stage.W / 2 + (i - (n - 1) / 2) * r * 2.7, 104, i === lit - 1 ? r * 1.12 : r, 0, Math.PI * 2);
        c.fillStyle = i < lit ? (q.demo ? "#ffe9a8" : "#ffc93c") : "rgba(255,255,255,.55)";
        c.fill();
        c.lineWidth = 4;
        c.strokeStyle = "#17324d";
        c.stroke();
      }
    }
    return {
      begin, ask, down, frame, press: pressed,
      stop() { q = null; talking++; },
      spots: () => (!q || q.over ? [] : [...q.toys, q.toy].map((t) => {
        const o = stage.place({ ...t.it, y: 0 });
        return { id: "ear" + t.it.id, label: t.w[0] === "@" ? `Letter ${t.w[1]}` : t.w, it: { press: t }, x: o.x - o.s / 2, y: o.y - o.s, w: o.s, h: o.s };
      })),
      get state() { return q; },
    };
  }
  const api = { VAGUE, START, RHYME, rhyme, FAMILY, BEATS, STEP, ASK, alike, start, beats, letter, game };
  if (typeof module === "object") module.exports = api;
  else root.SoundPlay = api;
})(this);
