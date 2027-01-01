/* Letter catch, the action game in Spell: a toy waits at the head of a train, one car for each letter of its name.
   He hears the word and catches the loose letters in the meadow, one for each sound. The print comes last: a faint letter only shows as help. The rules at the top and whole games are tested in tests/letter-play.cjs. */
(function (root) {
  "use strict";
  const node = typeof module === "object";
  const L = node ? require("./learn-logic.js") : root.LearnLogic, Lines = node ? require("./data/learn-lines.js") : root.LearnLines;
  const LEVELS = 4, WORDS = 3, NAME = "aury"; // His own name: a rocket pulls that train, and it begins with a capital.
  // Letters that are easily taken for each other. Early extras look quite different, later ones look alike.
  const ALIKE = ["bdpqg", "aceos", "hnmru", "iljtf", "vwyxkz"];
  // What each level adds: 1 only its own letters, 2 one that does not belong, 3 one that looks alike, 4 two of them. met: only letters he has met.
  const same = (c) => (c === "c" ? "k" : c); // c and k sound the same, so they never lie side by side.
  function round(word, level, r = Math.random, met = ALIKE.join("")) {
    const like = ALIKE.filter((g) => [...word].some((c) => g.includes(c))).join(""), near = (c) => like.includes(c) === level > 2;
    const extra = L.shuffle([...met].filter((c) => ![...word].some((w) => same(w) === same(c))), r).sort((a, b) => near(b) - near(a)).slice(0, [0, 1, 1, 2][level - 1]);
    let letters;
    do letters = L.shuffle([...word, ...extra], r);
    while (letters.join("").startsWith(word)); // Never lined up as the answer.
    return { word, letters, extra };
  }
  // The car this letter may ride in, or -1: one sound after the other.
  const fits = (word, full, c) => (word[full.indexOf(false)] === c ? full.indexOf(false) : -1);
  const words = (list, known, level, r = Math.random, day = L.today()) =>
    L.quest(list, known, 1, WORDS, r, day).map((x) => x.w);

  // ---------- one game on the stage ----------
  // All time runs through tick(), so a game he leaves stops at once and nothing of it can go on.
  const PAINT = ["#ff5a3c", "#3d8bfd", "#1fa866", "#a56bff"], TRAIN = 0.08;
  function game(kit) {
    const { stage, sfx } = kit;
    const moves = new Set();
    let q = null, set = null, idle = 0, waits = 0, talk = 0, clock = 0;
    const move = (ms, step = () => {}) => new Promise((done) => moves.add({ t: 0, ms, step, done })), wait = (ms) => move(ms);
    // A voice that hangs or is switched off never holds up the game.
    const heard = (voice, least) => Promise.all([Promise.race([voice, wait(4000)]), wait(least)]);
    // Words one after the other; "@c" is the sound of the letter c. In his name the letters stay silent: it is not said the way they sound. Whoever speaks next cuts this short.
    async function speak(...parts) {
      const mine = ++talk;
      let end = "ended";
      for (const p of parts) {
        if (p[0] === "@" && q?.name) continue;
        end = await (p[0] === "@" ? kit.say(p[1], { letter: p[1] }) : kit.say(p));
        if (mine !== talk) return "canceled";
        if (end !== "ended") break;
      }
      return end;
    }

    // ---------- where everything stands: worked out anew each frame, so turning the screen is harmless ----------
    const wide = () => (stage.view ? stage.view.S : stage.W / stage.U), high = () => (stage.floor - 76) / stage.U;
    // On a wide screen the toy pulls the train. On an upright phone it rides on the roof, so both can be big.
    function plan() {
      const S = wide(), n = q.word.length, roof = high() > S, big = roof ? Math.min(2.6, S * 0.55, high() * 0.34) : Math.min(2.2, high() * 0.46);
      const nose = roof ? 0 : big, w = Math.min(1.3, (S * 1.02 - nose) / n), left = 0.5 - (nose + w * n) / 2 / S - q.away;
      return { S, big, w, nose, left, x: roof ? 0.5 - q.away : left + big / 2 / S, y: roof ? w * (stage.view ? 1.27 : 1.05) : 0 };
    }
    const seat = (i) => {
      const { S, w, nose, left } = plan();
      return { x: left + (nose + w * (i + 0.5)) / S, z: TRAIN + 0.02, y: w * 0.3 + lift(q.cars[i]) * 0.3, size: w * 0.84 };
    };
    // Loose letters wander a little, each in its own patch, so they never cover each other.
    function patch(k) {
      const S = wide(), time = kit.calm?.() ? 0 : clock, n = q.letters.length, per = Math.min(n, S > 6 ? 6 : 3), row = Math.floor(k / per), many = Math.min(per, n - row * per);
      const deep = n > per ? (stage.groundY(0.84) - stage.groundY(0.46)) / stage.U : 9; // Two rows must not overlap.
      const room = Math.min(2, (S * 0.98) / per), size = Math.min(1.3, room * 0.8, high() * 0.3, deep * 0.95), free = (room - size) * 0.42;
      return { x: 0.5 + (((k % per) - (many - 1) / 2) * room + Math.sin(time * 0.7 + k * 2.1) * free) / S, z: n > per ? 0.46 + row * 0.38 : 0.8, y: 0.06 + 0.06 * Math.sin(time * 1.6 + k), size };
    }
    const bounce = (o) => o && (o.up = 1), lift = (o) => Math.abs(Math.sin(o.up * Math.PI * 2)) * o.up;
    const loose = () => q.letters.filter((l) => l.to < 0), next = () => q.full.indexOf(false);
    // A faint letter shows in an empty car only as help.
    const seen = (i) => !q.full[i] && q.show === i;
    function place(dt) {
      const { big, x, y } = plan();
      for (const o of [q.toy, ...q.letters, ...q.cars]) o.up = Math.max(0, o.up - dt * 1.3);
      Object.assign(q.toy.it, { x, y: y + lift(q.toy) * 0.45, z: TRAIN, size: big });
      for (const l of q.letters) {
        const a = patch(l.k), b = l.to < 0 ? a : seat(l.to), g = l.go, mix = (key) => a[key] + (b[key] - a[key]) * g;
        Object.assign(l.it, { x: mix("x"), z: mix("z"), size: mix("size"), y: mix("y") + Math.sin(Math.PI * g) * 1.1 + lift(l) * 0.4, rot: Math.sin(l.up * Math.PI * 4) * 0.22 * l.up + Math.sin(Math.PI * g) * 0.5 });
      }
    }

    // ---------- play ----------
    function start(list, level) {
      set = { list, level, at: -1 };
      turn();
    }
    function stop() {
      moves.clear();
      talk++;
      q = null;
    }
    function turn() {
      stop();
      stage.clear();
      if (++set.at >= set.list.length) return kit.done(set.list);
      const word = set.list[set.at], name = word === NAME, level = !name ? set.level : kit.named?.() > 1 ? 3 : 1;
      const told = set.last === level;
      set.last = level;
      q = { ...round(word, name ? 1 : level, Math.random, kit.letters?.()), level, name, told, full: [...word].map(() => false), cars: [...word].map(() => ({ up: 0 })), toy: { up: 0 }, away: 0, in: 0, big: !!kit.capitals?.(), miss: 0, here: 0, show: -1 };
      const toy = (w, more) => Object.assign(stage.add(w, { still: true, pop: true, ...more }), { fixed3: true });
      q.toy.it = toy(name ? "rocket" : word);
      q.letters = q.letters.map((c, k) => ({ c, k, to: -1, go: 0, up: 0, it: toy("@" + glyph(c), { kind: "drop" }) }));
      idle = waits = 0;
      place(0);
      kit.pips(set.at, set.list.length);
      kit.prompt("Listen, and catch a letter for each sound.");
      kit.tell(tell);
    }
    const glyph = (c) => (q.big || (q.name && c === q.word[0]) ? c.toUpperCase() : c);
    // What to do, and the word.
    async function tell() {
      if (!q || q.busy) return "canceled";
      const { word } = q, first = !q.heard;
      if (first) idle = -3; // First he listens.
      const end = await speak(...(q.told && first ? [] : [Lines.spell]), word);
      if (!q || q.word !== word) return "canceled";
      q.heard ||= end !== "failed"; // A silent page: he hears it again with the voice.
      return end;
    }
    function hint() {
      const i = next();
      bounce(loose().find((l) => l.c === q.word[i]));
      bounce(q.cars[i]);
      q.show = i;
    }
    function take(l) {
      const i = fits(q.word, q.full, l.c);
      kit.tapped(i >= 0);
      if (i < 0) {
        // Not this one: it says its sound, hops toward the train and comes back.
        q.miss++;
        q.here++;
        l.to = next();
        sfx("tap");
        move(620, (t) => (l.go = Math.sin(Math.PI * t) * 0.35)).then(() => Object.assign(l, { to: -1, go: 0 }));
        if (q.here < 2) { // The car in turn hops and he hears the sound it needs; in his name, that has no such sounds, he sees the letter. The second time he is shown.
          bounce(q.cars[next()]);
          if (q.name) return void ((q.show = next()), speak(q.word));
          return void speak("@" + l.c, "find", "@" + q.word[next()]);
        }
        hint();
        if (q.here % 2 === 0 && kit.guide) { // The second time a hand shows it: this letter, into that car.
          const i = next(), c = "@" + q.word[i], mine = q, right = loose().find((x) => x.c === q.word[i]), mid = (o) => ({ x: o.x, y: o.y - o.s * 0.45 });
          talk++;
          idle = -30;
          return void kit.guide([...(q.name ? [] : [{ say: ["@" + l.c] }]), { at: () => mid(stage.place(right.it)), say: q.name ? [] : ["find", c], tap: () => bounce(right) }, { at: () => mid(stage.place(seat(i))), tap: () => bounce(q.cars[i]) }], ["l" + q.word[i]]).then(() => q === mine && (idle = 0));
        }
        return void (q.name ? speak(q.word) : speak("@" + l.c, "find", "@" + q.word[next()]));
      }
      q.full[i] = true; // Its car is taken at once, so a hasty second tap can not count twice.
      l.to = i;
      q.here = 0;
      q.show = -1;
      sfx("whoosh");
      const named = speak("@" + l.c);
      move(520, (t) => (l.go = t)).then(() => {
        sfx("note", i);
        bounce(q.cars[i]);
        if (++q.in === q.word.length) finish(named);
      });
    }
    async function finish(named) {
      const mine = q, { word } = q;
      q.busy = true;
      kit.caught(word, q.miss); // Kept now: leaving during the cheer loses nothing.
      await heard(named, 400);
      if (q !== mine) return; // He left.
      kit.prompt(q.name ? "Aury" : word);
      sfx("win");
      stage.cheer();
      stage.joy("confetti", 50, 1.6);
      const said = q.name ? speak("hello", word) : speak(word);
      q.letters.filter((l) => l.go === 1).forEach((l) => wait(l.to * 130).then(() => bounce(l)));
      bounce(q.toy);
      await heard(said, 900);
      if (q !== mine) return;
      kit.cry(word);
      bounce(q.toy);
      await wait(1100);
      sfx("whoosh");
      await (kit.calm?.() ? wait(500) : move(1500, (t) => {
        q.away = t * t * 1.7;
        if (!q.toy.up) bounce(q.toy);
      }));
      turn();
    }
    function touch(p, asleep) {
      if (!q || q.busy) return;
      const l = q.letters.find((x) => x.it === p.it);
      if (asleep) return void bounce(l); // The very first touch only wakes the voice.
      if (next() < 0) return; // The last letter is in the air.
      idle = waits = 0;
      if (l) {
        if (l.to < 0) return take(l);
        if (l.go < 1) return;
        bounce(l);
        return void speak("@" + l.c);
      }
      const car = p.it === q.toy.it ? -1 : q.cars.findIndex((_, i) => { const o = stage.place(seat(i)); return Math.abs(p.x - o.x) < o.s * 0.6 && p.y > o.y - o.s * 1.1 && p.y < o.y + o.s * 0.5; });
      if (car >= 0 || p.it === q.toy.it) {
        bounce(q.cars[car] || q.toy);
        return void speak(car >= 0 && seen(car) ? "@" + q.word[car] : q.word);
      }
      // Just beside a letter: the closest one, if its edge is within 10 points. A tiny one counts from 36 around.
      const far = (x) => { const o = stage.place(x.it); return Math.hypot(o.x - p.x, o.y - o.s * 0.45 - p.y) - Math.max(36, o.s * 0.5 + 10); };
      const near = loose().sort((a, b) => far(a) - far(b))[0];
      near && far(near) < 0 ? take(near) : stage.burst(p.x, p.y, "spark", 5, 0.4);
    }
    const key = (c, asleep) => { const l = q && loose().find((x) => x.c === c); if (l) touch({ it: l.it }, asleep); };
    // Every frame, before the toys are drawn.
    function tick(dt) {
      if (!q) return;
      clock += dt;
      for (const m of [...moves]) {
        m.step((m.t = Math.min(1, m.t + (dt * 1000) / m.ms)));
        if (m.t === 1) moves.delete(m), m.done();
      }
      if (!q.busy && next() >= 0) idle += dt;
      if (idle > 5) {
        idle = 0;
        bounce(q.cars[next()]);
        if (waits++ < 3) speak(q.word, "@" + q.word[next()]); // The word and the sound that is next, and nothing to see. Three times, then it waits quietly.
      }
      place(dt);
    }
    // What a keyboard can reach. The toy comes last and says its word.
    const spots = () => (!q || q.busy ? [] : [...loose(), q.toy].map((l) => {
      const o = stage.place(l.it), s = Math.max(48, o.s);
      return { it: l.it, id: "catch" + l.it.id, label: l.c ? `Letter ${l.c}` : q.word, x: o.x - s / 2, y: o.y - o.s * 0.45 - s / 2, w: s, h: s };
    }));

    // ---------- the train: solid, or painted without WebGL ----------
    const board = (i) => (!q.busy && i === next() ? "#ffdf6b" : "#fff6dc"); // The car whose turn it is.
    function solid(v) {
      if (!q) return;
      const T = v.T, { S, w, nose, left } = plan();
      if (!q.cars[0].mesh) {
        const part = (to, shape, color, x, y, z) => {
          const m = new T.Mesh(shape, new T.MeshStandardMaterial({ color: v.col(color), roughness: 0.4 }));
          m.position.set(x, y, z);
          m.castShadow = m.receiveShadow = true;
          to.add(m);
          return m;
        };
        q.rope = part(v.props, new T.BoxGeometry(1, 0.06, 0.06), "#17324d", 0, 0.2, 0);
        q.cars.forEach((car, i) => {
          car.mesh = new T.Group();
          part(car.mesh, new T.BoxGeometry(0.92, 0.18, 0.62), PAINT[i % 4], 0, 0.21, 0.08);
          car.board = part(car.mesh, new T.BoxGeometry(0.9, 0.96, 0.06), "#fff6dc", 0, 0.76, -0.2);
          part(car.mesh, new T.BoxGeometry(0.96, 0.07, 0.4), PAINT[i % 4], 0, 1.24, -0.03);
          for (const x of [-0.27, 0.27]) part(car.mesh, new T.CylinderGeometry(0.13, 0.13, 0.1, 20), "#17324d", x, 0.13, 0.42).rotation.x = Math.PI / 2;
          v.props.add(car.mesh);
        });
      }
      const z = v.Z(TRAIN), from = nose / 2, to = nose + w * (q.cars.length - 0.5);
      q.rope.scale.x = to - from;
      q.rope.position.set(v.X(left + (from + to) / 2 / S), 0.2 * w, z);
      q.cars.forEach((car, i) => {
        car.mesh.scale.setScalar(w);
        car.mesh.position.set(v.X(seat(i).x), lift(car) * 0.3, z);
        car.board.material.color.copy(v.col(board(i)));
      });
    }
    function flat(c) {
      if (!q) return;
      const ground = stage.groundY(TRAIN), box = (color, x, y, w, h, r) => { c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
      const from = Math.min(stage.place(q.toy.it).x, stage.place(seat(0)).x), to = stage.place(seat(q.cars.length - 1)).x;
      box("#17324d", from, ground - 14, to - from, 5, 2);
      q.cars.forEach((car, i) => {
        const o = stage.place(seat(i)), u = o.s / 0.84, up = lift(car) * 0.3 * stage.U;
        box(board(i), o.x - u * 0.45, o.y - u * 0.94, u * 0.9, u * 0.98, u * 0.1);
        box(PAINT[i % 4], o.x - u * 0.48, o.y - u, u * 0.96, u * 0.08, u * 0.03);
        box(PAINT[i % 4], o.x - u * 0.47, o.y - 2, u * 0.94, Math.max(8, ground - up - o.y - u * 0.08), u * 0.06);
        for (const x of [-0.27, 0.27]) box("#17324d", o.x + (x - 0.12) * u, ground - up - u * 0.22, u * 0.24, u * 0.24, u * 0.12);
      });
    }
    // The faint letters, over the boards.
    function over(c) {
      if (!q) return;
      q.word.split("").forEach((ch, i) => {
        if (!seen(i)) return;
        const o = stage.place(seat(i)), im = stage.load("@" + glyph(ch)), k = o.s / Math.max(im.width, im.height), h = im.height * k * (stage.view ? 0.9 : 1);
        c.save();
        c.globalAlpha = 0.6;
        c.drawImage(im, o.x - (im.width * k) / 2, o.y - h, im.width * k, h);
        c.restore();
      });
    }
    return { start, stop, touch, key, tick, seat, spots, solid, flat, over, hear: () => kit.tell(tell), get state() { return q; } };
  }
  const api = { LEVELS, WORDS, NAME, round, fits, words, game };
  if (node) module.exports = api;
  else root.LetterPlay = api;
})(this);
