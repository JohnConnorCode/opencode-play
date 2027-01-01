/* Hide and seek in Read: every animal sits on a present with its name on it, and ducks behind it.
   Where is the cat? 1 two presents, 2 three, 3 three that change places, so that only the name tells,
   4 nobody shows himself first, and two names begin the same.
   Tested in tests/hide-play.cjs; all waiting is counted in stage frames. */
(function (root) {
  "use strict";
  const ANIMALS = "cat cow dog duck pig penguin frog fish fox bee bear bird bat lion hen horse".split(" "), ASK = ["where", "is", "the"];
  const pick = (l, r) => l[Math.floor(r() * l.length)];
  function hide(level, before = [], r = Math.random) {
    const twin = (w) => ANIMALS.filter((x) => x !== w && x[0] === w[0]);
    const want = pick(ANIMALS.filter((w) => !before.slice(-3).some((q) => q.want === w) && (level < 4 || twin(w).length)), r), names = [want];
    if (level === 4) names.push(pick(twin(want), r));
    while (names.length < (level === 1 ? 2 : 3)) names.push(pick(ANIMALS.filter((w) => !names.some((n) => n[0] === w[0])), r));
    for (let i = names.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [names[i], names[j]] = [names[j], names[i]];
    }
    // Two swaps of places. The one he looks for moves first and never ends where it was.
    const swaps = [];
    if (level === 3) {
      const a = names.indexOf(want), b = pick([0, 1, 2].filter((i) => i !== a), r), c = 3 - a - b;
      swaps.push([a, b], [pick([a, b], r), c]);
    }
    return { kind: "hide", level, want, names, swaps, shown: level < 4 };
  }

  function game(kit) {
    const { stage, sfx } = kit, before = [], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (t) => t * t * (3 - 2 * t);
    let q = null, waits = [], talking = 0;
    const rest = (s) => new Promise((done) => waits.push({ s, done })); // Leaving throws them away, so a left game never resumes.
    // A name takes a moment even without a voice, and a voice that hangs does not hold him up for ever.
    function said(w, b, least = 0.8) {
      q.lit = b || null;
      if (b) b.hop = 1;
      return Promise.race([Promise.all([kit.say(w), rest(least)]).then(([end]) => end), rest(3).then(() => "failed")]);
    }
    async function question() {
      const mine = ++talking, game = q;
      let end = "ended";
      q.asking = true;
      for (const w of [...ASK, q.want]) {
        end = await said(w, null, 0.05);
        if (mine !== talking || game !== q) return "canceled";
        if (end === "canceled") break;
      }
      q.asking = false;
      q.heard = true; // Until then a tap is only play.
      q.idle = 0;
      return end;
    }
    async function ask() {
      if (!q || q.over || q.busy) return "ended";
      if (q.asked) return question();
      q.asked = q.busy = true;
      if (q.shown) {
        for (const b of q.all) await said(b.w, b, 0.9);
        q.lit = null;
        await rest(0.3);
        sfx("whoosh");
        q.all.forEach((b) => (b.out = 0));
        await rest(0.7);
        for (const [i, j] of q.swaps) {
          const a = q.all.find((b) => b.slot === i), b = q.all.find((b) => b.slot === j);
          Object.assign(a, { from: i, slot: j, t: 0, side: 1 });
          Object.assign(b, { from: j, slot: i, t: 0, side: -1 });
          sfx("whoosh");
          await rest(1.05);
        }
      }
      q.busy = false;
      return question();
    }
    function begin(level) {
      const next = kit.bring ? kit.bring("w", () => hide(level, before), (p) => ["w" + p.want], (id) => ANIMALS.includes(id.slice(1))) : hide(level, before);
      q = { ...next, miss: 0, again: 0, idle: 0, time: 0, busy: false };
      const toy = (w, more) => Object.assign(stage.add(w, { still: true, pop: true, kind: "drop", ...more }), { fixed3: true });
      q.all = q.names.map((w, i) => ({ w, slot: i, from: i, t: 1, side: 0, hop: 0, out: q.shown ? 1 : 0, up: q.shown ? 1 : 0, it: toy(w), box: toy("gift", { name: "present" }) }));
      before.push(q);
      place(0);
    }
    async function open(b) {
      const right = b.w === q.want;
      talking++;
      q.busy = true;
      q.idle = 0;
      b.out = 1;
      if (right) q.over = true;
      sfx(right ? "magic" : "pop");
      const o = stage.place(b.box);
      stage.burst(o.x, o.y - o.s, right ? "confetti" : "heart", right ? 40 : 4);
      await said(b.w, b, 1);
      if (right) {
        kit.cry?.(b.w);
        await rest(1.2);
        return kit.won(!q.miss, !q.miss);
      }
      // Somebody else was at home: he says his name and hides again.
      q.miss++;
      await rest(0.4);
      b.out = 0;
      q.lit = null;
      await rest(0.4);
      // The second time he is shown who sits where. Then he opens it himself.
      const mine = q, home = q.all.find((x) => x.w === q.want);
      if (q.miss % 2 === 0) await kit.guide?.([{ at: () => { const o = stage.place(home.box); return { x: o.x, y: o.y - o.s * 0.4 }; }, say: ["here", "is", "the", q.want], tap: () => (home.hop = 1) }], ["w" + q.want]);
      if (q !== mine) return;
      q.busy = false;
      q.idle = 0;
      q.hint = q.miss > 1 || q.level === 1;
      kit.ask();
    }
    function press(b) {
      if (!q || q.over) return;
      b.hop = 1;
      if (q.heard && !q.busy) open(b);
      else sfx("tap");
    }
    function down(_, x, y) {
      let best = null, close = 1;
      for (const b of q && !q.over ? q.all : []) {
        const o = stage.place({ ...b.box, y: 0 }), d = Math.max(Math.abs(x - o.x) / (o.s * 0.5 + 16), Math.abs(y - (o.y - o.s * 0.6)) / (o.s * 0.75 + 16));
        if (d < close) [best, close] = [b, d];
      }
      if (best) press(best);
    }
    // Worked out each frame, so turning the screen is harmless.
    function place(dt) {
      const n = q.all.length, z = 0.62, one = stage.place({ x: 0.5, y: 0, z, size: 1 }), px = clamp(Math.min((stage.W * 0.94) / n * 0.9, (one.y - 84) / 1.75), 56, 270), size = px / one.s;
      const wide = Math.min(0.94, (px * 1.35 * n) / stage.W), calm = kit.calm?.() ? 0.3 : 1;
      for (const b of q.all) {
        b.t = Math.min(1, b.t + dt / 0.9);
        b.hop = Math.max(0, b.hop - dt / 0.4);
        b.up += clamp(b.out - b.up, -dt * 3, dt * 4);
        const go = ease(b.t), x = 0.5 + ((b.from + (b.slot - b.from) * go + 0.5) / n - 0.5) * wide, arc = Math.sin(Math.PI * go), y = Math.sin(Math.PI * b.hop) * size * 0.16 * calm;
        Object.assign(b.box, { x, z: z + b.side * arc * 0.2, y, size });
        // Behind the present he makes himself small. Up he comes, a little too high, and sits down on it.
        const up = ease(b.up);
        Object.assign(b.it, { x, z: b.box.z - 0.04, y: y + size * (0.86 * up + Math.sin(Math.PI * up) * 0.2), size: size * (0.3 + 0.5 * up) });
      }
    }
    function frame(c, dt) {
      if (!q) return;
      place(dt);
      // While one present passes in front of another, the name behind it is out of sight.
      const covered = (b) => q.all.some((o) => o !== b && o.box.z > b.box.z + 0.02 && Math.abs(stage.place(o.box).x - stage.place(b.box).x) < stage.place(b.box).s * 0.85);
      for (const b of q.all) if (!covered(b)) card(c, b);
      const due = [];
      waits = waits.filter((w) => (w.s -= dt) > 0 || (due.push(w), false));
      due.forEach((w) => w.done());
      if (!q.asked) return void ((q.time += dt) > 0.7 && kit.ask());
      if (q.busy || q.over || q.asking) return; // While he listens the waiting does not count.
      q.idle += dt;
      if (q.idle > 7 && q.again < 3) {
        q.idle = 0;
        q.again++; // He waits: he hears the question again, and nothing is given away.
        kit.ask();
      }
      const right = q.all.find((b) => b.w === q.want);
      if (q.hint && q.idle > 1 && !right.hop) right.hop = 1;
    }
    // His name on the present. The first letter has its own colour, and the card lights up while the name is said.
    function card(c, b) {
      const o = stage.place(b.box), text = kit.capitals?.() ? b.w.toUpperCase() : b.w, set = (f) => (c.font = `700 ${f}px Andika, sans-serif`);
      let f = o.s * 0.3;
      set(f);
      const most = o.s * 0.84, long = c.measureText(text).width;
      if (long > most) set((f *= most / long));
      const w = Math.min(long, most), h = o.s * 0.4, x = o.x - w / 2, y = o.y - o.s * 0.36;
      c.fillStyle = q.lit === b ? "#ffe066" : "#fffdf4";
      c.strokeStyle = "#17324d";
      c.lineWidth = Math.max(2, o.s * 0.018);
      c.beginPath();
      c.roundRect(x - o.s * 0.07, y - h / 2, w + o.s * 0.14, h, o.s * 0.08);
      c.fill();
      c.stroke();
      c.textAlign = "left";
      c.textBaseline = "middle";
      c.fillStyle = "#d6303f";
      c.fillText(text[0], x, y);
      c.fillStyle = "#17324d";
      c.fillText(text.slice(1), x + c.measureText(text[0]).width, y);
    }
    return {
      begin, ask, down, frame, press,
      stop() { q = null; waits = []; talking++; },
      spots: () => (!q || q.over ? [] : q.all.map((b) => {
        const o = stage.place({ ...b.box, y: 0 });
        return { id: "gift" + b.box.id, label: `Present, ${b.w}`, it: { press: b }, x: o.x - o.s / 2, y: o.y - o.s, w: o.s, h: o.s };
      })),
      get state() { return q; },
    };
  }
  const api = { ANIMALS, ASK, hide, game };
  if (typeof module === "object") module.exports = api;
  else root.HidePlay = api;
})(this);
