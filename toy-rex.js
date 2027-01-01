/* Chomp: a car that stands up as a dinosaur. Used like Max (toy-max.js). His head is the front of the car, his legs lie along its sides,
   and the spoiler at the back is the end of his tail. */
(function (root) {
  "use strict";
  const S = root.LessonScene || require("./toy-kit.js"), { T, mix, clamp, soft } = S, { box, bend, bar, turned, sheet, paint, light, part, fuse, wheel, eyes, rig, both, robot, WHEELS } = S.kit, Q = Math.PI / 2;
  // His body turns about his hips. Leaning back as a dinosaur, his neck and tail bend the other way.
  const JOINTS = {
    all: { car: [0, 0, 0] },
    body: { in: "all", car: [0, 0.7, -0.8], bot: [0, 1.46, -0.12, -0.62], when: [0.05, 0.46] },
    plate: { in: "body", car: [0, -0.3, 1.5], bot: [0, -0.3, 0.38], when: [0.1, 0.5] },
    neck: { in: "body", car: [0, -0.02, 0.86], bot: [0, 0.1, 0.8, -0.3], when: [0.34, 0.66] },
    head: { in: "neck", car: [0, -0.1, 0.2], bot: [0, 0.0, 0.4, 0.94], when: [0.36, 0.72], via: [0, 0.1, 0.1] },
    jaw: { in: "head", car: [0, 0, 0], bot: [0, 0, 0], when: [0.36, 0.72] },
    tail1: { in: "body", car: [0, 0.02, -0.14], bot: [0, 0.02, -0.34, 0.46], when: [0.3, 0.6] },
    tail2: { in: "tail1", car: [0, 0, -0.06], bot: [0, 0, -0.42, 0.1], when: [0.36, 0.68] },
    tail3: { in: "tail2", car: [0, 0, -0.06], bot: [0, 0, -0.4, 0.12], when: [0.42, 0.76] },
    tip: { in: "tail3", car: [0, 0.4, 0.1], bot: [0, 0, -0.38, 0.14], when: [0.46, 0.84] },
    posts: { in: "tip", car: [0, 0, 0], bot: [0, 0, 0, 0, 0, 0, 0.001], when: [0.3, 0.46] },
    hips: { in: "all", car: [0, 0.46, -0.88], bot: [0, 1.4, -0.12], when: [0.05, 0.46] },
    ...both("Leg", { in: "hips", car: [0.42, 0, 0, -Q], bot: [0.42, 0, 0], when: [0.05, 0.46] }),
    ...both("Shin", { in: "*Leg", car: [0, -0.28, 0], bot: [0, -0.55, 0], when: [0.1, 0.46] }),
    ...both("Foot", { in: "*Shin", car: [0, -0.34, 0.03, Q], bot: [0, -0.6, 0], when: [0.2, 0.52] }),
    ...both("Back", { in: "*Leg", car: [0.32, 0, 0], bot: [0.27, -0.02, 0, 0, 0, 0, 0.7], when: [0.16, 0.54] }),
    ...both("Front", { in: "body", car: [0.68, -0.3, 1.74], bot: [0.5, 0.0, 0.68, 0, 0, 0, 0.6], when: [0.2, 0.58], via: [0.2, 0.2, 0.1] }),
    ...both("Arm", { in: "body", car: [0.3, -0.1, 0.6, 0, 0, 0, 0.001], bot: [0.46, -0.1, 0.74, -0.3, 0, 0.12], when: [0.62, 0.86] }),
    ...both("Fore", { in: "*Arm", car: [0, -0.24, 0], bot: [0, -0.25, 0, -0.9], when: [0.62, 0.86] }),
    ...both("Hand", { in: "*Fore", car: [0, -0.2, 0], bot: [0, -0.22, 0], when: [0.62, 0.86] }),
  };
  const LEGS = [-0.55, 0.04, 1.02], REST = { ll: LEGS, rl: LEGS };
  const POSES = {
    hero: { body: [-0.12, 0, 0], head: [-0.42, 0, 0], l: [-0.5, 0.7, -0.3], r: [-0.5, 0.7, -0.3] },
    up: { body: [-0.1, 0, 0], head: [-0.2, 0, 0], l: [-0.6, 0.9, -0.2], r: [-0.6, 0.9, -0.2], ll: [0.15, 0.04, 0.25], rl: [0.15, 0.04, 0.25] },
    crouch: { body: [0.22, 0, 0], head: [-0.2, 0, 0], l: [0.3, 0.1, -0.2], r: [0.3, 0.1, -0.2], ll: [-1.0, 0.08, 1.7], rl: [-1.0, 0.08, 1.7] },
    back: { all: [0, -0.15, 0, 0, 0], body: [-0.2, 0, 0], head: [0.1, 0, 0], ll: [-0.75, 0.04, 1.35], rl: [-0.75, 0.04, 1.35] },
    bite: { all: [0, 0.35, 0, 0, 0], body: [0.5, 0, 0], head: [-0.5, 0, 0], l: [0.4, 0.2, 0], r: [0.4, 0.2, 0], ll: [-0.35, 0.04, 0.6], rl: [-0.75, 0.04, 1.2] },
  };
  const lay = (g, X, Y) => { const x = new T.Vector3(...X), y = new T.Vector3(...Y); g.applyMatrix4(new T.Matrix4().makeBasis(x, y, x.clone().cross(y))); return g; };

  function rex(COLOR = "#4fae35") {
    const main = paint(COLOR, 0.28, 0.1), deep = paint(`#${new T.Color(COLOR).multiplyScalar(0.62).getHexString()}`, 0.34, 0.08), cream = paint("#ffeab8", 0.45, 0.02), steel = paint("#c3ccd2", 0.24, 0.55), dark = paint("#2b333c", 0.5, 0.2), tire = paint("#25272b", 0.86, 0), hot = paint("#ff8a1f", 0.32, 0.05), glass = paint("#16222c", 0.08, 0.1), tooth = paint("#fffdf2", 0.3, 0), mouth = paint("#a52a36", 0.5, 0), pink = paint("#f2788a", 0.45, 0), white = light("#ffffff"), lamp = paint("#fff0b8", 0.2, 0, 0.55);
    const r = rig(JOINTS), n = r.node, sides = [["l", 1], ["r", -1]], y = (v) => clamp(v, 0, 1), X = [1, 0, 0], Z = [0, 0, 1], UP = [0, 1, 0];
    // A fin on his back; it leans to the back.
    const fin = (to, z, h, at, long = 0.3) => part(to, lay(sheet([[long * 0.5, 0], [long * 0.1, h * 0.75], [-long * 0.5, h], [-long * 0.42, h * 0.4], [-long * 0.5, 0]], 0.07, 0.025), [0, 0, 1], UP), hot, [0, at, z]);
    // ---------- body ----------
    const hull = (a, b, c) => { const t = y((0.1 - c) / 0.8), d = y(-b / 0.32); return [a * (1 - 0.34 * t) * (1 - 0.12 * d), b * (1 - 0.16 * t), c]; };
    part(n.body, bend(box(1.0, 0.64, 1.4, 0.16, 5), hull), main, [0, 0, 0.26]);
    for (const [at, w] of [[-0.42, 0.1], [-0.2, 0.12], [0.5, 0.1]]) part(n.body, bend(box(1.016, 0.656, w, 0.045, 4), (a, b, c) => { const q = hull(a, b, c + at); return [q[0], q[1], c]; }), deep, [0, 0, 0.26 + at]);
    part(n.body, bend(box(0.7, 0.16, 1.2, 0.07, 3), (a, b, c) => [a * (1 - 0.3 * y(-c / 0.6)), b, c]), dark, [0, -0.25, 0.32]);
    part(n.body, new T.SphereGeometry(1, 34, 22), glass, [0, 0.29, 0.46], [0.06, 0, 0], [0.34, 0.25, 0.44]); // The cockpit.
    part(n.body, new T.TorusGeometry(1, 0.09, 8, 30, Math.PI), cream, [0, 0.29, 0.5], [0.06, 0, 0], [0.345, 0.257, 0.4]);
    fin(n.body, 0.02, 0.27, 0.27, 0.32); fin(n.body, -0.28, 0.24, 0.22, 0.28);
    for (const [, s] of sides) {
      for (let i = 0; i < 3; i++) { // Pipes along his ribs.
        part(n.body, bar(0.056, 0.36, 0.02, 18), steel, [s * 0.53, 0.09, 0.0 + i * 0.17], [-0.5, 0, s * 0.35]);
        part(n.body, bar(0.066, 0.07, 0.02, 18), dark, [s * 0.585, 0.235, -0.083 + i * 0.17], [-0.5, 0, s * 0.35]);
      }
      part(n.body, box(0.05, 0.12, 0.44, 0.022, 2), cream, [s * 0.495, -0.12, 0.6]);
    }
    // ---------- under the front of the car; later armour for his belly ----------
    part(n.plate, bend(box(0.7, 0.08, 0.98, 0.035, 3), (a, b, c) => [a * (1 - 0.14 * y(Math.abs(c) / 0.49)), b + 0.05 * y(c / 0.5), c]), dark);
    for (let i = 0; i < 5; i++) part(n.plate, bend(box(0.68 - Math.abs(i - 2) * 0.045, 0.1, 0.18, 0.04, 3), (a, b, c) => [a, b + 0.22 * a * a, c]), cream, [0, -0.04 + 0.012 * i, -0.38 + i * 0.19]);
    // ---------- neck ----------
    for (let i = 0; i < 5; i++) part(n.neck, turned([[0, -0.055], [0.25, -0.055], [0.3, -0.02], [0.3, 0.02], [0.25, 0.055], [0, 0.055]], 30).rotateY(Q), i % 2 ? steel : dark, [0, 0, -0.06 + i * 0.11], [0, 0, 0], [1.08 - i * 0.03, 0.96 - i * 0.02, 1]);
    part(n.neck, bend(box(0.46, 0.12, 0.42, 0.05), (a, b, c) => [a, b - 0.5 * a * a, c]), main, [0, 0.275, 0.16]);
    fin(n.neck, 0.17, 0.2, 0.31, 0.26);
    // ---------- head: the hood, with a grille of teeth ----------
    part(n.head, bend(box(0.84, 0.46, 1.24, 0.15, 5), (a, b, c) => { const t = soft(-0.15, 0.5, c); return [a * (1 - 0.2 * t), b * (1 - 0.2 * t * y(b / 0.1)), c]; }), main, [0, 0.21, 0.5]);
    part(n.head, bend(box(0.8, 0.36, 0.5, 0.14, 5), (a, b, c) => [a * (1 - 0.1 * y(b / 0.18)), b, c]), main, [0, 0.46, 0.14]);
    part(n.head, box(0.64, 0.25, 0.07, 0.05), glass, [0, 0.475, 0.375], [-0.12, 0, 0]);
    part(n.head, box(0.52, 0.05, 1.0, 0.02, 2), mouth, [0, -0.015, 0.48]);
    fin(n.head, -0.02, 0.2, 0.61, 0.28); fin(n.head, 0.2, 0.13, 0.61, 0.2);
    const look = eyes(n.head, white, { x: 0.155, y: 0.5, z: 0.425, r: 0.142, gap: 0.014 });
    const cone = (h) => { const g = new T.ConeGeometry(0.052, h, 14); g.scale(1, 1, 0.8); return g; }, teeth = [[0.32, 0.36], [0.312, 0.52], [0.302, 0.68], [0.292, 0.84], [0.262, 0.99]];
    for (const [, s] of sides) {
      part(n.head, box(0.29, 0.075, 0.2, 0.034, 3), hot, [s * 0.18, 0.685, 0.36], [0.1, 0, -s * 0.12]); // Brows.
      part(n.head, new T.SphereGeometry(0.1, 22, 14), main, [s * 0.19, 0.37, 0.98], [0, 0, 0], [1, 0.8, 1]);
      const l = part(n.head, new T.SphereGeometry(0.068, 20, 14), lamp, [s * 0.19, 0.375, 1.052], [0, 0, 0], [1, 0.9, 0.6]); // Nostrils that are lamps.
      l.userData.moves = true;
      for (const [a, c] of teeth) part(n.head, cone(0.15), tooth, [s * a, -0.055, c], [Math.PI, 0, 0]);
      part(n.head, cone(0.13), tooth, [s * 0.1, -0.05, 1.08], [Math.PI, 0, 0]);
      part(n.head, turned([[0, s * 0.04], [0.12, s * 0.04], [0.14, s * 0.02], [0.14, -s * 0.03]][s > 0 ? "reverse" : "slice"](), 30), steel, [s * 0.405, 0.1, 0.05]); // The hinge of his jaw.
      part(n.head, box(0.03, 0.09, 0.42, 0.014, 2), cream, [s * 0.372, 0.2, 0.5], [0, -s * 0.11, 0]);
    }
    // ---------- jaw ----------
    part(n.jaw, bend(box(0.62, 0.17, 1.08, 0.075, 4), (a, b, c) => { const t = y((c + 0.1) / 0.6); return [a * (1 - 0.18 * t), b * (1 - 0.2 * t), c]; }), main, [0, -0.12, 0.5]);
    part(n.jaw, bend(box(0.5, 0.07, 0.94, 0.03, 3), (a, b, c) => [a * (1 - 0.18 * y((c + 0.1) / 0.6)), b, c]), cream, [0, -0.19, 0.5]);
    part(n.jaw, box(0.42, 0.04, 0.88, 0.018, 2), mouth, [0, -0.032, 0.5]);
    part(n.jaw, bend(box(0.25, 0.06, 0.68, 0.028, 3), (a, b, c) => [a, b + 0.03 * Math.sin((c + 0.34) * 4.6), c]), pink, [0, -0.012, 0.52]);
    for (const [, s] of sides) for (const c of [0.44, 0.6, 0.76, 0.92]) part(n.jaw, cone(0.11), tooth, [s * (0.262 - (c - 0.44) * 0.09), 0.0, c]);
    // ---------- tail: one part slides into the other ----------
    for (const [i, [w, h, d]] of [[0.62, 0.5, 0.5], [0.5, 0.4, 0.48], [0.37, 0.3, 0.46]].entries()) {
      const t = n["tail" + (i + 1)];
      part(t, bend(box(w, h, d, 0.11, 4), (a, b, c) => { const q = 1 - 0.16 * y((d / 2 - c) / d); return [a * q, b * q, c]; }), main, [0, 0, -0.16]);
      part(t, bend(box(w * 1.02, h * 1.02, 0.1, 0.04, 4), (a, b, c) => { const q = 1 - 0.16 * y((d / 2 - c + 0.02) / d); return [a * q, b * q, c]; }), deep, [0, 0, -0.18]);
      part(t, box(w * 0.66, 0.06, d * 0.8, 0.026, 2), cream, [0, -h * 0.45, -0.16]);
      part(t, turned([[0, -0.03], [w * 0.38, -0.03], [w * 0.38, 0.03], [0, 0.03]], 24).rotateY(Q), dark, [0, 0, 0.1], [0, 0, 0], [1, h / w, 1]);
      if (i) fin(t, -0.2, 0.2 - i * 0.03, h * 0.42, 0.24);
    }
    part(n.tip, bend(box(0.28, 0.22, 0.52, 0.08, 4), (a, b, c) => { const q = 1 - 0.55 * y((0.2 - c) / 0.46); return [a * q, b * q, c]; }), main, [0, 0, -0.14]);
    part(n.tip, bend(box(1.24, 0.07, 0.34, 0.03, 3), (a, b, c) => [a, b + 0.1 * (a / 0.62) ** 2, c - 0.12 * (a / 0.62) ** 2]), hot, [0, 0.13, -0.2], [0.12, 0, 0]);
    for (const [, s] of sides) { part(n.tip, box(0.05, 0.24, 0.42, 0.022, 3), cream, [s * 0.62, 0.22, -0.32], [0.12, 0, 0]); part(n.posts, bar(0.035, 0.5, 0.01, 12), steel, [s * 0.24, -0.14, -0.06], [0.3, 0, 0]); }
    // ---------- legs, arms, wheels ----------
    const wheels = [], P = { tire, rim: steel, ring: hot, dark };
    for (const [k, s] of sides) {
      const leg = n[k + "Leg"], shin = n[k + "Shin"], foot = n[k + "Foot"], arm = n[k + "Arm"], fore = n[k + "Fore"], hand = n[k + "Hand"];
      part(leg, new T.SphereGeometry(0.17, 22, 16), steel);
      part(leg, bend(box(0.36, 0.68, 0.52, 0.14, 4), (a, b, c) => { const q = y((0.1 - b) / 0.44); return [a * (1 - 0.2 * q), b, c * (1 - 0.36 * q)]; }), main, [0, -0.24, 0]);
      part(leg, box(0.05, 0.36, 0.2, 0.022, 2), hot, [s * 0.18, -0.36, 0.0]);
      part(shin, new T.SphereGeometry(0.15, 22, 16), steel);
      part(shin, bend(box(0.27, 0.58, 0.32, 0.09, 4), (a, b, c) => { const q = y((0.1 - b) / 0.39); return [a * (1 - 0.16 * q), b, c * (1 - 0.26 * q)]; }), dark, [0, -0.3, 0]);
      part(shin, bend(box(0.31, 0.42, 0.12, 0.05, 3), (a, b, c) => [a * (1 - 0.2 * y(-b / 0.21)), b, c]), main, [0, -0.24, 0.13]);
      part(shin, box(0.2, 0.13, 0.08, 0.034, 2), hot, [0, -0.02, 0.17]);
      part(foot, bend(box(0.4, 0.23, 0.52, 0.09, 4), (a, b, c) => { const t = y((c + 0.02) / 0.28); return [a * (1 + 0.1 * t), b - 0.08 * t * y((b + 0.115) / 0.23), c]; }), main, [0, -0.085, 0.13]);
      part(foot, box(0.38, 0.06, 0.5, 0.024, 2), dark, [0, -0.178, 0.13]);
      for (const x of [-0.14, 0, 0.14]) {
        part(foot, box(0.13, 0.13, 0.2, 0.055, 3), main, [x, -0.115, 0.43 + (x ? 0 : 0.03)]);
        part(foot, new T.ConeGeometry(0.052, 0.17, 14), tooth, [x, -0.14, 0.585 + (x ? 0 : 0.03)], [Q + 0.16, 0, 0]);
      }
      part(foot, new T.ConeGeometry(0.046, 0.13, 14), tooth, [0, -0.14, -0.17], [-Q - 0.2, 0, 0]);
      // Little arms with two claws.
      part(arm, new T.SphereGeometry(0.095, 18, 12), steel);
      part(arm, box(0.15, 0.27, 0.17, 0.06), main, [0, -0.12, 0]);
      part(fore, new T.SphereGeometry(0.08, 18, 12), dark);
      part(fore, box(0.13, 0.22, 0.15, 0.05), main, [0, -0.11, 0]);
      part(hand, box(0.15, 0.1, 0.16, 0.045), dark, [0, 0, 0]);
      for (const x of [-0.045, 0.045]) part(hand, new T.ConeGeometry(0.034, 0.13, 12), tooth, [x, -0.09, 0.03], [Math.PI - 0.25, 0, 0]);
      for (const [name, size, w] of [["Back", 0.46, 0.34], ["Front", 0.4, 0.28]]) {
        const hub = n[k + name], spin = wheel(size, w, P);
        spin.userData.moves = true;
        hub.add(spin);
        wheels.push({ spin, hub, size, front: name === "Front" });
        if (name === "Front") { // A mudguard; later a shoulder.
          part(hub, new T.LatheGeometry([[size + 0.05, -0.17], [size + 0.1, -0.17], [size + 0.1, 0.17], [size + 0.05, 0.17], [size + 0.05, -0.17]].map((p) => new T.Vector2(...p)), 22, 0.35, Math.PI - 0.5).rotateZ(Q), main);
          const strut = part(hub, bar(0.05, 0.6, 0.02, 14), dark, [-s * 0.32, 0, 0], [0, 0, Q]);
          strut.userData.moves = true;
          wheels.at(-1).strut = strut;
        }
      }
    }
    fuse(n.all);
    // ---------- life ----------
    let jaw = 0, sway = 0;
    const gape = (me) => { const t = me.trick, f = t?.t; return !t ? (me.joy ? 0.22 : 0.03 + 0.03 * Math.sin(me.clock * 2.1)) : { roar: f > 0.35 && f < 1.75 ? 0.62 + 0.05 * Math.sin(f * 34) : 0.05, bite: f < 0.52 ? 0.66 * soft(0.05, 0.3, f) : f < 0.62 ? 0 : 0.1, honk: 0.3 * Math.abs(Math.sin(f * 9)), stomp: 0.25, dance: 0.12 + 0.12 * Math.sin(f * 14) }[t.name] ?? 0.14; };
    return robot(r, {
      name: "Chomp", main, tall: [1.45, 2.95], tricks: WHEELS, wheels: true, mid: 0.7, legs: [0.55, 0.6], rest: REST, poses: POSES, proud: "roar",
      stands: {
        flip: null, hero: null, lift: null,
        roar: [2.3, (f, t) => [f < 0.14 ? "crouch" : f < 0.8 ? "hero" : "stand", { head: [0, Math.sin(t * 9) * 0.12, Math.sin(t * 31) * 0.02] }]],
        punch: null,
        bite: [1.25, (f) => [f < 0.36 ? "back" : f < 0.68 ? "bite" : "stand"]],
        stomp: [2.4, (f, t) => { const a = Math.sin(t * 7.8), l = Math.max(0, a), q = Math.max(0, -a); return ["stand", { all: [0, 0, 0, 0, a * 0.09], ll: [-0.6 * l, 0, 0.7 * l], rl: [-0.6 * q, 0, 0.7 * q], body: [0, 0, a * 0.06] }]; }],
        tail: [1.9, (f) => { const u = Math.sin(f * Math.PI * 2) * (1 - f * 0.25); return ["stand", { all: [0, 0, 0, u * 1.25, 0], body: [0.12, u * 0.2, 0], head: [0, -u * 0.5, 0] }]; }],
      },
      before(me, { dt, m, bounce, car, bot, k }) {
        for (const [q] of sides) r.add(q + "Front", 0, -bounce * car, 0);
        jaw = mix(jaw, gape(me), 1 - Math.exp(-(me.trick?.name === "bite" ? 40 : 14) * dt));
        r.add("jaw", 0, 0, 0, jaw);
        // His tail swings, against his steps when he walks.
        const goal = me.trick?.name === "tail" ? Math.cos(me.trick.t * 3.4) * 0.75 : me.trick?.name === "dance" ? Math.sin(me.clock * 7) * 0.4 : m === 1 && Math.abs(me.speed) > 0.3 ? Math.sin(me.walk || 0) * 0.3 - me.steer * 0.5 : Math.sin(me.clock * 1.6) * 0.17;
        sway = mix(sway, goal, 1 - Math.exp(-8 * dt));
        for (const [i, t] of ["tail1", "tail2", "tail3", "tip"].entries()) r.add(t, 0, 0, 0, Math.sin(me.clock * 1.3 - i * 0.6) * 0.03 * bot * k, sway * bot * (0.55 + i * 0.12));
      },
      after(me, { dt, m, car, trick }) {
        me.roll += me.speed * dt / 0.44 + (trick?.turn ? dt * 6 : 0);
        for (const w of wheels) { w.spin.rotation.set(me.roll, 0, 0); if (w.front) { w.hub.rotation.y += me.steer * 0.5 * car; w.strut.scale.setScalar(Math.max(0.001, 1 - soft(0.1, 0.3, m))); w.strut.visible = m < 0.3; } }
        look.step(dt, 1, [me.look[0] + me.steer * 0.8 * car, me.look[1]]);
        lamp.emissiveIntensity = 0.55 + (me.joy || me.trick?.name === "honk" ? 0.6 + 0.6 * Math.sin(me.clock * 16) : 0);
      },
    });
  }
  S.toys = { ...S.toys, rex };
  if (typeof module === "object") module.exports = S;
})(typeof window === "object" ? window : globalThis);
