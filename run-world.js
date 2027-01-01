/* The road of the runs (run.js): places to drive through, walls of soft blocks with an answer on each, a board above them, ramps and cars to jump over.
   Only builds and moves; what is asked comes from learn-run.js. He drives away from us, towards -z; "far" is how far along the road. */
(function (root) {
  "use strict";
  const S = root.LessonScene || require("./toy-kit.js"), { T, col, mix, clamp, soft, clay, melt, ball, limb } = S, { box, bend, bar, paint, part, fuse, sheet } = S.kit;
  // A row: he waits at STAND before the walls; behind them the ramp, the cars, and a bend.
  const LEG = 46, SHORT = 23, START = 26, STAND = 9, LANE = 2.75, HIGH = 2.3, HIGHS = [2.75, 4.4], BACK = -46; // HIGHS: the board, and the one for a phone held upright. BACK: the road also goes on behind the start.
  // bands: the layers of the rock walls, from the ground up, and what lies on top. cliff: how high they are. sun: colour and strength; the shade comes from the sky.
  const PLACES = {
    canyon: { sky: ["#1f6fce", "#ffdfae"], mid: "#7dbbe9", sand: "#e9a45f", far: "#b9552d", hill: 5, road: "#4d5361", kerb: ["#e8452f", "#fff6e2"], things: ["cactus", "rock", "mesa"], fog: "#f8cf9a", bands: ["#93401f", "#cf6433", "#b04a28", "#ec9552", "#a6452a", "#de7a3f", "#f4b26e"], top: "#eeb06c", cliff: 10.5, line: "mesas", giant: "horned", gate: "rock", sun: ["#ffe6bd", 1.7], air: { color: "#ffe9bf", size: 0.1, wind: [1.4, 0.02], n: 80 } },
    valley: { sky: ["#1c79d2", "#e6f7cf"], mid: "#86cbee", sand: "#74bd4c", far: "#3c8a45", hill: 6, road: "#505a66", kerb: ["#2a6fbd", "#fff6e2"], things: ["palm", "fern", "rock"], fog: "#cdeabf", bands: ["#6a4a33", "#85603f", "#72523a", "#977049", "#7d5a3d"], top: "#58a845", cliff: 6.5, line: "volcano", giant: "longneck", gate: "ribs", sun: ["#fff0cc", 1.6], air: { color: "#fff7a8", size: 0.12, wind: [0.5, 0.25], n: 70 } },
    ice: { sky: ["#2d6fd0", "#e9f5ff"], mid: "#93c7f2", sand: "#eef6fd", far: "#9cc6e8", hill: 6, road: "#5b7189", kerb: ["#e8452f", "#ffffff"], things: ["pine", "crystal", "rock"], fog: "#dcedfb", bands: ["#5d9fd6", "#8cc4ec", "#6fb0e2", "#b3dcf6", "#7dbbe8", "#cdeafb"], top: "#ffffff", cliff: 8.5, line: "peaks", giant: "mammoth", gate: "rock", sun: ["#fff4de", 1.45], air: { color: "#ffffff", size: 0.17, wind: [0.7, -1.5], n: 170 } },
    moon: { sky: ["#0a0d2c", "#6a4fb0"], mid: "#2a2566", sand: "#8f87c4", far: "#5a4f9c", hill: 4, road: "#3b3d68", kerb: ["#ffc93c", "#7de3f4"], things: ["crystal", "rock", "crater"], fog: "#5b4a9e", stars: true, bands: ["#3d3578", "#574c9a", "#463d86", "#6b5fb4", "#4d438e"], top: "#8d84c6", cliff: 6, line: "craters", giant: "rocket", gate: "rings", sun: ["#e9e2ff", 1.5], air: { color: "#b9f4ff", size: 0.09, wind: [0.2, 0.3], n: 90 } },
  };
  const TONES = [["#ff8a2a", "#ffab52"], ["#2f86e0", "#58a6f2"], ["#33a852", "#5cc676"], ["#a05ae0", "#bb84f0"]]; // The blocks of the first, second, third wall.
  const NAMES = Object.keys(PLACES), CARS = ["#e8452f", "#ffc93c", "#3b82d0", "#3a9d6a", "#8c5fd0"];
  // The same place looks the same each time.
  const seeded = (n) => () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;
  const metal = { frame: () => paint("#f0a32f", 0.4), dark: () => paint("#26333d", 0.6) };
  // Soft lumps about one unit wide, from 0 to 1, always the same at the same spot.
  const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
  const lumps = (x, y = 0) => { const i = Math.floor(x), j = Math.floor(y), u = soft(0, 1, x - i), v = soft(0, 1, y - j); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };

  const white = () => col("#ffffff"), ink = "#22303a";
  // A round animal of clay: its back in one colour, its belly in another, with spots.
  const hide = (back, belly, low, high, spots = 0.16) => { const a = col(back), b = col(belly); return (p) => { const k = soft(low, high, p[1]), s = 1 - spots * soft(0.55, 0.75, lumps(p[0] * 1.7 + 9, p[1] * 1.7 + p[2] * 1.7)) * k; return b.clone().lerp(a, k).multiplyScalar(s); }; };
  const eyes = (g, m, x, y, z, r) => { for (const s of [1, -1]) { part(g, new T.SphereGeometry(r, 12, 9), m("#ffffff", 0.3), [x, y, z * s]); part(g, new T.SphereGeometry(r * 0.62, 10, 8), m(ink, 0.25), [x + r * 0.35, y, (z + r * 0.62) * s]); } };
  const THINGS = {
    cactus(g, m) { const green = m("#3f9a4d", 0.8); part(g, clay(melt(0.08, limb([0, 0, 0], [0, 2.1, 0], 0.3, 0.26), limb([0, 0.9, 0], [0.62, 1.0, 0], 0.19), limb([0.62, 1.0, 0], [0.64, 1.6, 0], 0.19, 0.17), limb([0, 1.2, 0], [-0.55, 1.3, 0], 0.17), limb([-0.55, 1.3, 0], [-0.57, 1.8, 0], 0.17, 0.15)), [-0.9, -0.2, -0.45, 0.95, 2.5, 0.45], 0.15, white), green); part(g, new T.SphereGeometry(0.16, 8, 6), m("#ff5f7e", 0.6), [0, 2.38, 0]); part(g, new T.SphereGeometry(0.1, 8, 6), m("#ffd34d", 0.6), [0.64, 1.8, 0]); },
    rock(g, m) { part(g, bend(new T.IcosahedronGeometry(0.8, 2), (x, y, z) => { const k = 1 + 0.16 * Math.sin(x * 4 + 1) * Math.sin(y * 5) + 0.12 * Math.sin(z * 6 + 2); return [x * k * 1.2, Math.max(-0.2, y * k * 0.8), z * k]; }), m("rock", 0.95), [0, 0.2, 0]); },
    mesa(g, m) { part(g, bend(new T.CylinderGeometry(1.5, 2.3, 4.6, 16, 10), (x, y, z) => { const k = 1 + 0.07 * Math.sin(y * 7) + 0.12 * Math.sin(Math.atan2(z, x) * 5 + 1); return [x * k, y, z * k]; }), m("rock", 0.95), [0, 2.1, 0]); part(g, bend(new T.CylinderGeometry(1.1, 1.45, 1.4, 14, 4), (x, y, z) => { const k = 1 + 0.1 * Math.sin(Math.atan2(z, x) * 4); return [x * k, y, z * k]; }), m("far", 0.95), [0, 5.0, 0]); },
    tree(g, m) { part(g, bar(0.18, 1.6, 0.03, 12, 0.13), m("#8a5a34", 0.9), [0, 0.8, 0]); part(g, clay(melt(0.18, ball(0, 0, 0, 1.0, 0.9, 1.0), ball(0.6, -0.3, 0.1, 0.62), ball(-0.6, -0.25, 0, 0.66), ball(0.05, 0.6, 0, 0.62)), [-1.6, -1.3, -1.4, 1.6, 1.6, 1.4], 0.2, white), m("#4f9a57", 0.85), [0, 2.2, 0]); },
    bush(g, m) { part(g, clay(melt(0.15, ball(0, 0.25, 0, 0.62, 0.5, 0.55), ball(0.5, 0.15, 0, 0.4), ball(-0.5, 0.15, 0.1, 0.42)), [-1.0, -0.2, -0.75, 1.0, 0.95, 0.75], 0.15, white), m("#6fb45c", 0.85)); for (const [x, y, z] of [[0.3, 0.62, 0.35], [-0.42, 0.42, 0.42], [0.02, 0.5, 0.55]]) part(g, new T.SphereGeometry(0.09, 8, 6), m("#ffce5a", 0.5), [x, y, z]); },
    // A palm: a bent stem of rings, seven leaves that hang.
    palm(g, m) {
      const stem = m("#9a6a3c", 0.9), leaf = m("#3aa84a", 0.7), pale = m("#63c455", 0.7);
      for (let i = 0; i < 7; i++) part(g, new T.CylinderGeometry(0.24 - i * 0.013, 0.19 - i * 0.013, 0.5, 9, 1), stem, [0.02 * i * i, 0.24 + i * 0.46, 0], [0, 0, -0.03 * i]);
      for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2, blade = bend(new T.PlaneGeometry(1.9, 0.62, 7, 2), (x, y, z) => { const t = (x + 0.95) / 1.9, w = Math.sin(Math.PI * clamp(t * 0.92 + 0.08, 0, 1)); return [t * 1.75, 0.42 * Math.sin(t * 2.2) - 0.95 * t * t + 0.1 * Math.abs(y) * -2 * w, y * w]; }), h = new T.Group(); h.position.set(0.74, 3.32, 0); h.rotation.y = a; part(h, blade, i % 2 ? leaf : pale); const under = blade.clone(), I = under.index.array.slice().reverse(); under.setIndex([...I]); const N = under.attributes.normal; for (let q = 0; q < N.count; q++) N.setXYZ(q, -N.getX(q), -N.getY(q), -N.getZ(q)); part(h, under, leaf); g.add(h); }
      for (const [x, z] of [[0.2, 0.1], [-0.12, 0.18], [0, -0.2]]) part(g, new T.SphereGeometry(0.15, 9, 7), m("#7a4a24", 0.7), [0.74 + x, 3.16, z]);
    },
    // A fern: a crown of soft blades.
    fern(g, m) { for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + (i % 2) * 0.2, h = new T.Group(); h.rotation.y = a; part(h, bend(new T.ConeGeometry(0.17, 1.35, 5, 3), (x, y, z) => { const t = (y + 0.675) / 1.35; return [x * 0.55 + t * t * 0.85, t * 1.05 - t * t * 0.42, z * 1.35]; }), m(i % 2 ? "#4fb84c" : "#2f9a4a", 0.75), [0.08, 0, 0]); g.add(h); } part(g, new T.SphereGeometry(0.13, 8, 6), m("#ff6f91", 0.5), [0, 0.5, 0]); },
    pine(g, m) { part(g, bar(0.16, 0.8, 0.02, 10), m("#8a5a34", 0.9), [0, 0.4, 0]); for (let i = 0; i < 3; i++) { part(g, new T.ConeGeometry(1.05 - i * 0.26, 1.2, 12), m("#2f8a66", 0.85), [0, 1.2 + i * 0.72, 0]); part(g, new T.ConeGeometry(0.72 - i * 0.18, 0.76, 12), m("#ffffff", 0.9), [0, 1.48 + i * 0.72, 0]); } },
    crystal(g, m) { for (const [x, z, h, a, b] of [[0, 0, 2.2, 0, 0.05], [0.5, 0.15, 1.4, 0.35, -0.3], [-0.45, 0.1, 1.6, -0.1, 0.3]]) { part(g, new T.CylinderGeometry(0.24, 0.32, h, 6), m("#7de3f4", 0.12), [x, h / 2, z], [a * 0.4, 0, b]); part(g, new T.ConeGeometry(0.24, 0.4, 6), m("#c9f7ff", 0.12), [x - Math.sin(b) * (h / 2 + 0.2), h / 2 + Math.cos(b) * (h / 2 + 0.2), z], [a * 0.4, 0, b]); } },
    crater(g, m) { const t = part(g, new T.TorusGeometry(1.2, 0.3, 10, 26), m("rock", 0.95), [0, 0.05, 0], [Math.PI / 2, 0, 0], [1, 1, 0.8]); void t; part(g, new T.CircleGeometry(1.15, 26), m("far", 1), [0, 0.07, 0], [-Math.PI / 2, 0, 0]); },
    // The giants beside the jumps. They look along +x.
    longneck(g, m) {
      part(g, clay(melt(0.35, ball(0, 2.75, 0, 2.0, 1.25, 1.15), limb([1.4, 3.1, 0], [3.0, 6.3, 0], 0.72, 0.36), ball(3.5, 6.55, 0, 0.72, 0.42, 0.42), ball(4.0, 6.4, 0, 0.42, 0.3, 0.34), limb([-1.5, 2.7, 0], [-3.5, 1.9, 0], 0.7, 0.34), limb([-3.5, 1.9, 0], [-5.1, 2.1, 0], 0.34, 0.1), ...[[1.1, 0.62], [1.1, -0.62], [-1.1, 0.62], [-1.1, -0.62]].map(([x, z]) => limb([x, 2.2, z], [x + 0.05, 0.15, z * 1.1], 0.5, 0.42))), [-5.6, -0.4, -1.7, 4.8, 7.4, 1.7], 0.32, hide("#2f9f8f", "#d9f0c0", 1.5, 3.1, 0.3)), m("#ffffff", 0.75));
      eyes(g, m, 3.55, 6.78, 0.34, 0.15);
      for (let i = 0; i < 9; i++) { const t = i / 8; part(g, new T.ConeGeometry(0.15, 0.42, 5), m("#ffb03a", 0.6), t < 0.5 ? [mix(2.75, 1.0, t * 2), mix(6.2, 4.05, t * 2), 0] : [mix(0.6, -3.2, t * 2 - 1), mix(4.05, 2.4, t * 2 - 1), 0], [0, 0, t < 0.5 ? 1.05 : 0.25]); }
    },
    horned(g, m) {
      part(g, clay(melt(0.3, ball(-0.4, 1.95, 0, 1.95, 1.2, 1.15), ball(1.75, 2.05, 0, 0.95, 0.8, 0.75), limb([2.2, 1.85, 0], [2.95, 1.35, 0], 0.55, 0.32), limb([-2.0, 1.9, 0], [-3.7, 1.0, 0], 0.62, 0.12), ...[[0.8, 0.7], [0.8, -0.7], [-1.35, 0.7], [-1.35, -0.7]].map(([x, z]) => limb([x, 1.5, z], [x + 0.05, 0.12, z * 1.1], 0.46, 0.4))), [-4.1, -0.4, -1.8, 3.5, 3.6, 1.8], 0.29, hide("#6f7fd6", "#f3e2c2", 0.9, 2.3, 0.26)), m("#ffffff", 0.75));
      part(g, bend(new T.SphereGeometry(1.45, 22, 12), (x, y, z) => [x * 0.16 - 0.22 * (y * y + z * z) * 0.32, y * 1.02, z * 1.12]), m("#ff9a3c", 0.7), [1.25, 2.95, 0], [0, 0, 0.35]);
      for (let i = 0; i < 9; i++) { const a = -0.35 + (i / 8) * (Math.PI + 0.7); part(g, new T.ConeGeometry(0.17, 0.42, 6), m("#fff3d6", 0.5), [0.72 - Math.sin(a) * 0.25, 3.05 + Math.sin(a) * 1.5, Math.cos(a) * 1.62], [Math.PI / 2 - a, 0, 0]); }
      for (const s of [1, -1]) part(g, new T.ConeGeometry(0.17, 1.35, 10), m("#fff3d6", 0.4), [2.65, 3.0, 0.42 * s], [0.12 * s, 0, -0.95]);
      part(g, new T.ConeGeometry(0.15, 0.6, 10), m("#fff3d6", 0.4), [3.05, 1.95, 0], [0, 0, -0.5]);
      eyes(g, m, 2.12, 2.42, 0.58, 0.16);
    },
    mammoth(g, m) {
      part(g, clay(melt(0.32, ball(-0.4, 2.5, 0, 1.9, 1.45, 1.25), ball(1.6, 3.2, 0, 0.98, 1.05, 0.9), ball(1.5, 4.1, 0, 0.6, 0.5, 0.55), limb([2.3, 2.9, 0], [2.85, 1.4, 0], 0.42, 0.26), limb([2.85, 1.4, 0], [3.4, 1.15, 0], 0.26, 0.18), limb([-2.1, 2.6, 0], [-2.55, 1.6, 0], 0.16, 0.1), ...[[0.7, 0.68], [0.7, -0.68], [-1.35, 0.68], [-1.35, -0.68]].map(([x, z]) => limb([x, 1.8, z], [x, 0.15, z * 1.05], 0.55, 0.5))), [-3.0, -0.4, -1.8, 3.8, 5.0, 1.8], 0.3, hide("#8a5636", "#a8714a", 0.4, 2.8, 0.22)), m("#ffffff", 0.95));
      for (const s of [1, -1]) { part(g, bend(new T.CylinderGeometry(0.07, 0.17, 2.4, 9, 9), (x, y, z) => { const t = (y + 1.2) / 2.4, a = t * 1.9; return [x + 1.35 * Math.sin(a), 0.85 * (1 - Math.cos(a)) * 1.25 - 0.6 * t, z]; }), m("#fff3d6", 0.35), [1.95, 2.15, 0.52 * s], [0, -0.22 * s, 0]); part(g, new T.SphereGeometry(0.62, 12, 9), m("#7a4a2e", 0.95), [1.15, 3.3, 0.88 * s], [0.2 * s, 0, 0], [0.75, 1.05, 0.22]); }
      eyes(g, m, 2.2, 3.55, 0.6, 0.14);
    },
    rocket(g, m) {
      part(g, new T.LatheGeometry([[0, 0.7], [0.75, 0.75], [1.1, 2.0], [1.15, 3.6], [0.85, 5.4], [0.4, 6.5], [0, 7.0]].map((p) => new T.Vector2(...p)), 22), m("#fff6e2", 0.35));
      part(g, new T.LatheGeometry([[0.87, 5.35], [0.42, 6.5], [0, 7.05]].map((p) => new T.Vector2(...p)), 22), m("#e8452f", 0.35), [0, 0.02, 0], [0, 0, 0], 1.02);
      part(g, new T.TorusGeometry(1.12, 0.1, 8, 26), m("#ffc93c", 0.35), [0, 2.6, 0], [Math.PI / 2, 0, 0]);
      for (const y of [3.4, 4.7]) for (const a of [0, Math.PI]) { part(g, new T.TorusGeometry(0.38, 0.09, 8, 20), m("#ffc93c", 0.35), [Math.sin(a) * (y > 4 ? 1.0 : 1.14), y, Math.cos(a) * (y > 4 ? 1.0 : 1.14)], [0, a, 0]); part(g, new T.SphereGeometry(0.34, 14, 10), m("#7de3f4", 0.15), [Math.sin(a) * (y > 4 ? 0.94 : 1.08), y, Math.cos(a) * (y > 4 ? 0.94 : 1.08)], [0, a, 0], [1, 1, 0.4]); }
      for (let i = 0; i < 3; i++) { const h = new T.Group(); h.rotation.y = (i / 3) * Math.PI * 2 + 0.5; part(h, sheet([[0.9, 2.3], [2.1, 0.7], [2.1, 0], [1.5, 0.5], [0.8, 0.9]], 0.16, 0.05), m("#e8452f", 0.4)); g.add(h); }
      part(g, new T.CylinderGeometry(0.62, 0.85, 0.7, 18), m(ink, 0.5), [0, 0.45, 0]);
    },
  };
  // Those who cheer: a small robot and a small dinosaur. White takes the colour that each of them gets.
  const FANS = [
    (g, m) => { const w = m("#ffffff", 0.5), d = m(ink, 0.3), e = m("#9bf6ff", 0.3), y = m("#ffd23c", 0.4), b = (x, h, z, to, at, turn) => part(g, new T.BoxGeometry(x, h, z), to, at, turn); b(0.5, 0.44, 0.36, w, [0, 0.3, 0]); b(0.6, 0.48, 0.46, w, [0, 0.8, 0]); b(0.48, 0.26, 0.04, d, [0, 0.82, 0.235]); for (const s of [1, -1]) { b(0.1, 0.13, 0.03, e, [0.12 * s, 0.83, 0.262]); b(0.13, 0.5, 0.13, w, [0.41 * s, 0.68, 0.02], [0, 0, -0.4 * s]); b(0.2, 0.2, 0.2, y, [0.52 * s, 0.98, 0.02], [0, 0, -0.4 * s]); } b(0.04, 0.2, 0.04, d, [0, 1.12, 0]); part(g, new T.IcosahedronGeometry(0.08, 0), y, [0, 1.25, 0]); },
    (g, m) => { const w = m("#ffffff", 0.7), o = m("#fff1a8", 0.6), d = m(ink, 0.3), lump = (r, at, k, to = w) => part(g, new T.IcosahedronGeometry(r, 1), to, at, [0, 0, 0], k); lump(0.34, [0, 0.3, 0], [0.95, 1.1, 0.85]); lump(0.33, [0, 0.84, 0.05], [0.95, 0.85, 1]); lump(0.24, [0, 0.74, 0.32], [0.95, 0.62, 1.05]); for (const s of [1, -1]) { part(g, new T.SphereGeometry(0.075, 7, 5), d, [0.17 * s, 0.96, 0.27]); part(g, new T.BoxGeometry(0.11, 0.4, 0.11), w, [0.38 * s, 0.62, 0.08], [0, 0, -0.5 * s]); part(g, new T.IcosahedronGeometry(0.1, 0), o, [0.48 * s, 0.84, 0.08]); } for (const [y, z] of [[1.16, -0.02], [1.04, -0.24], [0.78, -0.34]]) part(g, new T.ConeGeometry(0.11, 0.24, 4), o, [0, y, z], [-0.5 + (1.1 - y) * -1.6, 0, 0]); },
  ];

  // ---------- what moves by itself: the crowd, flags, leaves, dust. The graphics chip does it, from the clock alone ----------
  const now = { uT: { value: 0 }, uJoy: { value: 0.15 }, uFar: { value: 0 } };
  const alive = (m, moves, more = {}) => {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, now);
      s.vertexShader = `uniform float uT, uJoy, uFar;\n${more.head || ""}\n` + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 2.3;\n#else\nfloat ph = 0.0;\n#endif\n${moves}`);
      if (more.ink) s.fragmentShader = more.head + "\n" + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n" + more.ink);
    };
    m.customProgramCacheKey = () => moves + (more.ink || "");
    return m;
  };
  const coat = (rough = 0.75, more) => new T.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: 0, ...more });
  const MOVES = {
    fans: () => alive(coat(0.55), "transformed.y += abs(sin(uT * (3.4 + fract(ph) * 2.2) + ph * 3.0)) * uJoy * 0.75; if (abs(position.x) > 0.33) transformed.y += sin(uT * 9.0 + ph * 5.0 + sign(position.x)) * (0.05 + uJoy * 0.2);"),
    cloth: () => alive(coat(0.7, { side: T.DoubleSide }), "if (position.x > 0.06) { transformed.z += sin(position.x * 4.0 - uT * 6.5 + ph) * 0.17 * position.x; transformed.y += sin(position.x * 3.0 - uT * 5.0 + ph) * 0.05 * position.x; }"),
    leaves: () => alive(coat(0.75), "float up = max(position.y - 0.4, 0.0); transformed.x += sin(uT * 1.3 + ph) * up * up * 0.022; transformed.z += cos(uT * 1.1 + ph) * up * up * 0.014;"),
    necks: () => alive(coat(0.75), "float up = max(position.y - 3.4, 0.0) * step(0.8, position.x); transformed.x += sin(uT * 0.9 + ph) * up * up * 0.035; transformed.z += sin(uT * 0.7 + ph) * up * up * 0.05; if (position.x < -2.2) transformed.z += sin(uT * 1.6 + ph) * (position.x + 2.2) * 0.2;"),
    floats: () => alive(coat(0.6), "transformed.y += sin(uT * 0.5 + ph) * 0.8; transformed.x += sin(uT * 0.23 + ph * 2.0) * 1.2;"),
    lamps: () => alive(new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), "vOn = 0.42 + 0.58 * step(0.5, fract(uT * 0.9 + floor((position.x + position.y) * 1.4) * 0.5));", { head: "varying float vOn;", ink: "diffuseColor.rgb *= vOn;" }),
    glow: () => alive(new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), "vOn = 0.72 + 0.28 * sin(uT * 3.0 - position.z * 0.8);", { head: "varying float vOn;", ink: "diffuseColor.rgb *= vOn;" }),
  };
  // Everything in a group that keeps its shape becomes one, its paints kept as colours: a whole stand is one stroke.
  function bake(group, material = coat()) {
    const pos = [], nor = [], tint = [], tri = [], v = new T.Vector3(), n3 = new T.Matrix3(), M = new T.Matrix4();
    group.updateMatrixWorld(true);
    const back = group.matrixWorld.clone().invert();
    group.traverse((m) => {
      if (!m.isMesh) return;
      M.multiplyMatrices(back, m.matrixWorld);
      n3.getNormalMatrix(M);
      const { position: P, normal: N, color: C } = m.geometry.attributes, I = m.geometry.index, o = pos.length / 3, c = m.material.color;
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(M); pos.push(v.x, v.y, v.z);
        v.fromBufferAttribute(N, i).applyMatrix3(n3).normalize(); nor.push(v.x, v.y, v.z);
        tint.push(c.r * (C ? C.getX(i) : 1), c.g * (C ? C.getY(i) : 1), c.b * (C ? C.getZ(i) : 1));
      }
      if (I) for (let i = 0; i < I.count; i++) tri.push(o + I.getX(i)); else for (let i = 0; i < P.count; i++) tri.push(o + i);
      m.geometry.dispose();
    });
    const mesh = new T.Mesh(shape(pos, tint, tri, nor), material);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
  function shape(pos, tint, tri, nor) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    if (tint) g.setAttribute("color", new T.Float32BufferAttribute(tint, 3));
    g.setIndex(tri);
    if (nor) g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); else g.computeVertexNormals();
    return g;
  }
  // A picture of points, made here: rough tar, or a soft dot. ink(x, y) gives [red, green, blue, cover] from 0 to 1.
  function dots(size, ink, repeat) {
    const data = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) ink((x + 0.5) / size, (y + 0.5) / size).forEach((c, i) => (data[(y * size + x) * 4 + i] = Math.round(clamp(c, 0, 1) * 255)));
    const t = new T.DataTexture(data, size, size, T.RGBAFormat);
    if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; }
    t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.needsUpdate = true;
    return t;
  }

  // Many of one kind are drawn in one stroke. spots: [x, y, z, turn, size]; tint(i) for the parts painted white.
  const dummy = new T.Object3D();
  function crowd(to, one, spots, shadow = true, tint = null) { return one.children.map((c) => {
    const many = new T.InstancedMesh(c.geometry, c.material, spots.length);
    c.updateMatrix();
    spots.forEach(([x, y, z, a, k], i) => { dummy.position.set(x, y, z); dummy.rotation.set(0, a, 0); dummy.scale.setScalar(k); dummy.updateMatrix(); many.setMatrixAt(i, dummy.matrix.clone().multiply(c.matrix)); if (tint && c.userData.tint) many.setColorAt(i, tint(i)); });
    many.castShadow = shadow;
    many.receiveShadow = true;
    many.frustumCulled = false;
    to.add(many);
    return { many, base: c.matrix.clone() };
  }); }
  // The same for one baked shape along the whole road: only those that are near stand in the stroke. near(focus) picks them; spots: [x, y, z, turn, size, colour].
  function field(to, mesh, spots, { shadow = true, behind = 24, ahead = 125 } = {}) {
    const list = [...spots].sort((a, b) => b[2] - a[2]), many = new T.InstancedMesh(mesh.geometry, mesh.material, Math.max(1, list.length)), at = [];
    const rows = list.map(([x, y, z, a, k]) => { dummy.position.set(x, y, z); dummy.rotation.set(0, a, 0); dummy.scale.setScalar(k); dummy.updateMatrix(); return dummy.matrix.clone(); });
    if (list[0]?.[5]) list.forEach((s, i) => many.setColorAt(i, s[5]));
    many.castShadow = shadow; many.receiveShadow = true; many.frustumCulled = false;
    to.add(many);
    many.near = (focus) => {
      let n = 0;
      for (let i = 0; i < list.length; i++) { const d = -list[i][2]; if (d < focus - behind || d > focus + ahead) continue; if (at[n] !== i) { at[n] = i; many.setMatrixAt(n, rows[i]); if (list[i][5]) many.setColorAt(n, list[i][5]); } n++; }
      many.count = n;
      many.visible = n > 0;
      many.instanceMatrix.needsUpdate = true;
      if (many.instanceColor) many.instanceColor.needsUpdate = true;
    };
    many.near(0);
    return many;
  }
  // Sky: a dome that is light at the ground and deep above, the far mountains, clouds, balloons; for the night stars and a planet with a ring.
  const LINES = {
    mesas: (a, k) => { const n = lumps(a * 7 + 20, k * 9); return 4 + k * 3 + (13 - k * 3) * (0.55 * soft(0.46, 0.5, n) + 0.45 * soft(0.62, 0.65, n)) + lumps(a * 60) * 0.7; },
    volcano: (a, k) => { const roll = 6 + 8 * lumps(a * 5 + 3, k * 9) + 1.5 * lumps(a * 26); if (k) return roll * 0.8; const off = Math.abs(a - 0.12) * 130; return Math.max(roll, off < 6 ? 30 - (6 - off) * 0.5 : 34 - (off - 6) * 0.95 - Math.sqrt(Math.max(0, off - 6)) * 1.1); },
    peaks: (a, k) => { const r = 1 - Math.abs(2 * lumps(a * 8 + 5, k * 9) - 1), q = 1 - Math.abs(2 * lumps(a * 23, k * 5) - 1); return 5 + (20 - k * 7) * r * r + 5 * q * r; },
    craters: (a, k) => 5 + 6 * lumps(a * 6 + 1, k * 9) + 2.5 * soft(0.62, 0.68, lumps(a * 15, k * 4)),
  };
  function heaven(P, rnd) {
    const sky = new T.Group(), dome = new T.SphereGeometry(150, 28, 30), a = col(P.sky[0]), b = col(P.sky[1]), mid = col(P.mid || P.sky[0]), D = dome.attributes.position, dc = [];
    for (let i = 0; i < D.count; i++) { const h = D.getY(i) / 150, c = b.clone().lerp(mid, soft(0.0, 0.24, h)).lerp(a, soft(0.14, 0.62, h)); dc.push(c.r, c.g, c.b); }
    dome.setAttribute("color", new T.Float32BufferAttribute(dc, 3));
    const flat = () => new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false, toneMapped: false });
    sky.add(new T.Mesh(dome, flat()));
    if (P.stars) { const s = new T.InstancedMesh(new T.OctahedronGeometry(1), new T.MeshBasicMaterial({ color: "#fff6d0", fog: false }), 130); s.frustumCulled = false; for (let i = 0; i < 130; i++) { const u = rnd() * 6.28, v = 0.1 + rnd() * 1.2; dummy.position.set(Math.cos(u) * Math.cos(v) * 140, Math.sin(v) * 140, Math.sin(u) * Math.cos(v) * 140); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(0.25 + rnd() * rnd() * 0.75); dummy.updateMatrix(); s.setMatrixAt(i, dummy.matrix); } sky.add(s); }
    // Two rows of mountains all around, pale as far things are.
    const line = LINES[P.line], haze = new T.Color(P.fog).convertSRGBToLinear(), rock = col(P.bands?.[1] || P.far), snow = col(P.top || P.sand), pos = [], tint = [], tri = [], N = 300;
    if (line) for (const k of [0, 1]) for (let i = 0; i <= N; i++) {
      const u = (i / N) * Math.PI * 2 - Math.PI, R = k ? 112 : 132, h = line(u, k), hot = P.line === "volcano" && !k && Math.abs(u - 0.12) < 0.05, o = pos.length / 3;
      for (const [y, f] of [[-9, 0], [h * 0.45, 0.6], [h, 1]]) { const c = haze.clone().lerp(P.line === "peaks" && f === 1 && h > 13 ? snow : rock, f * (k ? 0.55 : 0.34)); if (hot && f === 1) c.set("#ff8a3c").convertSRGBToLinear(); pos.push(Math.sin(u) * R, y, -Math.cos(u) * R); tint.push(c.r, c.g, c.b); }
      if (i < N) for (const q of [0, 1]) tri.push(o + q, o + q + 3, o + q + 4, o + q, o + q + 4, o + q + 1);
    }
    if (line) { const far = new T.Mesh(shape(pos, tint, tri), flat()); far.renderOrder = -1; sky.add(far); }
    // Clouds: white where the sun is, a little violet below.
    const under = col(P.fog).lerp(col("#9fb4e0"), 0.45), puff = clay(melt(0.5, ball(0, 0, 0, 3.2, 1.5, 1.6), ball(2.6, -0.3, 0.2, 2.0, 1.1, 1.3), ball(-2.6, -0.35, 0, 2.2, 1.1, 1.3), ball(0.8, 1.0, 0, 1.6, 1.2, 1.2), ball(-1.0, 0.7, 0.2, 1.3, 1.0, 1.1)), [-5.4, -2.2, -2.4, 5.2, 2.8, 2.4], 0.42, (p) => under.clone().lerp(col("#ffffff"), soft(-1.5, 1.1, p[1] + p[2] * 0.25))), clouds = [];
    if (!P.stars) for (let i = 0; i < 11; i++) { const c = new T.Mesh(puff, new T.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false })); c.position.set((i - 5) * 21 + rnd() * 9, 24 + ((i * 5) % 11) * 2.6 + rnd() * 5, -92 - rnd() * 22); c.scale.set(1 + rnd() * 1.1, 0.8 + rnd() * 0.6, 1); sky.add(c); clouds.push(c); }
    if (P.line === "volcano") for (let i = 0; i < 3; i++) { const c = new T.Mesh(puff, new T.MeshBasicMaterial({ color: ["#ffd9c0", "#f3d9d6", "#ffffff"][i], vertexColors: true, fog: false, toneMapped: false })); c.position.set(16 + i * 3.5, 34 + i * 6.5, -126); c.scale.setScalar(0.9 + i * 0.55); sky.add(c); }
    const planet = new T.Mesh(new T.SphereGeometry(P.stars ? 15 : 7, 32, 24), new T.MeshBasicMaterial({ color: P.stars ? "#5fb8e8" : "#fff3c4", fog: false }));
    planet.position.set(P.stars ? -30 : 46, P.stars ? 46 : 66, -118);
    sky.add(planet);
    if (P.stars) { const ring = new T.Mesh(new T.RingGeometry(19, 27, 60), new T.MeshBasicMaterial({ color: "#ffc6e8", side: T.DoubleSide, fog: false, transparent: true, opacity: 0.75 })); ring.position.copy(planet.position); ring.rotation.set(1.25, 0.35, 0); sky.add(ring); }
    return { sky, clouds };
  }
  // A small old car; all of them are one shape, each with its own paint.
  function carOf() {
    const car = new T.Group(), body = paint("#ffffff", 0.4, 0.05), glass = paint("#1d2b36", 0.15), tire = paint("#25272b", 0.85, 0);
    part(car, box(1.02, 0.42, 2.1, 0.13, 1), body, [0, 0.45, 0]);
    part(car, bend(box(0.92, 0.42, 1.15, 0.13, 1), (x, y, z) => [x * (1 - 0.14 * clamp(y / 0.2, 0, 1)), y, z * (1 - 0.18 * clamp(y / 0.2, 0, 1))]), glass, [0, 0.78, -0.05]);
    part(car, box(0.78, 0.09, 0.82, 0.04, 1), body, [0, 0.99, -0.05]);
    for (const x of [0.5, -0.5]) { for (const z of [0.64, -0.64]) part(car, S.kit.turned([[0, -0.1], [0.22, -0.1], [0.25, -0.05], [0.25, 0.05], [0.22, 0.1], [0, 0.1]], 16), tire, [x, 0.25, z]); part(car, new T.SphereGeometry(0.1, 10, 8), paint("#fff0b8", 0.3), [x * 0.6, 0.5, 1.04], [0, 0, 0], [1, 1, 0.4]); }
    fuse(car);
    car.children.forEach((c) => (c.userData.tint = c.material === body));
    return car;
  }
  // A slope that gets steeper, with arrows on it: 4.5 long, towards -z.
  function rampOf(high, m) {
    const up = new T.Group();
    const slope = new T.Shape();
    slope.moveTo(0, 0);
    for (let q = 0; q <= 12; q++) slope.lineTo((q / 12) * 4.5, high * soft(0, 1, (q / 12) * 0.5) * 2 + 0.04);
    slope.lineTo(4.5, 0);
    const s = new T.ExtrudeGeometry(slope, { depth: 4.4, bevelEnabled: false });
    s.translate(0, 0, -2.2);
    s.rotateY(Math.PI / 2);
    part(up, s, m("#e8452f", 0.55));
    for (const [q, w] of [[0.3, 1.3], [0.55, 1.3], [0.8, 1.3]]) { const y = high * soft(0, 1, q * 0.5) * 2 + 0.07, tilt = Math.atan2(high * (soft(0, 1, (q + 0.05) * 0.5) - soft(0, 1, (q - 0.05) * 0.5)) * 2, 0.45); const v = part(up, sheet([[-w, -0.35], [0, 0.35], [w, -0.35], [w, -0.05], [0, 0.65], [-w, -0.05]].map(([x, y2]) => [x, y2 - 0.1]), 0.03, 0), m("#ffcb2e", 0.5), [0, y, -q * 4.5], [-Math.PI / 2 + tilt, 0, 0]); v.castShadow = false; }
    return fuse(up);
  }
  // A stand for those who cheer, right of the road (side 1) or left of it: steps, a rail with coloured fields, a striped roof. 14 long, its middle at 0.
  function standOf(side, P, m) {
    const g = new T.Group(), b = (w, h, d, c, x, y, z, turn) => part(g, new T.BoxGeometry(w, h, d), m(c, 0.7), [x * side, y, z], turn);
    for (let s = 0; s < 4; s++) b(1.06, 0.5 + s * 0.75, 14, s % 2 ? "#fff6e2" : P.kerb[0], 7 + s * 1.05, (0.5 + s * 0.75) / 2, 0);
    b(0.2, 5.6, 14, "#2c4a63", 11.25, 2.8, 0);
    for (let i = 0; i < 7; i++) { b(0.14, 0.62, 1.94, [P.kerb[0], "#ffcb2e", "#2f8be0"][i % 3], 6.36, 0.42, -6 + i * 2); b(5.6, 0.16, 2, i % 2 ? "#fff6e2" : P.kerb[0], 8.75, 5.85, -6 + i * 2, [0, 0, 0.1 * side]); }
    for (const z of [-6.8, 0, 6.8]) { b(0.16, 5.7, 0.16, "#26333d", 11.05, 2.85, z); b(0.14, 0.14, 0.14, "#ffcb2e", 6.36, 0.8, z); }
    return g;
  }
  // What he drives through between two walls: an arch of rock, the ribs of a dinosaur, or rings of light.
  function gateOf(P, m) {
    const g = new T.Group();
    if (P.gate === "ribs") {
      for (let i = 0; i < 4; i++) { const r = 7.3 - Math.abs(i - 1.5) * 0.28; part(g, bend(new T.TorusGeometry(r, 0.34, 7, 22, Math.PI), (x, y, z) => [x * (1 - 0.16 * (1 - clamp(y / r, 0, 1))), y * 1.06, z + 0.9 * (1 - y / r)]), m("#f6e9cc", 0.6), [0, -0.3, -i * 1.5]); part(g, new T.IcosahedronGeometry(0.72, 1), m("#fff6df", 0.6), [0, r * 1.06 - 0.1, -i * 1.5], [0, 0, 0], [0.9, 0.85, 1.2]); part(g, new T.ConeGeometry(0.3, 1.1, 6), m("#f6e9cc", 0.6), [0, r * 1.06 + 0.9, -i * 1.5], [0.25, 0, 0]); }
      return g;
    }
    if (P.gate === "rings") { for (let i = 0; i < 3; i++) part(g, new T.TorusGeometry(7.4, 0.24, 8, 44, Math.PI), m(["#7de3f4", "#ff7fd1", "#ffd23c"][i], 0.4), [0, -0.2, -i * 2.2]); return g; }
    const arch = bend(new T.TorusGeometry(8.7, 1.9, 11, 34, Math.PI), (x, y, z) => { const k = 1 + 0.16 * (lumps(x * 0.55 + 7, y * 0.9 + z * 0.4) - 0.5) + 0.05 * Math.sin(y * 3.1); return [x * k * 1.02, y * k * 1.02 - 0.6, z * (1.25 + 0.5 * lumps(x * 0.4, y * 0.5 + 3))]; }), A = arch.attributes.position, tint = [];
    for (let i = 0; i < A.count; i++) { const y = A.getY(i) + 0.5 * lumps(A.getX(i) * 0.6, 4), c = y > 9.3 ? col(P.top) : col(P.bands[clamp(Math.floor(y / 1.35), 0, 99) % P.bands.length]); tint.push(c.r, c.g, c.b); }
    arch.setAttribute("color", new T.Float32BufferAttribute(tint, 3));
    part(g, arch, m("#ffffff", 0.9));
    return g;
  }
  // High over the land: a striped balloon with its basket, or a small flying saucer.
  function floatOf(P, m) {
    const g = new T.Group();
    if (P.stars) { part(g, new T.LatheGeometry([[0, -0.5], [1.2, -0.45], [2.3, 0], [1.2, 0.42], [0, 0.5]].map((p) => new T.Vector2(...p)), 22), m("#ffffff", 0.3)); part(g, new T.SphereGeometry(1.0, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), m("#7de3f4", 0.15), [0, 0.4, 0]); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; part(g, new T.SphereGeometry(0.18, 8, 6), m("#ffd23c", 0.3), [Math.cos(a) * 1.75, -0.24, Math.sin(a) * 1.75]); } return g; }
    const s = new T.SphereGeometry(2.6, 24, 16), A = s.attributes.position, tint = [];
    for (let i = 0; i < A.count; i++) { const y = A.getY(i), k = y < 0 ? 1 - 0.55 * (y / -2.6) ** 2 : 1, c = Math.floor(((Math.atan2(A.getZ(i), A.getX(i)) + Math.PI) / (Math.PI * 2)) * 8 + 0.01) % 2 ? col("#fff6e2") : col("#ffffff").multiplyScalar(0.98); A.setXYZ(i, A.getX(i) * k, y * 1.12, A.getZ(i) * k); const q = Math.floor(((Math.atan2(A.getZ(i), A.getX(i)) + Math.PI) / (Math.PI * 2)) * 8 + 0.01) % 2; tint.push(...(q ? [1, 0.93, 0.78] : [c.r * 0.9, c.g * 0.16, c.b * 0.12])); }
    s.setAttribute("color", new T.Float32BufferAttribute(tint, 3));
    s.computeVertexNormals();
    part(g, s, m("#ffffff", 0.6));
    part(g, new T.CylinderGeometry(0.42, 0.34, 0.56, 10), m("#9a6a3c", 0.9), [0, -4.1, 0]);
    for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) part(g, new T.CylinderGeometry(0.03, 0.03, 1.5, 4), m("#6b4a2c", 0.9), [x * 0.6, -3.2, z * 0.6], [z * 0.26, 0, -x * 0.26]);
    return g;
  }

  // rows: [{ faces: [what stands on each wall], board: Group or null, last: the word or sum is whole after this row, cars: how many to jump over }]
  function track(rows, name = NAMES[0]) {
    const P = PLACES[name], g = new T.Group(), rnd = seeded(name.length * 7919 + 11), paints = {}, m = (c, rough) => (paints[c + rough] ||= paint(c === "rock" ? P.far : c === "far" ? P.sand : c, rough, 0));
    // Where the walls stand, and the end.
    let at = START;
    const stops = rows.map((r) => { const d = at; at += r.last === false ? SHORT : LEG; return d; }), END = at + 4, LONG = END + 60;
    const level = (d) => stops.some((s) => d > s - 15 && d < s + 26) || d < 14 || d > END - 14 ? 0 : 1, smooth = [];
    for (let i = 0; i <= LONG; i++) smooth.push([-2, -1, 0, 1, 2].reduce((n, k) => n + [-6, -3, 0, 3, 6].reduce((q, j) => q + level(i + k + j), 0) / 25, 0));
    const free = (d) => { const i = clamp(d, 0, LONG - 1), a = Math.floor(i); return mix(smooth[a], smooth[a + 1], i - a); };
    const road = { x: (d) => free(d) * Math.sin(d * 0.13) * 3.2, y: (d) => free(d) * (0.55 + 0.55 * Math.sin(d * 0.42)) };
    // Ramps: up for four, then nothing but air.
    const ramps = stops.map((s, i) => (rows[i].last === false ? null : { from: s + 7, to: s + 11.5, high: 1.15, cars: clamp(rows[i].cars || 4, 1, 10), land: s + 11.5 + 2.6 + clamp(rows[i].cars || 4, 1, 10) * 1.25 }));
    const ground = (d) => { for (const r of ramps) if (r && d > r.from && d <= r.to) return road.y(d) + r.high * soft(0, 1, (d - r.from) / (r.to - r.from) * 0.5) * 2; return road.y(d); };
    // Beside the road: stands at the start, at every wall and at the end; wide open where he jumps, for the camera goes beside him there.
    const halls = [-0.5, ...stops, END + 1], between = (d, a, b, e) => soft(a - e, a, d) * (1 - soft(b, b + e, d)), hall = (d) => halls.some((s) => d > s - 14 && d < s + 3), jump = (d) => ramps.some((r) => r && d > r.from - 5 && d < r.land + 9), home = (d) => d > END && d < END + 26; // home: where he stands at the end, and whoever looks walks around him.
    const room = (d) => { let k = 10.4; for (const s of halls) k = Math.max(k, 10.4 + 3.6 * between(d, s - 13.5, s + 2.5, 5)); for (const r of ramps) if (r) k = Math.max(k, 10.4 + 9.6 * between(d, r.from - 4, r.land + 7, 8)); return k; };
    const fields = [], many = (mesh, spots, how) => { if (spots.length) fields.push(field(g, mesh, spots, how)); }, thing = (kind, material) => { const one = new T.Group(); THINGS[kind](one, m); return bake(one, material); };

    // ---------- road ----------
    const wide = 4.9;
    // Bands along the road: [x1, height 1, x2, height 2, from, to, dash], each with its colours along the way.
    const strip = (list, material, tint, step = 0.5) => {
      const pos = [], tri = [], c = [], uv = [];
      for (const [x1, y1, x2, y2, from = BACK, to = LONG, dash] of list) for (let d = from; d < to; d += step) {
        if (dash && Math.abs(Math.floor(d / dash)) % 2) continue;
        const o = pos.length / 3, e = Math.min(to, d + step);
        for (const q of [d, e]) for (const [x, y] of [[x1, y1], [x2, y2]]) { const k = tint(d, x); pos.push(road.x(q) + x, road.y(q) + y, -q); c.push(k.r, k.g, k.b); uv.push(x / 3.2, q / 3.2); }
        tri.push(o, o + 1, o + 3, o, o + 3, o + 2);
      }
      const b = shape(pos, c, tri);
      b.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      const s = part(g, b, material);
      s.castShadow = false;
      return s;
    };
    // Tar with grains in it, darker where the wheels run.
    const grain = seeded(77), tar = dots(128, () => { const s = grain(), v = s > 0.985 ? 1 : s < 0.03 ? 0.62 : 0.84 + grain() * 0.1; return [v, v, v, 1]; }, true), black = col(P.road).multiplyScalar(1.12), lanes = [-4.9, -4.15, -3.45, -2.75, -2.05, -1.38, -0.7, 0, 0.7, 1.38, 2.05, 2.75, 3.45, 4.15, 4.9];
    const worn = (d, x) => black.clone().multiplyScalar((Math.abs((Math.abs(x) + (Math.abs(x) < 1.38 ? 0 : 0.0)) % 2.75 - 0.7) < 0.03 || Math.abs((Math.abs(x) % 2.75) - 2.05) < 0.03 ? 0.72 : 1) * (0.92 + 0.16 * lumps(d * 0.35, x * 0.7)));
    strip(lanes.slice(1).map((x, i) => [lanes[i], 0.02, x, 0.02]), Object.assign(coat(0.92), { map: tar }), worn, 1);
    // Painted on it: the lines, an arrow in front of every wall, checks at the start and the end. All one stroke.
    const paper = col("#fff6e2"), dark = col("#26333d"), [k1, k2] = P.kerb.map(col), marks = [], flat = (d, x, list, c) => marks.push([d, x, list, c]);
    stops.forEach((s, i) => { const n = rows[i].faces.length; for (let k = 0; k < n; k++) { const x = (k - (n - 1) / 2) * LANE; flat(s - 6.4, x, [[-0.2, 0], [0.2, 0], [0.2, 1.3], [-0.2, 1.3]], paper); flat(s - 5.1, x, [[-0.62, 0], [0.62, 0], [0, 1.05]], paper); } });
    for (const [d, n] of [[-1, 2], [END, 4]]) for (let i = 0; i < 14; i++) for (let j = 0; j < n; j++) flat(d + j * 0.5, -4.55 + i * 0.7, [[-0.35, 0], [0.35, 0], [0.35, 0.5], [-0.35, 0.5]], (i + j) % 2 ? paper : dark);
    { const pos = [], c = [], tri = []; for (const [d, x, list, k] of marks) { const o = pos.length / 3; for (const [a, b] of list) { pos.push(road.x(d + b) + x + a, road.y(d + b) + 0.042, -d - b); c.push(k.r, k.g, k.b); } for (let i = 1; i < list.length - 1; i++) tri.push(o, o + i, o + i + 1); } part(g, shape(pos, c, tri), coat(0.8)).castShadow = false; }
    strip([[-1.43, 0.036, -1.31, 0.036, BACK, LONG, 1.5], [1.31, 0.036, 1.43, 0.036, BACK, LONG, 1.5], [-4.72, 0.036, -4.58, 0.036], [4.58, 0.036, 4.72, 0.036]], coat(0.8), () => paper);
    // Raised kerbs in two colours, and a soft shoulder of the land's own ground.
    const earth = col(P.sand), edge = earth.clone().lerp(col(P.road), 0.28);
    strip([[-wide - 0.52, 0.17, -wide - 0.06, 0.17], [-wide - 0.06, 0.17, -wide + 0.04, 0.02], [wide - 0.04, 0.02, wide + 0.06, 0.17], [wide + 0.06, 0.17, wide + 0.52, 0.17], [-wide - 0.8, -0.05, -wide - 0.52, 0.17], [wide + 0.52, 0.17, wide + 0.8, -0.05]], coat(0.6), (d) => (Math.floor(d) % 2 ? k1 : k2));

    // ---------- land ----------
    const cells = 46, first = BACK - 20, long = Math.ceil((LONG + 70 - first) / 3), pos = [], tri = [], tint = [], high = col(P.far);
    const land = (x, d) => { const far = Math.abs(x - road.x(d)) - 6; return road.y(d) * (1 - soft(0, 8, far)) - 0.06 + soft(4, 34, far) * P.hill * (0.55 + 0.45 * Math.sin(x * 0.17 + d * 0.06) * Math.cos(d * 0.11 - x * 0.05)) + (lumps(x * 0.8, d * 0.8) - 0.4) * 0.42 * soft(0, 3, far); };
    for (let j = 0; j <= long; j++) for (let i = 0; i <= cells; i++) {
      const u = (i / cells) * 2 - 1, d = first + j * 3, x = road.x(clamp(d, 0, LONG)) + (Math.abs(u) < 0.28 ? u * 21.4 : Math.sign(u) * (6 + ((Math.abs(u) - 0.28) / 0.72) ** 1.5 * 66)), y = land(x, d), k = clamp(y / (P.hill * 0.9), 0, 1), off = Math.abs(x - road.x(clamp(d, 0, LONG)));
      pos.push(x, y, -d);
      const c = earth.clone().lerp(high, k * k * 0.9).lerp(edge, 0.75 * (1 - soft(5.4, 7.6, off))).multiplyScalar(0.86 + 0.26 * lumps(x * 0.55 + 40, d * 0.4));
      tint.push(c.r, c.g, c.b);
      if (i < cells && j < long) { const o = j * (cells + 1) + i; tri.push(o, o + 1, o + cells + 2, o, o + cells + 2, o + cells + 1); }
    }
    part(g, shape(pos, tint, tri), coat(0.95)).castShadow = false;
    // Walls of rock on both sides, laid down in layers: each has its own colour and stands a little back from the one below.
    {
      const pos = [], tint = [], tri = [], B = P.bands.map(col), n = B.length, top = col(P.top), step = 1.7;
      for (const s of [1, -1]) {
        const cuts = [];
        for (let d = first + 6; d < LONG + 62; d += step) {
          const tall = P.cliff * (0.32 + 0.95 * soft(0.2, 0.8, lumps(d * 0.055 + 31, s * 9 + 20))), base = room(d) + 2.6 * lumps(d * 0.12 + 5, s * 5 + 9), mid = road.x(clamp(d, 0, LONG)), cut = [];
          let y = -0.8;
          for (let b = 0; b < n; b++) { const out = base + b * 0.5 + 1.7 * (lumps(d * 0.33 + b * 7.3, b * 3.1 + s * 4 + 9) - 0.3), up = y + ((tall + 0.8) / n) * (0.7 + 0.6 * hash(b, 5)); cut.push([out, y], [out + 0.14, up]); y = up; }
          cut.push([base + n * 0.5 + 9, y + 0.6]);
          cuts.push({ d, line: cut.map(([o, h]) => [mid + s * o, h, -d]) });
        }
        for (let j = 0; j < 2 * n; j++) {
          const o = pos.length / 3, last = j === 2 * n - 1;
          cuts.forEach(({ d, line }, i) => {
            const c = (j % 2 ? (last ? top : B[(j + 1) / 2].clone().lerp(top, 0.45)) : B[j / 2]).clone().multiplyScalar(0.84 + 0.3 * lumps(d * 0.7, j * 1.3 + 50));
            for (const q of [line[j], line[j + 1]]) { pos.push(...q); tint.push(c.r, c.g, c.b); }
            if (i) { const a = o + (i - 1) * 2, t = [a, a + 1, a + 3, a, a + 3, a + 2]; tri.push(...(s > 0 ? t : t.reverse())); }
          });
        }
      }
      part(g, shape(pos, tint, tri), coat(0.9)).castShadow = false;
    }
    // What grows and lies between the road and the rock, and the giants that watch him jump.
    P.things.forEach((kind, q) => {
      const spots = [], big = kind === "mesa", every = big ? 30 : 5.5 + q * 2.5;
      for (let d = BACK + 2 + q * 3; d < LONG + 20; d += every * (0.7 + rnd() * 0.6)) for (const s of [1, -1]) if (rnd() > 0.2) {
        const k = rnd(), out = big ? room(d) + 13 + k * 14 : (jump(d) ? 16.4 : 6.9) + k * k * Math.max(0.5, room(d) - (jump(d) ? 17.4 : 8)), x = road.x(clamp(d, 0, LONG)) + s * out;
        if ((hall(d) || home(d)) && !big) continue;
        spots.push([x, land(x, d) - 0.05, -d, rnd() * 6.28, big ? 1.5 + rnd() * 1.1 : 0.6 + rnd() * 0.7]);
      }
      many(thing(kind, /palm|fern|tree|bush|cactus|pine/.test(kind) ? MOVES.leaves() : coat(kind === "crystal" ? 0.15 : 0.92)), spots, { shadow: !big });
    });
    many(thing(P.giant, P.giant === "rocket" ? coat(0.4) : MOVES.necks()), ramps.flatMap((r, i) => (r ? [1, -1].map((s) => { const d = (r.to + r.land) / 2 + (s > 0 ? 2.5 : -2) + (i % 3), x = s * 16.9; return [x, land(x, d) - 0.1, -d, Math.atan2(-0.8, -s * 0.6), 0.92 + 0.2 * hash(i, s + 2)]; }) : [])));
    // Tires stacked on the outside of every bend, flags in the wind along the straight.
    const tires = new T.Group(), flags = new T.Group(), rope = [];
    for (let i = 0; i < 3; i++) part(tires, S.kit.turned([[0.2, -0.13], [0.42, -0.14], [0.5, -0.07], [0.5, 0.07], [0.42, 0.14], [0.2, 0.13]], 12), m("#ffffff", 0.85), [0, 0.15 + i * 0.29, 0], [0, 0, Math.PI / 2]);
    for (let d = 14; d < END - 8; d += 1.05) { const bent = road.x(d + 2) - 2 * road.x(d) + road.x(d - 2); if (Math.abs(bent) > 0.1 && !hall(d) && !jump(d)) rope.push([road.x(d) - Math.sign(bent) * 6.05, land(road.x(d) - Math.sign(bent) * 6.05, d), -d, d, 1, [col("#2b2f36"), col("#e8452f"), col("#fff6e2")][Math.floor(d / 1.05) % 3]]); }
    many(bake(tires, coat(0.85)), rope);
    part(flags, new T.BoxGeometry(0.09, 4.3, 0.09), m("#fff6e2", 0.5), [0, 2.15, 0]);
    part(flags, new T.PlaneGeometry(1.6, 0.95, 9, 2), m("#ffffff", 0.7), [0.85, 3.75, 0]);
    const poles = [], gay = ["#e8452f", "#ffcb2e", "#2f8be0", "#3fae5a", "#ff7fae"].map(col);
    for (let d = BACK + 4, i = 0; d < LONG; d += 6.5) for (const s of [1, -1]) if (!hall(d) && !jump(d) && !home(d) && !rope.some((r) => Math.abs(-r[2] - d) < 1.2 && Math.sign(r[0] - road.x(d)) === s)) poles.push([road.x(d) + s * 6.0, road.y(d) - 0.1, -d, s > 0 ? 0 : 0, 1, gay[i++ % 5]]);
    many(bake(flags, MOVES.cloth()), poles);
    // Between two walls he drives through a gate. When he halts before the next wall it is behind whoever looks: nothing stands before the question.
    const gate = gateOf(P, m), into = P.gate === "ribs" ? 14.2 : P.gate === "rings" ? 14.4 : 16.4, doors = ramps.flatMap((r) => { const d = r && r.from + into; if (!r || d > END - 14 || r.land > r.from + 15) return []; const dx = (road.x(d + 1) - road.x(d - 1)) / 2; return [[road.x(d), road.y(d), -d, -Math.atan(dx), 1]]; });
    many(bake(gate, P.gate === "rings" ? MOVES.glow() : coat(0.85)), doors, { shadow: false });
    const { sky, clouds } = heaven(P, rnd), aloft = floatOf(P, m);
    g.add(sky);
    { const up = field(sky, bake(aloft, MOVES.floats()), [[-9, 26, -74, 0.4, 1.25], [13, 33, -96, 2, 1.35], [-27, 34, -100, 1, 1.5], [33, 22, -84, 3, 1.3], [4, 44, -112, 5, 1.2]], { shadow: false, behind: 999, ahead: 999 }); up.receiveShadow = false; }
    // What the air carries: dust, pollen, snow, small stars. It stays around him and drifts by.
    {
      const A = P.air, p = [], b = new T.BufferGeometry(), size = [34, 13, 46];
      for (let i = 0; i < A.n; i++) p.push(rnd() * size[0], rnd() * size[1], rnd() * size[2]);
      b.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      const mote = new T.PointsMaterial({ color: col(A.color), size: A.size, map: dots(16, (x, y) => [1, 1, 1, clamp((0.5 - Math.hypot(x - 0.5, y - 0.5)) * 5, 0, 1)]), transparent: true, depthWrite: false, opacity: 0.85 });
      alive(mote, `transformed = vec3(mod(position.x + uT * ${A.wind[0].toFixed(2)} + sin(uT * 0.8 + position.z) * 0.6, ${size[0]}.0) - ${size[0] / 2}.0, mod(position.y + uT * ${A.wind[1].toFixed(2)}, ${size[1]}.0), -uFar - ${size[2]}.0 + 8.0 + mod(position.z + uFar, ${size[2]}.0));`);
      const air = new T.Points(b, mote);
      air.frustumCulled = false;
      g.add(air);
    }

    // ---------- walls, boards, ramps, cars ----------
    const cube = box(0.77, 0.745, 0.64, 0.1, 1), bricks = new T.InstancedMesh(cube, paint("#ffffff", 0.42, 0), rows.length * 27), wood = m("#e2b271", 0.75);
    bricks.castShadow = bricks.receiveShadow = true;
    bricks.frustumCulled = false;
    g.add(bricks);
    const parked = [], cheerers = FANS.map((make) => { const one = new T.Group(); make(one, m); return bake(one, MOVES.fans()); }), stand = [1, -1].map((s) => bake(standOf(s, P, m), coat(0.7))), bulbs = MOVES.lamps();
    const coats = ["#ff6a4d", "#ffd23c", "#4aa8ff", "#5cc46a", "#ff8fc0", "#b98cff", "#ffffff", "#ffa23c"].map(col);
    // A few of them sit on the board, the others in the stands.
    const seats = (to, list) => FANS.forEach((_, f) => { const mine = list.filter((_, i) => i % 2 === f); if (!mine.length) return; const c = new T.InstancedMesh(cheerers[f].geometry, cheerers[f].material, mine.length); mine.forEach(([x, y, z, a, k], i) => { dummy.position.set(x, y, z); dummy.rotation.set(0, a, 0); dummy.scale.setScalar(k); dummy.updateMatrix(); c.setMatrixAt(i, dummy.matrix); c.setColorAt(i, coats[Math.floor(rnd() * 8)]); }); c.frustumCulled = false; c.castShadow = false; c.receiveShadow = true; to.add(c); });
    const rests = halls.map((s) => {
      const h = new T.Group(), list = [];
      h.position.set(road.x(clamp(s, 0, LONG)), 0, -s + 5.6);
      for (const one of stand) { const c = new T.Mesh(one.geometry, one.material); c.castShadow = c.receiveShadow = true; h.add(c); }
      for (const side of [1, -1]) for (let q = 0; q < 4; q++) for (let i = 0; i < 11; i++) if (rnd() > 0.16) list.push([side * (7.05 + q * 1.05), 0.5 + q * 0.75, -5.9 + i * 1.18 + (rnd() - 0.5) * 0.3, side * -1.05, 0.92 + rnd() * 0.24]);
      list.sort(() => rnd() - 0.5);
      seats(h, list);
      g.add(h);
      return { group: h, at: s };
    });
    const row = rows.map((r, i) => {
      const z = -stops[i], h = new T.Group(), walls = [];
      h.position.z = z;
      g.add(h);
      const n = r.faces.length, x0 = (k) => (k - (n - 1) / 2) * LANE, frame = new T.Group();
      r.faces.forEach((face, k) => {
        const w = new T.Group();
        w.position.set(x0(k), 0, 0);
        h.add(w);
        part(frame, box(2.62, 0.12, 0.9, 0.05, 2), m("#26333d", 0.6), [x0(k), 0.05, 0]);
        for (const s of [1, -1]) { part(frame, bar(0.1, 2.66, 0.03, 14), wood, [x0(k) + s * 1.27, 1.33, 0]); part(frame, new T.SphereGeometry(0.17, 14, 10), m("#ffb52e", 0.35), [x0(k) + s * 1.27, 2.72, 0]); }
        const sign = new T.Group();
        sign.position.set(0, HIGH / 2 + 0.06, 0.42);
        if (face) sign.add(face);
        w.add(sign);
        walls.push({ group: w, sign, x: x0(k), hit: 0, push: 0, down: 0 });
      });
      h.add(bake(frame, coat(0.6)));
      // The board hangs over the road like the big screen of an arena: he drives under it. There are two of it: a phone held upright has room above, so there it is higher (tall, below).
      const board = new T.Group(), W = 8.3;
      board.position.z = -1.1;
      board.frames = HIGHS.map((H) => {
        const f = new T.Group(), b = new T.Group(), lamp = new T.Group(), gold = m("#ffb52e", 0.35);
        part(b, box(W, H, 0.24, 0.16, 3), m("#15405a", 0.55));
        for (const s of [1, -1]) {
          part(b, box(W + 0.5, 0.3, 0.4, 0.12, 2), gold, [0, s * (H / 2 + 0.08), 0]);
          part(b, box(0.3, H + 0.4, 0.4, 0.12, 2), gold, [s * (W / 2 + 0.1), 0, 0]);
          for (let q = 0; q < 6; q++) part(b, bar(0.24, (3.5 + H) / 6, 0.03, 14), m(q % 2 ? "#fff6e2" : P.kerb[0], 0.5), [s * (W / 2 + 0.52), H / 2 + 0.1 - ((3.5 + H) / 6) * (q + 0.5), 0]);
          // Two searchlights at the corners.
          part(b, box(1.25, 0.72, 0.4, 0.1, 2), m("#26333d", 0.5), [s * (W / 2 - 0.35), H / 2 + 0.68, 0], [-0.12, 0, 0]);
          for (const x of [-0.29, 0.29]) part(lamp, new T.SphereGeometry(0.24, 12, 8), m("#fff6c9", 0.3), [s * (W / 2 - 0.35) + x, H / 2 + 0.68, 0.17], [0, 0, 0], [1, 1, 0.5]);
        }
        const dot = (x, y) => part(lamp, new T.SphereGeometry(0.085, 7, 5), m("#fff0a8", 0.3), [x, y, 0.21]);
        for (let q = 0; q < 14; q++) for (const s of [1, -1]) dot((q / 13 - 0.5) * (W + 0.1), s * (H / 2 + 0.08));
        for (let q = 1; q < Math.round(H * 1.6); q++) for (const s of [1, -1]) dot(s * (W / 2 + 0.1), (q / Math.round(H * 1.6) - 0.5) * H);
        f.add(bake(b, coat(0.5)));
        const on = bake(lamp, bulbs);
        on.castShadow = on.receiveShadow = false;
        f.add(on);
        seats(f, [-2.7, -1.35, 0, 1.35, 2.7].map((x, q) => [x, H / 2 + 0.2, 0, (q - 2) * -0.12, 1.12]));
        board.add(f);
        return f;
      });
      if (r.board) {
        const over = (r.board.userData.room || new T.Box3().setFromObject(r.board).getSize(new T.Vector3()).x) / 7.9;
        r.board.position.z = 0.2;
        board.add(r.board);
        board.small = Math.min(1, 1 / over); // A long word stays between the posts.
        board.big = Math.min(HIGHS[1] / HIGHS[0], 1 / over); // So much bigger is what stands on the high one.
      }
      h.add(board);
      const p = ramps[i];
      if (p) {
        const up = rampOf(p.high, m);
        up.position.set(0, 0, z - (p.from - stops[i]));
        g.add(up);
        for (let c = 0; c < p.cars; c++) parked.push([((c * 7) % 3 - 1) * 0.12, 0, -(p.to + 1.7 + c * 1.25), (Math.PI / 2) * (c % 2 ? 1 : -1), 1, col(CARS[(parked.length * 3 + 1) % 5])]);
        p.up = up;
      }
      return { group: h, walls, board, at: stops[i], ramp: p, x0 };
    });
    many(bake(carOf(), coat(0.35)), parked);
    // An arch with checks behind the start, and one at the end to drive under.
    for (const [at, post, beam] of [[-3.5, "#2a6fbd", "#e8452f"], [END, "#e8452f", "#2a6fbd"]]) {
      const gate = new T.Group();
      for (const s of [1, -1]) { part(gate, bar(0.34, 5.4, 0.08, 20), m(post, 0.45), [s * 5.6, 2.7, 0]); for (const y of [0.9, 2.4, 3.9]) part(gate, bar(0.36, 0.5, 0.06, 20), m("#fff6e2", 0.5), [s * 5.6, y, 0]); part(gate, new T.SphereGeometry(0.5, 20, 14), m("#ffcb2e", 0.3), [s * 5.6, 5.7, 0]); }
      part(gate, box(11.6, 1.5, 0.4, 0.2, 3), m(beam, 0.45), [0, 5.2, 0]);
      for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) for (const s of [1, -1]) part(gate, new T.BoxGeometry(0.66, 0.6, 0.08), (i + j) % 2 ? m("#ffffff", 0.6) : m("#26333d", 0.6), [-4.95 + i * 0.66, 4.9 + j * 0.6, 0.2 * s]);
      const whole = bake(gate, coat(0.5));
      whole.position.set(road.x(clamp(at, 0, LONG)), 0, -at);
      g.add(whole);
    }

    // ---------- soft blocks: they stand, wobble, and fly ----------
    const stones = [], tone = new T.Color();
    row.forEach((r, i) => r.walls.forEach((w, k) => { for (let n = 0; n < 9; n++) { const j = Math.floor(n / 3), q = n % 3, id = i * 27 + k * 9 + n, s = { id, home: [w.x + (q - 1) * 0.79, 0.48 + j * 0.76, -stops[i]], p: new T.Vector3(), v: new T.Vector3(), r: new T.Euler(), w: new T.Vector3(), loose: 0, wall: w }; s.p.set(...s.home); stones.push(s); bricks.setColorAt(id, tone.copy(col(TONES[k % 4][(j + q) % 2]))); } }));
    for (let i = 0; i < bricks.count; i++) { dummy.position.set(0, -50, 0); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(0.001); dummy.updateMatrix(); bricks.setMatrixAt(i, dummy.matrix); }
    const place = (s) => { dummy.position.copy(s.p); dummy.rotation.copy(s.r); dummy.scale.setScalar(s.loose > 2.4 ? Math.max(0.001, 1 - (s.loose - 2.4) / 0.5) : 1); dummy.updateMatrix(); bricks.setMatrixAt(s.id, dummy.matrix); };
    stones.forEach(place);
    const live = () => stones.filter((s) => s.loose || s.wall.push || s.wall.dirty);
    let held = null, seen = -99, loud = 0.15;
    const api = {
      group: g, rows: row, stops, ramps, END, STAND, LANE, road, ground, sky, place: P, name, clouds,
      // The high boards, or the low ones: as he holds the phone.
      tall(yes) {
        if (yes === held) return;
        held = yes;
        for (const { board: b } of row) { b.position.y = 3.45 + HIGHS[+yes] / 2; b.frames.forEach((f, i) => (f.visible = i === +yes)); b.k = (yes ? b.big : b.small) || 1; for (const c of b.children) if (!b.frames.includes(c)) c.scale.setScalar(b.k); }
      },
      // How loud the crowd is, from 0 to 1: they jump and wave.
      cheer(much) { loud = much; },
      // He crashes through wall k of row i: everything flies on in the way he drives.
      burst(i, k, force = 1) {
        const w = row[i].walls[k];
        w.gone = true;
        for (const s of stones) if (s.wall === w) { s.loose = 0.001; const dx = (s.p.x - w.x) * 2.4, dy = s.p.y; s.v.set(dx + (rnd() - 0.5) * 3, 3.4 + dy * 1.9 + rnd() * 2.6, -(7 + rnd() * 6)).multiplyScalar(force); s.w.set((rnd() - 0.5) * 12, (rnd() - 0.5) * 12, (rnd() - 0.5) * 12); }
      },
      // The wrong one gives a little and throws him back; then it folds down out of the way.
      bump(i, k) { row[i].walls[k].hit = 1; },
      fold(i, k) { row[i].walls[k].fold = true; },
      step(dt, focus = 0) {
        for (const r of row) for (const w of r.walls) {
          if (w.hit) { w.hit = Math.max(0, w.hit - dt / 0.7); w.push = Math.sin((1 - w.hit) * Math.PI * 3) * w.hit * 0.34; w.dirty = true; } else if (w.push) { w.push = 0; w.dirty = true; }
          if (w.fold && w.down < 1) { w.down = Math.min(1, w.down + dt / 0.45); w.dirty = true; }
          w.sign.position.z = 0.42 - w.push;
          w.sign.scale.setScalar(Math.max(0.001, 1 - soft(0, 0.7, w.down)));
          w.sign.visible = !w.gone && w.down < 1 && r.at < focus + 62; // From far away a number is only a few points.
        }
        let some = false;
        for (const s of live()) {
          some = true;
          if (s.loose) {
            s.loose += dt;
            s.v.y -= 17 * dt;
            s.p.addScaledVector(s.v, dt);
            const floor = ground(-s.p.z) + 0.36;
            if (s.p.y < floor && s.v.y < 0) { s.p.y = floor; s.v.y *= -0.42; s.v.x *= 0.7; s.v.z *= 0.7; s.w.multiplyScalar(0.6); }
            s.r.set(s.r.x + s.w.x * dt, s.r.y + s.w.y * dt, s.r.z + s.w.z * dt);
            if (s.loose > 2.95) { s.loose = 0; s.p.y = -60; }
          } else { const lean = s.wall.push * (s.home[1] / 2.2); s.p.set(s.home[0], s.home[1] * (1 - s.wall.down) - s.wall.down * 1.2, s.home[2] - lean); s.r.set(-s.wall.push * 0.3, 0, 0); }
          place(s);
        }
        for (const r of row) for (const w of r.walls) w.dirty = w.hit > 0 || (w.fold && w.down < 1);
        if (some) bricks.instanceMatrix.needsUpdate = true;
        now.uT.value = (now.uT.value + dt) % 3600;
        now.uJoy.value += (loud - now.uJoy.value) * (1 - Math.exp(-4 * dt));
        now.uFar.value = focus;
        // Only what is near is drawn.
        for (const r of row) { r.group.visible = r.at > focus - 14 && r.at < focus + 95; for (const c of r.board.children) if (!r.board.frames.includes(c) && !c.userData.shut) c.visible = r.at < focus + 62; }
        for (const r of rests) r.group.visible = r.at > focus - 16 && r.at < focus + 90;
        for (const r of ramps) if (r) r.up.visible = r.to > focus - 14 && r.from < focus + 95;
        if (Math.abs(focus - seen) > 6) { seen = focus; for (const f of fields) f.near(focus); }
        sky.position.set(0, 0, -focus);
        clouds.forEach((c, i) => (c.position.x += dt * (0.25 + (i % 3) * 0.1)));
      },
    };
    api.tall(false);
    return api;
  }

  // ---------- what stands on walls and boards ----------
  // Digits and letters as solid shapes with a dark side: the same outlines as the letters of the lessons.
  const CREAM = "#fffaf0", INK = "#17324d", kept = new Map();
  function sign(text, high = 1.5, color = CREAM, wide = 2, side = INK) {
    const key = text + "|" + color + "|" + side;
    if (!kept.has(key)) {
      const { shapes, w } = S.outline(String(text)), g = new T.ExtrudeGeometry(shapes, { depth: 150, bevelEnabled: true, bevelThickness: 26, bevelSize: 22, bevelOffset: -4, bevelSegments: 3, curveSegments: 8 });
      g.translate(-w / 2, /[a-z]/.test(text) ? -290 : -358, 0);
      g.scale(0.001, 0.001, 0.001);
      kept.set(key, { g, w: w / 1000, mats: [paint(color, 0.35), paint(side, 0.5)] });
    }
    const { g, w, mats } = kept.get(key), h = new T.Group(), k = Math.min(high / 0.72, wide / w);
    part(h, g, mats).scale.setScalar(k);
    h.userData.wide = w * k;
    return h;
  }
  // A word in the colours of the lessons: vowels blue, the others red. parts: its sounds.
  function word(parts, high, wide) {
    const g = new T.Group(), list = parts.map((p) => sign(p, high, /^[aeiou]$/i.test(p) ? "#2a6fbd" : "#d9432f", 99, "#7a2f22")), w = list.reduce((n, l) => n + l.userData.wide, 0), k = Math.min(1, wide / w);
    let x = -w / 2;
    for (const l of list) { l.position.x = x + l.userData.wide / 2; x += l.userData.wide; g.add(l); }
    g.scale.setScalar(k);
    g.userData.items = list;
    return g;
  }
  const wideOf = (o) => o.userData.items.reduce((n, l) => n + l.userData.wide, 0) * o.scale.x;
  const card = (w, h, color = CREAM) => { const g = new T.Group(); part(g, box(w, h, 0.12, 0.1, 2), paint(color, 0.6, 0)); return g; }, put = (to, o, x = 0, y = 0, z = 0.08, k = 1) => { const h = new T.Group(); h.position.set(x, y, z); h.scale.setScalar(k); h.add(o); to.add(h); return h; };
  const COLORS = ["#ffcb2e", "#ff7a45", "#5cc46a", "#4aa8ff", "#ff7fae"];
  // One thing to count: a ball, a gem, a star, a cog.
  const makers = {
    ball(g, c) { part(g, new T.SphereGeometry(0.36, 26, 18), c); part(g, new T.TorusGeometry(0.362, 0.035, 8, 34), paint("#fffaf0", 0.4), [0, 0, 0], [0.5, 0.4, 0]); },
    gem(g, c) { part(g, new T.CylinderGeometry(0.24, 0.4, 0.2, 8), c, [0, 0.16, 0]); part(g, new T.ConeGeometry(0.4, 0.46, 8), c, [0, -0.17, 0], [Math.PI, 0, 0]); },
    star(g, c) { const p = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.2 : 0.42; p.push([Math.cos(a) * r, Math.sin(a) * r]); } part(g, sheet(p, 0.12, 0.05), c); },
    cog(g, c) { const p = []; for (let i = 0; i < 32; i++) { const a = ((i + 0.5) / 32) * Math.PI * 2, r = i % 4 < 2 ? 0.4 : 0.31; p.push([Math.cos(a) * r, Math.sin(a) * r]); } const s = new T.Shape(p.map((q) => new T.Vector2(...q))), h = new T.Path(); h.absarc(0, 0, 0.13, 0, Math.PI * 2, true); s.holes.push(h); part(g, sheet(s, 0.14, 0.03), c); },
  };
  function good(kind, color) { const g = new T.Group(); makers[kind](g, paint(color, 0.28, kind === "cog" ? 0.3 : 0.05)); fuse(g); return g; }
  // n things in rows of five; two, three, four and five like on a die when all fit in one look.
  const DICE = { 1: [[0, 0]], 2: [[-0.6, 0.35], [0.6, -0.35]], 3: [[-0.95, -0.55], [0, 0.55], [0.95, -0.55]], 4: [[-0.7, 0.58], [0.7, 0.58], [-0.7, -0.58], [0.7, -0.58]], 5: [[-1.1, 0.62], [1.1, 0.62], [0, 0], [-1.1, -0.62], [1.1, -0.62]] };
  const rowsOf = (n, per) => Array.from({ length: n }, (_, i) => [((i % per) - (Math.min(n, per) - 1) / 2) * 0.98, (Math.ceil(n / per) - 1) / 2 - Math.floor(i / per)]);
  function group(n, { kind = "ball", color = 0, dice = false, size = 1, per = 5 } = {}) {
    const g = new T.Group(), items = (dice && DICE[n] ? DICE[n] : rowsOf(n, per)).map(([x, y]) => { const t = good(kind, COLORS[color % 5]); t.position.set(x * size, y * size, 0.1); t.scale.setScalar(size); t.userData = { x: x * size, y: y * size, size }; g.add(t); return t; });
    g.userData.items = items;
    return g;
  }
  // Ones as single cubes, ten as a rod, a hundred as a plate, a thousand as a big cube: all of the same little cubes, so that he sees how much more it is.
  function blocks(n) {
    const g = new T.Group(), items = [], K = n > 1000 ? Math.floor(n / 1000) : 0, H = Math.floor((n - K * 1000) / 100), Z = Math.floor((n % 100) / 10), E = n % 10, u = 0.215, line = paint("#1b3a5c", 0.6), color = { 1: "#ffcb2e", 10: "#4aa8ff", 100: "#ff7a45", 1000: "#5cc46a" };
    const add = (worth, x, y, k = 1, pale = 0) => {
      const [w, h, d] = { 1: [1, 1, 1], 10: [1, 10, 1], 100: [10, 10, 1], 1000: [10, 10, 10] }[worth], o = new T.Group();
      part(o, box(w * u, h * u, d * u, 0.035, 2), paint(pale ? "#ffa873" : color[worth], 0.35));
      for (let i = 1; i < h; i++) part(o, box(w * u + 0.004, 0.014, d * u + 0.006, 0.003, 1), line, [0, (i - h / 2) * u, 0]);
      for (let i = 1; i < w; i++) part(o, box(0.014, h * u + 0.004, d * u + 0.006, 0.003, 1), line, [(i - w / 2) * u, 0, 0]);
      for (let i = 1; i < d; i++) part(o, box(w * u + 0.004, h * u + 0.004, 0.014, 0.003, 1), line, [0, 0, (i - d / 2) * u]);
      fuse(o);
      if (d > 1) o.rotation.set(0.4, -0.6, 0);
      o.position.set(x, y, d > 1 ? 0.75 * k : 0.12);
      o.scale.setScalar(k);
      o.userData = { x, y, size: k, worth };
      g.add(o);
      items.push(o);
    };
    // Only thousands, or only hundreds: two rows of five.
    for (const [many, worth, big, small, apart] of [[K, 1000, 0.42, 0.33, 1.34], [H, 100, 0.52, 0.48, 1.2]]) if (many > 1 && many * worth === n) {
      const two = many > 5;
      for (let i = 0; i < many; i++) add(worth, ((i % 5) - (Math.min(many, 5) - 1) / 2) * apart, two ? (i < 5 ? 0.57 : -0.57) : 0, two ? small : big);
      Object.assign(g.userData, { items, wide: Math.min(many, 5) * apart });
      return g;
    }
    // Else side by side; the plates stand one behind the other.
    const two = K > 2, cube = two ? 1.2 : 1.95, step = Math.min(0.5, 1.5 / Math.max(1, H - 1)), wide = (two ? Math.ceil(K / 2) : K) * cube + (H ? 2.15 + (H - 1) * step + 0.3 : 0) + Z * 0.36 + (E ? 0.75 : 0), k = Math.min(1, (K ? 7.2 : 7.6) / Math.max(1, wide));
    let x = -wide / 2;
    for (let i = 0; i < K; i++) add(1000, x + cube * ((two ? Math.floor(i / 2) : i) + 0.5) - 0.04, two ? (i % 2 ? -0.58 : 0.58) : 0, two ? 0.36 : 0.62);
    x += (two ? Math.ceil(K / 2) : K) * cube;
    for (let i = 0; i < H; i++) { add(100, x + 1.075, 0, 1, i % 2); items[items.length - 1].position.z += (H - i) * 0.03 - 0.06; x += i < H - 1 ? step : 2.45; }
    for (let i = 0; i < Z; i++) { add(10, x + 0.18, 0); x += 0.36; }
    if (E) x += 0.12;
    for (let i = 0; i < E; i++) add(1, x + 0.16 + (i % 2) * 0.3, -1.075 + u / 2 + Math.floor(i / 2) * 0.3);
    for (const o of items) { const q = o.userData; o.position.x *= k; o.position.y *= k; o.scale.multiplyScalar(k); Object.assign(q, { x: o.position.x, y: o.position.y, size: q.size * k }); }
    Object.assign(g.userData, { items, wide: wide * k });
    return g;
  }
  // Numbers in a row on cards, one of them missing.
  function path(list) {
    const g = new T.Group(), items = [], w = Math.min(1.86, 7.7 / list.length);
    list.forEach((n, i) => {
      const c = new T.Group(), x = (i - (list.length - 1) / 2) * w;
      part(c, box(w * 0.9, 1.9, 0.12, 0.1, 2), paint(n === null ? "#ffcb2e" : "#fffaf0", 0.5));
      const s = sign(n === null ? "?" : n, Math.min(1.15, w * 0.62), n === null ? "#e8452f" : "#2a6fbd", w * 0.76);
      s.position.z = 0.07;
      c.add(s);
      c.position.set(x, 0, 0);
      c.userData = { x, y: 0, size: 1, n, sign: s };
      g.add(c);
      items.push(c);
    });
    g.userData.items = items;
    return g;
  }
  // What stands on a wall. pic(name): the picture of a thing, about one unit big.
  function faceOf(f, pic) {
    if (f.text) { const letters = /[a-z]/.test(f.text); if (!letters) return sign(f.text, 1.5); const long = f.text.length > 2, g = card(long ? 2.3 : 1.85, 1.95); put(g, word(f.parts || [...f.text], 1.28, long ? 2.05 : 1.65)); return g; }
    const g = card(2.05, 2.0);
    // A line that he reads: one sits on the other.
    if (f.pair) { put(g, pic(f.pair[1]), 0, -0.4, 0.09, 1.2); put(g, pic(f.pair[0]), 0, 0.42, 0.2, 1.08); return g; }
    if (f.group) { const n = group(f.group, { ...f, dice: true, per: 3 }); g.userData.items = n.userData.items; put(g, n, 0, 0, 0.06, f.group > 9 ? 0.48 : 0.6); } else put(g, pic(f.picture || f.thing), 0, 0, 0.09, 1.75);
    return g;
  }
  // The board over a row. steps: what hops, one after the other, and what is said with it when he needs help.
  function board(b, { pic, name, sounds }) {
    const g = new T.Group(), steps = [], hop = (nodes, say) => steps.push({ nodes: [nodes].flat(), say }), count = (items, from = 0) => items.forEach((o, i) => hop(o, name(from + i + 1)));
    // Tens and hundreds one by one, the ones together; from ten to twenty each by itself. from: what was there already.
    const pile = (items, from = 0, single = false) => {
      let n = from;
      const ones = items.filter((o) => o.userData.worth === 1);
      for (const o of items) if (o.userData.worth > 1 || single) hop(o, name((n += o.userData.worth)));
      if (!single && ones.length) hop(ones, name(n + ones.length));
    };
    // How much a number is: things to count, or cubes; a big one place by place: three hundred, forty, seven.
    const amount = (to, n) => {
      if (n <= 10) { const [o, k] = things(n, 7, 2.3, b); put(to, o, 0, 0, 0.08, k); return count(o.userData.items); }
      const o = blocks(n), items = o.userData.items, places = [1000, 100, 10, 1].map((w) => items.filter((q) => q.userData.worth === w)).filter((l) => l.length);
      put(to, o, 0, 0, 0.08, 1.05);
      if (n < 100 || places.length < 2) return pile(items, 0, n < 20);
      for (const l of places) hop(l, name(l.length * l[0].userData.worth));
      hop(items, name(n));
    };
    // The second look, when he was not right: it takes the place of what stands there now.
    const second = (icon) => { const show = new T.Group(); show.visible = false; g.add(show); Object.assign(g.userData, { icon, show }); return show; };
    const speaker = (x, k = 1) => { const s = new T.Group(), y = paint("#ffcb2e", 0.4); part(s, sheet([[-0.75, -0.3], [-0.38, -0.3], [0.05, -0.72], [0.05, 0.72], [-0.38, 0.3], [-0.75, 0.3]], 0.16, 0.05), paint(CREAM, 0.45)); g.userData.waves = [0.45, 0.8].map((r) => { const a = part(s, new T.TorusGeometry(r, 0.075, 10, 24, 1.5), y, [0.12, 0, 0.05], [0, 0, -0.75]); a.userData.moves = true; return a; }); return put(g, s, x, 0, 0.12, k); };
    const things = (n, wide, high, more) => { const o = group(n, more), rows = Math.ceil(n / 5), k = Math.min(1, wide / (Math.min(n, 5) * 0.98), high / rows); return [o, k]; };
    ({
      target() { put(g, sign(b.n, 1.8), 0, 0, 0.1); },
      group() { const [o, k] = things(b.n, 7, 2.3, { ...b, dice: b.dice }); put(g, o, 0, 0, 0.08, k); count(o.userData.items); },
      blocks() { amount(g, b.n); },
      // What he loads himself. load(n): so much lies there now. Ten ones are one rod, ten rods are one plate. Gives back the group with its pieces.
      load() { g.userData.room = b.worths.at(-1) < 1000 ? 6 : 7.9; g.userData.load = (n) => { if (!n) return null; const few = b.worths.length < 2, [o, k] = few ? things(n, 7, 2.3, b) : [blocks(n), 1.05]; return Object.assign(put(g, o, 0, 0, 0.08, k), { userData: o.userData }); }; },
      // Ten places: how many are still empty?
      frame() { const c = card(5.4, 2.4, "#2c6a84"), hole = paint("#1c4a5e", 0.6), rim = paint("#fffaf0", 0.45), free = []; put(g, c); rowsOf(10, 5).forEach(([x, y], i) => { const s = new T.Group(); part(s, new T.CylinderGeometry(0.42, 0.42, 0.05, 30), i < b.n ? hole : rim, [0, 0, 0], [Math.PI / 2, 0, 0]); part(s, new T.CylinderGeometry(0.36, 0.36, 0.06, 30), hole, [0, 0, 0.01], [Math.PI / 2, 0, 0]); const p = put(c, fuse(s), x * 1.03, y * 1.1, 0.09); if (i < b.n) put(p, good(b.kind, COLORS[b.color % 5]), 0, 0, 0.1, 0.82); else free.push(p); }); count(free); },
      // So many things, and so many friends to share them with. The second look: everyone has his own.
      share() {
        const w = 7.8 / b.k, wide = Math.min(w - 0.25, 3.5), each = b.n / b.k, all = put(g, group(b.n, { ...b, per: 12 }), 0, 0.68, 0.1, Math.min(0.95, 7.5 / (b.n * 0.98))), dealt = second([all]);
        ["dog", "cat", "pig"].slice(0, b.k).forEach((who, i) => { const x = (i - (b.k - 1) / 2) * w, q = group(each, { ...b, per: 5 }); put(g, card(wide, 1.3, "#2c6a84"), x, -0.52); put(g, pic(who), x - wide / 2 + 0.55, -0.5, 0.2, 1.05); put(dealt, q, x + 0.5, -0.52, 0.12, Math.min(0.72, (wide - 1.2) / (each * 0.98))); count(q.userData.items); });
      },
      plus() {
        const at = [-2.15, 2.15], sides = [b.a, b.b].map((n, i) => {
          const c = card(3.55, 2.4, "#2c6a84");
          put(g, c, at[i]);
          const cubes = b.blocks && blocks(n), [o, k] = cubes ? [cubes, Math.min(0.68, 3.2 / cubes.userData.wide)] : things(n, 3.1, 1.25, { ...b, color: b.color + i });
          put(c, o, 0, 0.38, 0.08, k);
          put(c, sign(n, 0.62, "#ffcb2e"), 0, -0.78, 0.08);
          return o.userData.items;
        });
        put(g, sign("+", 1.0), 0, 0, 0.1);
        if (b.blocks) { hop(sides[0], name(b.a)); if (b.b < 100 || b.b % 100 === 0) pile(sides[1], b.a, b.b < 10); else hop(sides[1], name(b.a + b.b)); } else if (b.a > 5) { hop(sides[0], name(b.a)); count(sides[1], b.a); } else count(sides.flat());
      },
      minus() {
        const cubes = b.blocks && blocks(b.a), [o, k] = cubes ? [cubes, Math.min(0.95, 4.2 / cubes.userData.wide)] : things(b.a, 4.4, 2.2, b), items = o.userData.items, worth = b.b < 10 ? 1 : 10;
        put(g, o, -1.6, 0, 0.08, k);
        // The sum beside it, as wide as the numbers are.
        const sum = [sign(b.a, 0.95, "#ffcb2e", 99), sign("−", 0.95), sign(b.b, 0.95, "#ffcb2e", 99)], long = sum.reduce((n, q) => n + q.userData.wide + 0.14, -0.14), fit = Math.min(1, 3 / long);
        sum.reduce((x, q) => { put(g, q, x + (q.userData.wide / 2) * fit, 0, 0.1, fit); return x + (q.userData.wide + 0.14) * fit; }, 2.45 - (long * fit) / 2);
        const gone = (g.userData.leave = cubes ? items.filter((q) => q.userData.worth === worth).slice(-b.b / worth) : items.slice(-b.b)), left = items.filter((q) => !gone.includes(q)); // These fly away while it is asked.
        if (cubes) pile(left); else count(left);
        // The same room on both sides, however long the sum is: it stands in the middle of the board, with air to the posts.
        const all = new T.Box3().setFromObject(g), mid = (all.min.x + all.max.x) / 2;
        for (const c of g.children) c.position.x -= mid;
        g.userData.room = all.max.x - all.min.x + 0.5;
      },
      groups() { const w = 7.8 / b.k; for (let i = 0; i < b.k; i++) { const c = card(w - 0.2, 2.3, "#2c6a84"), o = b.blocks ? blocks(b.n) : group(b.n, { ...b, dice: true }); put(g, c, (i - (b.k - 1) / 2) * w); put(c, o, 0, 0, 0.08, b.blocks ? 0.9 : Math.min(0.72, (w - 0.45) / (2 * Math.max(...o.userData.items.map((q) => Math.abs(q.position.x))) + 0.8))); hop(o.userData.items, name(b.n * (i + 1))); } },
      path() { const o = path(b.list); g.add(o); o.userData.items.forEach((c, i) => hop(c, b.list[i] === null ? [] : name(b.list[i]))); g.userData.hole = o.userData.items[b.hole]; },
      // Stairs, and a star on the highest: which is more?
      bigger() {
        const bars = new T.Group(), y = paint("#4aa8ff", 0.35), top = paint("#ffcb2e", 0.35);
        [0.5, 1.05, 1.6].forEach((h, i) => part(bars, box(0.62, h, 0.3, 0.08, 2), i === (b.small ? 0 : 2) ? top : y, [(i - 1) * 0.78, h / 2 - 1.1, 0.05]));
        put(g, bars); const s = good("star", "#ffcb2e"); s.position.set(b.small ? -0.78 : 0.78, b.small ? -0.24 : 0.86, 0.1); s.scale.setScalar(0.8); g.add(s);
        // For his second look: how much each number is, over its own wall.
        if (b.list) { const show = second([bars.parent, s]), k = b.list.length, w = 8 / k; b.list.forEach((n, i) => { const o = blocks(n); put(show, o, (i - (k - 1) / 2) * w, 0, 0.08, Math.min(0.9, (w - 0.5) / o.userData.wide)); hop(o.userData.items, name(n)); }); }
      },
      ear() { const s = speaker(0, 1.35); if (b.n) amount(second([s]), b.n); if (b.text) { const c = card(2.5, 2.4); second([s]).add(c); hop(put(c, word([b.text], 1.75, 2.1)), ["@" + b.text]); } },
      // A letter or a word to look at: its letters hop one after the other.
      letter() { const c = card(2.5, 2.4); g.add(c); hop(put(c, word([b.text], 1.75, 2.1)), []); },
      print() { const o = word(sounds(b.word), 1.5, 6.6), c = card(Math.max(3, wideOf(o) + 1), 2.35, "#fff3c9"); g.add(c); put(c, o, 0, 0, 0.08); o.userData.items.forEach((l) => hop(l, [])); },
      // A line to read. If it was not that picture, the sounds of the two things come one by one.
      line() {
        const list = b.words.map((w) => word(sounds(w), 1.2, 99)), gap = 0.42, long = list.reduce((n, o) => n + wideOf(o) + gap, -gap), k = Math.min(1, 7.7 / long);
        g.add(card(8.3, 2.1));
        let x = (-long * k) / 2;
        list.forEach((o, i) => { const w = wideOf(o) * k; put(g, o, x + w / 2, 0, 0.08, k); x += w + gap * k; if (b.words[i].length > 2 && i % 3 === 1) o.userData.items.forEach((l, q) => hop(l, ["@" + sounds(b.words[i])[q]])); });
      },
      picture() { const c = card(2.45, 2.4), h = put(g, c, b.speaks ? -0.8 : 0); put(c, pic(b.word), 0, 0, 0.1, 2.15); hop(h, [b.word]); if (b.speaks) speaker(1.75, 0.8); },
      word() { const parts = sounds(b.word), o = word(parts, 1.5, 6.6), c = card(Math.max(3, wideOf(o) + 1), 2.35); g.add(c); put(c, o, 0, 0, 0.08); o.userData.items.forEach((l, i) => hop(l, ["@" + parts[i]])); },
      slots() {
        const n = b.parts.length, w = 1.5, dots = b.where ? 1.5 : 0, x0 = -3.85 + 2.5 + 0.35, long = n * w + dots, start = x0 + (3.95 - x0 - long) / 2, c = card(2.4, 2.35, b.plain ? "#2c6a84" : CREAM);
        put(g, c, -3.85 + 1.2 + (long < 4 ? 0.35 : 0)); if (b.plain) speaker(-3.85 + 1.2 + (long < 4 ? 0.35 : 0), 1.1); else put(c, pic(b.word), 0, 0, 0.1, 2.05);
        b.parts.forEach((l, i) => { const now = i === b.at, x = start + w * (i + 0.5) + (b.where === "last" ? dots : 0), s = card(w - 0.18, 1.95, now ? "#ffcb2e" : "#2c6a84"); put(g, s, x); if (!now && (i < b.at || !b.where && b.parts.length > 1 && b.full)) put(s, faceLetter(l), 0, 0, 0.07); if (now) g.userData.hole = s; });
        if (b.where) for (let i = 0; i < 3; i++) part(g, new T.SphereGeometry(0.13, 14, 10), paint("#8fb6c6", 0.6), [start + (b.where === "last" ? 0 : w) + 0.32 + i * 0.42, -0.5, 0.1]);
      },
    })[b.show]();
    return { group: g, steps };
  }
  const faceLetter = (l) => { const g = card(1.24, 1.8); put(g, word([l], 1.05, 1.12)); return g; };
  S.road = { track, bake, dots, TONES, heaven, crowd, carOf, rampOf, THINGS, CARS, seeded, forget: () => kept.clear(), sign, word, card, group, blocks, path, good, board, faceOf, faceLetter, PLACES, NAMES, COLORS, LANE, STAND };
  if (typeof module === "object") module.exports = S;
})(typeof window === "object" ? window : globalThis);
