/* Scoop: a digger that stands up as a long-neck. Used like Max (toy-max.js), but on four legs. The arm of the digger is his neck and the
   bucket with its teeth is his head; the feet that hold a digger still become his legs, and the engine slides out into his tail. */
(function (root) {
  "use strict";
  const S = root.LessonScene || require("./toy-kit.js"), { T, mix, clamp, soft } = S, { box, bend, bar, turned, sheet, paint, light, part, fuse, wheel, eyes, rig, both, robot, WHEELS } = S.kit, Q = Math.PI / 2;
  // Each part of the neck stands on the one before: [0, how long that one is, 0, its angle to it].
  const JOINTS = {
    all: { car: [0, 0, 0] },
    hips: { in: "all", car: [0, 0.72, -0.55], bot: [0, 1.07, -0.55], when: [0.05, 0.42] },
    body: { in: "all", car: [0, 0.72, -0.55], bot: [0, 1.07, -0.55], when: [0.05, 0.42] },
    cab: { in: "body", car: [0, 0.29, 0.4], bot: [0, -0.1, 0.42, 0, 0, 0, 0.94], when: [0.2, 0.56] },
    neck1: { in: "body", car: [0, 0.16, 1.06, 0.55], bot: [0, 0.2, 1.1, 0.6], when: [0.24, 0.6], via: [0, 0, 0, -0.5] },
    neck2: { in: "neck1", car: [0, 0.6, 0, 1.35], bot: [0, 0.65, 0, -0.38], when: [0.3, 0.7] },
    neck3: { in: "neck2", car: [0, 0.48, 0, 0.9], bot: [0, 0.56, 0, -0.25], when: [0.38, 0.78] },
    head: { in: "neck3", car: [0, 0.36, 0, -0.73], bot: [0, 0.45, 0, 0.1], when: [0.48, 0.88] },
    face: { in: "head", car: [0, 0, 0, 0, 0, 0, 0.001], bot: [0, 0, 0], when: [0.72, 0.92] },
    jaw: { in: "head", car: [0, -0.1, 0, 0, 0, 0, 0.001], bot: [0, -0.1, 0], when: [0.7, 0.9] },
    tail1: { in: "body", car: [0, 0.1, -0.16], bot: [0, 0.06, -0.2, -0.12], when: [0.3, 0.6] },
    tail2: { in: "tail1", car: [0, 0, 0.02], bot: [0, 0, -0.32, -0.1], when: [0.36, 0.68] },
    tail3: { in: "tail2", car: [0, 0, 0.02], bot: [0, 0, -0.36, 0.08], when: [0.42, 0.76] },
    tip: { in: "tail3", car: [0, 0, 0.02], bot: [0, 0, -0.36, 0.14], when: [0.48, 0.84] },
    ...both("Leg", { in: "hips", car: [0.3, 0, 0], bot: [0.4, 0, 0], when: [0.05, 0.42] }),
    ...both("Shin", { in: "*Leg", car: [0, -0.12, 0], bot: [0, -0.42, 0], when: [0.05, 0.42] }),
    ...both("Foot", { in: "*Shin", car: [0, -0.3, 0], bot: [0, -0.42, 0], when: [0.05, 0.42] }),
    ...both("Arm", { in: "body", car: [0.3, 0, 1.1], bot: [0.4, 0, 1.1], when: [0.05, 0.42] }),
    ...both("Fore", { in: "*Arm", car: [0, -0.12, 0], bot: [0, -0.42, 0], when: [0.05, 0.42] }),
    ...both("Hand", { in: "*Fore", car: [0, -0.3, 0], bot: [0, -0.42, 0], when: [0.05, 0.42] }),
    ...both("Back", { in: "*Leg", car: [0.34, -0.28, -0.17], bot: [0.17, -0.02, 0, 0, 0, 0, 0.6], when: [0.1, 0.5] }),
    ...both("Front", { in: "*Arm", car: [0.34, -0.28, 0.07], bot: [0.17, -0.02, 0, 0, 0, 0, 0.6], when: [0.1, 0.5] }),
  };
  // On all fours: l and r are his front legs; their elbows point back, his knees point forward.
  const FRONT = [0.75, 0, -1.4], BACK = [-0.75, 0, 1.4], none = [0, 0, 0];
  const POSES = {
    hero: { head: [-0.25, 0, 0] },
    crouch: { l: FRONT, r: FRONT, ll: BACK, rl: BACK, head: [0.1, 0, 0] },
    up: { l: [-0.5, 0.06, 0.5], r: [-0.5, 0.06, 0.5], ll: [0.5, 0.06, -0.2], rl: [0.5, 0.06, -0.2], head: [-0.2, 0, 0] },
    rear: { all: [0, -0.1, 0, 0, 0], body: [-0.6, 0, 0], l: [-0.9, 0.08, 1.1], r: [-0.5, 0.08, 1.3], ll: [-0.3, 0.05, 0.55], rl: [-0.3, 0.05, 0.55], head: [0.1, 0, 0] },
    bow: { body: [0.12, 0, 0], l: [0.6, 0.1, -1.1], r: [0.6, 0.1, -1.1] },
  };
  // How far the four parts of the neck bend away from their places: [neck1, neck2, neck3, head], and when.
  const WAYS = {
    dig: [[0, [0, 0, 0, 0]], [0.22, [0.25, -0.55, -0.35, -0.35]], [0.5, [0.45, 0, -0.25, 0.25]], [0.7, [-0.15, -0.1, 0, 0.7]], [1, [0, 0, 0, 0]]],
    bite: [[0, [0, 0, 0, 0]], [0.36, [0.9, 0.65, 0.4, -1.65]], [0.62, [0.9, 0.65, 0.4, -1.65]], [1, [0, 0, 0, 0]]],
    roar: [[0, [0, 0, 0, 0]], [0.16, [0.3, 0.25, 0.1, -0.3]], [0.36, [0.25, -0.1, -0.1, -0.35]], [0.8, [0.25, -0.1, -0.1, -0.35]], [1, [0, 0, 0, 0]]],
  };
  const along = (way, f) => { const i = Math.max(1, way.findIndex(([t]) => t >= f)), [[t0, a], [t1, b]] = [way[i - 1], way[i]]; return a.map((v, k) => mix(v, b[k], soft(t0, t1, f))); };
  const lay = (g, X, Y) => { const x = new T.Vector3(...X), y = new T.Vector3(...Y); g.applyMatrix4(new T.Matrix4().makeBasis(x, y, x.clone().cross(y))); return g; };

  function scoop(COLOR = "#ffb81f") {
    const main = paint(COLOR, 0.3, 0.08), deep = paint(`#${new T.Color(COLOR).multiplyScalar(0.66).getHexString()}`, 0.36, 0.08), cream = paint("#fff0c8", 0.45, 0.02), steel = paint("#c3ccd2", 0.24, 0.55), dark = paint("#2b333c", 0.5, 0.2), tire = paint("#25272b", 0.86, 0), hot = paint("#ff7a2e", 0.32, 0.05), glass = paint("#16222c", 0.08, 0.1), mouth = paint("#a52a36", 0.5, 0), pink = paint("#f2788a", 0.45, 0), white = light("#ffffff"), lamp = paint("#fff0b8", 0.2, 0, 0.55), beacon = paint("#ff8a1f", 0.2, 0, 0.5);
    const r = rig(JOINTS), n = r.node, sides = [["l", 1], ["r", -1]], y = (v) => clamp(v, 0, 1), UP = [0, 1, 0];
    // A small round plate on his back.
    const plate = (to, at, h, long, X = [0, 0, 1], Y = UP) => part(to, lay(sheet([[long * 0.5, -0.03], [long * 0.36, h * 0.72], [0, h], [-long * 0.36, h * 0.72], [-long * 0.5, -0.03]], 0.06, 0.028), X, Y), hot, at);
    // ---------- body ----------
    part(n.body, bend(box(0.96, 0.52, 1.5, 0.18, 6), (a, b, c) => [a * (1 - 0.16 * y(b / 0.26)) * (1 - 0.1 * y(Math.abs(c) / 0.75 - 0.4)), b, c]), main, [0, 0.03, 0.55]);
    part(n.body, bend(box(0.7, 0.24, 1.28, 0.1, 4), (a, b, c) => [a, b - 0.04 * Math.cos(c * 2), c]), cream, [0, -0.17, 0.55]);
    for (const c of [0.02, 1.08]) part(n.body, bend(box(0.985, 0.54, 0.12, 0.05, 4), (a, b, d) => [a * (1 - 0.16 * y(b / 0.26)), b, d]), deep, [0, 0.03, c]);
    part(n.body, turned([[0, -0.24], [0.2, -0.24], [0.22, -0.22], [0.22, 0.22], [0.2, 0.24], [0, 0.24]], 30), steel, [0, 0.17, 1.08]); // Where the arm turns.
    for (const [, s] of sides) {
      const l = part(n.body, bar(0.1, 0.06, 0.02, 24), lamp, [s * 0.3, 0.05, 1.295], [Q, 0, 0]);
      l.userData.moves = true;
      part(n.body, turned([[0.1, -0.03], [0.13, -0.03], [0.13, 0.03], [0.1, 0.03], [0.1, -0.03]], 26).rotateY(Q), steel, [s * 0.3, 0.05, 1.3]);
      for (let i = 0; i < 3; i++) part(n.body, box(0.03, 0.045, 0.34, 0.014, 2), dark, [s * 0.468, 0.12 - i * 0.075, 0.55]); // The cooler.
    }
    part(n.body, bar(0.05, 0.34, 0.015, 18), dark, [-0.3, 0.4, 0.02]); part(n.body, bar(0.062, 0.05, 0.015, 18), steel, [-0.3, 0.55, 0.02]); // The exhaust.
    // ---------- cab; it sinks into his back ----------
    part(n.cab, box(0.66, 0.14, 0.66, 0.05), main, [0, 0.04, 0]);
    part(n.cab, box(0.58, 0.4, 0.58, 0.07, 4), glass, [0, 0.26, 0]);
    for (const [, s] of sides) for (const c of [-0.27, 0.27]) part(n.cab, box(0.07, 0.42, 0.07, 0.025), main, [s * 0.27, 0.26, c]);
    part(n.cab, bend(box(0.72, 0.13, 0.74, 0.06, 4), (a, b, c) => [a, b - 0.25 * a * a - 0.12 * c * c, c]), main, [0, 0.52, 0]);
    part(n.cab, bar(0.085, 0.04, 0.014, 22), dark, [0, 0.585, -0.1]);
    const blink = part(n.cab, bar(0.062, 0.11, 0.05, 20), beacon, [0, 0.645, -0.1]);
    blink.userData.moves = true;
    const front = eyes(n.cab, white, { x: 0.13, y: 0.27, z: 0.3, r: 0.118, gap: 0.012 });
    // ---------- neck: three arms of steel; each has a thin one inside that slides out ----------
    const L = [[0.6, 0.65, 0.34, 0.36], [0.48, 0.56, 0.3, 0.31], [0.36, 0.45, 0.26, 0.27]];
    for (const [i, [short, long, w, d]] of L.entries()) {
      const t = n["neck" + (i + 1)], next = L[i + 1]?.[2] || 0.24;
      part(t, bend(box(w, short + 0.08, d, 0.075, 4), (a, b, c) => { const q = 1 - 0.13 * y(b / short + 0.5); return [a * q, b, c * q]; }), main, [0, short / 2 - 0.03, 0]);
      part(t, box(w * 0.6, long * 0.72, d * 0.6, 0.05), steel, [0, long * 0.64, 0]);
      part(t, turned([[0, -w * 0.58], [d * 0.44, -w * 0.58], [d * 0.5, -w * 0.5], [d * 0.5, w * 0.5], [d * 0.44, w * 0.58], [0, w * 0.58]], 28), dark);
      part(t, turned([[0, -w * 0.63], [d * 0.2, -w * 0.63], [d * 0.2, w * 0.63], [0, w * 0.63]], 20), hot);
      // What pushes it: a rod in a sleeve.
      part(t, bar(0.052, short * 0.5, 0.015, 16), dark, [0, short * 0.36, d * 0.62]);
      part(t, bar(0.03, short * 0.8, 0.01, 14), steel, [0, short * 0.52, d * 0.62]);
      part(t, box(0.1, 0.07, 0.14, 0.02, 2), dark, [0, short * 0.92, d * 0.5]);
      part(t, box(next * 0.5, 0.06, 0.02, 0.008, 1), dark, [0, short * 0.5, -d * 0.5]);
      plate(t, [0, short * 0.5, -d * 0.47], 0.13 - i * 0.015, 0.26, UP, [0, 0, -1]);
    }
    // ---------- head: the bucket ----------
    part(n.head, bend(box(0.62, 0.4, 0.86, 0.14, 6), (a, b, c) => { const t = soft(-0.12, 0.43, c); return [a * (1 - 0.1 * t), b * (1 - 0.42 * t * y(b / 0.08)) - 0.02 * t, c]; }), main, [0, 0.1, 0.3]);
    part(n.head, bend(box(0.635, 0.41, 0.09, 0.04, 4), (a, b, c) => [a, b, c]), deep, [0, 0.1, 0.02]);
    part(n.head, box(0.48, 0.05, 0.66, 0.02, 2), mouth, [0, -0.095, 0.33]);
    part(n.head, bend(box(0.6, 0.12, 0.12, 0.04, 3), (a, b, c) => [a, b, c - 0.25 * a * a]), steel, [0, -0.11, 0.7]);
    for (let i = 0; i < 5; i++) part(n.head, bend(box(0.088, 0.2, 0.07, 0.026, 2), (a, b, c) => [a * (1 - 0.3 * y(-b / 0.1)), b, c * (1 - 0.3 * y(-b / 0.1))]), steel, [(i - 2) * 0.116, -0.19, 0.735 - 0.013 * (i - 2) ** 2], [-0.5, 0, 0]);
    for (const [, s] of sides) {
      part(n.head, bend(box(0.05, 0.2, 0.72, 0.022, 3), (a, b, c) => [a - s * 0.03 * y(c / 0.36), b + 0.05 * y(-c / 0.36) * y(-b / 0.1), c]), main, [s * 0.283, -0.12, 0.33]);
      part(n.head, turned([[0, s * 0.035], [0.1, s * 0.035], [0.12, s * 0.015], [0.12, -s * 0.03]][s > 0 ? "reverse" : "slice"](), 26), steel, [s * 0.31, 0.0, 0.0]);
      // His face comes out of the bucket.
      part(n.face, new T.SphereGeometry(0.155, 26, 18), main, [s * 0.16, 0.27, 0.16], [0, 0, 0], [1, 1.02, 1]);
      part(n.face, box(0.26, 0.055, 0.16, 0.025, 3), deep, [s * 0.165, 0.425, 0.22], [0.16, 0, -s * 0.16]);
      part(n.face, new T.SphereGeometry(0.036, 14, 10), dark, [s * 0.1, 0.165, 0.66], [0, 0, 0], [1, 0.7, 1]);
      part(n.face, new T.SphereGeometry(0.07, 18, 12), pink, [s * 0.285, 0.02, 0.4], [0, 0, 0], [0.3, 0.8, 1]);
    }
    const look = eyes(n.face, white, { x: 0.16, y: 0.285, z: 0.305, r: 0.128, gap: 0.014 });
    plate(n.face, [0, 0.3, 0.02], 0.2, 0.26);
    part(n.jaw, bend(box(0.45, 0.13, 0.64, 0.06, 4), (a, b, c) => { const t = y((c + 0.1) / 0.42); return [a * (1 - 0.12 * t), b * (1 - 0.2 * t), c]; }), cream, [0, -0.08, 0.3]);
    part(n.jaw, bend(box(0.24, 0.05, 0.42, 0.022, 3), (a, b, c) => [a, b + 0.02 * Math.sin((c + 0.2) * 7), c]), pink, [0, -0.005, 0.34]);
    // ---------- tail: the engine, and three parts that slide out of it ----------
    for (const [i, [name, w, h, d]] of [["tail1", 0.8, 0.46, 0.42], ["tail2", 0.56, 0.36, 0.42], ["tail3", 0.4, 0.27, 0.42], ["tip", 0.26, 0.19, 0.5]].entries()) {
      const t = n[name], thin = i === 3 ? 0.6 : 0.2, to = (a, b, c) => { const q = 1 - thin * y((d / 2 - c) / d); return [a * q, b * q, c]; };
      part(t, bend(box(w, h, d, Math.min(0.12, h * 0.4), 4), to), main, [0, 0, -0.15]);
      part(t, bend(box(w * 1.025, h * 1.025, 0.08, 0.034, 4), (a, b, c) => to(a, b, c + 0.06)), i ? deep : dark, [0, 0, -0.09]);
      if (i) plate(t, [0, h * 0.4, -0.17], 0.15 - i * 0.02, 0.24);
      else for (const s of [1, -1]) for (let q = 0; q < 2; q++) part(t, box(0.018, 0.26, 0.055, 0.007, 1), dark, [s * (0.363 - q * 0.02), 0, -0.2 - q * 0.1], [0.5, s * 0.19, 0]); // Black and yellow: mind the back of a digger.
    }
    // ---------- legs, wheels ----------
    const wheels = [], P = { tire, rim: steel, ring: hot, dark };
    for (const [k, s] of sides) for (const [top, low, foot, hub] of [["Leg", "Shin", "Foot", "Back"], ["Arm", "Fore", "Hand", "Front"]]) {
      const [a, b, c, h] = [top, low, foot, hub].map((j) => n[k + j]);
      part(a, new T.SphereGeometry(0.16, 22, 16), steel);
      part(a, bend(box(0.32, 0.56, 0.4, 0.13, 4), (u, v, w) => { const q = 1 - 0.18 * y((0.1 - v) / 0.38); return [u * q, v, w * q]; }), main, [0, -0.16, 0]);
      part(b, new T.SphereGeometry(0.13, 20, 14), dark);
      part(b, box(0.23, 0.42, 0.26, 0.08), steel, [0, -0.18, 0]);
      part(b, bend(box(0.27, 0.26, 0.1, 0.04, 3), (u, v, w) => [u, v, w - 0.6 * u * u]), main, [0, -0.16, 0.12]);
      part(c, bend(box(0.36, 0.2, 0.42, 0.09, 4), (u, v, w) => { const q = 1 - 0.2 * y(v / 0.1); return [u * q, v, w * q]; }), main, [0, -0.07, 0.03]);
      part(c, box(0.33, 0.05, 0.39, 0.02, 2), dark, [0, -0.155, 0.03]);
      for (const x of [-0.11, 0, 0.11]) part(c, new T.SphereGeometry(0.056, 16, 12), cream, [x, -0.11, 0.225 - Math.abs(x) * 0.25], [0, 0, 0], [1, 1, 0.7]);
      const spin = wheel(0.44, 0.32, P);
      spin.userData.moves = true;
      h.add(spin);
      wheels.push({ spin, hub: h, front: hub === "Front" });
    }
    fuse(n.all);
    // ---------- life ----------
    let jaw = 0, sway = 0, bow = [0, 0, 0, 0];
    const gape = (me) => { const t = me.trick, f = t?.t; return !t ? (me.joy ? 0.2 : 0.02 + 0.02 * Math.sin(me.clock * 1.9)) : { roar: f > 0.5 && f < 2 ? 0.5 + 0.05 * Math.sin(f * 30) : 0.04, bite: f < 0.75 ? 0.6 * soft(0.2, 0.55, f) : f < 0.95 ? 0 : 0.14 + 0.14 * Math.sin(f * 15), stomp: 0.2, dance: 0.12 + 0.12 * Math.sin(f * 14) }[t.name] ?? 0.1; };
    return robot(r, {
      name: "Scoop", main, four: true, tall: [1.75, 3.2], tricks: { dig: [2.4, (f) => ({ dig: f })], ...WHEELS }, wheels: true, mid: 0.75, legs: [0.42, 0.42], rest: { l: none, r: none }, poses: POSES, proud: "roar", when: { bite: 0.95, dig: 1.1 },
      stands: {
        flip: null, hero: null, lift: null, wave: null, punch: null,
        // Up on his hind legs, with a great call.
        roar: [2.5, (f, t) => [f < 0.16 ? "crouch" : f < 0.78 ? "rear" : "stand", { head: [0, Math.sin(t * 8) * 0.1, Math.sin(t * 30) * 0.015] }]],
        // The long way down to the grass, a bite, and up again.
        bite: [2.6, (f) => [f > 0.1 && f < 0.72 ? "bow" : "stand"]],
        stomp: [2.4, (f, t) => { const a = Math.sin(t * 7.8), l = Math.max(0, a), q = Math.max(0, -a); return ["stand", { all: [0, 0, 0, 0, a * 0.05], l: [-0.8 * l, 0, 1.1 * l], rl: [-0.5 * l, 0, 0.8 * l], r: [-0.8 * q, 0, 1.1 * q], ll: [-0.5 * q, 0, 0.8 * q] }]; }],
        tail: [2.0, (f) => { const u = Math.sin(f * Math.PI * 2) * (1 - f * 0.25); return ["stand", { all: [0, 0, 0, u * 0.9, 0], head: [0, -u * 0.5, 0] }]; }],
        dance: [3.6, (f, t) => { const b = Math.sin(t * 7), l = Math.max(0, b), q = Math.max(0, -b); return ["stand", { all: [0, 0, 0, b * 0.22, b * 0.05], head: [0, b * 0.35, -b * 0.25], l: [-0.6 * l, 0, 0.9 * l], rl: [-0.6 * l, 0, 0.9 * l], r: [-0.6 * q, 0, 0.9 * q], ll: [-0.6 * q, 0, 0.9 * q] }]; }],
      },
      before(me, { dt, m, bounce, car, bot, k, trick }) {
        for (const [q] of sides) r.add(q + "Front", 0, -bounce * car, 0);
        const t = me.trick, c = me.clock, way = trick?.dig !== undefined ? along(WAYS.dig, trick.dig) : m === 1 && WAYS[t?.name] ? along(WAYS[t.name], clamp(t.t / { bite: 2.6, roar: 2.5 }[t.name], 0, 1)) : [0, 0, 0, 0];
        bow = bow.map((v, i) => mix(v, way[i], 1 - Math.exp(-22 * dt)));
        // His neck is never quite still; dancing it goes from side to side, and he looks where he goes.
        const side = t?.name === "dance" ? Math.sin(c * 7 - 0.6) * 0.16 : Math.sin(c * 0.8) * 0.03 + me.steer * 0.12, step = m === 1 ? soft(0.2, 3, Math.abs(me.speed)) * Math.sin((me.walk || 0) * 2) * 0.05 : 0;
        for (const [i, q] of ["neck1", "neck2", "neck3"].entries()) r.add(q, 0, 0, 0, bow[i] + (Math.sin(c * 1.1 - i * 0.7) * 0.025 + step) * bot * k + bounce * car * (i ? -0.5 : 0.5), 0, -side * bot * k);
        r.add("head", 0, 0, 0, bow[3] - step * 2 * bot);
        jaw = mix(jaw, gape(me), 1 - Math.exp(-(t?.name === "bite" ? 30 : 14) * dt));
        r.add("jaw", 0, 0, 0, jaw);
        const goal = t?.name === "tail" ? Math.cos(t.t * 3.2) * 0.7 : t?.name === "dance" ? Math.sin(c * 7) * 0.35 : m === 1 && Math.abs(me.speed) > 0.3 ? Math.sin(me.walk || 0) * 0.16 - me.steer * 0.4 : Math.sin(c * 1.3) * 0.15, lift = m === 1 && t?.name === "roar" ? soft(0.16, 0.36, t.t / 2.5) * (1 - soft(0.76, 0.9, t.t / 2.5)) * 0.24 : 0;
        sway = mix(sway, goal, 1 - Math.exp(-8 * dt));
        for (const [i, q] of ["tail1", "tail2", "tail3", "tip"].entries()) r.add(q, 0, 0, 0, lift + Math.sin(c * 1.1 - i * 0.6) * 0.03 * bot * k, sway * bot * (0.4 + i * 0.14));
      },
      after(me, { dt, car, trick }) {
        me.roll += me.speed * dt / 0.44 + (trick?.turn ? dt * 6 : 0);
        for (const w of wheels) { w.spin.rotation.set(me.roll, 0, 0); if (w.front) w.hub.rotation.y += me.steer * 0.5 * car; }
        const at = [me.look[0] + me.steer * 0.8 * car, me.look[1]];
        // As a digger the eyes in the window are his; as a long-neck those in his head.
        front.step(dt, car > 0.5 ? 1 : -1, at);
        look.step(dt, 1, at);
        const happy = me.joy || me.trick?.name === "honk";
        lamp.emissiveIntensity = 0.55 + (happy ? 0.6 + 0.6 * Math.sin(me.clock * 16) : 0);
        beacon.emissiveIntensity = 0.35 + 0.65 * Math.max(0, Math.sin(me.clock * (happy || me.trick?.name === "dig" ? 12 : 4)));
      },
    });
  }
  S.toys = { ...S.toys, scoop };
  if (typeof module === "object") module.exports = S;
})(typeof window === "object" ? window : globalThis);
