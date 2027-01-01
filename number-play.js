/* Six small math games for a small child: pop, feed, ride, throw, balance, stack. One idea each, told by voice,
   and every try ends well. The rules at the top are tested in tests/number-play.cjs. */
(function (root) {
  "use strict";
  // LEVELS: the first ones, never past ten. MOST: all of a game's levels. From 11 on a ten is one piece.
  const LEVELS = 4, MOST = { pop: 9, feed: 7, ride: 8, snow: 8, same: 6, tower: 6 };
  const from = (r, a, b) => a + Math.floor(r() * (b - a + 1));
  // Near numbers to choose from: two at first, then three. The right one may stand anywhere. by: how far apart.
  function near(right, many, r, by = 1) {
    const list = [right - 2 * by, right - by, right + by, right + 2 * by].filter((n) => n > 0 && n <= 100);
    while (list.length >= many) list.splice(from(r, 0, list.length - 1), 1);
    return [...list, right].sort((a, b) => a - b);
  }
  // For tens and ones: the digits the wrong way round, ten and one more or less.
  function twins(right, r) {
    const turned = (right % 10) * 10 + Math.floor(right / 10);
    const list = mix([turned, right - 10, right + 10, right - 1, right + 1].filter((n, i, l) => n > 0 && n <= 100 && n !== right && l.indexOf(n) === i), r);
    return [...list.slice(0, 2), right].sort((a, b) => a - b);
  }
  // What one thing is worth, as pieces he can touch: tens, then ones.
  const pieces = (n) => [...Array(Math.floor(n / 10)).fill(10), ...Array(n % 10).fill(1)];
  // Three apples, please. He has to know when it is enough: 1 up to three, 2 up to five, 3 other food lies between it,
  // 4 up to ten, or two kinds in one order. Only food whose plural was recorded.
  const MENU = { apple: "apples", banana: "bananas", carrot: "carrots", egg: "eggs" };
  function feed(level, r = Math.random) {
    if (level > 4) { // Bags of ten and single ones: 11-16, 21-35 and 41-61. At most seven pieces to give, nine on the ground.
      const tens = level === 5 ? 1 : level === 6 ? from(r, 2, 3) : from(r, 4, 6), ones = from(r, 1, Math.min(6, 7 - tens)), a = mix(Object.keys(MENU), r)[0];
      return { want: tens * 10 + ones, orders: [[a, tens * 10 + ones]], extra: "" };
    }
    const [a, b] = mix(Object.keys(MENU), r), two = level === 4 && r() < 0.5;
    const orders = two ? [[a, from(r, 1, 4)], [b, from(r, 1, 4)]] : [[a, from(r, ...[[1, 3], [2, 5], [2, 5], [6, 10]][level - 1])]];
    return { want: orders.reduce((n, o) => n + o[1], 0), orders, extra: level === 3 ? b : "" };
  }
  // Two groups become one.
  function ride(level, r = Math.random) {
    if (level > 4) { // 5: teens and ones. 6: whole tens. 7: 34 + 5. 8: 43 + 25. Nothing to carry.
      let a, b;
      if (level === 5) a = 10 + from(r, 0, 5), (b = from(r, 1, 9 - (a % 10)));
      else if (level === 6) a = from(r, 1, 8) * 10, (b = from(r, 1, 10 - a / 10) * 10);
      else if (level === 7) a = from(r, 2, 3) * 10 + from(r, 1, 4), (b = from(r, 1, 4));
      else a = from(r, 1, 4) * 10 + from(r, 1, 3), (b = from(r, 1, 2) * 10 + from(r, 1, 3));
      return { a, b, total: a + b, choices: level === 6 ? near(a + b, 3, r, 10) : twins(a + b, r) };
    }
    const total = from(r, ...[[2, 3], [3, 5], [4, 7], [6, 10]][level - 1]), b = level === 1 ? 1 : from(r, 1, Math.floor(total / 2));
    return { a: total - b, b, total, choices: near(total, level === 1 ? 2 : 3, r) };
  }
  // Some go away. How many are left?
  function snow(level, r = Math.random) {
    if (level > 4) { // 5: from a teen. 6: whole tens. 7: 46 − 3. 8: 47 − 23. Nothing to borrow.
      let have, away;
      if (level === 5) have = 10 + from(r, 2, 9), (away = from(r, 1, have % 10));
      else if (level === 6) have = from(r, 3, 10) * 10, (away = from(r, 1, have / 10 - 1) * 10);
      else if (level === 7) have = from(r, 2, 4) * 10 + from(r, 2, 7), (away = from(r, 1, have % 10));
      else have = from(r, 3, 6) * 10 + from(r, 3, 6), (away = from(r, 1, 2) * 10 + from(r, 1, have % 10));
      return { have, away, left: have - away, choices: level === 6 ? near(have - away, 3, r, 10) : twins(have - away, r) };
    }
    // Never ten: that would be one box, and nothing could be taken from it.
    const have = from(r, ...[[2, 3], [3, 5], [4, 7], [6, 9]][level - 1]), away = level === 1 ? 1 : from(r, 1, Math.min(level === 2 ? 2 : 5, have - 1));
    return { have, away, left: have - away, choices: near(have - away, level === 1 ? 2 : 3, r) };
  }
  // More, fewer, the same. From level 3 he says how many are missing before he throws.
  function same(level, r = Math.random) {
    if (level > 4) { // 5: to twenty. 6: whole tens.
      const by = level === 5 ? 1 : 10, more = level === 5 ? from(r, 11, 20) : from(r, 3, 8) * 10, gap = from(r, 1, level === 5 ? 5 : 2) * by;
      return { more, less: more - gap, right: r() < 0.5, choices: near(gap, 3, r, by) };
    }
    const more = from(r, ...[[2, 3], [3, 5], [4, 7], [6, 10]][level - 1]), gap = level === 1 ? 1 : from(r, 1, Math.min(level === 4 ? 4 : 3, more - 1));
    return { more, less: more - gap, right: r() < 0.5, choices: level > 2 ? near(gap, 3, r) : [] };
  }
  // How tall? As many blocks as it takes. From level 3 he guesses first, then sees it built.
  function tower(level, r = Math.random) {
    if (level > 4) { // 5: to twenty. 6: whole tens to a hundred.
      const tall = level === 5 ? from(r, 11, 20) : from(r, 2, 10) * 10;
      return { tall, choices: near(tall, 3, r, level === 5 ? 1 : 10) };
    }
    const tall = from(r, ...[[2, 3], [3, 5], [3, 6], [5, 8]][level - 1]);
    return { tall, choices: level > 2 ? near(tall, 3, r) : [] };
  }
  const mix = (list, r) => {
    const l = [...list];
    for (let i = l.length - 1; i > 0; i--) {
      const j = from(r, 0, i);
      [l[i], l[j]] = [l[j], l[i]];
    }
    return l;
  };
  // Which number did he hear? Dots help at first. At level 4 nobody tells him: he pops five in counting order.
  // 5: the teens. 6: thirteen or thirty. 7: any number to a hundred. 8: 48 or 84. 9: to a thousand.
  function bigPop(level, r) {
    let calls;
    if (level === 5) calls = mix(Array.from({ length: 10 }, (_, i) => i + 11), r).slice(0, 3);
    else if (level === 6) { const t = from(r, 3, 9); calls = [10 + t, 10 * t, from(r, 2, 9) * 10 + from(r, 1, 2)]; }
    else if (level === 7) calls = mix(Array.from({ length: 80 }, (_, i) => i + 21), r).slice(0, 3);
    else if (level === 8) { const a = from(r, 2, 8), b = from(r, a + 1, 9); calls = [a * 10 + b, b * 10 + a, (a === 2 ? 3 : a - 1) * 10 + b]; }
    else { const h = from(r, 1, 9) * 100, k = from(r, 2, 8) * 10; calls = [h + k, h + k / 10, h < 900 ? h + 100 + k : h - 100 + k]; }
    calls = mix(calls, r);
    return { calls, choices: mix(calls, r), dots: false, order: false };
  }
  function pop(level, r = Math.random) {
    if (level > 4) return bigPop(level, r);
    const first = from(r, 1, 6), order = level === 4;
    const calls = order ? [0, 1, 2, 3, 4].map((i) => first + i) : mix(Array.from({ length: [3, 5, 10][level - 1] }, (_, i) => i + 1), r).slice(0, level === 1 ? 2 : 3);
    return { calls, choices: mix(calls, r), dots: level < 3, order };
  }
  // The daily session stays short: two of these and one of the older games, others tomorrow.
  const NEW = ["feed", "ride", "snow", "same", "tower", "pop"];
  const today = (day) => [NEW[day % 6], ["bridge", "jump", "share"][day % 3], NEW[(day + 2) % 6]];
  const rules = { LEVELS, MOST, MENU, pieces, pop, feed, ride, snow, same, tower, today };
  if (typeof module === "object") return void (module.exports = rules);

  // ---------- on the page ----------
  const PALS = ["cat", "dog", "bear", "monkey", "panda", "rabbit", "pig", "koala", "fox", "lion"], FOOD = ["apple", "strawberry", "cookie", "donut", "banana"], RIDERS = ["dinosaur", "dragon", "robot"];
  // Pictures as high as they are wide, so their size is their height.
  const TALL = ["giraffe", "dinosaur", "robot", "snowman", "lion"], BLOCKS = ["#ff5a3c", "#ffc93c", "#1fa866", "#3d8bfd", "#a56bff", "#ff8a2b", "#12b5a6", "#ff6fae"];
  function games(kit) {
    const { stage, el, $, glide, wait, sum, cell, prompt, speak, say, name, sfx, slip, won, shake, label } = kit;
    const S = () => (stage.view ? stage.view.S : stage.W / stage.U); // How many toys wide the world is.
    const any = (list, not) => { const l = list.filter((w) => w !== not); return l[Math.floor(Math.random() * l.length)]; };
    // How many toys high the world is, between the top bar and the tray.
    const high = () => Math.max(2, (stage.floor - 76) / stage.U);
    let q = null, idle = 0;

    function toy(word, x, z, size, more) {
      const it = stage.add(word, { still: true, x, z, pop: true });
      return Object.assign(it, { fixed3: true, size, home: { x, z, y: 0 } }, more);
    }
    // Rows across the ground: two when they fit, three for a big crowd.
    function rows(words, z, { wide = 0.86, mid = 0.5, most = 5, big = 1, back = 0.24 } = {}) {
      const low = stage.W > stage.H * 1.1;
      if (low) (wide *= 0.86), (mid += 0.06); // Nothing under the round button in the corner.
      const per = Math.min(words.length, Math.max(low ? 6 : most, Math.ceil(words.length / (low ? 2 : 3)))), // On its side a phone shows little depth: two long rows, and none hides another.
        size = Math.min(big, ((S() * wide) / Math.max(2, per)) * 0.86);
      return words.map((w, i) => {
        const row = Math.floor(i / per), many = Math.min(per, words.length - row * per);
        return toy(w, mid + ((i % per) - (many - 1) / 2) * (size / 0.86 / S()), z - row * back, size);
      });
    }
    // A throw: up in an arc and down on the spot.
    async function fly(it, to, ms = 480, up = 1.1) {
      const a = { x: it.x, y: it.y, z: it.z }, p = { v: 0, get t() { return this.v; }, set t(v) {
        this.v = v;
        it.x = a.x + (to.x - a.x) * v;
        it.z = a.z + (to.z - a.z) * v;
        it.y = a.y + ((to.y || 0) - a.y) * v + Math.sin(Math.PI * v) * up;
        it.rot = (to.turn || 0) * v;
      } };
      it.moving = true;
      await glide(p, "t", 1, ms);
      it.moving = false;
      it.rot = 0;
    }
    const jump = (it) => (it.sqv = 5);
    // He means what lies under his finger (the stage adds 10 points around the drawing), never what is only close by.
    const under = (p, list) => (list.includes(p.it) ? p.it : null);
    const spots = (list, say) => list.map((it, i) => {
      const o = stage.place(it), s = Math.max(48, o.s);
      return { it, id: "toy" + it.id, label: say(it, i), x: o.x - s / 2, y: o.y - o.s * 0.45 - s / 2, w: s, h: s };
    });
    const dots = (n, on = n) => el("span", { class: "dots", "aria-hidden": "true" }, ...Array.from({ length: n }, (_, i) => el("i", { class: i < on ? "on" : "" })));
    // A box of ten: what one piece is worth is written on it, with two rows of five.
    const worth = (it) => it.worth || 1;
    const sumOf = (list) => list.reduce((n, it) => n + worth(it), 0);
    const tenth = (word, n) => (n === 10 ? "box" : word);
    const crowd = (word, n, z, how) => { const parts = pieces(n), list = rows(parts.map((p) => tenth(word, p)), z, how); list.forEach((it, i) => (it.worth = parts[i])); return list; };
    // Big numbers with dots to count under them. Hidden until it is time, so the scene never jumps.
    function choices(list, pick) {
      $("rods").replaceChildren(...list.map((n) => el("button", { class: "big blue num dotted", type: "button", "aria-label": String(n), onclick: (e) => !q.busy && pick(n, e.currentTarget) }, n, n > 10 ? null : dots(n))));
      $("rods").style.visibility = "hidden";
    }
    const offer = () => ($("rods").style.visibility = "");
    const beckon = () => [...$("rods").children].forEach((b, i) => b.animate?.([0, -13, 0, -6, 0].map((y) => ({ transform: `translateY(${y}px)` })), { duration: 620, delay: i * 110 }));
    const glow = (n) => [...$("rods").children].forEach((b) => b.classList.toggle("hint", b.getAttribute("aria-label") === String(n)));
    // his: the last number is not said and not shown. That is how many there are, and he says it.
    async function countAll(list, his) {
      list.forEach((it) => (it.count = 0));
      let so = 0;
      for (const [i, it] of list.entries()) {
        const open = his && i === list.length - 1;
        so += worth(it);
        jump(it);
        it.count = open ? "?" : so;
        sfx("note", i);
        await Promise.all([!open && say(so), wait(560)]);
      }
    }
    // The hand's steps over some pieces, each with what there is by then.
    const counting = (list) => { let so = 0; return list.map((it, i) => { const n = (so += worth(it)); return { look: true, at: () => spot(it), say: L(n), tap: () => ((it.count = n), jump(it), sfx("note", i)) }; }); };
    const L = (n) => root.LearnLogic.said(n);
    const spot = (it) => { const o = stage.place(it); return { x: o.x, y: o.y - o.s * 0.45 }; };
    const press = (n) => ({ at: () => [...$("rods").children].find((b) => b.getAttribute("aria-label") === String(n)), say: L(n), tap: () => glow(n) });
    // A wrong number is a reason to count together. The second time a hand shows him the right one.
    async function answer(n, button, right, list, end) {
      if (n === right) return (q.busy = true), end();
      q.busy = true;
      slip();
      shake(button);
      sfx("tap");
      prompt("Let us count them.");
      await say(n);
      if (kit.stuck()) { // Slowly, one by one, and then the number to tap.
        list.forEach((it) => (it.count = 0));
        await kit.teach([...counting(list), press(right)]);
        glow(right);
      } else await countAll(list, true);
      q.busy = false;
    }

    const all = {
      pop: {
        title: "Balloon pop", art: "balloon", world: "ocean", note: "Find the number", c: "#ffb3c7", d: "#d65a78", make: pop,
        set() {
          q.at = 0;
          sum(cell("?", "ask"));
          prompt("Pop the balloons!");
          kit.fit();
          q.air = q.choices.map((num, i) => toy("balloon", 0.5, 0.45, 1, { n: num, y: 1, i, at: i * 1.7, no: 0 }));
          q.big = Math.max(...q.choices) > 10;
          this.tick(0);
          q.prize = any(["star", ...FOOD]);
          this.call();
        },
        // Without a voice he sees the number instead. In order, he works out himself what comes next.
        call() {
          const n = q.calls[q.at], at = q.at;
          // Before he has heard it, a tap is only play.
          q.heard = q.order && at > 0;
          q.since = 0;
          const ready = () => q?.at === at && (q.heard = true);
          if (q.order) {
            sum(...q.calls.map((c, i) => (i < q.at ? cell(c, "goal") : cell("?", "ask"))));
            prompt(q.at ? "Which one is next?" : "Pop them in order. The smallest one first.");
            return (q.at ? speak("next") : speak("pop", "them", "in", "order")).then(ready);
          }
          const seen = !window.Learn.settings.voice, ask = seen ? cell(n, "goal") : cell("?", "ask");
          ask.ariaLabel = `Number ${n}`;
          sum(ask);
          prompt(seen ? `Find the ${n} and pop it.` : "Listen. Which one is it?");
          return speak("find", "the", n).then(ready);
        },
        async touch(p) {
          const it = under(p, q.air), n = q.calls[q.at];
          if (!it) return;
          if (!q.heard) {
            it.no = 1;
            return void sfx("tap");
          }
          q.busy = true;
          if (it.n !== n) {
            // It does not burst: it wobbles and says who it is. The second time a hand shows him the right one.
            slip();
            it.no = 1;
            sfx("tap");
            q.help = true;
            await say(it.n);
            const right = q.air.find((b) => b.n === n);
            if (kit.stuck()) return void ((right.hint = true), await kit.teach([{ at: () => spot(right), say: ["find", "the", ...L(n)], tap: () => (right.no = 1) }], ["n" + n]));
            q.busy = false;
            return void kit.again();
          }
          const o = stage.place(it), from = { x: it.x, y: it.y + it.size * 0.4, z: it.z };
          q.air = q.air.filter((b) => b !== it);
          stage.vanish(it);
          sfx("pop");
          stage.burst(o.x, o.y - o.s * 0.6, "confetti", 36, 1.2);
          q.at++;
          q.help = false;
          if (q.order) await Promise.all([say(n), wait(500)]);
          else if (n > 100) {
            sum(cell(n, "goal"));
            await Promise.all([say(n), wait(900)]);
          } else {
            // As many as the number says fall out.
            sum(cell(n, "goal"));
            const prizes = q.big ? crowd(q.prize, n, 0.86, { big: 0.85 }) : rows(Array(n).fill(q.prize), 0.86, { big: 0.85 });
            prizes.forEach((s) => Object.assign(s, from));
            await Promise.all(prizes.map((s, i) => fly(s, s.home, 420 + i * 80, 0.5)));
            if (q.dots) await countAll(prizes);
            else {
              prizes.forEach(jump);
              await say(n);
            }
            await wait(500);
            prizes.forEach((s) => stage.vanish(s));
          }
          if (q.air.length) {
            q.busy = false;
            return void this.call();
          }
          if (q.order) sum(...q.calls.map((c) => cell(c, "goal")));
          prompt("Pop! All of them!");
          won([...q.calls].sort((a, b) => a - b).join(" "));
        },
        tick(dt) {
          if ((q.since += dt) > 6) q.heard = true; // A voice that hangs does not hold him up.
          // As big as the sky allows, in two rows on an upright phone. Worked out each frame, so turning the screen is harmless.
          const spot = (x) => stage.place({ x, y: 0, z: 0.45, size: 1 }), ground = spot(0.5), n = q.choices.length, per = n > 2 && stage.W < stage.floor * 1.1 ? Math.ceil(n / 2) : n, lines = Math.ceil(n / per);
          const room = ground.y - 92, px = Math.min(230, (stage.W * 0.94) / per, room / (lines * 1.06)), step = px / (spot(1).x - spot(0).x), low = (room - px * lines * 1.06) * 0.45;
          for (const b of q.air) {
            const line = Math.floor(b.i / per), many = Math.min(per, n - line * per);
            b.x = 0.5 + ((b.i % per) - (many - 1) / 2) * step;
            b.size = (px * 0.96) / ground.s;
            b.up = (low + px * (line * 1.03 + 0.03)) / ground.s;
            b.at += dt;
            b.no = Math.max(0, b.no - dt / 0.6);
            b.y = b.up + Math.sin(b.at * (b.hint ? 6 : 1.6)) * b.size * 0.05;
            b.rot = Math.sin(b.no * Math.PI * 5) * 0.3 * b.no; // Otherwise upright: the number stays in the middle.
          }
        },
        nudge: () => q.air,
        spots: () => spots(q.air, (it) => `balloon ${it.n}`),
        over(_, c) {
          for (const b of q.air) {
            const o = stage.place(b), s = o.s, x = o.x + s * 0.06, dotted = (q.dots || q.help) && b.n <= 10; // The string hangs to the left, so the round part is not in the middle.
            if (b.hint) {
              c.beginPath();
              c.arc(x, o.y - s * 0.68, s * (0.34 + Math.sin(b.at * 6) * 0.015), 0, Math.PI * 2);
              c.lineWidth = Math.max(5, s * 0.05);
              c.strokeStyle = "#ffe066";
              c.stroke();
            }
            label(c, b.n, x, o.y - s * (dotted ? 0.75 : 0.68), s * (b.n > 99 ? 0.23 : 0.32), "#fffdf4", "#17324d");
            for (let i = 0; dotted && i < b.n; i++) {
              const row = Math.floor(i / 5), many = Math.min(5, b.n - row * 5);
              c.beginPath();
              c.arc(x + ((i % 5) - (many - 1) / 2) * s * 0.09, o.y - s * (0.56 - row * 0.085), s * 0.035, 0, Math.PI * 2);
              c.fillStyle = "#fffdf4";
              c.fill();
              c.lineWidth = Math.max(1.5, s * 0.014);
              c.strokeStyle = "#17324d";
              c.stroke();
            }
          }
        },
      },

      feed: {
        title: "Feed the dragon", art: "dragon", world: "magic", note: "Count", c: "#6fe0c4", d: "#1f9c82", make: feed,
        set() {
          q.orders ||= [[any(Object.keys(MENU)), q.want]]; // A puzzle kept from before had no menu.
          q.eaten = [];
          prompt(`Feed the dragon ${this.list()}.`);
          this.tally();
          $("rods").replaceChildren(el("button", { class: "big sunny", type: "button", "aria-label": "Full!", onclick: (e) => all.feed.enough(e.currentTarget) }, window.Learn.picture("dragon"), "✓"));
          kit.fit();
          const big = Math.min(2.7, S() * (innerWidth < innerHeight * 0.75 ? 0.64 : 0.42), high() * 0.55); // Upright there is room above: the dragon is what he feeds, so it is the biggest.
          // Past ten: bags of ten and single ones, one of each more than he needs.
          const more = Math.min(q.orders.length > 1 ? 1 : 2, Math.max(0, 10 - q.want)), bags = q.want > 10, food = q.orders.flatMap(([w, n]) => bags ? [...Array(Math.floor(n / 10) + 1).fill([w, 10]), ...Array((n % 10) + 1).fill([w, 1])] : Array(n + more).fill([w, 1]));
          const laid = mix(q.extra ? [...food, [q.extra, 1], [q.extra, 1]] : food, Math.random);
          q.pile = rows(laid.map(([w, v]) => (v === 10 ? "bag" : w)), 0.84, { most: S() > 12 ? 12 : 4, big: 0.9 }); // One row where the ground is low and wide.
          q.pile.forEach((it, i) => Object.assign(it, { food: laid[i][0], worth: laid[i][1] })); // A bag has its ten written on it.
          q.dragon = toy("dragon", 0.52, 0.08, big);
          this.ask();
        },
        call: (n, w) => (n === 1 ? w : MENU[w]),
        list() { return q.orders.map(([w, n]) => `${n} ${this.call(n, w)}`).join(" and "); },
        // A passing hint. The order stays what "Hear" and the waiting repeat.
        hint: (...parts) => window.Learn.saySeq(parts.map((p) => (typeof p === "number" ? name(p) : p))),
        ask() { const mine = q; return speak("feed", "the", "dragon", ...q.orders.flatMap(([w, n], i) => [...(i ? ["and"] : []), n, this.call(n, w)])).then((end) => end !== "canceled" && (mine.heard = true)); },
        had: (w) => sumOf(q.eaten.filter((f) => f.food === w)),
        // What he wants, as pictures: a child who can not read sees it too.
        tally() {
          sum(...q.orders.map(([w, n]) => el("span", { class: "order", "data-food": w }, window.Learn.picture(w), cell(n, "goal"), cell(this.had(w)))));
        },
        async touch(p) {
          const it = under(p, q.pile);
          if (!it || it.moving) return;
          if (it.food === q.extra) {
            // Not that one: he hears what it is, it hops back, and the dragon asks again.
            q.busy = true;
            if (q.heard) slip(); // Before he has heard the order it is only play.
            sfx("tap");
            prompt(`He wants ${this.list()}.`);
            await Promise.all([say(it.w), fly(it, it.home, 600, 0.9)]);
            if (q.heard && kit.stuck()) await this.show();
            q.busy = false;
            return void this.ask();
          }
          q.pile = q.pile.filter((x) => x !== it);
          q.eaten.push(it);
          q.last = it.food;
          it.count = 0;
          const n = this.had(it.food), d = q.dragon, size = d.size;
          sfx("whoosh");
          await fly(it, { x: d.x - (d.size * 0.32) / S(), z: d.z + 0.02, y: d.size * 0.68, turn: 5 }, 420);
          stage.eat(d, it);
          d.size = size;
          this.tally();
          say(n);
        },
        async enough(button) {
          if (q.busy || q.eaten.some((f) => f.moving)) return;
          const over = q.orders.filter(([w, n]) => this.had(w) > n), short = q.orders.find(([w, n]) => this.had(w) < n);
          if (!over.length && !short) return (q.busy = true), this.happy();
          if (window.Learn.hasty(button)) return;
          slip();
          shake(button);
          if (!over.length) {
            if (kit.stuck()) return void this.show().then(() => this.ask());
            const [w, n] = short, left = n - this.had(w);
            prompt(`${this.had(w)} so far. He wants ${n} ${this.call(n, w)}.`);
            this.hint(left, "more", this.call(left, w));
            jump(q.dragon);
            q.dragon.no = 1; // He shakes his head, and the hand shows what to give him next.
            const next = q.pile.filter((f) => f.food === w && f.worth <= left).sort((a, b) => b.worth - a.worth)[0];
            if (next) root.LearnPath?.point?.([() => spot(next)]);
            return;
          }
          // Too many: the extra ones pop back out.
          q.busy = true;
          prompt("Too many! Some come back.");
          const told = Promise.race([this.hint("too", "many"), wait(3000)]);
          // The last ones come out again, but none that would leave him short if another can go.
          const back = over.flatMap(([w, n]) => {
            const mine = q.eaten.filter((f) => f.food === w), out = [];
            for (let had = sumOf(mine); had > n; ) {
              const f = mine.findLast((x) => had - x.worth >= n) || mine.at(-1);
              out.push(f);
              mine.splice(mine.indexOf(f), 1);
              had -= f.worth;
            }
            return out;
          }), d = q.dragon;
          q.eaten = q.eaten.filter((f) => !back.includes(f));
          jump(d);
          sfx("pop");
          await Promise.all(back.map((f, i) => {
            const it = toy(f.w, d.x, d.z, f.size, { home: f.home, y: d.size * 0.6, food: f.food, worth: f.worth, count: f.worth === 10 ? 10 : 0 });
            q.pile.push(it);
            return fly(it, f.home, 600 + i * 120, 1);
          }));
          this.tally();
          if (kit.stuck()) return void this.show().then(() => this.ask());
          q.busy = false;
          const mine = q, eaten = q.eaten.length;
          told.then((end) => end !== "canceled" && q === mine && !q.busy && q.eaten.length === eaten && this.ask()); // Unless he has gone on already.
        },
        // The hand counts on from what the dragon has had, and then: enough.
        show() {
          const steps = q.orders.flatMap(([w, n]) => {
            let so = this.had(w);
            const take = q.pile.filter((f) => f.food === w).sort((a, b) => b.worth - a.worth).filter((f) => so + f.worth <= n && (so += f.worth));
            so = this.had(w);
            return take.map((f) => { const now = (so += f.worth); return { at: () => spot(f), say: q.orders.length > 1 ? [...L(now), this.call(now, w)] : L(now), tap: () => jump(f) }; });
          });
          steps.push({ at: () => $("rods").firstChild, say: ["enough"], tap: () => jump(q.dragon) });
          return kit.teach(steps, q.orders.map((o) => "n" + o[1]));
        },
        async happy() {
          const d = q.dragon, o = stage.place(d);
          prompt(`${this.list()}! The dragon is happy.`);
          window.Learn.cry("dragon");
          jump(d);
          stage.burst(o.x - o.s * 0.4, o.y - o.s * 0.7, "flame", 40);
          speak(...q.orders.flatMap(([w, n], i) => [...(i ? ["and"] : []), n, this.call(n, w)]));
          if (q.orders.length > 1) await wait(1400); // A longer sentence.
          won(q.orders.map((o) => o[1]).join(" and "));
        },
        nudge: () => (beckon(), q.pile), // All of it: which one, and when it is enough, he finds out himself.
        spots: () => spots(q.pile, (it, i) => `${it.worth === 10 ? "ten " : ""}${it.food} ${i + 1}`),
        over(show) { if (q.last && this.had(q.last)) show(q.dragon, this.had(q.last), 1.1); },
      },

      ride: {
        title: "All aboard", art: "bus", world: "city", note: "Add", c: "#ffc93c", d: "#cf9210", make: ride,
        set() {
          prompt("Put them all on the bus.");
          sum(cell(q.a), "+", cell(q.b), "=", cell("?", "ask"));
          choices(q.choices, (n, b) => answer(n, b, q.total, q.on, () => this.leave()));
          kit.fit();
          const one = kit.star(any(RIDERS)), two = any(RIDERS, one), size = Math.min(2.9, S() * 0.6, high() * (q.total > 5 ? 0.55 : 0.65));
          q.bus = toy("bus", 0.5, 0.12, size);
          // The two groups stand apart, and board as one.
          const group = (word, n, mid) => crowd(word, n, 0.84, { wide: 0.46, mid, most: 2, big: 0.95 });
          q.crew = [...group(one, q.a, 0.25), ...group(two, q.b, 0.76)];
          q.all = q.crew.length;
          q.on = [];
          speak("put", "them", "all", "on", "the", "bus");
        },
        seat(i) {
          const b = q.bus, per = Math.min(5, q.all), w = (b.size * 0.92) / per, size = Math.min(0.8, w * 1.05), row = Math.floor(i / per);
          return { size, x: b.x + (((i % per) - (per - 1) / 2) * w) / S(), z: b.z + 0.01 + row * 0.002, y: b.size * 0.74 + row * size * 0.72 };
        },
        async touch(p) {
          const it = under(p, q.crew);
          if (!it) {
            if (!q.crew.length && under(p, [q.bus, ...q.on])) q.on.forEach(jump);
            return;
          }
          q.crew = q.crew.filter((x) => x !== it);
          const seat = this.seat(q.on.push(it) - 1), n = q.on.length;
          sfx("whoosh");
          glide(it, "size", seat.size, 480);
          await fly(it, seat, 480, 0.9);
          jump(it);
          jump(q.bus);
          sfx("note", n - 1); // Counting them is his: after a wrong number they count together.
          if (q.crew.length) return;
          await wait(700);
          prompt("How many altogether?");
          speak(window.LearnLines.total);
          offer();
        },
        async leave() {
          sum(cell(q.a), "+", cell(q.b), "=", cell(q.total, "goal"));
          prompt("Off they go!");
          q.on.forEach((it) => ((it.count = 0), jump(it)));
          speak(q.a, window.LearnLines.plus, q.b, window.LearnLines.equals, q.total);
          await wait(1500);
          window.Learn.cry("bus");
          for (const it of [q.bus, ...q.on]) glide(it, "x", it.x - 1.3, 1500, (t) => t * t);
          await wait(1100);
          won(`${q.a}+${q.b}`);
        },
        nudge: () => q.crew,
        spots: () => spots(q.crew, (it, i) => `${it.w} ${i + 1}`),
      },

      snow: {
        title: "Snowballs", art: "penguin", world: "snow", note: "Take away", c: "#a9dcff", d: "#4b93c9", make: snow,
        set() {
          prompt(`Throw the ball. Take away ${q.away}.`);
          sum(cell(q.have), "−", cell(q.away), "=", cell("?", "ask"));
          choices(q.choices, (n, b) => answer(n, b, q.left, q.birds, () => this.end()));
          kit.fit();
          q.birds = crowd("penguin", q.have, 0.62, { most: q.have > 10 ? 4 : 3, big: 1.25 });
          q.threw = [];
          q.ball = toy("ball", 0.5, 0.88, 0.8);
          q.gone = 0;
          speak("take", "away", q.away, "tap", "the", "ball");
        },
        // What may still be thrown: a ten while tens are to go, a single one while ones are.
        fits: (b) => (worth(b) === 10 ? Math.floor(q.away / 10) > q.threw.filter((t) => worth(t) === 10).length : q.away % 10 > q.threw.filter((t) => worth(t) === 1).length),
        async touch(p) {
          let it = under(p, q.gone < q.away ? [...q.birds, q.ball] : q.birds);
          if (!it) return;
          if (it === q.ball) it = any(q.birds.filter((b) => this.fits(b))); // A tap on the ball throws it.
          if (!it) return;
          if (q.gone === q.away) {
            // Now he counts the ones still there, one tap each.
            if (it.count) return jump(it);
            const counted = q.birds.filter((b) => b.count);
            it.count = sumOf([...counted, it]);
            jump(it);
            sfx("note", counted.length);
            if (it.count === q.left) idle = 4; // All counted: soon the numbers wave.
            return void say(it.count);
          }
          // One that is not to be thrown only hops, and he hears how many are still to go.
          if (!this.fits(it)) return jump(it), sfx("tap"), void speak("take", "away", q.away - q.gone);
          q.busy = true;
          sfx("whoosh");
          await fly(q.ball, { x: it.x, z: it.z + 0.03, y: it.size * 0.4, turn: 9 }, 380, 0.7);
          const o = stage.place(it);
          stage.burst(o.x, o.y - o.s * 0.5, "smoke", 12, 0.8);
          sfx("boing");
          q.birds = q.birds.filter((b) => b !== it);
          q.threw.push(it);
          q.gone += worth(it);
          fly(q.ball, { x: 0.5, z: 0.88, turn: -9 }, 420, 0.5);
          say(q.gone);
          await fly(it, { x: it.x + (it.x < 0.5 ? -0.9 : 0.9), z: it.z, y: 0.2, turn: it.x < 0.5 ? -9 : 9 }, 720, 1.8);
          stage.vanish(it);
          sfx("splash");
          if (q.gone === q.away) {
            stage.vanish(q.ball);
            prompt("Now count the penguins. How many are left?");
            offer();
            speak("now", "count", "the", q.left === 1 ? "penguin" : "penguins");
          }
          q.busy = false;
        },
        async end() {
          sum(cell(q.have), "−", cell(q.away), "=", cell(q.left, "goal"));
          prompt(`${q.left} left!`);
          q.birds.forEach(jump);
          speak(q.have, window.LearnLines.minus, q.away, window.LearnLines.equals, q.left);
          await wait(1500);
          won(`${q.have}-${q.away}`);
        },
        nudge: () => (q.gone < q.away ? [q.ball, ...q.birds] : q.birds.filter((b) => !b.count)),
        spots: () => [...spots(q.birds, (it, i) => `penguin ${i + 1}`), ...(q.gone < q.away ? spots([q.ball], () => "ball") : [])],
      },

      same: {
        title: "Seesaw", art: "bear", world: "farm", note: "More and same", c: "#ff9db3", d: "#d65a78", make: same,
        set() {
          prompt(q.choices.length ? "How many more to make them the same?" : "This side has more. Make them the same.");
          if (q.choices.length) {
            choices(q.choices, (n, b) => this.send(n, b));
            offer();
          }
          kit.fit();
          const one = kit.star(any(RIDERS)), two = any(RIDERS, one);
          const load = (w, n) => (q.more > 10 ? pieces(n) : Array(n).fill(1)).map((v) => Object.assign(toy(tenth(w, v), 0.5, 0.45, 0.5), { worth: v }));
          q.sides = [[one, q.right ? q.less : q.more], [two, q.right ? q.more : q.less]].map(([w, n], i) => ({ w, at: i, toys: load(w, n) }));
          q.tilt = 0;
          q.light = q.sides[q.right ? 0 : 1];
          q.heavy = q.sides[q.right ? 1 : 0];
          this.tick(0);
          this.tally();
          speak("make", "them", "the", "same");
        },
        tally() { sum(...q.sides.flatMap((s, i) => [i ? (sumOf(q.sides[0].toys) === sumOf(q.sides[1].toys) ? "=" : "≠") : "", cell(sumOf(s.toys), s === q.heavy ? "goal" : "")]).slice(1)); },
        half: () => Math.min(S() * 0.44, 3.4),
        // Where toy number i sits on its side of the plank, whatever way it leans.
        seat(side, i) {
          const h = all.same.half(), wide = q.more > 6 && S() > 7 ? 5 : q.more <= 6 && innerWidth < innerHeight * 0.75 ? 2 : 3, size = Math.min(0.85, (h * 0.8) / wide), col = i % wide, dir = side.at ? 1 : -1, off = dir * (h * 0.2 + (col + 0.5) * size);
          return { size, x: 0.5 + (off * Math.cos(q.tilt)) / S(), z: 0.45, y: 0.78 - off * Math.sin(q.tilt) + Math.floor(i / wide) * size * 0.84 };
        },
        async add(side, v = 1) {
          const it = Object.assign(toy(tenth(side.w, v), 0.5, 1, 0.6), { worth: v }), i = side.toys.push(it) - 1, seat = this.seat(side, i);
          sfx("whoosh");
          await fly(it, seat, 460, 1.3);
          sfx("note", i);
          this.tally();
        },
        // Which side his finger is on: a toy there, that half of the plank, or the light and the arrow over the side that needs more.
        at(p) {
          const h = this.half(), along = (side) => {
            const dir = side.at ? 1 : -1, a = stage.place({ x: 0.5, y: 0.7, z: 0.45, size: 1 }), b = stage.place({ x: 0.5 + (dir * h * Math.cos(q.tilt)) / S(), y: 0.7 - dir * h * Math.sin(q.tilt), z: 0.45, size: 1 });
            const dx = b.x - a.x, dy = b.y - a.y, k = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
            return Math.hypot(p.x - a.x - k * dx, p.y - a.y - k * dy) <= a.s * 0.08 + 10;
          };
          const lit = () => {
            const o = spot({ x: 0.5 + (q.light.at ? 0.3 : -0.3), y: 0.6, z: 0.45, size: 1 }), U = stage.U;
            return Math.hypot(p.x - o.x, p.y - o.y) <= U * 0.5 + 10 || Math.hypot(p.x - o.x, p.y - o.y + U * 1.375) <= U * 0.3 + 10;
          };
          return q.sides.find((s) => s.toys.includes(p.it)) || q.sides.find(along) || (!q.choices.length && lit() ? q.light : null);
        },
        async touch(p) {
          const side = this.at(p);
          if (!side) return;
          if (q.choices.length) {
            // Here he first says how many: the side answers and the numbers wave.
            side.toys.forEach(jump);
            beckon();
            return speak("this", "side", side === q.heavy ? "has" : "needs", "more");
          }
          if (side === q.heavy) {
            // The full side only shows that it is the full one. Once is looking, twice is guessing.
            if ((q.full = (q.full || 0) + 1) > 1) slip();
            side.toys.forEach(jump);
            sfx("tap");
            prompt("This side has more. Try the other side.");
            if (q.full > 1 && kit.stuck()) return void kit.teach([{ at: () => spot({ x: 0.5 + (q.heavy.at ? 0.3 : -0.3), y: 0.6, z: 0.45, size: 1 }), say: ["this", "side", "has", "more"] }, ...this.missing()]);
            return speak("this", "side", "has", "more");
          }
          q.busy = true;
          await this.add(side);
          const n = sumOf(side.toys);
          await say(n);
          if (n === q.more) return this.level();
          q.busy = false;
        },
        // Where each missing one would sit, counted.
        missing() {
          const has = q.light.toys.length;
          let so = 0;
          return pieces(q.more - sumOf(q.light.toys)).map((v, i) => { const n = (so += v); return { look: q.choices.length > 0, at: () => spot(this.seat(q.light, has + i)), say: L(n), tap: () => sfx("note", i) }; });
        },
        async send(n, button) {
          q.busy = true;
          const had = q.light.toys.length;
          for (const v of q.more > 10 ? pieces(n) : Array(n).fill(1)) await this.add(q.light, v);
          await wait(700);
          const now = sumOf(q.light.toys);
          if (now === q.more) return this.level();
          slip();
          shake(button);
          prompt(now > q.more ? "Too many. Now this side has more." : "Not the same yet. It needs more.");
          now > q.more ? speak("too", "many") : speak(q.more - now, "more");
          await wait(1700);
          q.light.toys.splice(had).forEach((it) => stage.vanish(it));
          sfx("pop");
          this.tally();
          if (kit.stuck()) {
            await kit.teach([...this.missing(), press(q.more - q.less)]);
            glow(q.more - q.less);
          }
          q.busy = false;
        },
        async level() {
          this.tally();
          prompt(`${q.more} and ${q.more}. The same!`);
          speak(q.more, "and", q.more, "the", "same");
          await wait(500);
          q.sides.forEach((s) => s.toys.forEach(jump));
          await wait(900);
          won(`${q.more}=${q.more}`);
        },
        tick(dt) {
          const on = q.sides.map((s) => sumOf(s.toys.filter((t) => !t.moving))), want = Math.max(-0.24, Math.min(0.24, (on[1] - on[0]) * 0.09));
          q.tilt += (want - q.tilt) * Math.min(1, dt * 4);
          for (const s of q.sides) s.toys.forEach((it, i) => !it.moving && Object.assign(it, this.seat(s, i)));
        },
        nudge: () => (q.choices.length ? [] : q.light.toys),
        // Where he has only to touch a side, it is the side that needs more.
        right: () => (q && !q.choices.length ? [{ at: () => spot({ x: 0.5 + (q.light.at ? 0.3 : -0.3), y: 0.6, z: 0.45, size: 1 }) }] : null),
        spots: () => q.sides.map((s, i) => {
          const o = s.toys.map((t) => stage.place(t)), x = Math.min(...o.map((t) => t.x - t.s / 2)), y = Math.min(...o.map((t) => t.y - t.s));
          return { it: s.toys[0], id: "side" + i, label: `${i ? "Right" : "Left"} side, ${sumOf(s.toys)} ${s.w}`, x, y, w: Math.max(...o.map((t) => t.x + t.s / 2)) - x, h: Math.max(...o.map((t) => t.y)) - y };
        }),
        solid(v, T, make) {
          if (!q.plank) {
            const h = (q.half = this.half());
            q.plank = make(new T.BoxGeometry(h * 2, 0.14, 0.9), "#ff7a4d");
            q.plank.position.set(0, 0.7, v.Z(0.45));
            const foot = make(new T.ConeGeometry(0.62, 0.7, 4), "#3d8bfd");
            foot.position.set(0, 0.32, v.Z(0.45));
            foot.rotation.y = Math.PI / 4;
          }
          q.plank.scale.x = this.half() / q.half; // The screen may have been turned.
          q.plank.rotation.z = -q.tilt;
        },
        flat(c) {
          const U = stage.U, x = stage.W / 2, y = stage.groundY(0.45), h = this.half() * U;
          c.fillStyle = "#3d8bfd";
          c.beginPath();
          c.moveTo(x - U * 0.5, y);
          c.lineTo(x + U * 0.5, y);
          c.lineTo(x, y - U * 0.72);
          c.fill();
          c.save();
          c.translate(x, y - U * 0.7);
          c.rotate(q.tilt);
          c.fillStyle = "#ff7a4d";
          c.beginPath();
          c.roundRect(-h, -U * 0.08, h * 2, U * 0.16, 8);
          c.fill();
          c.restore();
        },
        over(show, c) {
          if (!q.choices.length && !q.busy && c) { // A soft light and an arrow on the side that needs more.
            const at = spot({ x: 0.5 + (q.light.at ? 0.3 : -0.3), y: 0.6, z: 0.45, size: 1 }), r = stage.U * 1.1, glow = c.createRadialGradient?.(at.x, at.y, 0, at.x, at.y, r);
            if (glow) {
              glow.addColorStop(0, "rgba(255,226,60,.55)");
              glow.addColorStop(1, "rgba(255,226,60,0)");
              c.fillStyle = glow;
              c.fillRect(at.x - r, at.y - r, r * 2, r * 2);
              label(c, "▼", at.x, at.y - r * 1.25 + Math.sin(stage.time * 5) * 6, stage.U * 0.6, "#ffd21f", "#17324d");
            }
          }
          // Above the top row of each side.
          for (const s of q.sides) if (s.toys.length) show(s.toys.reduce((a, b) => (b.y > a.y + 0.3 && !b.moving ? b : a)), sumOf(s.toys));
        },
      },

      tower: {
        title: "Tall tower", art: "giraffe", world: "jungle", note: "How tall?", c: "#ffb27a", d: "#cf6f2c", make: tower,
        set() {
          const w = any(TALL);
          prompt(q.choices.length ? `How many blocks tall is the ${w}?` : `Build a tower as tall as the ${w}.`);
          sum(cell(0));
          if (q.choices.length) {
            choices(q.choices, (n, b) => this.guess(n, b));
            offer();
          }
          kit.fit();
          q.unit = Math.min(0.95, (S() * 0.5) / q.tall, (high() * 0.7) / (q.tall + 0.6)); // Clear of the tower and of the top bar.
          q.wide = q.tall > 10 ? Math.min(0.7, S() * 0.14) : q.unit;
          q.friend = toy(w, 0.3, 0.3, q.tall * q.unit);
          q.box = toy("box", 0.86, 0.86, Math.min(1, S() * 0.22));
          q.blocks = [];
          q.fell = [];
          q.choices.length ? speak(window.LearnLines.groups) : speak("build", "a", "tower", "as", "tall", "as", "the", w);
        },
        AT: 0.68,
        // A block drops onto the tower and says its number.
        high: () => q.blocks.reduce((n, b) => n + b.h, 0),
        async add(h = 1) {
          const i = q.blocks.length, low = this.high(), b = { i, h, x: 0, y: low + 3, top: low + h, turn: 0 };
          q.blocks.push(b);
          sum(cell(b.top));
          sfx("whoosh");
          await glide(b, "y", low, 300, (t) => t * t);
          sfx("note", i);
          sfx("land");
          await Promise.all([say(b.top), wait(350)]);
        },
        fall(list) {
          q.blocks = q.blocks.filter((b) => !list.includes(b));
          q.fell.push(...list);
          sum(cell(this.high()));
          sfx("pop");
          return Promise.all(list.flatMap((b, k) => [glide(b, "x", 1.6 + k * 0.3, 650), glide(b, "turn", 3, 650), glide(b, "y", 0, 650, (t) => t * t)])).then(() => (q.fell = q.fell.filter((b) => !list.includes(b))));
        },
        async touch(p) {
          if (p.it === q.friend) return jump(q.friend), void say(q.friend.w);
          if (p.it !== q.box) return;
          if (q.choices.length) return jump(q.box), beckon();
          const turn = (q.turn = (q.turn || 0) + 1);
          jump(q.box);
          if (q.blocks.length < q.tall) {
            await this.add();
            if (q.blocks.length !== q.tall || q.turn !== turn) return;
            // Level 1 and 2: when it is as tall and he stops there, he has seen it.
            await wait(1100);
            if (q.turn === turn && !q.busy) this.up();
            return;
          }
          q.busy = true;
          await this.add();
          slip();
          prompt("Too tall! One falls off.");
          speak("too", "tall");
          await wait(900);
          await this.fall(q.blocks.slice(q.tall));
          this.up();
        },
        async guess(n, button) {
          q.busy = true;
          for (const h of q.tall > 10 ? pieces(n) : Array(n).fill(1)) await this.add(h);
          await wait(500);
          if (n === q.tall) return this.up();
          slip();
          shake(button);
          prompt(n > q.tall ? "Too tall!" : "Not tall enough yet.");
          n > q.tall ? speak("too", "tall") : speak(q.tall - n, "more");
          await wait(1500);
          await this.fall([...q.blocks]);
          let low = 0;
          const up = (q.tall > 10 ? pieces(q.tall) : Array(q.tall).fill(1)).map((h, i) => { const at = low, top = (low += h); return { look: true, at: () => spot({ x: this.AT, y: at * q.unit, z: 0.3, size: q.wide }), say: L(top), tap: () => sfx("note", i) }; });
          if (kit.stuck()) await kit.teach([...up, press(q.tall)], ["n" + q.tall]).then(() => glow(q.tall));
          q.busy = false;
        },
        async up() {
          q.busy = true;
          prompt(`${q.tall} blocks tall!`);
          sum(cell(q.tall, "goal"));
          jump(q.friend);
          window.Learn.cry(q.friend.w);
          speak(q.tall, "tall");
          await wait(900);
          won(String(q.tall));
        },
        nudge: () => (q.choices.length ? [] : [q.box]),
        spots: () => [...spots([q.friend], (it) => `${it.w}, ${q.tall} blocks tall`), ...(q.choices.length ? [] : spots([q.box], () => "box of blocks"))],
        solid(v, T, make) {
          const u = q.unit, w = q.wide, X = v.X(this.AT), Z = v.Z(0.3);
          if (!q.line) {
            // A line from the head to the tower: this high.
            q.line = make(new T.BoxGeometry(v.S * (this.AT - 0.3) + u, 0.045, 0.045), "#ffffff");
            q.line.position.set((v.X(0.3) + X) / 2 + u / 2, q.tall * u, Z);
          }
          for (const b of [...q.blocks, ...q.fell]) {
            b.mesh ||= make(new T.BoxGeometry(w * 0.96, u * b.h - u * 0.03, w * 0.7), BLOCKS[b.i % BLOCKS.length]);
            b.mesh.position.set(X + b.x * u, (b.y + b.h / 2) * u, Z);
            b.mesh.rotation.z = -b.turn;
          }
          const here = [...q.blocks, ...q.fell].map((b) => b.mesh);
          for (const m of q.meshes || []) if (!here.includes(m)) v.props.remove(m);
          q.meshes = here;
        },
        flat(c) {
          const o = stage.place({ x: this.AT, y: 0, z: 0.3, size: q.unit }), u = o.s, left = stage.place(q.friend).x;
          c.strokeStyle = "#fff";
          c.lineWidth = 4;
          c.setLineDash([9, 8]);
          c.beginPath();
          c.moveTo(left, o.y - q.tall * u);
          c.lineTo(o.x + u, o.y - q.tall * u);
          c.stroke();
          c.setLineDash([]);
          const w = (u * q.wide) / q.unit;
          for (const b of [...q.blocks, ...q.fell]) {
            c.save();
            c.translate(o.x + b.x * u, o.y - (b.y + b.h / 2) * u);
            c.rotate(b.turn);
            c.fillStyle = BLOCKS[b.i % BLOCKS.length];
            c.beginPath();
            c.roundRect(-w * 0.48, -u * b.h * 0.48, w * 0.96, u * b.h * 0.96, Math.min(w, u) * 0.12);
            c.fill();
            c.restore();
          }
        },
        // In a tall tower the single ones are too thin to number: the rods of ten and the top one are.
        over(show) { for (const b of q.blocks) if (q.tall <= 10 || b.h > 1 || b === q.blocks.at(-1)) show({ x: this.AT + (b.x * q.unit) / S(), y: (b.y + b.h / 2) * q.unit, z: 0.34, size: q.wide }, b.top, -6); },
      },
    };
    for (const [k, m] of Object.entries(all)) {
      m.levels = MOST[k];
      m.small = true; // Three puzzles, not five.
      const set = m.set.bind(m), touch = m.touch.bind(m);
      m.start = (puzzle) => {
        q = puzzle;
        idle = 0;
        set();
      };
      m.touch = (p) => ((idle = 0), !q.busy && touch(p));
    }
    // Every frame. When he does not know what to do, the things he can touch wave at him.
    function tick(kind, dt) {
      all[kind].tick?.(dt);
      idle += q.busy ? 0 : dt;
      if (idle > 5) {
        idle = 2.5;
        const list = all[kind].nudge();
        list.length ? list.forEach(jump) : beckon(); // The voice and the hand are numbers.js's.
      }
    }
    function tenMark(c, it) {
      const o = stage.place(it), s = o.s;
      label(c, 10, o.x, o.y - s * 0.55, s * 0.42, "#fff", "#17324d");
      c.fillStyle = "#ffe066";
      for (let i = 0; i < 10; i++) {
        c.beginPath();
        c.arc(o.x + ((i % 5) - 2) * s * 0.11, o.y - s * (0.28 - Math.floor(i / 5) * 0.11), s * 0.04, 0, Math.PI * 2);
        c.fill();
      }
    }
    // Numbers float over the toys that were counted.
    function over(kind, c) {
      const show = (it, n, up = 0) => {
        const o = stage.place(it);
        label(c, n, o.x, Math.max(96, o.y - o.s * (1.1 + up * 0.1)), Math.max(26, stage.U * 0.42), "#ffc93c", "#17324d");
      };
      all[kind].over?.(show, c);
      for (const it of stage.items) {
        if (it.worth === 10) tenMark(c, it);
        if (it.count) show(it, it.count);
      }
    }
    return { all, tick, over };
  }
  root.NumberPlay = { ...rules, games };
})(this);
