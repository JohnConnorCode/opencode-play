/* Fizz: a dragon that hatches from an egg, flies, and breathes fire. Used like Max (toy-max.js): shape 0 is flying, shape 1 is standing. */
(function (root) {
  "use strict";
  const S = root.LessonScene || require("./toy-kit.js"), { T, mix, clamp, soft, clay, melt, ball, limb, col } = S, { sheet, paint, light, part, fuse, rig, springs, both, shift } = S.kit;
  const JOINTS = {
    all: { car: [0, 0, 0] },
    body: { in: "all", car: [0, 1.5, -0.1, 1.12], bot: [0, 0.99, 0, 0.1] },
    neck: { in: "body", car: [0, 0.6, 0.08, -0.5], bot: [0, 0.6, 0.08, 0.12] },
    head: { in: "neck", car: [0, 0.42, 0.07, -0.55], bot: [0, 0.42, 0.07, -0.2] },
    jaw: { in: "head", car: [0, -0.1, 0.02], bot: [0, -0.1, 0.02] },
    tail1: { in: "body", car: [0, -0.3, -0.3, -1.05], bot: [0, -0.3, -0.3, -0.42] },
    tail2: { in: "tail1", car: [0, 0, -0.56, 0.08], bot: [0, 0, -0.56, 0.24] },
    tail3: { in: "tail2", car: [0, 0, -0.5, 0.1], bot: [0, 0, -0.5, 0.5] },
    ...both("Wing", { in: "body", car: [0.22, 0.5, -0.36, 0, 0.1, 0.05], bot: [0.22, 0.5, -0.36, 0, 0.55, 0.55] }),
    ...both("Tip", { in: "*Wing", car: [0.78, 0.4, 0, 0, 0, 0], bot: [0.78, 0.4, 0, 0, 0.35, 0.1] }),
    ...both("Leg", { in: "body", car: [0.32, -0.34, 0.02, 0.5], bot: [0.33, -0.36, 0.04, -0.1] }),
    ...both("Arm", { in: "body", car: [0.4, 0.34, 0.16, 0.5], bot: [0.4, 0.34, 0.18, -0.35, 0, 0.2] }),
  };
  const STAND = { all: [0, 0, 0, 0], body: [0, 0, 0], neck: [0, 0], head: [0, 0, 0], jaw: [0], wings: [0, 0, 0], arms: [0, 0], tail: [0, 0], legs: [0] };
  const POSES = {
    stand: {},
    roar: { body: [-0.22, 0, 0], neck: [-0.15, 0], head: [-0.1, 0, 0], jaw: [0.6], wings: [-0.25, 0.42, -0.3], arms: [-0.5, 0.5], tail: [0.2, 0] },
    breathe: { body: [0.12, 0, 0], neck: [0.3, 0], head: [-0.28, 0, 0], jaw: [0.55], wings: [0.1, 0.2, 0], arms: [0.3, 0.2], tail: [0.1, 0] },
    gulp: { body: [-0.2, 0, 0], neck: [-0.45, 0], head: [0.25, 0, 0], jaw: [0.1], wings: [0.2, 0.3, 0], arms: [-0.2, 0.1] },
    curl: { all: [-0.28, 0, 0, 0], body: [0.5, 0, 0], neck: [0.7, 0], head: [0.4, 0, 0], wings: [0.9, -0.3, 0.6], arms: [-0.4, -0.2], tail: [0.3, 0.9], legs: [-0.9] },
    up: { body: [-0.15, 0, 0], neck: [-0.2, 0], head: [-0.05, 0, 0], jaw: [0.3], wings: [-0.3, 0.5, -0.4], arms: [-1.6, 0.4], tail: [0.1, 0] },
  };
  const flat = (p) => { const q = { ...STAND, ...p }; return Object.keys(STAND).flatMap((k) => q[k]); };

  function dragon(COLOR = "#d23a30") {
    const RED = col(COLOR), DEEP = RED.clone().multiplyScalar(0.55), GOLD = col("#ffce5a"), hide = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0 }), horn = paint("#fff0cf", 0.4), spike = paint("#ff9d2b", 0.42), skin = paint("#ff8a35", 0.55), bone = paint(COLOR, 0.42), dark = paint("#4a1512", 0.6), tongue = paint("#ff7d86", 0.45), white = paint("#ffffff", 0.18), black = paint("#1d1512", 0.12), lid = paint(COLOR, 0.45);
    skin.side = T.DoubleSide;
    const r = rig(JOINTS), n = r.node, sides = [["l", 1], ["r", -1]], blend = (a, b, t) => a.clone().lerp(b, clamp(t, 0, 1));
    const spots = [[0.3, 0.3, -0.3, 0.1], [-0.33, 0.14, -0.28, 0.12], [0.26, -0.1, -0.42, 0.1], [-0.2, -0.28, -0.42, 0.1], [0.42, 0.02, -0.12, 0.08], [-0.4, 0.4, -0.1, 0.07]];
    const spotted = (p) => Math.max(0, ...spots.map(([x, y, z, q]) => soft(q + 0.025, q - 0.025, Math.hypot(p[0] - x, p[1] - y, p[2] - z))));
    const form = (to, f, size, cell, tint = () => RED) => part(to, clay(f, size, cell, tint), hide);
    // Belly with golden plates, one below the other.
    form(n.body, melt(0.2, ball(0, -0.06, 0.02, 0.5, 0.52, 0.47), ball(0, 0.4, 0.04, 0.37, 0.36, 0.33), ball(0, -0.3, -0.12, 0.42, 0.32, 0.4)), [-0.62, -0.72, -0.64, 0.62, 0.86, 0.62], 0.042, (p) => {
      const front = soft(0.12, 0.2, p[2] - 0.55 * Math.abs(p[0]) - 0.03 * p[1]), line = Math.abs((((p[1] + 1) / 0.17) % 1) - 0.5) > 0.42 ? 0.72 : 1;
      return blend(blend(RED, DEEP, spotted(p) * 0.8), GOLD.clone().multiplyScalar(line), front);
    });
    form(n.neck, melt(0.12, limb([0, -0.06, 0], [0, 0.42, 0.07], 0.25, 0.2)), [-0.34, -0.36, -0.32, 0.34, 0.68, 0.36], 0.04, (p) => blend(RED, GOLD.clone().multiplyScalar(Math.abs((((p[1] + 1) / 0.13) % 1) - 0.5) > 0.4 ? 0.72 : 1), soft(0.05, 0.12, p[2] - 0.55 * Math.abs(p[0]) - 0.13 * p[1])));
    // Head: round behind, a broad snout with two nostrils, cheeks.
    form(n.head, melt(0.13, ball(0, 0.12, 0, 0.42, 0.37, 0.39), ball(0, 0.0, 0.36, 0.3, 0.2, 0.3), ball(0.2, 0.28, 0.12, 0.15, 0.12, 0.17), ball(-0.2, 0.28, 0.12, 0.15, 0.12, 0.17), ball(0.12, 0.13, 0.56, 0.095), ball(-0.12, 0.13, 0.56, 0.095), ball(0.28, -0.02, 0.1, 0.18), ball(-0.28, -0.02, 0.1, 0.18)), [-0.56, -0.34, -0.5, 0.56, 0.62, 0.82], 0.036, (p) => blend(RED, GOLD, soft(0.04, -0.06, p[1] - 0.1 * p[2] + 0.25 * Math.max(0, 0.1 - p[2]))));
    part(n.head, new T.SphereGeometry(0.2, 24, 16), dark, [0, -0.09, 0.3], [0, 0, 0], [1.1, 0.42, 1.55]); // Inside his mouth.
    for (const [, s] of sides) {
      part(n.head, new T.SphereGeometry(0.03, 12, 8), dark, [s * 0.115, 0.165, 0.645], [0, 0, 0], [1, 0.8, 0.5]);
      part(n.head, new T.ConeGeometry(0.036, 0.1, 12), white, [s * 0.17, -0.14, 0.54], [Math.PI, 0, 0]);
      // Horns bend back; behind the cheeks a fan of three points.
      const curve = new T.CatmullRomCurve3([[0, 0, 0], [0.05 * s, 0.2, -0.1], [0.07 * s, 0.34, -0.28], [0.03 * s, 0.42, -0.5]].map((p) => new T.Vector3(...p))), g = new T.TubeGeometry(curve, 22, 0.1, 14), P = g.attributes.position, c = new T.Vector3();
      for (let i = 0; i < P.count; i++) { const t = Math.floor(i / 15) / 22, k = 1 - 0.93 * t; curve.getPointAt(t, c); P.setXYZ(i, c.x + (P.getX(i) - c.x) * k, c.y + (P.getY(i) - c.y) * k, c.z + (P.getZ(i) - c.z) * k); }
      part(n.head, g, horn, [s * 0.2, 0.38, -0.08]);
      for (const [a, long] of [[0.75, 0.26], [0.25, 0.34], [-0.25, 0.27]]) { const f = part(n.head, new T.ConeGeometry(0.07, long, 4), spike, [s * (0.4 + Math.cos(a) * 0.1), 0.02 + Math.sin(a) * 0.14, -0.12], [0, 0, s * (a - Math.PI / 2)], [1, 1, 0.45]); f.rotation.y = s * 0.5; }
    }
    // Eyes: large and friendly, with a lid of his own colour.
    const eyes = sides.map(([, s]) => {
      const e = new T.Group(), pupil = new T.Group();
      e.position.set(s * 0.225, 0.2, 0.27);
      e.rotation.y = s * 0.3;
      n.head.add(e);
      const ball = new T.Group();
      e.add(ball);
      part(ball, new T.SphereGeometry(0.135, 26, 18), white, [0, 0, 0], [0, 0, 0], [0.95, 1.12, 0.62]);
      ball.add(pupil);
      part(pupil, new T.SphereGeometry(0.076, 20, 14), black, [0, 0, 0], [0, 0, 0], [1, 1.2, 0.5]);
      part(pupil, new T.SphereGeometry(0.026, 10, 8), light("#ffffff"), [0.028, 0.04, 0.032]).castShadow = false;
      const shut = part(e, new T.TorusGeometry(0.1, 0.02, 8, 20, Math.PI), black, [0, 0.0, 0.085], [0, 0, Math.PI]);
      shut.userData.moves = true;
      part(e, new T.SphereGeometry(0.15, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.27), lid, [0, 0.02, 0], [0.05, 0, s * 0.2], [1.02, 1.14, 0.72]);
      return { ball, pupil, shut, s };
    });
    form(n.jaw, melt(0.1, ball(0, -0.06, 0.32, 0.25, 0.1, 0.28), ball(0, -0.05, 0.06, 0.26, 0.12, 0.2)), [-0.36, -0.24, -0.24, 0.36, 0.12, 0.7], 0.034, () => GOLD);
    part(n.jaw, new T.SphereGeometry(0.12, 18, 12), tongue, [0, 0.01, 0.36], [0, 0, 0], [0.9, 0.3, 1.5]);
    for (const [, s] of sides) part(n.jaw, new T.ConeGeometry(0.026, 0.07, 10), white, [s * 0.13, 0.045, 0.5]);
    // Tail in three parts, and spikes from head to tip.
    for (const [k, long, a, b] of [["tail1", 0.56, 0.3, 0.215], ["tail2", 0.5, 0.215, 0.14], ["tail3", 0.5, 0.14, 0.05]]) form(n[k], limb([0, 0, 0], [0, 0, -long], a, b), [-a - 0.06, -a - 0.06, -long - b - 0.06, a + 0.06, a + 0.06, a + 0.06], 0.036, (p) => blend(RED, GOLD, soft(-0.4, -0.62, p[1] / mix(a, b, clamp(-p[2] / long, 0, 1)))));
    part(n.tail3, sheet([[0, 0.02], [0.2, -0.16], [0.13, -0.15], [0, -0.42], [-0.13, -0.15], [-0.2, -0.16]].map(([x, y]) => [x, y]), 0.05, 0.02), spike, [0, 0, -0.44], [Math.PI / 2, 0, 0]);
    const thorn = (to, y, z, q, lean) => part(to, new T.ConeGeometry(q, q * 2, 4), spike, [0, y, z], [lean, Math.PI / 4, 0], [0.5, 1, 1.05]);
    [[0.5, -0.38, 0.17, -1.1], [0.2, -0.5, 0.2, -1.35], [-0.12, -0.56, 0.18, -1.6]].forEach((a) => thorn(n.body, ...a));
    [[0.32, -0.2, 0.13, -0.9], [0.06, -0.28, 0.15, -1.0]].forEach((a) => thorn(n.neck, ...a));
    thorn(n.head, 0.52, -0.08, 0.13, -0.35);
    thorn(n.head, 0.4, -0.32, 0.12, -0.9);
    [["tail1", 0.31, -0.14, 0.155], ["tail1", 0.27, -0.4, 0.135], ["tail2", 0.23, -0.12, 0.115], ["tail2", 0.19, -0.36, 0.1], ["tail3", 0.15, -0.12, 0.08]].forEach(([k, y, z, q]) => thorn(n[k], y, z, q, -0.35));
    // Wings: an arm, three long fingers, and skin between them.
    const F = [[1.05, 0.34], [0.95, -0.42], [0.42, -0.92]]; // The finger tips, seen from the wrist.
    for (const [k, s] of sides) {
      const w = n[k + "Wing"], t = n[k + "Tip"], X = (p) => [p[0] * s, p[1], p[2] || 0], tube = (to, a, b, q1, q2) => { const lo = [0, 1, 2].map((i) => Math.min(a[i], b[i]) - q1 - 0.05), hi = [0, 1, 2].map((i) => Math.max(a[i], b[i]) + q1 + 0.05); part(to, clay(limb(a, b, q1, q2), [...lo, ...hi], 0.032, () => RED), hide); };
      tube(w, [0, 0, 0], X([0.78, 0.4, 0]), 0.1, 0.075);
      const web = (pts) => { const q = new T.Shape(); pts.forEach((p, i) => (i ? (p[2] ? q.quadraticCurveTo(p[2] * s, p[3], p[0] * s, p[1]) : q.lineTo(p[0] * s, p[1])) : q.moveTo(p[0] * s, p[1]))); return sheet(q, 0.012, 0.012); };
      part(w, web([[0, 0.02], [0.78, 0.4], [1.2, -0.52], [0.06, -0.62, 0.62, -0.3]]), skin);
      F.forEach(([x, y]) => tube(t, [0, 0, 0], X([x, y, 0]), 0.055, 0.02));
      part(t, web([[0, 0], F[0], [...F[1], 0.7, -0.05], [...F[2], 0.5, -0.45], [0, 0]]), skin);
      part(t, new T.ConeGeometry(0.05, 0.18, 12), horn, [0, 0.12, 0.02], [0.2, 0, s * -0.2]);
      // Legs with big thighs, arms with small claws.
      form(n[k + "Leg"], melt(0.1, ball(s * 0.03, -0.04, 0, 0.24, 0.29, 0.27), limb([0, -0.2, 0], [0, -0.45, 0.02], 0.15, 0.13), ball(0, -0.54, 0.11, 0.18, 0.1, 0.25)), [-0.36, -0.7, -0.36, 0.36, 0.34, 0.46], 0.038);
      for (const x of [-0.1, 0, 0.1]) part(n[k + "Leg"], new T.ConeGeometry(0.04, 0.12, 12), horn, [x, -0.58, 0.36 - Math.abs(x) * 0.4], [Math.PI / 2, 0, 0]);
      form(n[k + "Arm"], melt(0.05, limb([0, 0.02, 0], [s * 0.05, -0.2, 0.03], 0.1, 0.075), limb([s * 0.05, -0.2, 0.03], [s * 0.02, -0.28, 0.19], 0.075, 0.075)), [-0.2, -0.44, -0.16, 0.2, 0.18, 0.34], 0.032);
      for (const x of [-0.045, 0, 0.045]) part(n[k + "Arm"], new T.ConeGeometry(0.024, 0.08, 10), horn, [s * 0.02 + x, -0.3, 0.27], [Math.PI * 0.6, 0, 0]);
    }
    eyes.forEach((e) => e.shut.userData.moves = true);
    fuse(n.all);
    // ---------- fire ----------
    const fire = new T.Group(), puffs = Array.from({ length: 30 }, (_, i) => { const m = new T.Mesh(new T.IcosahedronGeometry(1, 2), new T.MeshBasicMaterial({ color: "#ffb52e", transparent: true, opacity: 1, toneMapped: false })); m.visible = false; m.userData.at = i / 30; m.userData.big = 0.65 + ((i * 7) % 10) / 14; fire.add(m); return m; }), heat = ["#fff3b0", "#ffd23e", "#ff9a1f", "#f0521c", "#8c3b2e"].map((c) => col(c));
    fire.position.set(0, -0.06, 0.62);
    n.head.add(fire);
    let burn = 0, burned = 0;
    // ---------- the egg ----------
    const egg = new T.Group(), shell = paint("#ffe9c4", 0.5), fleck = paint("#ff9d2b", 0.55), shards = [];
    r.group.add(egg);
    for (let i = 0; i < 6; i++) {
      const lid = new T.Group(), low = i < 3, a = i % 3, m = part(lid, new T.SphereGeometry(1.02, 20, 14, (a * Math.PI * 2) / 3, (Math.PI * 2) / 3, low ? Math.PI * 0.46 : 0, low ? Math.PI * 0.54 : Math.PI * 0.46), shell);
      m.material.side = T.DoubleSide;
      for (let q = 0; q < 3; q++) { const u = ((a + 0.2 + q * 0.3) * Math.PI * 2) / 3, v = (low ? 0.58 + 0.12 * ((q + a) % 3) : 0.16 + 0.1 * ((q * 2 + a) % 3)) * Math.PI, d = 0.93; part(lid, new T.SphereGeometry(0.13 + 0.05 * ((q + i) % 2), 16, 12), fleck, [-Math.cos(u) * Math.sin(v) * d, Math.cos(v) * d, Math.sin(u) * Math.sin(v) * d], [0, 0, 0], [1, 1, 1]); }
      lid.scale.set(1, 1.28, 1);
      const hold = new T.Group();
      hold.add(lid);
      egg.add(hold);
      shards.push({ hold, out: ((a + 0.5) * Math.PI * 2) / 3, low });
    }
    const hold = springs(flat({}), 95, 14), me = { group: r.group, node: n, name: "Fizz", want: 0, m: 0, clock: 0, roll: 0, speed: 0, steer: 0, air: 0, pose: "stand", look: [0, 0], joy: 0, trick: null, hatch: 1, tall: [2.4, 2.9], main: bone, held: false, noise: "fire", go: "whoosh", proud: "roar", when: {} };
    const LONG = 1.1;
    let blink = 2, puff = 0;
    me.change = (to = me.want ? 0 : 1, seconds = 0) => { if (to === me.want) return false; me.want = to; me.fast = seconds; me.trick = null; me.pose = "stand"; return true; };
    me.snap = (to) => { me.want = me.m = to; hold.snap(flat(POSES[me.pose])); me.trick = null; burn = 0; me.step(0); };
    me.do = (name) => { me.trick = { name, t: 0 }; if (name === "egg") me.hatch = 0; };
    me.thump = () => {};
    const FLY = {
      jump: [1.1, (f) => ({ y: Math.sin(Math.PI * f) * 1.2, nose: -Math.cos(Math.PI * f) * 0.5 * Math.sin(Math.PI * f) })],
      roll: [1.2, (f) => ({ tilt: soft(0, 1, f) * Math.PI * 2, y: Math.sin(Math.PI * f) * 0.4 })],
      loop: [1.7, (f) => { const u = soft(0.04, 0.96, f) * Math.PI * 2; return { nose: -u, y: (1 - Math.cos(u)) * 0.95, z: Math.sin(u) * 0.95 }; }],
      fire: [1.7, (f) => ({ burn: f > 0.15 && f < 0.85 })],
    };
    const STANDS = {
      fire: [2.4, (f) => [f < 0.26 ? "gulp" : f < 0.86 ? "breathe" : "stand", null, 0, f > 0.27 && f < 0.82]],
      roar: [1.8, () => ["roar"]],
      dance: [3.2, (f, t) => { const b = Math.sin(t * 7), c = Math.abs(b); return ["stand", { all: [c * 0.12, b * 0.35, b * 0.1, 0], body: [0, 0, -b * 0.12], neck: [0, b * 0.2], head: [c * 0.2, 0, b * 0.2], wings: [-0.1, 0.3 + c * 0.4, 0], arms: [-0.6 - b * 0.5, 0.3], tail: [0.1, b * 0.5] }]; }],
      jump: [1.3, (f) => [f < 0.2 ? "gulp" : f < 0.75 ? "up" : "stand", f > 0.2 && f < 0.8 ? { wings: [0, Math.sin(f * 45) * 0.5, 0] } : null, f > 0.2 && f < 0.8 ? Math.sin((Math.PI * (f - 0.2)) / 0.6) * 1.2 : 0]],
      spin: [1.4, (f) => ["up", { all: [0, soft(0, 1, f) * 0, 0, 0] }, Math.sin(Math.PI * f) * 0.5, false, soft(0, 1, f) * Math.PI * 2]],
      egg: [4.2, (f, t) => { me.hatch = t < 2.6 ? 0 : clamp((t - 2.6) / 0.9, 0, 1); return [t < 2.75 ? "curl" : t < 3.7 ? "up" : "stand", null, t > 2.7 && t < 3.3 ? Math.sin((Math.PI * (t - 2.7)) / 0.6) * 0.5 : 0]; }],
    };
    me.tricks = { car: Object.keys(FLY), bot: Object.keys(STANDS) };
    me.step = (dt, calm) => {
      me.clock += dt;
      me.joy = Math.max(0, me.joy - dt);
      const was = me.m, k = calm ? 0.4 : 1;
      shift(me, dt, LONG);
      const m = me.m, bot = soft(0, 1, m), car = 1 - bot;
      if (was !== me.want && m === me.want) { me.onland?.(m); if (m) me.do("roar"); }
      let fly = null, more = null, up = 0, hot = false, turn = 0;
      if (me.trick) {
        const set = m === 1 ? STANDS : m === 0 ? FLY : null, [long, f] = set?.[me.trick.name] || [0];
        me.trick.t += dt;
        if (!long || me.trick.t >= long) { me.trick = null; me.hatch = 1; }
        else if (m === 1) [me.pose, more, up = 0, hot = false, turn = 0] = f(me.trick.t / long, me.trick.t);
        else { fly = f(me.trick.t / long); hot = !!fly.burn; }
      }
      if (!me.trick && !me.held) me.pose = "stand";
      const goal = flat(POSES[me.pose] || {}), plus = more && flat({ ...Object.fromEntries(Object.keys(STAND).map((q) => [q, STAND[q].map(() => 0)])), ...more });
      if (plus) goal.forEach((_, i) => (goal[i] += plus[i]));
      const h = [...hold.to(goal, dt)], H = (i) => h[i] * bot, beat = me.clock * (7 + Math.min(4, Math.abs(me.speed) * 0.2)), flap = Math.sin(beat), breath = Math.sin(me.clock * 2) * k, bob = car * -Math.cos(beat - 0.5) * 0.1 * k;
      // On foot he waddles.
      const stride = m === 1 && !me.trick ? soft(0.2, 3, Math.abs(me.speed)) : 0;
      if (stride) me.walk = (me.walk || 0) + me.speed * dt * 1.9;
      const step = Math.sin(me.walk || 0) * stride;
      if (stride) [[0, Math.abs(Math.cos(me.walk)) * 0.09], [2, step * 0.1], [4, 0.1], [14, 0.25]].forEach(([i, x]) => (h[i] += x * stride));
      r.add("all", 0, H(0) + bob + up + me.air + (fly?.y || 0), fly?.z || 0, (fly?.nose || 0), H(1) + me.steer * car * 0.4 + turn, H(2) + (fly?.tilt || 0) - me.steer * car * 0.45);
      if (fly?.nose || fly?.tilt) { const c = 1.6; r.add("all", (fly.tilt ? Math.sin(fly.tilt) * c : 0), c - Math.cos(fly.nose || fly.tilt) * c, fly.nose ? -Math.sin(fly.nose) * c : 0); }
      r.add("body", 0, breath * 0.012 * bot, 0, H(4) + breath * 0.02 * bot, H(5), H(6));
      r.add("neck", 0, 0, 0, H(7) + breath * 0.03 - car * flap * 0.04, H(8) + me.look[0] * 0.3);
      r.add("head", 0, 0, 0, H(9) + (me.joy ? Math.sin(me.clock * 10) * 0.08 * k : 0), H(10) + me.look[0] * 0.4, H(11));
      r.add("jaw", 0, 0, 0, H(12) + (hot && car ? 0.5 * car : 0) + (me.joy ? 0.16 : 0));
      const wave = (car * (0.18 + flap * 0.62) + bot * (Math.sin(me.clock * 1.6) * 0.05)) * k, late = (car * Math.sin(beat - 0.9) * 0.5) * k;
      for (const [q, s] of sides) {
        r.add(q + "Wing", 0, 0, 0, H(13) * 0.4, s * (wave + H(13)), s * H(14));
        r.add(q + "Tip", 0, 0, 0, 0, s * (late - H(14) * 0.4 + H(15) * 0.4), 0);
        r.add(q + "Arm", 0, 0, 0, H(16), 0, s * H(17));
        r.add(q + "Leg", 0, 0, 0, -H(4) + H(20) + car * Math.sin(beat * 0.5 + s) * 0.08 - s * step * 0.75);
      }
      const sway = Math.sin(me.clock * 1.8) * 0.16 * k;
      r.add("tail1", 0, 0, 0, H(18) - H(4) * 0.6, sway + H(19));
      r.add("tail2", 0, 0, 0, car * -flap * 0.08, Math.sin(me.clock * 1.8 - 0.8) * 0.2 * k + H(19));
      r.add("tail3", 0, 0, 0, car * -flap * 0.1, Math.sin(me.clock * 1.8 - 1.6) * 0.26 * k + H(19));
      r.set(m);
      blink -= dt;
      if (blink < -0.13) blink = 2.2 + Math.random() * 3;
      const open = blink > 0 && !(me.pose === "curl");
      for (const e of eyes) { e.ball.visible = open; e.shut.visible = !open; e.pupil.position.set(me.look[0] * 0.05 - e.s * 0.012, me.look[1] * 0.04 - 0.005, 0.066); }
      // Fire: balls that leave his mouth small and bright, and end large and dark.
      burn = clamp(burn + (hot ? dt / 0.15 : -dt / 0.2), 0, 1);
      if (hot && burned === 0) { burned = 1; me.onfire?.(); }
      if (!hot && !burn) burned = 0;
      puff += dt * 1.5;
      fire.visible = burn > 0;
      if (burn) puffs.forEach((p, i) => {
        const f = (puff + p.userData.at) % 1, c = Math.min(3.99, f * 4);
        if (f < 0.1) p.userData.on = burn > 0.4;
        p.visible = !!p.userData.on;
        p.position.set(Math.sin(i * 2.4 + puff * 5) * 0.42 * f, Math.cos(i * 1.7 + puff * 4) * 0.36 * f + f * f * 0.4, f * 2.6);
        p.scale.setScalar(0.05 + 0.3 * p.userData.big * Math.sin(Math.PI * Math.min(1, f * 0.85 + 0.12)));
        p.material.color.copy(heat[Math.floor(c)]).lerp(heat[Math.floor(c) + 1], c % 1);
        p.material.opacity = 1 - soft(0.7, 1, f);
      });
      // The egg rocks, cracks, and its six pieces fall away.
      const h1 = me.hatch;
      egg.visible = h1 < 0.98;
      if (egg.visible) {
        const near = me.trick ? me.trick.t : 0, shake = h1 ? 0 : Math.sin(near * 20) * 0.1 * Math.max(0, Math.sin(near * 2.6)) * k;
        egg.position.y = 1.28;
        egg.rotation.z = shake;
        n.all.scale.setScalar(mix(0.62, 1, soft(0, 0.7, h1)));
        shards.forEach(({ hold, out, low }, i) => { const f = h1; hold.position.set(-Math.cos(out) * f * 1.9, (low ? 0.2 : 1.6) * Math.sin(Math.PI * Math.min(1, f * 1.15)) - f * f * 1.2, Math.sin(out) * f * 1.9); hold.rotation.set(f * (i % 2 ? 1.6 : -1.3), 0, f * (low ? 1.2 : -2)); hold.scale.setScalar(Math.max(0.001, 1 - soft(0.55, 0.98, f))); });
        n.all.visible = h1 > 0.001;
      } else n.all.visible = true;
    };
    me.step(0);
    return me;
  }
  S.toys = { ...S.toys, dragon };
  if (typeof module === "object") module.exports = S;
})(typeof window === "object" ? window : globalThis);
