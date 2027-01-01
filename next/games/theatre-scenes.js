/* What is behind the curtain: eight places, each like scenery on a real stage. At the back a painted sky, before it two rounded cut-out layers that rise into place with depth between them, something that turns, real things at the sides, little things that move, its own light, and a stand that comes up under the one who performs.
   The one who performs is never hidden: what has depth stands behind it (z under -1.2) or out to the sides, and what moves flies round it. sceneShapes makes a whole place, beside the page. */
import { Color } from "../engine/three.js";
import { Part, ball, box, brick, can, disc, lathe, plate, rect, ring, sheet, star, tube } from "../engine/shape.js";
import { C, like } from "../engine/colors.js";
import { bush, flower, mushroom, stone, stump, tree } from "../engine/nature.js";
import { house, lighthouse, street, windmill } from "../engine/town.js";
import { cloud } from "../engine/life.js";

const Q = [0, 0, 0], CUT = { back: false, steps: 1, rim: 1 };
const felt = (c, g = 0.18) => like(C.felt, { c, g });
// Which places suit a thing, best first. A thing in none of them gets the next place in turn.
const HOMES = {
  sea: "duck fish sub ship tub bath fin crab shell frog log net", kitchen: "pan pot jam jug cup mug tin can egg nut bun lid milk fork",
  forest: "bug ant web fox bat rat yak pin log", castle: "dog king bell box crown chest flag gift hat map vest lamp", circus: "pig hen top drum ring hat wig fan bow",
  moon: "jet sun cog top ring star", meadow: "cat dog pig hen ram yak chick pup rug peg bag",
};
const TURN = ["meadow", "castle", "circus", "forest", "moon", "town", "kitchen"];
/** The place for this word: one that suits it and is not the one just seen; else the next in turn. show: a sail needs water, a drive needs a street. */
export function sceneFor(word, show, last, turn) {
  if (show === "sail") return "sea";
  if (show === "drive") return "town";
  const fits = Object.keys(HOMES).filter((k) => k !== last && HOMES[k].split(" ").includes(word));
  if (fits.length) return fits[0];
  let i = turn % TURN.length; while (TURN[i] === last) i = (i + 1) % TURN.length;
  return TURN[i];
}

// ---------- the painted sky: hung from y = 0, 3.55 long, 5.5 * q wide. Colours run from the floor (0) to the top (1). ----------
function sky(q, stops, glow = 0.34) {
  const list = stops.map(([v, c]) => [v, new Color(c)]), mixed = new Color();
  const at = (v) => { let i = 1; while (i < list.length - 1 && v > list[i][0]) i++; const [a, from] = list[i - 1], [b, to] = list[i]; return mixed.copy(from).lerp(to, Math.min(1, Math.max(0, (v - a) / (b - a)))); };
  return new Part("Stage", "press").add(sheet(2, 18, (u, v) => [(u - 0.5) * 5.6 * q, v * 3.6 - 3.55, 0], (x, y, z, u, v) => { const c = at(v); return [c.r, c.g, c.b]; }), like(like(C.white, "#ffffff"), { g: glow }));
}
const starPlate = (r) => plate(star(r, r * 0.5, r * 0.1), 0.04, Math.min(0.012, r * 0.1), CUT);
const stars = (p, q, list, c = "#ffe27a") => p.thing({ name: "Star" }, () => { for (const [x, y, k] of list) p.add(starPlate(0.13 * k), like(C.gold, { c, g: 0.85 }), [x * q, y, 0.05], [0, 0, x * 25]); });
const puffs = (p, q, list) => list.forEach(([x, y, k], i) => p.join(cloud({ seed: i + 1, wide: 2 }), [x * q, y, 0.14], Q, [k, k, k * 0.45]));
// A round sun or moon with a soft ring about it.
const orb = (p, name, x, y, r, c, halo) => p.thing({ name }, () => p.add(can(r * 1.35, 0.03, 0.012, 30), like(C.yellow, { c: halo, g: 0.75 }), [x, y, 0.04], [90, 0, 0]).add(can(r, 0.08, 0.03, 30), like(C.yellow, { c, g: 0.9 }), [x, y, 0.07], [90, 0, 0]));
// Its rays, which turn.
const rays = (r, c) => { const p = new Part("Sun"), ray = plate([[0, -0.055, 0.02], [r * 0.95, -0.012, 0.012], [r * 0.95, 0.012, 0.012], [0, 0.055, 0.02]], 0.03, 0.009, CUT); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, far = r * (i % 2 ? 1.12 : 1.3); p.add(ray, like(C.yellow, { c, g: 0.75 }), [Math.cos(a) * far * 0.45, Math.sin(a) * far * 0.45, 0], [0, 0, (a * 180) / Math.PI], [i % 2 ? 0.45 : 0.62, 1, 1]); } return p; };

// ---------- cut-out layers: a rounded board with a soft top edge ----------
// top(x): how high the edge stands at x. A pale rim runs along it, as on painted scenery.
function ridge(p, w, top, paint, z = 0, rim, n = 34) {
  const line = [...Array(n + 1)].map((_, i) => { const x = w / 2 - (w * i) / n; return [x, top(x), i && i < n ? 0 : 0.02]; });
  p.add(plate([[-w / 2, -0.12, 0.02], [w / 2, -0.12, 0.02], ...line], 0.08, 0.028, CUT), paint, [0, 0, z]);
  if (rim) p.add(tube(line.map(([x, y]) => [x, y - 0.015, z + 0.048]), 0.02, 0.02, { sides: 5, smooth: 1, caps: false }), rim);
}
const hills = (list, base) => (x) => list.reduce((y, [at, high, wide]) => Math.max(y, high * Math.exp(-(((x - at) / wide) ** 2))), base);

// ---------- the waves that slide up in front of the sea: low, so that nothing of an actor hides but its feet ----------
function waves(X, near) {
  const p = new Part("Water"), w = 1.93 * X, n = Math.round(w / 0.55), step = w / n, low = near ? 0.16 : 0.34, high = near ? 0.42 : 0.64;
  ridge(p, w, (x) => low + (high - low) * Math.sin(Math.PI * ((((x + w / 2) / step) % 1) * 0.86 + 0.07)) ** 1.6, like(C.water, { c: near ? "#1f93cc" : "#4dbbe2" }), 0, C.foam, n * 7);
  return p;
}

// A round stand: what comes up under the one who performs. h: how high.
const drum = (h, top, side, trim = C.gold, r = 0.95) => new Part("Stage", "press").add(lathe([[0, 0], [r * 1.08, 0, 0.03], [r, h - 0.05, 0.04], [0, h - 0.05]], 36), side).add(lathe([[0, h - 0.06], [r * 1.04, h - 0.06, 0.025], [r * 0.99, h, 0.025], [0, h]], 36), top).add(ring(r * 1.05, r * 0.98, 0.04, 0.015, 36), trim, [0, h - 0.07, 0]);

const fract = (v) => v - Math.floor(v), odd = (i) => fract(Math.sin(i * 91.7) * 437.5);
const wander = (o, i, t, X, low, high, z) => o.position.set(Math.sin(t * (0.23 + odd(i) * 0.2) + i * 2.4) * (X - 0.5), low + (high - low) * (0.5 + 0.5 * Math.sin(t * (0.5 + odd(i + 3) * 0.4) + i)), z);
const circle = (o, i, t, who, r, up, speed = 1.6) => o.position.set(who.x + Math.cos(t * speed + i * 1.57) * r, who.y + up + Math.sin(t * speed * 1.7 + i) * 0.35, who.z + 0.2 + Math.sin(t * speed + i * 1.57) * 0.45);
const sides = (make) => { make(-1); make(1); };
// Turning things: where on the painted sky (x as for the narrow opening, y from the top).
const onSky = (x, y, z = -2.3) => (t, X, o, turn) => { o.position.set((x * X) / 2.78, 3.55 + y, z); o.rotation.set(0, 0, turn(t)); };

// ---------- the eight places. X: half the width of the opening; who: where the one who performs stands, when there is one ----------
// move(i, t, X, who, o): sets o.position, o.scale, o.rotation of mover i at time t.
export const SCENES = {
  meadow: {
    sun: "#fff1cf", power: 1, beam: "#ffffff",
    blind(q) { const p = sky(q, [[0, "#e9f7d8"], [0.45, "#bfe8f4"], [1, "#4fa9e8"]]); orb(p, "Sun", 1.55 * q, -0.75, 0.26, "#ffd23c", "#ffe99a"); puffs(p, q, [[-1.45, -1.05, 0.46], [0.55, -0.7, 0.34]]); return p; },
    far(X) {
      const p = new Part("Hill"), top = hills([[-X * 0.55, 1.75, 1.3], [X * 0.6, 1.45, 1.2], [0, 0.95, 0.9]], 0.5), mill = windmill().still;
      ridge(p, 2 * X, top, felt("#86c76a"), 0, felt("#c6ec9a"));
      p.join(mill, [-X * 0.55, 1.5, 0.02], Q, [0.3, 0.3, 0.09]);
      return p;
    },
    near(X) {
      const p = new Part("Hill"), top = hills([[-X * 0.95, 1.05, 1], [-X * 0.15, 0.62, 0.9], [X * 0.85, 0.92, 1.1]], 0.3);
      ridge(p, 2 * X, top, felt("#4fa857"), 0, felt("#9fd86e"));
      for (let i = 0; i < 4; i++) p.join(bush({ seed: i }), [(i - 1.5) * X * 0.44, top((i - 1.5) * X * 0.44) - 0.3, 0], Q, [0.55, 0.55, 0.2]);
      return p;
    },
    turner: () => new Part("Windmill").join(windmill().sails, Q, Q, [0.3, 0.3, 0.12]),
    turn: (t, X, o) => { o.position.set(-X * 0.55, 1.5 + 3.62 * 0.3, -2.02); o.rotation.set(0, 0, t * 0.7); },
    deep(X) {
      const p = new Part("Tree");
      sides((s) => {
        p.join(tree({ seed: s > 0 ? 3 : 1 }), [s * (X - 0.42), 0, -1.45], Q, [0.86, 0.86, 0.6]); p.join(tree({ kind: "apple", seed: 2 }), [s * (X - 1.2), 0, -1.75], Q, [0.56, 0.56, 0.45]);
        p.join(stone({ seed: 1 }), [s * (X - 1.3), 0, -1.25], Q, [0.6, 0.6, 0.6]); p.join(mushroom({ seed: s > 0 ? 1 : 2 }), [s * (X - 0.85), 0, -1.05], Q, [0.7, 0.7, 0.7]);
        for (let i = 0; i < 3; i++) p.join(flower({ seed: i * 2 + (s > 0 ? 1 : 0) }), [s * (X - 0.35 - i * 0.36), 0, -1 - (i % 2) * 0.12], [0, i * 40, 0], [0.85, 0.85, 0.85]);
      });
      return p;
    },
    bits: () => new Part("Butterfly").pair(ball(1, 8), felt("#ffffff", 0.45), [0.08, 0.015, 0], [0, 0, 25], [0.09, 0.07, 0.015]).pair(ball(1, 8), felt("#ffffff", 0.45), [0.06, -0.05, 0], [0, 0, -30], [0.055, 0.045, 0.014]).add(ball(1, 8), C.darkwood, Q, Q, [0.017, 0.085, 0.017]),
    bit: "Butterfly", n: 8, colours: ["#ffd23c", "#ff6fa8", "#ffffff", "#ff8a1f"],
    move(i, t, X, who, o) { if (who && i < 4) circle(o, i, t, who, 1.1, 1.3); else wander(o, i, t, X, 0.7, 2.7, -1.1); o.scale.set(0.35 + 0.75 * Math.abs(Math.sin(t * 11 + i * 2)), 1, 1); },
    stand: () => { const p = drum(0.26, felt("#9ada6a"), felt("#4fa857")); for (let i = 0; i < 11; i++) p.add(ball(0.065, 8), felt(i % 2 ? "#ffffff" : "#ffd23c", 0.4), [Math.cos(i * 0.57) * 1.0, 0.11, Math.sin(i * 0.57) * 1.0]); return p; }, high: 0.26,
  },
  sea: {
    sun: "#e2f2ff", power: 0.95, beam: "#7fd8ff", waves: true,
    blind(q) { const p = sky(q, [[0, "#0d5f93"], [0.42, "#2c9fd0"], [0.44, "#ffe9c4"], [0.6, "#a9def2"], [1, "#3f97de"]]); orb(p, "Sun", -1.5 * q, -0.72, 0.25, "#ffc23c", "#ffe49a"); puffs(p, q, [[0.9, -0.82, 0.48], [-0.35, -0.62, 0.3]]); return p; },
    far(X) {
      const p = new Part("Hill"), at = X * 0.6;
      ridge(p, 2 * X, hills([[-X * 0.75, 1.55, 0.6], [-X * 0.4, 1.2, 0.5], [at, 1.3, 0.55]], 0.8), felt("#3d8f8a"), 0, felt("#8fd0b4"), 44);
      p.join(lighthouse({ far: true }), [at, 1.15, 0.03], Q, [0.3, 0.3, 0.1]);
      return p;
    },
    near(X) {
      const p = new Part("Water"), w = 2 * X;
      ridge(p, w, (x) => 0.82 + 0.13 * Math.abs(Math.sin(x * 3.1)), like(C.water, "#1b7db4"), 0, C.foam, 60);
      return p;
    },
    turner: () => rays(0.56, "#ffdd66"), turn: (t, X, o) => onSky(-1.5, -0.72, -2.29)(t, X, o, (s) => s * 0.25),
    deep(X) {
      const p = new Part("Rock"), coral = can(0.065, 0.72, 0.045, 10);
      sides((s) => {
        p.join(stone({ seed: 1, moss: false }), [s * (X - 0.5), 0, -1.5], [0, 40 * s, 0], [1.6, 1.3, 1.2]); p.join(stone({ seed: 3, moss: false }), [s * (X - 1.25), 0, -1.7], Q, [1, 0.8, 0.9]);
        p.thing({ name: "Grass", how: "sway" }, () => { for (const [dx, h, a, c] of [[0, 1, 0, "#ff6f8f"], [-0.22, 0.72, 30, "#ff9d4a"], [0.24, 0.8, -26, "#ff6f8f"]]) p.add(coral, felt(c, 0.3), [s * (X - 0.55) + dx, 0.45 + h * 0.34, -1.35], [0, 0, a], [1, h, 1]).add(ball(0.085, 10), felt(c, 0.4), [s * (X - 0.55) + dx - Math.sin((a * Math.PI) / 180) * 0.36 * h, 0.45 + h * 0.34 + Math.cos((a * Math.PI) / 180) * 0.36 * h, -1.35]); });
      });
      p.thing({ name: "Box", how: "press" }, () => p.add(box(0.75, 0.35, 0.45, 0.09, 1), C.wood, [X - 1.55, 0.18, -1.55]).add(can(0.23, 0.75, 0.05, 20), C.wood, [X - 1.55, 0.35, -1.55], [0, 0, 90]).add(box(0.8, 0.08, 0.5, 0.03, 1), C.gold, [X - 1.55, 0.34, -1.55]).add(ball(0.07, 10), C.gold, [X - 1.55, 0.3, -1.29]));
      p.thing({ name: "Star", how: "press" }, () => p.add(starPlate(0.2), C.orange, [-X + 1.45, 0.16, -1.2], [-20, 0, 15]));
      return p;
    },
    bits: () => new Part("Water").add(ball(0.075, 10), felt("#cdefff", 0.65)).add(ball(0.022, 6), felt("#ffffff", 0.95), [-0.025, 0.03, 0.065]),
    bit: "Water", n: 18, colours: ["#ffffff"],
    move(i, t, X, who, o) { const u = fract(t * (0.22 + odd(i) * 0.2) + odd(i + 7)), near = who && i < 9; o.position.set((near ? who.x + (odd(i) - 0.5) * 1.6 : (odd(i) - 0.5) * 2 * (X - 0.4)) + Math.sin(t * 3 + i) * 0.08, (near ? who.y : 0) + u * 3, near ? who.z + 0.5 : -1.2); o.scale.setScalar((0.4 + odd(i + 2)) * Math.min(1, (1 - u) * 4)); },
    stand: () => new Part("Rock", "press").join(stone({ seed: 1, moss: false }), [0, -0.05, 0], Q, [2.6, 0.62, 2.1]).add(starPlate(0.17), C.orange, [-0.65, 0.2, 0.66], [-30, 0, 15]), high: 0.34,
  },
  town: {
    sun: "#ffe4bd", power: 1, beam: "#fff0c0",
    blind(q) { const p = sky(q, [[0, "#fff1cf"], [0.45, "#ffd2a0"], [0.7, "#f7a6a0"], [1, "#8f9fe8"]]); orb(p, "Sun", -1.55 * q, -0.85, 0.27, "#ffb23c", "#ffd99a"); puffs(p, q, [[1.1, -0.66, 0.44], [-0.4, -0.58, 0.3]]); return p; },
    far(X) {
      const p = new Part("House"), n = Math.round(2 * X);
      ridge(p, 2 * X, hills([[-X * 0.5, 1.15, 1.4], [X * 0.55, 1.3, 1.3]], 0.7), felt("#d98a62"), -0.08, felt("#f4bd92"));
      for (let i = 0; i < n; i++) p.join(house({ seed: i * 5 + 1, far: true, lit: true }), [-X + ((i + 0.5) * 2 * X) / n, 0.5 + (i % 2) * 0.16, 0.05], Q, [0.34, 0.34, 0.09]);
      return p;
    },
    near(X) {
      const p = new Part("Road");
      ridge(p, 2 * X, () => 0.34, felt("#8f94a8"), 0, felt("#cfd2df"), 4);
      p.thing({ name: "Road" }, () => { for (let x = -X + 0.4; x < X - 0.3; x += 0.7) p.add(box(0.34, 0.05, 0.02, 0.008, 0), felt("#fff3c8", 0.4), [x, 0.16, 0.06]); });
      sides((s) => p.join(bush({ seed: s + 2 }), [s * X * 0.62, 0.1, 0], Q, [0.62, 0.62, 0.22]));
      return p;
    },
    turner: () => rays(0.6, "#ffcf66"), turn: (t, X, o) => onSky(-1.55, -0.85, -2.29)(t, X, o, (s) => s * 0.22),
    deep(X) {
      const p = new Part("House");
      sides((s) => {
        p.join(house({ seed: s < 0 ? 0 : 2, floors: 1, shop: s > 0, lit: true }), [s * (X - 0.45), 0, -1.75], [0, -s * 18, 0], [0.5, 0.56, 0.3]);
        p.join(street({ kind: "lamp", lit: true }), [s * (X - 1.25), 0, -1.3], Q, [0.7, 0.7, 0.7]);
        p.join(flower({ seed: s + 3, kind: "tulip" }), [s * (X - 0.8), 0, -1.02], Q, [0.8, 0.8, 0.8]);
      });
      p.join(street({ kind: "letterbox" }), [-X + 1.75, 0, -1.55], Q, [0.62, 0.62, 0.62]);
      return p;
    },
    bits: () => new Part("Balloon").add(lathe([[0, -0.21], [0.05, -0.19], [0.17, 0.02, 0.17], [0.11, 0.18, 0.1], [0, 0.21]], 16), felt("#ffffff", 0.35)).add(lathe([[0, -0.27], [0.045, -0.26, 0.012], [0.008, -0.2], [0, -0.2]], 10), felt("#ffffff", 0.3)).add(can(0.006, 0.45, 0, 4), felt("#c9b9a0"), [0, -0.49, 0]),
    bit: "Balloon", n: 8, colours: ["#ff4d4d", "#ffc02a", "#35b6ff", "#54d66a"],
    move(i, t, X, who, o) { const s = i % 2 ? 1 : -1, u = fract(t * 0.09 + odd(i)); if (who && i < 3) circle(o, i, t, who, 1.25, 1.9, 0.9); else o.position.set(s * (X - 0.45 - odd(i + 1) * 1.1) + Math.sin(t + i) * 0.12, 0.6 + u * 3.3, -1.15); o.rotation.z = Math.sin(t * 1.8 + i) * 0.13; },
    stand: () => drum(0.24, felt("#c6cbd8"), felt("#8a8f9c")), high: 0.24,
  },
  forest: {
    sun: "#d2ddff", power: 0.8, beam: "#b8ffd0",
    blind(q) { const p = sky(q, [[0, "#2f6f7a"], [0.45, "#1f4a78"], [1, "#101c48"]], 0.3); stars(p, q, [[-2.25, -0.7, 0.8], [-1.35, -1.2, 0.5], [-0.4, -0.62, 0.9], [0.5, -1.4, 0.5], [2.3, -1.5, 0.7], [0.45, -0.55, 0.45], [-1.9, -1.75, 0.4]]); return p; },
    far(X) {
      const p = new Part("Tree");
      ridge(p, 2 * X, (x) => 0.85 + 0.75 * Math.abs(Math.sin(x * 2.6 + 0.4)) ** 6 + 0.35 * Math.abs(Math.sin(x * 4.3)) ** 4 + 0.25 * Math.cos(x * 0.9), felt("#1d5a62"), 0, felt("#4a9a8e"), 90);
      return p;
    },
    near(X) {
      const p = new Part("Tree");
      ridge(p, 2 * X, (x) => 0.45 + 0.6 * Math.abs(Math.sin(x * 2.1 + 2)) ** 7 + 0.2 * Math.abs(Math.sin(x * 5)) ** 3, felt("#12403f"), 0, felt("#2f7a62"), 90);
      sides((s) => p.join(bush({ seed: s + 4 }), [s * X * 0.45, 0.2, 0], Q, [0.7, 0.7, 0.2]));
      return p;
    },
    turner: () => { const p = new Part("Moon"); p.add(plate([...[...Array(13)].map((_, i) => { const a = -1.9 + (i / 12) * 3.8; return [-Math.cos(a) * 0.42, Math.sin(a) * 0.42, i && i < 12 ? 0 : 0.02]; }), ...[...Array(9)].map((_, i) => { const a = 1.45 - (i / 8) * 2.9; return [0.02 - Math.cos(a) * 0.2, Math.sin(a) * 0.4, i && i < 8 ? 0 : 0.02]; })], 0.08, 0.03, CUT), like(like(C.yellow, "#fff0b0"), { g: 0.95 })); return p; },
    turn: (t, X, o) => onSky(1.45, -0.9, -2.27)(t, X, o, (s) => Math.sin(s * 0.7) * 0.22),
    deep(X) {
      const p = new Part("Tree");
      sides((s) => {
        p.join(tree({ kind: "pine", seed: 1 }), [s * (X - 0.4), 0, -1.45], Q, [0.92, 0.92, 0.6]); p.join(tree({ kind: "pine", seed: 4 }), [s * (X - 1.15), 0, -1.8], Q, [0.62, 0.62, 0.45]);
        p.join(mushroom({ seed: s > 0 ? 0 : 1 }), [s * (X - 0.95), 0, -1.1], Q, [0.95, 0.95, 0.95]); p.join(mushroom({ seed: 3 }), [s * (X - 1.35), 0, -1.15], Q, [0.6, 0.6, 0.6]);
      });
      p.join(stump({ seed: 2 }), [-X + 1.75, 0, -1.6], Q, [0.7, 0.7, 0.7]);
      return p;
    },
    bits: () => new Part("Light").add(ball(0.05, 8), like(like(C.yellow, "#efff8a"), { g: 1 })),
    bit: "Light", n: 22, colours: ["#ffffff"],
    move(i, t, X, who, o) { if (who && i < 12) circle(o, i, t, who, 0.75 + odd(i) * 0.7, 0.4 + odd(i + 4) * 1.6, 0.9 + odd(i)); else wander(o, i, t, X, 0.3, 2.6, -1.15); o.scale.setScalar(0.55 + 0.7 * Math.abs(Math.sin(t * 2.3 + i * 1.3))); },
    stand: () => drum(0.34, C.paleposts, C.bark, C.leaf2, 0.9).add(ring(0.6, 0.55, 0.02, 0.008, 30), C.plank, [0, 0.345, 0]).add(ring(0.3, 0.26, 0.02, 0.008, 24), C.plank, [0, 0.345, 0]), high: 0.34,
  },
  castle: {
    sun: "#ffdcb8", power: 0.98, beam: "#ffe0b0",
    blind(q) { const p = sky(q, [[0, "#ffd089"], [0.45, "#ff9d7a"], [0.75, "#d474a8"], [1, "#6a5fb8"]]); orb(p, "Sun", 1.45 * q, -0.95, 0.27, "#ffe27a", "#ffc88a"); puffs(p, q, [[-1.35, -0.72, 0.4]]); stars(p, q, [[-2.3, -0.5, 0.5], [-0.3, -0.5, 0.45]]); return p; },
    far(X) {
      const p = new Part("Tower"), wall = felt("#8a67a8"), roofs = like(C.red, "#c2457a");
      ridge(p, 2 * X, hills([[X * 0.2, 0.95, 1.6]], 0.6), felt("#6e4a92"), -0.02, felt("#b489c8"));
      p.thing({ name: "Tower" }, () => {
        for (const [x, w, h] of [[-1.35, 0.42, 1.55], [-0.72, 0.6, 1.2], [-0.05, 0.4, 1.9]]) { const cx = x - 0.1; p.add(plate(rect(w, h, 0.06), 0.09, 0.03, CUT), wall, [cx, 0.6 + h / 2, 0.03]).add(plate([[-w * 0.68, 0, 0.03], [w * 0.68, 0, 0.03], [0, 0.5, 0.05]], 0.1, 0.03, CUT), roofs, [cx, 0.6 + h, 0.06]).add(plate(rect(0.11, 0.2, 0.055), 0.03, 0.01, CUT), like(like(C.yellow, "#ffd96a"), { g: 0.9 }), [cx, 0.3 + h, 0.1]); }
        for (let i = 0; i < 6; i++) p.add(box(0.14, 0.17, 0.08, 0.025, 0), wall, [-1.5 + i * 0.25, 1.5, 0.02]);
        p.add(plate(rect(1.7, 0.62, 0.05), 0.07, 0.025, CUT), wall, [-0.83, 1.12, 0]);
      });
      return p;
    },
    near(X) {
      const p = new Part("Hill");
      ridge(p, 2 * X, hills([[-X * 0.8, 0.75, 0.9], [X * 0.75, 0.9, 1]], 0.32), felt("#4f3472"), 0, felt("#8a66ac"));
      sides((s) => p.join(tree({ seed: s + 6, far: true }), [s * X * 0.52, 0.3, 0], Q, [0.4, 0.4, 0.14]));
      return p;
    },
    turner: () => rays(0.6, "#ffd27a"), turn: (t, X, o) => onSky(1.45, -0.95, -2.29)(t, X, o, (s) => -s * 0.2),
    deep(X) {
      const p = new Part("Tower"), wall = felt("#e0d2c4", 0.16), dark = felt("#bba99c", 0.12);
      sides((s) => p.thing({ name: "Tower" }, () => {
        const x = s * (X - 0.5);
        p.add(lathe([[0, 0], [0.47, 0, 0.04], [0.41, 0.2], [0.4, 1.9], [0, 1.9]], 36), wall, [x, 0, -1.55]).add(ring(0.5, 0.36, 0.16, 0.05, 36), dark, [x, 2, -1.55]).add(lathe([[0, 2.04], [0.56, 2.05, 0.04], [0.3, 2.36, 0.2], [0.05, 2.86, 0.03], [0, 2.9]], 36), like(C.red, "#d0453a"), [x, 0, -1.55]).add(ball(0.07, 10), C.gold, [x, 2.93, -1.55]);
        for (const y of [0.55, 1.35]) p.add(plate(rect(0.19, 0.3, 0.09), 0.05, 0.016, CUT), like(like(C.yellow, "#ffd96a"), { g: 0.8 }), [x - s * 0.04, y, -1.14]);
        for (let i = 0; i < 4; i++) p.add(box(0.3, 0.22, 0.2, 0.06, 1), wall, [x - s * (0.65 + i * 0.36), i % 2 ? 0.68 : 0.62, -1.9]);
        p.add(box(1.5, 0.56, 0.18, 0.06, 1), dark, [x - s * 1.15, 0.28, -1.9]);
      }));
      return p;
    },
    bits: () => new Part("Flag").add(plate([[0, -0.12, 0.012], [0.44, 0, 0.012], [0, 0.12, 0.012]], 0.03, 0.01, CUT), felt("#ffffff", 0.35)).add(can(0.012, 0.34, 0.004, 8), C.gold, [0, -0.05, 0]),
    bit: "Flag", n: 8, colours: ["#ffc02a", "#2f7fe0", "#ffffff", "#e2382c"],
    move(i, t, X, who, o) { if (i < 2) o.position.set((i ? 1 : -1) * (X - 0.5), 3.04, -1.55); else o.position.set(-X + 1.25 + (i - 2) * ((2 * X - 2.5) / 5), 1.0, -1.88); o.rotation.y = Math.sin(t * (who ? 11 : 4) + i) * (who ? 0.65 : 0.4); o.scale.setScalar(i < 2 ? 1 : 0.8); },
    stand: () => { const p = drum(0.45, felt("#e8ded2"), felt("#b3a498"), C.stone); for (let i = 0; i < 12; i++) p.add(box(0.24, 0.17, 0.18, 0.05, 1), felt("#d5c8ba"), [Math.sin(i * 0.524) * 0.99, 0.46, Math.cos(i * 0.524) * 0.99], [0, i * 30, 0]); return p; }, high: 0.45,
  },
  moon: {
    sun: "#edf2ff", power: 0.9, beam: "#dfe8ff",
    blind(q) { const p = sky(q, [[0, "#3a3f78"], [0.5, "#171d4a"], [1, "#080c26"]], 0.3); stars(p, q, [[-2.35, -0.6, 0.6], [-0.4, -0.62, 0.8], [0.45, -1.35, 0.55], [1.15, -0.55, 1], [2.3, -1.2, 0.7], [-2.1, -2, 0.5], [0.1, -1.95, 0.45], [1.7, -2.05, 0.6], [2.45, -0.5, 0.4], [-1.55, -0.55, 0.4]], "#ffffff"); orb(p, "Moon", -1.3 * q, -1.2, 0.34, "#4f9fe8", "#2a4f9a"); p.thing({ name: "Moon" }, () => { for (const [x, y, r] of [[-1.45, -1.08, 0.13], [-1.18, -1.32, 0.11], [-1.42, -1.38, 0.07]]) p.add(can(r, 0.04, 0.015, 18), felt("#5fc46a", 0.6), [x * q, y, 0.12], [90, 0, 0]); }); return p; },
    far(X) {
      const p = new Part("Hill");
      ridge(p, 2 * X, hills([[-X * 0.6, 1.35, 0.8], [X * 0.15, 0.95, 0.6], [X * 0.8, 1.55, 0.8]], 0.7), felt("#8288a8"), 0, felt("#c9cde0"), 44);
      return p;
    },
    near(X) {
      const p = new Part("Hill");
      ridge(p, 2 * X, hills([[-X * 0.3, 0.6, 0.8], [X * 0.6, 0.72, 0.8]], 0.36), felt("#a5aac4"), 0, felt("#e2e5f2"), 44);
      for (let i = 0; i < 4; i++) p.thing({ name: "Rock" }, () => p.add(ring(0.17, 0.11, 0.04, 0.018, 20), felt("#c9cde0"), [(i - 1.5) * X * 0.48, 0.18 + (i % 2) * 0.1, 0.06], [78, 0, 0]));
      return p;
    },
    turner: () => new Part("Star").add(ball(0.24, 24), like(C.orange, { g: 0.35 })).add(ring(0.46, 0.34, 0.025, 0.01, 36), like(C.gold, { g: 0.5 })).add(ball(0.06, 10), felt("#ffffff", 0.7), [0.56, 0, 0]),
    turn: (t, X, o) => { onSky(1.35, -1.05, -2.0)(t, X, o, () => 0.35); o.rotation.set(0.5, t * 0.6, 0.35); },
    deep(X) {
      const p = new Part("Rock");
      sides((s) => { p.join(stone({ seed: 1, moss: false }), [s * (X - 0.6), -0.02, -1.55], Q, [1.7, 1, 1.2]); p.join(stone({ seed: 5, moss: false }), [s * (X - 1.6), 0, -1.75], Q, [0.9, 0.7, 0.8]); p.thing({ name: "Rock", how: "press" }, () => p.add(ring(0.34, 0.2, 0.1, 0.045, 28), felt("#c3c8dc"), [s * (X - 1.3), 0.05, -1.1])); });
      const x = -X + 0.65;
      p.thing({ name: "Rocket", how: "hop" }, () => { p.add(lathe([[0, 0.35], [0.22, 0.35, 0.05], [0.31, 0.85, 0.3], [0.2, 1.5, 0.2], [0, 1.85]], 32), felt("#f4f6ff", 0.25), [x, 0, -1.3]).add(ring(0.155, 0.11, 0.07, 0.03, 24), C.gold, [x, 1.15, -1.04], [90, 0, 0]).add(ball(0.12, 16), C.blue, [x, 1.15, -1.03], Q, [1, 1, 0.45]).add(lathe([[0, 0.24], [0.17, 0.24, 0.03], [0.12, 0.37], [0, 0.37]], 24), C.red, [x, 0, -1.3]); for (let i = 0; i < 3; i++) p.add(plate([[0, 0, 0.03], [0.3, -0.12, 0.04], [0.28, 0.2, 0.08], [0, 0.55, 0.1]], 0.07, 0.025, CUT), C.red, [x, 0.32, -1.3], [0, i * 120 - 30, 0]); });
      p.thing({ name: "Flag", how: "sway" }, () => p.add(can(0.025, 1.1, 0.008, 10), C.steel, [X - 0.75, 0.75, -1.45]).add(plate(rect(0.55, 0.34, 0.04), 0.04, 0.012, CUT), C.gold, [X - 0.46, 1.12, -1.45]));
      return p;
    },
    bits: () => new Part("Star").add(starPlate(0.11), like(like(C.yellow, "#fff3a0"), { g: 1 })),
    bit: "Star", n: 16, colours: ["#ffffff"],
    move(i, t, X, who, o) { if (who && i < 7) circle(o, i, t, who, 1.25, 0.9, 1.3); else o.position.set((odd(i) - 0.5) * 2 * (X - 0.4), 0.9 + odd(i + 5) * 2.2, -1.7); o.scale.setScalar(0.45 + 0.75 * Math.abs(Math.sin(t * 1.9 + i * 2.2))); o.rotation.z = t * 0.6 + i; },
    stand: () => drum(0.3, felt("#c9cde0"), felt("#8d93ac"), C.steel, 0.9).add(ring(1.0, 0.72, 0.1, 0.045, 36), felt("#d8dcea"), [0, 0.3, 0]), high: 0.3,
  },
  circus: {
    sun: "#fff0f6", power: 1.08, beam: "#ffd6f0",
    blind(q) { const p = sky(q, [[0, "#fff0c8"], [0.45, "#ffc9a0"], [0.75, "#d877b4"], [1, "#5a4fae"]]); stars(p, q, [[-1.75, -0.8, 1.4], [0.15, -0.55, 1.1], [2, -0.95, 1.5], [-0.8, -1.25, 0.7], [1.15, -1.4, 0.8]], "#ffd23c"); return p; },
    far(X) {
      const p = new Part("Tent"), w = 1.25, at = -X * 0.36;
      p.thing({ name: "Tent" }, () => {
        for (let i = 0; i < 6; i++) { const a = -w + (i * w) / 3, b = a + w / 3; p.add(plate([[a, 0, 0.02], [b, 0, 0.02], [b, 1.15, 0.03], [a, 1.15, 0.03]], 0.08, 0.025, CUT), felt(i % 2 ? "#fff3da" : "#e0434c"), [at, 0, 0]).add(plate([[a * 1.12, 1.12, 0.05], [(a + w / 6) * 1.12, 1.02, 0.12], [b * 1.12, 1.12, 0.05], [b * 0.12, 2.3, 0.02], [a * 0.12, 2.3, 0.02]], 0.09, 0.028, CUT), felt(i % 2 ? "#e0434c" : "#fff3da"), [at, 0, 0.03]); }
        p.add(can(0.025, 0.4, 0.008, 8), C.gold, [at, 2.45, 0]).add(plate([[0, -0.1, 0.01], [0.34, 0, 0.012], [0, 0.1, 0.01]], 0.03, 0.01, CUT), C.yellow, [at + 0.02, 2.56, 0]);
      });
      return p;
    },
    near(X) {
      const p = new Part("Stage");
      ridge(p, 2 * X, (x) => 0.42 + 0.14 * Math.abs(Math.sin(x * 3.4)), felt("#3f55b8"), 0, C.gold, 80);
      p.thing({ name: "Star" }, () => { for (let x = -X + 0.45; x < X - 0.3; x += 0.75) p.add(starPlate(0.11), C.yellow, [x, 0.22, 0.07]); });
      return p;
    },
    // The big wheel, with its little cars.
    turner: () => { const p = new Part("Wheel"); p.add(ring(0.82, 0.74, 0.07, 0.025, 36), C.gold, Q, [90, 0, 0]).add(can(0.14, 0.12, 0.04, 20), C.red, Q, [90, 0, 0]); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; p.add(box(0.76, 0.05, 0.04, 0.018, 0), C.cream, [Math.cos(a) * 0.39, Math.sin(a) * 0.39, 0], [0, 0, i * 45]).add(ball(0.13, 12), [C.yellow, C.teal, C.pink, C.sky][i % 4], [Math.cos(a) * 0.8, Math.sin(a) * 0.8, 0.07]); } return p; },
    turn: (t, X, o) => { o.position.set(X * 0.55, 1.75, -2.12); o.rotation.set(0, 0, t * 0.45); },
    deep(X) {
      const p = new Part("Stage"), n = 14;
      p.thing({ name: "Stage", how: "press" }, () => { for (let i = 0; i <= n; i++) { const x = (i / n - 0.5) * (2 * X - 0.5), z = -1.75 + Math.pow(Math.abs(i - n / 2) / (n / 2), 2) * 0.55; p.add(box((2 * X - 0.5) / n - 0.008, 0.24, 0.24, 0.08, 1), felt(i % 2 ? "#ffffff" : "#e0434c", 0.25), [x, 0.12, z]).add(ball(0.05, 8), C.gold, [x, 0.27, z]); } });
      sides((s) => {
        const x = s * (X - 0.45);
        p.thing({ name: "Light", how: "sway" }, () => p.add(can(0.07, 2.7, 0.025, 16), C.blue, [x, 1.35, -1.55]).add(ball(0.14, 14), like(C.yellow, { g: 0.8 }), [x, 2.77, -1.55]));
        p.thing({ name: "Drum", how: "press" }, () => p.add(can(0.34, 0.42, 0.06, 32), s < 0 ? C.teal : C.yellow, [s * (X - 1.05), 0.22, -1.3]).add(ring(0.355, 0.29, 0.07, 0.025, 32), C.gold, [s * (X - 1.05), 0.43, -1.3]).add(ring(0.355, 0.29, 0.07, 0.025, 32), C.gold, [s * (X - 1.05), 0.04, -1.3]));
      });
      return p;
    },
    bits: () => new Part("Flag").add(plate([[-0.15, 0, 0.012], [0.15, 0, 0.012], [0, -0.3, 0.025]], 0.025, 0.009, CUT), felt("#ffffff", 0.35)).add(box(0.3, 0.028, 0.025, 0.01, 0), C.cream),
    bit: "Flag", n: 22, colours: ["#ffc02a", "#2f7fe0", "#d62f3c", "#12a19a", "#ff6fa8"],
    move(i, t, X, who, o) { const k = i % 11, u = k / 10, s = i < 11 ? 0 : 1; o.position.set((u - 0.5) * 2 * (X - 0.55), 2.85 - s * 0.55 - Math.sin(u * Math.PI) * 0.4 + (who ? Math.abs(Math.sin(t * 7 + k)) * 0.08 : 0), -1.5 - s * 0.2); o.rotation.set(Math.sin(t * (who ? 7 : 2.2) + i) * (who ? 0.55 : 0.25), 0, 0); },
    stand: () => { const p = drum(0.42, felt("#ffc93c"), felt("#e0434c"), C.cream, 0.9); for (let i = 0; i < 8; i++) p.add(starPlate(0.11), felt("#ffffff", 0.5), [Math.sin(i * 0.785) * 0.96, 0.16, Math.cos(i * 0.785) * 0.96], [0, i * 45, 0]); return p; }, high: 0.42,
  },
  kitchen: {
    sun: "#ffdfae", power: 1.04, beam: "#ffe6b8",
    blind(q) {
      const p = sky(q, [[0, "#bfe0d8"], [0.55, "#d8eee6"], [1, "#fff0d0"]], 0.3);
      p.thing({ name: "House" }, () => { for (let i = -7; i <= 7; i++) p.add(box(0.022, 2.4, 0.012, 0.004, 0), felt("#a9cfc6"), [i * 0.38 * q, -2.35, 0.02]); for (let j = 3; j < 9; j++) p.add(box(5.5 * q, 0.022, 0.012, 0.004, 0), felt("#a9cfc6"), [0, -j * 0.4, 0.022]); });
      p.thing({ name: "Window" }, () => {
        const x = -1.2 * q;
        p.add(plate(rect(1.3, 1.05, 0.2), 0.07, 0.025, CUT), C.wood, [x, -1.15, 0.06]).add(plate(rect(1.12, 0.87, 0.12), 0.03, 0.01, CUT), felt("#9adcf2", 0.6), [x, -1.15, 0.1]).add(box(0.06, 0.87, 0.04, 0.015, 0), C.wood, [x, -1.15, 0.12]).add(box(1.12, 0.06, 0.04, 0.015, 0), C.wood, [x, -1.15, 0.12]).add(can(0.15, 0.03, 0.01, 24), like(C.yellow, { g: 0.85 }), [x - 0.27, -0.94, 0.12], [90, 0, 0]);
        for (const s of [-1, 1]) p.add(plate([[-0.17, -0.6, 0.06], [0.17, -0.6, 0.06], [0.1, 0.6, 0.03], [-0.13, 0.6, 0.03]], 0.07, 0.025, CUT), C.red, [x + s * 0.66, -1.15, 0.15], Q, [s, 1, 1]);
      });
      p.thing({ name: "Clock" }, () => { const x = 1.25 * q; p.add(can(0.4, 0.07, 0.025, 36), C.cream, [x, -0.95, 0.06], [90, 0, 0]).add(ring(0.46, 0.37, 0.1, 0.035, 36), C.red, [x, -0.95, 0.09], [90, 0, 0]); for (let i = 0; i < 12; i++) p.add(ball(0.025, 8), C.navy, [x + Math.sin(i * 0.524) * 0.28, -0.95 + Math.cos(i * 0.524) * 0.28, 0.11]); });
      return p;
    },
    far(X) {
      const p = new Part("Table"), jar = lathe([[0, 0], [0.15, 0.01, 0.05], [0.17, 0.2, 0.08], [0.11, 0.32, 0.03], [0.12, 0.38, 0.02], [0, 0.38]], 24);
      p.thing({ name: "Table", how: "press" }, () => p.add(box(1.9, 0.09, 0.3, 0.035, 1), C.wood, [X - 1.15, 1.72, 0]));
      ["#e0434c", "#ffc93c", "#12a19a", "#8a5ab8"].forEach((c, i) => p.thing({ name: "Cup", how: "hop" }, () => p.add(jar, felt(c, 0.25), [X - 1.82 + i * 0.45, 1.76, 0], Q, [1, i % 2 ? 0.8 : 1, 1])));
      return p;
    },
    near(X) {
      const p = new Part("Table");
      p.thing({ name: "Table", how: "press" }, () => { p.add(box(2 * X - 0.3, 0.62, 0.2, 0.06, 1), C.teal, [0, 0.3, 0]).add(box(2 * X - 0.2, 0.11, 0.34, 0.045, 1), C.paleposts, [0, 0.66, 0.04]); for (let x = -X + 0.7; x <= X - 0.6; x += 0.9) p.add(plate(rect(0.62, 0.34, 0.1), 0.04, 0.015, CUT), C.deepteal, [x, 0.3, 0.11]).add(ball(0.045, 8), C.gold, [x, 0.4, 0.15]); });
      return p;
    },
    turner: () => new Part("Clock").add(box(0.05, 0.3, 0.03, 0.012, 0), C.navy, [0, 0.12, 0]).add(box(0.21, 0.045, 0.03, 0.012, 0), C.red, [0.08, 0, 0.012]).add(ball(0.045, 10), C.gold, [0, 0, 0.02]),
    turn: (t, X, o) => onSky(1.25, -0.95, -2.22)(t, X, o, (s) => -s * 0.5),
    deep(X) {
      const p = new Part("Pot"), s = X - 0.75;
      p.thing({ name: "Pot", how: "hop" }, () => p.add(lathe([[0, 0], [0.3, 0, 0.08], [0.34, 0.34, 0.04], [0, 0.34]], 32), C.steel, [s, 0.72, -1.7]).add(ring(0.36, 0.28, 0.06, 0.025, 32), C.iron, [s, 1.05, -1.7]).add(lathe([[0, 0], [0.31, 0, 0.02], [0.16, 0.09, 0.08], [0, 0.11]], 32), C.steel, [s, 1.07, -1.7]).add(ball(0.065, 12), C.navy, [s, 1.21, -1.7]));
      for (const [x, c, h] of [[-X + 0.55, C.red, 0.42], [-X + 1.05, C.yellow, 0.3]]) p.thing({ name: "Cup", how: "hop" }, () => p.add(lathe([[0, 0], [0.19, 0, 0.05], [0.2, h, 0.03], [0, h]], 28), c, [x, 0.72, -1.75]).add(ring(0.12, 0.075, 0.05, 0.02, 16), c, [x + 0.22, 0.72 + h / 2, -1.75], [90, 0, 0]));
      ["#c0392f", "#12a19a", "#ffbe1a"].forEach((c, i) => p.thing({ name: "Pan", how: "swing" }, () => { const x = -X + 1.75 + i * 0.5; p.add(can(0.012, 0.3, 0.004, 8), C.iron, [x, 2.5, -1.9]).add(can(0.19, 0.08, 0.03, 28), felt(c, 0.25), [x, 2.18, -1.9], [90, 0, 0]).add(box(0.06, 0.22, 0.04, 0.018, 0), C.iron, [x, 2.42, -1.9]); }));
      p.thing({ name: "Rope" }, () => p.add(can(0.018, 1.9, 0.006, 8), C.gold, [-X + 2.25, 2.66, -1.9], [0, 0, 90]));
      return p;
    },
    bits: () => new Part("Cloud").add(ball(0.11, 10), felt("#ffffff", 0.6)),
    bit: "Cloud", n: 16, colours: ["#ffffff"],
    move(i, t, X, who, o) { const u = fract(t * 0.45 + odd(i)), near = who && i < 9, x = near ? who.x + (i % 3 - 1) * 0.85 : X - 0.75; o.position.set(x + Math.sin(t * 2 + i) * 0.1 * u, (near ? 0.15 : 1.15) + u * (near ? 1.7 : 1.2), near ? who.z + (i % 2 ? -0.5 : 0.5) : -1.6); o.scale.setScalar(Math.sin(Math.PI * u) * (0.5 + odd(i + 1) * 0.8) + 0.001); },
    // The stove comes up, with its blue flame.
    stand: () => { const p = drum(0.36, felt("#e8e3da"), C.navy, C.steel).add(ring(0.82, 0.68, 0.04, 0.015, 36), like(C.sky, { g: 0.95 }), [0, 0.37, 0]); for (const x of [-0.45, 0, 0.45]) p.add(ball(0.08, 10), C.red, [x, 0.17, 0.99]); return p; }, high: 0.36,
  },
};

/** Every shape of one place. side: the wide screen. */
export function sceneShapes(name, side) {
  const s = SCENES[name], X = side ? 3.75 : 2.78, build = (p, shade = 0) => new Part().join(p, Q, Q, [1, 1, 1]).build([0, 0, 0], shade); // Joined, so that all of it keeps its name.
  const out = { blind: build(s.blind(X / 2.78).join(s.far(X), [0, -3.55, 0.16])), near: build(s.near(X)), turner: build(s.turner()), deep: build(s.deep(X), 0.6), stand: build(s.stand(), 0.6), bits: build(s.bits(), 1) };
  if (s.waves) { out.back = build(waves(X, false)); out.front = build(waves(X, true)); }
  return out;
}
