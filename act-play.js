/* Act it out: a printed word tells him what the toy should do, and his finger makes it do it.
   One word, one movement of the hand: flick up = jump, hold = sleep, swipe across = spin, pull down = hide.
   The rules and the whole game are tested in tests/act-play.cjs with a pretend stage; all waiting is counted
   in stage frames, so nothing goes on once he has left. */
(function (root) {
  "use strict";
  const L = typeof module === "object" ? require("./learn-logic.js") : root.LearnLogic;
  const WORDS = ["jump", "sleep", "spin", "hide"];
  const LAST = { jump: 1.15, sleep: 2.4, spin: 1.4, hide: 2 }; // How long each movement takes, in seconds.
  // The first five begin with five different letters. The others look more alike: dog and duck, fox and frog.
  const PALS = ["cat", "dog", "pig", "fox", "hen", "duck", "frog", "bear", "lion"];
  const pick = (list, r) => list[Math.floor(r() * list.length)];

  // One turn. `run` is his row of good turns: level 1 has two pairs of words, as unlike as can be to the eye and to the hand.
  function turn(level, run = 0, before = [], r = Math.random, most = 3) {
    const pool = level > 1 ? WORDS : run < 3 ? ["jump", "sleep"] : ["spin", "hide"];
    const old = before.slice(level > 1 ? -2 : -1), want = pick(pool.filter((w) => !old.includes(w)), r);
    const from = level === 4 ? [...PALS] : PALS.slice(0, 5), names = [];
    while (names.length < (level < 3 ? 1 : Math.min(most, level - 1))) names.push(...from.splice(Math.floor(r() * from.length), 1));
    return { level, want, names, who: pick(names, r) };
  }

  // What did the finger do? points: {x, y} in pixels, t: seconds since it came down, up: it has left the glass.
  // In doubt the asked movement wins, and a start that looks wrong gets time to become right. "" = wait and see.
  function gesture(points, t, up, want) {
    const [a] = points, xs = points.map((p) => p.x), ys = points.map((p) => p.y);
    const far = Math.max(...points.map((p) => Math.hypot(p.x - a.x, p.y - a.y)));
    if (far < (want === "sleep" ? 40 : 24)) {
      if (t >= (want !== "sleep" ? 0.9 : up ? 0.35 : 0.6)) return "sleep";
      if (!up || far < 18) return up ? "tap" : "";
    }
    const wide = Math.max(...xs) - Math.min(...xs), high = Math.max(...ys) - Math.min(...ys);
    const dy = ys.reduce((d, y) => (Math.abs(y - a.y) > Math.abs(d) ? y - a.y : d), 0);
    // A circle is a fine way to say spin, so across may be as high as it is wide.
    const did = wide > high * ({ spin: 0.6, jump: 1.5, hide: 1.5 }[want] || 1) ? "spin" : dy < 0 ? "jump" : "hide";
    return up || t >= 1.4 || far >= (did === want ? 40 : 110) ? did : "";
  }

  // For the level: true is right, false is too hard, null says nothing about reading, only that he needed the hand.
  // At level 1 the hand is always there and trying things out is the point.
  // At level 4 a word he heard first is not a word he read.
  const judge = (q) => (q.level > 1 && q.others > 1 ? false : q.tapped || q.waited || (q.level === 4 && q.asked) ? null : true);
  // Level 1 lasts two games, so that he meets all four words before the hand goes away.
  const top = (level, run = 0) => (level === 1 && run < 5 ? 1 : 4);

  function game(kit) {
    const { stage, el, $, say, sfx } = kit, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    let q = null, finger = null, talking = 0;
    const before = [];

    // ---------- the toys ----------
    const size = () => clamp(Math.min((stage.floor - 76) * 0.5, (stage.W * 0.86) / q.toys.length), 104, 300) / (stage.U * 0.92);
    const spot = (it) => stage.place({ x: it.home, y: 0, z: it.front, size: it.size }); // Where it stands when it is still.
    // Free height above a toy, so that it never jumps behind the top bar.
    function room(it) {
      const o = spot(it);
      return clamp(((o.y - o.s - 84) * it.size) / o.s, 0.3, 1.8);
    }
    function start(it, w, dir = 1) {
      end(it);
      it.move = { w, t: 0, dir, beat: 0 };
      it.label = w; // The word of what it does hangs over it, asked or not.
      if (w === "jump") Object.assign(it, { rot: 0, y: Math.max(0.01, it.y), vy: Math.sqrt(26 * (room(it) - Math.min(it.y, room(it) / 2))) }); // Never behind the top bar, also from where he lifted it.
      if (w === "spin") it.whirl = 13 * dir;
      if (w === "hide") {
        const box = (it.move.box = stage.add("box", { still: true, x: it.home, z: it.z + 0.06, y: Math.min(1.2, room(it)) }));
        Object.assign(box, { size: it.size * 1.1, ghost: true, act() {} });
      }
      if (w !== "sleep") sfx("whoosh");
    }
    // While his finger is on it and nothing is decided, it goes where the finger goes: up, across, and down towards him.
    function follow(it) {
      const [a] = finger.points, b = finger.points[finger.points.length - 1], dx = b.x - a.x, dy = b.y - a.y;
      Object.assign(it, {
        x: it.home + clamp(dx, -110, 110) / (stage.view ? stage.view.S * stage.U : stage.W),
        y: clamp(-dy / stage.U, 0, room(it) / 2),
        z: clamp(it.front + Math.max(0, dy) / (0.82 * (stage.floor - stage.horizon)), 0, 1),
        vy: 0,
      });
    }
    function end(it) {
      if (!it.move) return;
      if (it.move.box) stage.vanish(it.move.box);
      Object.assign(it, { move: null, label: "", face: 1 });
    }
    function live(it, dt) {
      const m = it.move, asleep = m?.w === "sleep";
      it.size = size();
      it.z = it.front;
      if (finger?.it === it) return follow(it);
      if (m) m.t += dt;
      if (m?.w === "spin" && !stage.view) it.face = Math.cos(Math.min(1, m.t / LAST.spin) * Math.PI * 4); // The painted toy turns by its width.
      if (m?.box) {
        if (m.t > 1.6) {
          stage.vanish(m.box);
          m.box = null;
          sfx("pop");
        } else if (m.t > 0.35) it.grow = 0.1; // Small under the box, then it pops out again.
      }
      if (asleep || Math.abs(it.rot) > 0.02) {
        const to = asleep ? (it.home > 0.5 ? -1.3 : 1.3) : 0;
        it.rot += (to - it.rot) * Math.min(1, dt * (asleep ? 14 : 9));
        Object.assign(it, { y: Math.abs(it.rot) * 0.185 * it.size, vy: 0 });
      }
      if (asleep && (m.beat -= dt) < 0) {
        m.beat = 0.7;
        const o = spot(it);
        stage.burst(o.x, o.y - o.s * 0.6, "zed", 1);
      }
      // Lying down it is as wide as it was tall: keep its middle where it stood.
      it.x = it.home - (Math.sin(it.rot) * 0.45 * it.size) / (stage.view ? stage.view.S : stage.W / stage.U);
      if (m && m.t >= LAST[m.w]) end(it);
    }

    // ---------- the words ----------
    // Every word lights up while it is said. A newer voice ends an older one.
    async function talk(list) {
      const mine = ++talking, mark = (node) => q?.nodes.forEach((n) => n.classList.toggle("lit", n === node));
      let end = "failed";
      for (const [w, node] of list) {
        mark(node);
        const said = await say(w);
        if (mine !== talking) return "canceled";
        mark(null);
        if (said === "canceled") return said;
        if (said !== "failed") end = said;
      }
      return end;
    }
    const asked = () => q.words.map((w, i) => [w, q.nodes[i]]);
    function ask() {
      if (!q || q.over) return Promise.resolve("ended");
      const mine = q, whole = q.level === 1 && !q.led; // At first a whole sentence: make the cat jump.
      q.asked = true;
      q.idle = 0;
      return talk([...(whole ? ["make", "the", q.who].map((w) => [w]) : []), ...asked()]).then((end) => ((mine.led ||= end === "ended"), end));
    }
    function show(waited) {
      if (q.shown) return;
      q.shown = true;
      q.waited = waited;
      q.idle = 0;
    }

    // ---------- one turn ----------
    function begin(level, run) {
      const next = turn(level, run, before, Math.random, stage.W < 500 ? 2 : 3), n = next.names.length;
      before.push(next.want);
      finger = null;
      q = { ...next, words: n > 1 ? [next.who, next.want] : [next.want], others: 0, tries: 0, idle: 0, time: 0, again: 0, shown: level === 1 };
      q.nodes = q.words.map((w) => el("button", { class: "word", type: "button", onclick: () => q && !q.over && ((q.asked = true), (q.idle = 0), talk([[w, q.nodes[q.words.indexOf(w)]]])) }, w));
      $("text").replaceChildren(...q.nodes);
      q.toys = [];
      next.names.forEach((w, i) => {
        const x = ((i + 0.5) / n) * 0.92 + 0.04, it = stage.add(w, { still: true, x, z: 0.62, y: 1, pop: true });
        q.toys.push(Object.assign(it, { home: x, front: it.z, act: (dt) => q?.toys.includes(it) && live(it, dt) }));
      });
      q.toys.forEach((it) => (it.size = size()));
      q.toy = q.toys[next.names.indexOf(next.who)];
    }
    function did(it, w, dir) {
      if (!q || q.over) return;
      q.idle = 0;
      if (w === "tap") {
        q.tries++;
        if (it === q.toy && q.shown && q.tries > 4) { // His hand can not do it yet, and he does know which toy.
          q.tapped = true;
          return did(it, q.want);
        }
        it.sqv = 5;
        sfx("pop");
        if (q.tries > 2) show(true);
        return void (q.toys.length > 1 ? talk([[it.w]]) : kit.ask());
      }
      start(it, w, dir);
      if (it === q.toy && w === q.want) {
        q.over = true;
        q.left = LAST[w] + 0.15;
        talk([[w]]);
        q.nodes.forEach((n) => n.classList.add("won"));
        return;
      }
      q.others++;
      q.tries++;
      if (q.others > 1) {
        show(false);
        if (q.level > 1) kit.guided?.(); // At level 1 the hand is always there, and trying things out is the point.
      }
      else if (q.level === 2) show(true); // One toy, one word: the hand helps after the first try.
      // He hears what he made it do, then what the word says. At level 4 that second part waits until its time.
      talk([...(q.toys.length > 1 ? [[it.w]] : []), [w], ...(q.asked ? asked() : [])]);
    }

    // ---------- the end: every word is a button, and all the toys do what it says ----------
    function party(nodes) {
      const names = L.shuffle(PALS).slice(0, stage.W < 500 ? 2 : 3);
      q = { over: true, paid: true, free: true, toys: [], nodes };
      names.forEach((w, i) => {
        const it = stage.add(w, { still: true, x: ((i + 0.5) / names.length) * 0.92 + 0.04, z: 0.62, y: 1, pop: true });
        q.toys.push(Object.assign(it, { home: it.x, front: it.z, act: (dt) => q?.toys.includes(it) && live(it, dt) }));
      });
    }
    function all(i) {
      if (!q?.free) return;
      q.toys.forEach((it, k) => start(it, WORDS[i], k % 2 ? 1 : -1));
      talk([[WORDS[i], q.nodes[i]]]);
    }

    // ---------- his finger ----------
    // Any finger may do it, also when a thumb rests on the glass, but only one at a time.
    function down(id, x, y) {
      if (!q || (q.over && !q.free) || (finger && finger.id !== id)) return;
      finger = null;
      // Only on the animal as it is drawn, with 10 points around it; of two there, the one whose middle is closer.
      let best = null, close = Infinity;
      for (const it of q.toys) {
        const o = spot(it), b = it.box || { x: o.x - o.s / 2, y: o.y - o.s, w: o.s, h: o.s }, dx = Math.abs(x - b.x - b.w / 2), dy = Math.abs(y - b.y - b.h / 2), d = Math.max(dx / b.w, dy / b.h);
        if (dx <= b.w / 2 + 10 && dy <= b.h / 2 + 10 && d < close) [best, close] = [it, d];
      }
      if (!best) return void (!finger && !q.over && q.toys.forEach((it) => !it.move && (it.sqv = 3))); // Empty ground: all of them wiggle, so none is given away.
      if (q.free) return best.sqv = 5, sfx("pop"), void talk([[best.w]]);
      finger = { id, it: best, t: 0, points: [{ x, y }] };
      best.sqv = 3;
      q.idle = 0;
    }
    function look(up) {
      const f = finger, w = gesture(f.points, f.t, up, q.want);
      if (w || up) finger = null; // One touch, one movement.
      if (w) did(f.it, w, Math.sign(f.points[f.points.length - 1].x - f.points[0].x) || 1);
    }
    function move(id, x, y) {
      if (finger?.id !== id) return;
      finger.points.push({ x, y });
      follow(finger.it);
      look(false);
    }
    const lift = (id) => finger?.id === id && look(true);
    const cancel = (id) => finger?.id === id && (finger = null);

    // ---------- every frame ----------
    function frame(c, dt) {
      if (!q) return;
      if (q.over) {
        if (q.paid || (q.left -= dt) > 0) return;
        q.paid = true;
        const clean = judge(q);
        return kit.won(clean === true, clean);
      }
      q.time += dt;
      if (finger) {
        finger.t += dt;
        look(false);
      } else if (!q.toys.some((it) => it.move)) q.idle += dt;
      if (q.over) return;
      if (!q.asked) {
        if (q.time > (q.level === 4 ? 8 : 0.7)) kit.ask();
      } else if (!q.shown) {
        if (q.idle > 6) show(true); // Saying the word took the first second.
      } else if (q.idle > 7 && q.again < 3) {
        q.again++;
        kit.ask();
      }
      if (q.shown && !finger && !q.toy.move) hint(c);
    }
    // A hand that does it first: along an arrow, or pressing while a ring fills. Without motion the arrow says it alone.
    function hint(c) {
      const o = spot(q.toy), s = o.s, t = kit.calm() ? 1 : Math.min(1, ((stage.time % 1.8) / 1.8) * 1.4), y = o.y - s / 2;
      const [a, b] = { jump: [[o.x, o.y - s * 0.4], [o.x, Math.max(96, o.y - s * 1.2)]], hide: [[o.x, o.y - s * 0.95], [o.x, o.y - s * 0.25]], spin: [[Math.max(20, o.x - s * 0.5), y], [Math.min(stage.W - 20, o.x + s * 0.5), y]], sleep: [[o.x, y], [o.x, y]] }[q.want];
      const k = clamp(s / 160, 0.65, 1.2), turned = Math.atan2(b[1] - a[1], b[0] - a[0]);
      c.save();
      c.lineCap = c.lineJoin = "round";
      for (const [ink, thick] of [["#17324d", 19], ["#ffc93c", 10]]) {
        c.strokeStyle = ink;
        c.lineWidth = thick * k;
        c.beginPath();
        if (q.want === "sleep") c.arc(...a, 42 * k, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.02, t));
        else {
          c.moveTo(...a);
          c.lineTo(...b);
          for (const side of [-2.5, 2.5]) {
            c.moveTo(...b);
            c.lineTo(b[0] + Math.cos(turned + side) * 26 * k, b[1] + Math.sin(turned + side) * 26 * k);
          }
        }
        c.stroke();
      }
      c.translate(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t);
      c.scale(k, k);
      c.beginPath();
      c.roundRect(-9, -4, 18, 44, 9);
      c.roundRect(-18, 26, 44, 34, 13);
      c.lineWidth = 8;
      c.strokeStyle = "#17324d";
      c.stroke();
      c.fillStyle = "#fff";
      c.fill();
      c.restore();
    }

    return {
      begin, ask, party, all, down, move, lift, cancel, frame,
      stop() { q = finger = null; talking++; },
      // Enter makes the toy do what the word says. With more toys the choice, and the reading, is which one.
      press: (it) => q && !q.over && did(it, q.want),
      spots: () => (!q || q.over ? [] : q.toys.map((it) => {
        const o = spot(it);
        return { id: "act" + it.id, label: it.w, it: { press: it }, x: o.x - o.s / 2, y: o.y - o.s, w: o.s, h: o.s };
      })),
    };
  }
  const api = { WORDS, PALS, LAST, turn, gesture, judge, top, game };
  if (typeof module === "object") module.exports = api;
  else root.ActPlay = api;
})(this);
