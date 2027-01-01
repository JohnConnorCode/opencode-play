/* Zip: a jet that stands up and is a robot. Used like Max (toy-max.js). Lying down he flies: his legs are the engines, his arms hang under the wings,
   and the nose with the cockpit folds down over his chest. */
(function (root) {
  "use strict";
  const S = root.LessonScene || require("./toy-kit.js"), { T, mix, clamp, soft } = S, { box, bend, bar, sheet, turned, paint, light, part, fuse, eyes, rig, both, robot } = S.kit, Q = Math.PI / 2;
  // As a jet his body lies: its y points forward, its z down.
  const JOINTS = {
    all: { car: [0, 0, 0] },
    body: { in: "all", car: [0, 1.36, 0.3, Q], bot: [0, 1.98, 0], when: [0.04, 0.46] },
    nose: { in: "body", car: [0, 0.38, 0], bot: [0, 0.36, 0.36, Math.PI], when: [0.36, 0.68], via: [0, 0.25, 0.3] },
    head: { in: "body", car: [0, 0.06, 0, 0, 0, 0, 0.55], bot: [0, 0.8, 0.02], when: [0.68, 0.9] },
    hips: { in: "body", car: [0, -0.34, 0], bot: [0, -0.62, 0], when: [0.16, 0.46] },
    ...both("Leg", { in: "hips", car: [0.25, 0, 0], bot: [0.3, -0.06, 0, 0, 0, 0.05], when: [0.16, 0.46] }),
    ...both("Shin", { in: "*Leg", car: [0, -0.08, 0], bot: [0, -0.38, 0, 0, 0, -0.05], when: [0.2, 0.5] }),
    ...both("Foot", { in: "*Shin", car: [0, -0.8, 0], bot: [0, -0.74, 0.02], when: [0.36, 0.56] }),
    ...both("Toe", { in: "*Foot", car: [0, 0.06, 0.2, -Q * 0.98], bot: [0, -0.05, 0.14], when: [0.4, 0.6] }),
    ...both("Wing", { in: "body", car: [0.4, -0.06, -0.24], bot: [0.26, 0.3, -0.42, 0.12, -0.35, 0.72], when: [0.1, 0.5] }),
    ...both("Arm", { in: "body", car: [0.62, 0.12, 0.1], bot: [0.7, 0.22, 0.02, 0, 0, 0.12], when: [0.4, 0.66], via: [0.26, 0, 0] }),
    ...both("Fore", { in: "*Arm", car: [0, -0.4, 0], bot: [0, -0.44, 0, -0.22], when: [0.5, 0.74] }),
    ...both("Hand", { in: "*Fore", car: [0, -0.24, 0, 0, 0, 0, 0.62], bot: [0, -0.5, 0], when: [0.62, 0.8] }),
  };
  // Lays a sheet so that its x and y point where they are told to.
  const lay = (g, X, Y) => { const x = new T.Vector3(...X), y = new T.Vector3(...Y); g.applyMatrix4(new T.Matrix4().makeBasis(x, y, x.clone().cross(y))); return g; };

  function jet(COLOR = "#12a4b4") {
    const main = paint(COLOR, 0.26, 0.12), snow = paint("#f4f6f8", 0.3, 0.05), deep = paint("#1d3f63", 0.36, 0.1), steel = paint("#c3ccd2", 0.24, 0.55), dark = paint("#2b333c", 0.5, 0.2), hot = paint("#ff7a1f", 0.32, 0.05), sun = paint("#ffcb2e", 0.34, 0.05), glass = paint("#16324a", 0.08, 0.1), white = light("#ffffff"), glow = light("#8df0ff"), core = light("#fff3b0"), flame = light("#ff9a1f"), ember = paint("#ff6a2c", 0.3, 0, 0.7);
    flame.transparent = true; flame.opacity = 0.75;
    const r = rig(JOINTS), n = r.node, sides = [["l", 1], ["r", -1]], y = (v) => clamp(v, 0, 1);
    // ---------- body: the middle of the jet, his chest ----------
    part(n.body, bend(box(0.98, 0.9, 0.6, 0.13, 4), (a, b, c) => [a * (1 - 0.14 * y(-b / 0.45)), b, c * (1 - 0.1 * y(-b / 0.45))]), main);
    part(n.body, box(0.7, 0.26, 0.46, 0.08), dark, [0, -0.46, 0]);
    part(n.body, bend(box(0.36, 0.98, 0.16, 0.07, 3), (a, b, c) => [a * (1 - 0.35 * y(b / 0.49)), b, c]), snow, [0, -0.02, -0.33]); // His back, the top of the jet.
    part(n.body, box(0.12, 0.6, 0.03, 0.012, 2), hot, [0, -0.08, -0.415]);
    for (const [, s] of sides) {
      // Air goes in here, over his shoulders.
      part(n.body, bend(box(0.32, 0.4, 0.42, 0.09, 3), (a, b, c) => [a, b, c * (1 - 0.18 * y(-b / 0.2))]), snow, [s * 0.34, 0.34, -0.04]);
      part(n.body, box(0.24, 0.04, 0.32, 0.06, 3), dark, [s * 0.34, 0.545, -0.04]);
      part(n.body, box(0.3, 0.05, 0.05, 0.02, 2), hot, [s * 0.34, 0.5, 0.17]);
      part(n.body, box(0.18, 0.34, 0.04, 0.016, 2), deep, [s * 0.32, -0.12, 0.3]);
      for (let i = 0; i < 3; i++) part(n.body, box(0.14, 0.03, 0.05, 0.01, 1), steel, [s * 0.32, -0.02 - i * 0.09, 0.31]);
    }
    // ---------- nose and cockpit ----------
    const cone = new T.LatheGeometry([[0.0, 0], [0.29, 0], [0.31, 0.05], [0.3, 0.24], [0.25, 0.5], [0.185, 0.72]].map((p) => new T.Vector2(...p)), 36), tip = new T.LatheGeometry([[0.187, 0.7], [0.12, 0.88], [0.05, 0.99], [0, 1.02]].map((p) => new T.Vector2(...p)), 32);
    part(n.nose, cone, main, [0, 0, 0], [0, 0, 0], [1.12, 1, 0.94]);
    part(n.nose, tip, hot, [0, 0, 0], [0, 0, 0], [1.12, 1, 0.94]);
    part(n.nose, new T.LatheGeometry([[0.313, 0.05], [0.319, 0.07], [0.319, 0.14], [0.313, 0.16]].map((p) => new T.Vector2(...p)), 36), snow, [0, 0, 0], [0, 0, 0], [1.12, 1, 0.94]);
    part(n.nose, new T.SphereGeometry(1, 32, 22), glass, [0, 0.36, -0.2], [0.14, 0, 0], [0.215, 0.36, 0.2]);
    const frame = new T.TorusGeometry(1, 0.075, 8, 30, Math.PI); // The bow of the cockpit.
    part(n.nose, frame, snow, [0, 0.36, -0.2], [-Q + 0.14, 0, 0], [0.217, 0.202, 0.3]);
    const brow = new T.Group();
    brow.position.set(0, 0.6, -0.235);
    brow.rotation.x = -1.98;
    n.nose.add(brow);
    const look = eyes(brow, white, { x: 0.112, y: 0.03, z: 0.05, r: 0.105, gap: 0.012 });
    // ---------- head ----------
    part(n.head, bar(0.13, 0.22), dark, [0, -0.29, 0]);
    part(n.head, bend(box(0.56, 0.52, 0.5, 0.15, 4), (a, b, c) => [a * (1 - 0.16 * y(-b / 0.26)), b, c]), main);
    part(n.head, box(0.46, 0.24, 0.08, 0.05), glass, [0, 0.045, 0.235]);
    part(n.head, bend(box(0.32, 0.17, 0.1, 0.045), (a, b, c) => [a * (1 - 0.25 * y(-b / 0.085)), b, c]), steel, [0, -0.175, 0.22]);
    part(n.head, new T.TorusGeometry(0.08, 0.014, 8, 24, Math.PI * 0.76), dark, [0, -0.115, 0.274], [0, 0, Math.PI * 1.12]);
    part(n.head, lay(sheet([[0.24, 0.0], [0.26, 0.1], [0.05, 0.3], [-0.36, 0.42], [-0.22, 0.1], [-0.2, 0]], 0.05, 0.016), [0, 0, 1], [0, 1, 0]), hot, [0, 0.2, 0.02]); // A comb that points back.
    for (const [, s] of sides) {
      part(n.head, turned([[0, s * 0.05], [0.115, s * 0.05], [0.13, s * 0.03], [0.13, -s * 0.03]][s > 0 ? "reverse" : "slice"](), 28), snow, [s * 0.29, 0.02, 0]);
      part(n.head, lay(sheet([[0.08, -0.05], [0.06, 0.08], [-0.34, 0.3], [-0.12, -0.04]], 0.03, 0.012), [0, 0, 1], [0, 1, 0]), snow, [s * 0.35, 0.06, 0]);
    }
    const face = eyes(n.head, glow, { x: 0.112, y: 0.055, z: 0.274, r: 0.074, ink: "#12303c" });
    // ---------- wings: on his back they stand up ----------
    for (const [k, s] of sides) {
      const w = n[k + "Wing"], X = (l) => l.map(([a, b]) => [a * s, b]);
      part(w, sheet(X([[-0.14, 0.36], [0.16, 0.3], [1.22, -0.42], [1.24, -0.66], [0.42, -0.56], [-0.14, -0.6]]), 0.05, 0.02), snow);
      part(w, sheet(X([[0.2, 0.2], [0.42, 0.05], [0.42, -0.56], [0.2, -0.58]]), 0.056, 0.02), main);
      part(w, sheet(X([[1.08, -0.31], [1.23, -0.41], [1.25, -0.66], [1.08, -0.64]]), 0.058, 0.022), hot);
      part(w, bar(0.05, 0.62, 0.03, 16, 0.035), steel, [s * 1.27, -0.42, 0]);
      part(w, new T.SphereGeometry(0.05, 14, 10), s > 0 ? ember : glow, [s * 1.27, -0.1, 0]);
      part(w, sheet([[0, 0.17], [0.05, 0.05], [0.17, 0.05], [0.075, -0.03], [0.11, -0.15], [0, -0.08], [-0.11, -0.15], [-0.075, -0.03], [-0.17, 0.05], [-0.05, 0.05]], 0.012, 0.004), sun, [s * 0.72, -0.32, -0.05]);
      // ---------- legs: the engines ----------
      part(n[k + "Leg"], new T.SphereGeometry(0.15, 22, 16), steel);
      part(n[k + "Leg"], box(0.22, 0.42, 0.26, 0.08), dark, [0, -0.18, 0]);
      const shin = n[k + "Shin"];
      part(shin, new T.SphereGeometry(0.14, 20, 14), steel, [0, -0.02, 0]);
      part(shin, bend(box(0.44, 0.76, 0.5, 0.13, 4), (a, b, c) => [a * (1 + 0.06 * y(-b / 0.38)), b, c * (1 + 0.05 * y(-b / 0.38))]), main, [0, -0.38, 0]);
      part(shin, box(0.32, 0.26, 0.08, 0.04), snow, [0, -0.12, 0.235]);
      part(shin, box(0.2, 0.12, 0.05, 0.022, 2), hot, [0, -0.12, 0.275]);
      part(shin, box(0.05, 0.56, 0.3, 0.02, 2), snow, [s * 0.225, -0.42, 0]);
      for (let i = 0; i < 3; i++) part(shin, box(0.26, 0.035, 0.03, 0.01, 1), dark, [0, -0.46 - i * 0.09, 0.258]);
      part(shin, lay(sheet([[0.22, 0], [-0.3, 0], [-0.46, 0.5], [-0.24, 0.52]], 0.045, 0.018), [0, 1, 0], [0, 0, -1]), snow, [s * 0.08, -0.4, -0.2], [0, 0, 0]); // Tail fins, on his calves.
      part(shin, lay(sheet([[-0.32, 0.36], [-0.42, 0.36], [-0.46, 0.5], [-0.24, 0.52]], 0.052, 0.02), [0, 1, 0], [0, 0, -1]), hot, [s * 0.08, -0.4, -0.2]);
      const foot = n[k + "Foot"], toe = n[k + "Toe"];
      part(foot, new T.LatheGeometry([[0.13, -0.115], [0.245, -0.12], [0.255, -0.08], [0.215, 0.08], [0, 0.09]].map((p) => new T.Vector2(...p)), 30), dark);
      part(foot, new T.LatheGeometry([[0.25, -0.123], [0.262, -0.1], [0.255, -0.07]].map((p) => new T.Vector2(...p)), 30), steel);
      part(foot, new T.CircleGeometry(0.2, 24), ember, [0, -0.1, 0], [Q, 0, 0]);
      part(toe, bend(box(0.4, 0.17, 0.46, 0.07, 3), (a, b, c) => [a * (1 - 0.12 * y(c / 0.23)), b - 0.05 * y(c / 0.23) * y((b + 0.085) / 0.17), c]), snow, [0, 0.0, 0.19]);
      part(toe, box(0.42, 0.06, 0.48, 0.024, 2), dark, [0, -0.065, 0.19]);
      part(toe, box(0.26, 0.05, 0.14, 0.02, 2), hot, [0, 0.07, 0.3], [0.2, 0, 0]);
      // ---------- arms ----------
      const arm = n[k + "Arm"], fore = n[k + "Fore"], hand = n[k + "Hand"];
      part(arm, new T.SphereGeometry(0.15, 22, 16), dark);
      part(arm, box(0.22, 0.42, 0.24, 0.08), dark, [0, -0.2, 0]);
      part(arm, bend(box(0.33, 0.3, 0.36, 0.1, 4), (a, b, c) => [a * (1 - 0.2 * y(b / 0.15)), b, c * (1 - 0.2 * y(b / 0.15))]), main, [s * 0.02, 0, 0]);
      part(arm, box(0.05, 0.16, 0.2, 0.02, 2), hot, [s * 0.18, -0.02, 0]);
      part(fore, new T.SphereGeometry(0.125, 20, 14), steel);
      part(fore, bend(box(0.3, 0.46, 0.32, 0.09, 4), (a, b, c) => [a * (1 + 0.1 * y(-b / 0.23)), b, c * (1 + 0.1 * y(-b / 0.23))]), snow, [0, -0.24, 0]);
      part(fore, box(0.33, 0.07, 0.35, 0.03, 2), main, [0, -0.43, 0]);
      part(fore, bar(0.055, 0.52, 0.02, 18), steel, [s * 0.2, -0.24, 0]); // Shoots balls of light, in both shapes.
      part(fore, bar(0.07, 0.1, 0.02, 18), hot, [s * 0.2, -0.47, 0]);
      part(hand, box(0.25, 0.23, 0.27, 0.09), dark, [0, -0.06, 0]);
      for (let i = 0; i < 3; i++) part(hand, box(0.072, 0.19, 0.115, 0.034, 2), steel, [-0.08 + i * 0.08, -0.11, 0.125]);
      part(hand, box(0.085, 0.16, 0.1, 0.04, 2), steel, [-s * 0.145, -0.06, 0.05], [0.3, 0, s * 0.35]);
    }
    part(n.hips, box(0.7, 0.24, 0.4, 0.09), dark);
    part(n.hips, box(0.24, 0.24, 0.1, 0.05), hot, [0, 0, 0.19]);
    fuse(n.all);
    // ---------- fire behind the engines, and balls of light from his arms ----------
    const burners = sides.map(([k]) => { const g = new T.Group(); g.position.y = -0.12; n[k + "Foot"].add(g); for (const [m, q, long] of [[flame, 0.2, 1], [core, 0.115, 0.62]]) { const c = new T.Mesh(new T.ConeGeometry(q, long, 18, 1, true), m); c.position.y = -long / 2; c.rotation.x = Math.PI; g.add(c); } return g; });
    const shots = new T.Group(), balls = Array.from({ length: 14 }, (_, i) => { const m = new T.Mesh(new T.SphereGeometry(0.17, 16, 12), i % 2 ? core : glow); m.visible = false; shots.add(m); return m; });
    r.group.add(shots);
    let puff = 0, push = 0.4, shot = false;
    // ---------- life ----------
    const FLY = {
      jump: [1.2, (f) => ({ y: Math.sin(Math.PI * f) * 1.3, nose: -Math.cos(Math.PI * f) * 0.55 * Math.sin(Math.PI * f) })],
      roll: [1.1, (f) => ({ lean: soft(0, 1, f) * Math.PI * 2, y: Math.sin(Math.PI * f) * 0.35 })],
      loop: [1.6, (f) => { const u = soft(0.04, 0.96, f) * Math.PI * 2; return { nose: -u, y: (1 - Math.cos(u)) * 1.0, z: Math.sin(u) * 1.0 }; }],
      fire: [1.7, (f) => ({ nose: 0.05 * Math.sin(f * 30) })],
    };
    const me = robot(r, {
      name: "Zip", noise: "zap", go: "plane", main, tall: [2.3, 2.95], tricks: FLY, mid: 1.36, stands: { fire: [2.4, (f) => [f < 0.9 ? "shoot" : "stand"]] },
      before(me, { dt, m, car, k, trick }) {
        // He hangs in the air, and leans into every turn.
        const lean = (trick?.lean || 0), hover = Math.sin(me.clock * 2.4) * 0.07 * car * k;
        r.add("all", Math.sin(lean) * 1.36, hover + (lean ? 1.36 - Math.cos(lean) * 1.36 : 0), trick?.z || 0, clamp(me.speed * 0.008, -0.12, 0.12) * car, 0, -me.steer * car * 0.55);
        for (const [q, s] of sides) { r.add(q + "Wing", 0, 0, 0, 0, s * Math.sin(me.clock * 2.4) * 0.02 * car); if (m === 1 && me.trick) r.add(q + "Wing", 0, 0, 0, 0, s * Math.sin(me.clock * 9) * 0.06 * k); }
        push = mix(push, car * (0.35 + clamp(Math.abs(me.speed) / 17, 0, 1) * 0.9 + (["jump", "loop", "roll"].includes(me.trick?.name) ? 0.5 : 0)) + (m === 1 && ["jump", "flip"].includes(me.trick?.name) && me.trick.t > 0.3 && me.trick.t < 1.05 ? 1.1 : 0) + (m > 0 && m < 1 ? 0.6 : 0), 1 - Math.exp(-9 * dt));
      },
      after(me, { dt, m }) {
        for (const [i, b] of burners.entries()) { b.visible = push > 0.05; b.scale.set(0.8 + push * 0.25, Math.max(0.05, push * (1 + 0.13 * Math.sin(me.clock * 47 + i * 2))), 0.8 + push * 0.25); }
        const on = me.trick?.name === "fire" && me.trick.t > (m ? 0.6 : 0.25) && me.trick.t < (m ? 1.9 : 1.35);
        if (on && !shot) me.onfire?.();
        shot = on;
        puff += dt * 1.9;
        balls.forEach((b, i) => {
          const f = (puff + i / balls.length) % 1, s = i % 2 ? 1 : -1;
          if (f < 0.09) b.userData.on = on;
          b.visible = !!b.userData.on;
          b.position.set(s * (m ? 0.86 : 0.84), (m ? 2.12 : 1.26) + Math.sin(f * 9 + i) * 0.03, (m ? 1.0 : 0.2) + f * 7.2);
          b.scale.setScalar(soft(0, 0.12, f) * (1 - soft(0.85, 1, f)) + 0.001);
        });
        look.step(dt, 1 - soft(0.05, 0.2, m) * 2, [me.look[0] + me.steer * 0.8, me.look[1]]);
        look.list.forEach((e) => (e.shut.visible &&= m < 0.05));
        face.step(dt, soft(0.8, 0.92, m), [me.look[0], me.look[1]]);
        face.list.forEach((e) => (e.shut.visible &&= m > 0.86));
      },
    });
    return me;
  }
  S.toys = { ...S.toys, jet };
  if (typeof module === "object") module.exports = S;
})(typeof window === "object" ? window : globalThis);
