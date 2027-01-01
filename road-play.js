/* Letter road in Spell: a big letter is a road, and his finger drives a car along it, stroke by stroke, the way it is written.
   The finger may lie anywhere on the picture (the shared control, next/engine/pull.js): the car goes as far along the road as the finger pulls that way, and never leaves it.
   Then the letter says its sound, once a parent has recorded it, and a toy that begins with it comes out. The strokes are those of words-tracing.js.
   He can not fail: pulled another way, the car waits for him. Tested in tests/road-play.cjs; all waiting is counted in stage frames. */
(function (root) {
  "use strict";
  const node = typeof module === "object", paths = (node ? require("./words-tracing.js") : root.WordTrace).paths;
  if (node) require("./next/engine/pull.js"); // On the page it is loaded with a script tag.
  // As he will learn to write them: T down first, then across, and the last line of N goes up.
  const roads = { ...paths, T: [paths.T[1], paths.T[0]], N: [paths.N[0], paths.N[1], [...paths.N[2]].reverse()] };
  const LEVELS = 3, NAME = "aury";
  // 1 few and straight strokes, 2 more of them, 3 the ones that turn back on themselves.
  const POOL = ["ltivochuf", "aedpjnzkmw", "bgrsaekm"];
  const TOY = { a: "apple", b: "ball", c: "cat", d: "dog", e: "egg", f: "fish", g: "goat", h: "hat", i: null, j: "juice", k: "key", l: "lion", m: "moon", n: "nest", o: "octopus", p: "pig", r: "rocket", s: "sun", t: "tree", u: "umbrella", v: "van", w: "whale", z: "zebra" };
  // met: only letters he has met. When a level has too few of them, the easier ones and then the harder ones fill it.
  function letters(level, before = [], r = Math.random, met = [...POOL.join("")]) {
    const fits = [level, ...[1, 2, 3].filter((n) => n !== level)].map((n) => [...POOL[n - 1]].filter((c) => met.includes(c)));
    const pool = [...new Set(fits[0].length > 5 ? fits[0] : fits.flat())], old = before.slice(-Math.min(6, pool.length - 4)), l = pool.filter((c) => !old.includes(c)), out = [];
    for (let i = 0; i < 3; i++) out.push(...l.splice(Math.floor(r() * l.length), 1));
    return out;
  }
  const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const GAIN = 1.2, SPARE = 12; // The car goes a little further than the finger: a short pull is a help. And what is left over of a pull stays small.
  // How far along the road this pull takes the car from point i: only forward, one point after the other, so no bend is cut short.
  // pull: what he has pulled and the car has not driven yet, in the letter's own units. It is used up as the car goes.
  function along(path, i, pull) {
    let c = 0, t = [0, 0], L = 1;
    for (; i < path.length - 1; i++) {
      t = [path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]];
      L = Math.hypot(...t) || 1;
      c = (pull[0] * t[0] + pull[1] * t[1]) / L;
      if (c < gap(path[i], path[i + 1])) break;
      pull[0] -= t[0];
      pull[1] -= t[1];
    }
    if (c < 0) pull.forEach((_, n) => (pull[n] -= (t[n] / L) * c)); // Pulled back: nothing is owed, and forward works at once.
    const long = Math.hypot(...pull);
    if (long > SPARE) pull.forEach((_, n) => (pull[n] *= SPARE / long));
    return i;
  }

  function game(kit) {
    const { stage, sfx } = kit, before = [], ease = (t) => t * t * (3 - 2 * t);
    let set = null, q = null, waits = [], talking = 0;
    const finger = new (root.Pull || globalThis.Pull).Finger();
    const rest = (s) => new Promise((done) => waits.push({ s, done }));
    const said = (w, least = 0.05) => Promise.race([Promise.all([w[0] === "@" ? kit.say(w[1], { letter: w[1] }) : kit.say(w), rest(least)]).then(([end]) => end), rest(3).then(() => "failed")]);
    async function ask() {
      if (!q || q.over) return "ended";
      const mine = ++talking;
      let end = "ended";
      q.idle = 0;
      for (const w of kit.voiced && !kit.voiced(q.c) ? ["follow", "me"] : ["follow", "the", "@" + q.c]) { // Its sound is not recorded: never the name instead.
        end = await said(w);
        if (mine !== talking || end === "canceled") return "canceled";
      }
      return end;
    }
    function start(level, mine) {
      set = { at: -1, level: mine ? 1 : level, mine, list: mine ? [...NAME] : kit.bring ? kit.bring("l", () => letters(level, before, Math.random, kit.met?.()), (l) => l.map((c) => "l" + c), (id) => (kit.met?.() || POOL[level - 1]).includes(id[1])) : letters(level, before) };
      if (!mine) before.push(...set.list);
      next();
    }
    function stop() { q = null; waits = []; talking++; finger.clear(); }
    function next() {
      stop();
      stage.clear();
      if (++set.at >= set.list.length) return kit.done(set.mine ? [NAME] : set.list.map((c) => TOY[c]).filter(Boolean), set.mine);
      const c = set.list[set.at];
      q = { c, roads: roads[c.toUpperCase()], s: 0, i: 0, go: 0, idle: 0, again: 0, off: 0, time: 0, hop: 0, shrink: 0, pull: [0, 0], lost: 0, jump: null, over: false };
      kit.pips(set.at, set.list.length);
      kit.prompt("Drive along the letter.");
      kit.tell(ask);
    }

    // ---------- where the letter lies: worked out anew each time, so turning the screen is harmless ----------
    function board() {
      const top = 84, room = stage.floor - 42 - top, k = ease(q.shrink), full = Math.min((stage.W * 0.98) / 86, room / 91), side = full * 91, s = full * (1 - 0.5 * k); // Clear of the dots above the tray, with the whole width of the road.
      return { s, x: stage.W * (0.5 - 0.22 * k), y: top + side / 2 + (room - side) * 0.5 * (1 - k) };
    }
    const out = ([x, y], b = board()) => [b.x + (x - 50) * b.s, b.y + (y - 50) * b.s];
    const car = () => (q.jump ? q.jump.a.map((v, n) => v + (q.jump.b[n] - v) * q.jump.t) : q.roads[q.s][Math.round(q.i)]);

    // ---------- his finger ----------
    function steer(dx, dy) {
      q.pull[0] += (dx * GAIN) / board().s;
      q.pull[1] += (dy * GAIN) / board().s;
      const path = q.roads[q.s], from = Math.round(q.i), to = along(path, from, q.pull);
      if (to > from) {
        q.i = to;
        q.go = Math.max(q.go, to);
        q.idle = q.lost = 0;
        q.jump = null;
        if (Math.floor(to / 12) !== q.tick) sfx("note", Math.min(11, (q.tick = Math.floor(to / 12))));
      } else if ((q.lost += Math.hypot(dx, dy)) > 110) { // A long pull that goes nowhere: after the second a hand shows the way.
        q.lost = 0;
        if (++q.off % 2 === 0 && kit.guide) return show();
      }
      if (q.i >= path.length - 3) arrive();
    }
    // Off the road for the second time: a hand drives the rest of this stroke, slowly. Then he does.
    function show(first) {
      const mine = q, path = q.roads[q.s], from = Math.round(q.i), to = path.length - 1, many = to - from > 30 ? 4 : 2;
      finger.clear();
      q.idle = -30;
      talking++;
      (first ? kit.demo : kit.guide)(Array.from({ length: many + 1 }, (_, k) => {
        const p = path[Math.round(from + ((to - from) * k) / many)];
        return { at: () => { const [x, y] = out(p); return { x, y }; }, say: k || (kit.voiced && !kit.voiced(q.c)) ? [] : ["follow", "the", "@" + q.c] };
      }), ["l" + q.c]).then(() => q === mine && (q.idle = 0));
    }
    function arrive() {
      const end = q.roads[q.s].at(-1), [x, y] = out(end);
      stage.burst(x, y, "confetti", 12, 0.7);
      sfx("pop");
      q.hop = 1;
      if (++q.s < q.roads.length) {
        q.jump = { a: end, b: q.roads[q.s][0], t: 0 };
        q.i = q.go = q.tick = q.lost = 0;
        q.pull = [0, 0]; // The next stroke begins fresh.
        return;
      }
      q.s--;
      q.i = q.roads[q.s].length - 1;
      finish();
    }
    // wide: how broad the touch is; a palm does nothing, nor does a second finger.
    function down(id, x, y, wide) {
      if (!q || q.over || !finger.down(id, x, y, wide)) return;
      q.idle = 0;
    }
    function move(id, x, y) {
      if (!q || q.over) return;
      finger.to(id, x, y);
    }
    function lift(id, lost) {
      if (finger.up(id, lost) === "tap") push(); // Tapping works as well: a little way with every tap.
    }
    function push() {
      if (!q || q.over || q.jump) return;
      q.idle = 0;
      q.waited = true; // The car did the driving: that says nothing about his hand.
      q.go = Math.min(q.roads[q.s].length - 1, Math.round(q.i) + 14);
      sfx("tap");
    }
    async function finish() {
      const mine = q, toy = TOY[q.c];
      q.over = true;
      talking++;
      const clean = q.waited ? null : q.off < 3;
      kit.wrote(q.c, clean, set.mine);
      sfx("win");
      stage.cheer();
      stage.joy("confetti", 40, 1.5);
      await said("@" + q.c, 0.7);
      if (q !== mine) return;
      if (toy) {
        q.small = true;
        const it = stage.add(toy, { still: true, pop: true, kind: "drop", x: 0.72, z: 0.55 });
        it.fixed3 = true;
        it.size = Math.min(2.4, ((stage.floor - 90) / stage.U) * 0.6, (stage.view ? stage.view.S : stage.W / stage.U) * 0.42);
        sfx("magic");
        await said(toy, 0.8);
        kit.cry?.(toy);
      }
      await rest(1.5);
      next();
    }

    // ---------- every frame ----------
    function frame(c, dt) {
      if (!q) return;
      const due = [];
      waits = waits.filter((w) => (w.s -= dt) > 0 || (due.push(w), false));
      due.forEach((w) => w.done());
      q.time += dt;
      const f = finger.step(dt);
      if (!q.over && !q.jump && (f.dx || f.dy)) steer(f.dx, f.dy);
      q.hop = Math.max(0, q.hop - dt / 0.45);
      if (q.small) q.shrink = Math.min(1, q.shrink + dt / 0.5);
      if (q.jump && (q.jump.t += dt / 0.4) >= 1) q.jump = null;
      if (!q.over && !q.jump) {
        if (q.go > q.i) {
          q.i = Math.min(q.go, q.i + dt * 45);
          if (q.i >= q.roads[q.s].length - 3) arrive();
        }
        q.idle += dt;
        if (q.idle > 6 && q.again < 3) {
          q.waited = ++q.again > 1;
          q.hop = 1;
          kit.tell(ask);
        }
      }
      paint(c);
    }
    function paint(c) {
      const b = board(), w = 15 * b.s, at = Math.round(q.i);
      const trace = (path, from, to, width, color, dash) => {
        c.beginPath();
        for (let j = from; j <= to; j++) c[j === from ? "moveTo" : "lineTo"](...out(path[j], b));
        c.setLineDash(dash || []);
        c.lineWidth = width;
        c.strokeStyle = color;
        c.stroke();
      };
      const picture = (word, x, y, size, flip) => {
        const im = stage.load(word), k = size / Math.max(im.width, im.height);
        if (!im.width) return;
        c.save();
        c.translate(x, y);
        c.scale(flip ? -1 : 1, 1);
        c.drawImage(im, (-im.width * k) / 2, (-im.height * k) / 2, im.width * k, im.height * k);
        c.restore();
      };
      c.save();
      c.lineCap = c.lineJoin = "round";
      for (const p of q.roads) trace(p, 0, p.length - 1, w * 1.36, "#fffdf4");
      for (const p of q.roads) trace(p, 0, p.length - 1, w, "#4b5a70");
      for (const p of q.roads) trace(p, 0, p.length - 1, w * 0.09, "#ffffff", [w * 0.3, w * 0.42]);
      q.roads.forEach((p, n) => (n < q.s || q.over ? trace(p, 0, p.length - 1, w * 0.86, "#ffc93c") : n === q.s && at && trace(p, 0, at, w * 0.86, "#ffc93c")));
      if (!q.over) {
        const p = q.roads[q.s], end = out(p.at(-1), b);
        // Arrows run ahead of the car. Later they come only when he waits.
        if (set.level === 1 || q.idle > 3.5) for (let k = 0; k < 3; k++) {
          const j = Math.floor(at + 11 + ((q.time * 14 + k * 11) % 33));
          if (j > p.length - 4) continue;
          const [x, y] = out(p[j], b), [x2, y2] = out(p[j + 3], b), a = Math.atan2(y2 - y, x2 - x);
          c.setLineDash([]);
          c.beginPath();
          for (const [n, side] of [-1, 0, 1].entries()) {
            const u = side ? -w * 0.17 : w * 0.17, v = side * w * 0.24;
            c[n ? "lineTo" : "moveTo"](x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a));
          }
          c.lineWidth = w * 0.13;
          c.strokeStyle = "#ffe066";
          c.stroke();
        }
        picture("star", ...end, w * (0.95 + Math.sin(q.time * 4) * 0.06));
        const [x, y] = out(car(), b), nextOne = p[Math.min(p.length - 1, at + 6)], turn = nextOne[0] - p[at][0];
        if (Math.abs(turn) > 1) q.right = turn > 0;
        picture("car", x, y - w * 0.12 - Math.sin(Math.PI * q.hop) * w * 0.5 - (q.jump ? Math.sin(Math.PI * Math.min(1, q.jump.t)) * w : 0), w * 1.5, q.right);
      }
      c.restore();
    }
    return {
      start, stop, ask, down, move, lift, push, frame, show, out: (p) => out(p),
      hear: () => kit.tell(ask),
      spots() {
        if (!q || q.over) return [];
        const [x, y] = out(car()), s = 64;
        return [{ id: "roadcar", label: `Car on the letter ${q.c.toUpperCase()}`, it: { press: true }, x: x - s / 2, y: y - s / 2, w: s, h: s }];
      },
      get state() { return q; },
    };
  }
  const api = { LEVELS, NAME, roads, POOL, TOY, letters, along, game };
  if (node) module.exports = api;
  else root.RoadPlay = api;
})(this);
