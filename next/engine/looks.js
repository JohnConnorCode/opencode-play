/* A thing with what its describing word does to it: big cat, wet cat, hot pan, red bus, sad pig, fat hen, mad bug, six pins, ten pens. For cards, doors and signs of two words (games/theatre-lines.js has the PAIRS).
     const a = await actor(app, { word: "cat", adj: "wet", name: "Wet cat!" }, size);   adj may be left out
     a.g: the group, its feet at 0, front to +z   a.high: how high a plain one is now   a.tick?.(time): drops, steam, tears   a.act?.(film, seconds?): what the thing does   a.free()
   What lies flat (a pan, a rug) is tipped toward him, so that he sees what it is. */
import { Box3, Color, Group, Mesh } from "./three.js";
import { Part, ball, can, lathe, plate, rect, ring } from "./shape.js";
import { clamp, mix } from "./move.js";
import { make } from "./thing.js";
import { thing } from "../things/index.js";

// What a describing word looks like on any thing. Their own steam and what comes with a place would say something else.
const RED = { bus: ["#ffbe1a"], van: ["#12a19a", "#0d827e"], hat: ["#27375c"], jet: ["#fff0d4", "#f4661b"] }, HIDE = { cup: ["steam"], pot: ["steam"], bed: ["teddy"], pan: ["egg"], net: ["fly"], web: ["spider", "thread"] };
const FLAT = { pan: 0.7, rug: 0.75, belt: 0.6, lid: 0.45 };
const DROP = { c: "#3fb4ee", r: 0.06, g: 0.25 }, STEAM = { c: "#ffffff", r: 0.9, g: 0.45 }, HOT = { c: "#ff5a1f", r: 0.6, g: 0.85 }, FLAME = { c: "#ff6f00", r: 0.7, g: 0.2 }, CORE = { c: "#ffb800", r: 0.7, g: 0.5 }, BROW = { c: "#e8231a", r: 0.35, g: 0.35 };
const EYES = { bug: [0.09, 0.35, 0.52, 0.07], ant: [0.11, 0.6, 0.45, 0.072] }; // Where the eyes of what can be mad are: x, y, z, and how big.

/** The thing of a word as an actor, with what its describing word does to it. size: how big a plain one is. */
export async function actor(app, { word: name, adj, name: said }, size) {
  const S = app.stage.paint.solid, g = new Group(), body = new Group(), f = { g, body, said, desc: { word: name, adj, name: said }, high: 1, act: null, tick: null, own: [] };
  g.add(body);
  const extra = (part, to = g) => { const m = new Mesh(part.build([0, 0, 0], 0), S); to.add(m); f.own.push(m.geometry); return m; };
  if (adj === "six" || adj === "ten") {
    // So many small ones: one mesh of them all, the front row low, the back row on a step.
    const one = name.slice(0, -1), spec = await thing(one), p = new Part(); for (const [n, part] of Object.entries(spec.parts())) if (n === one) p.join(part);
    const b = p.build([0, 0, 0], 0).boundingBox, n = adj === "six" ? 3 : 5, k = adj === "six" ? 0.56 : 0.42, step = adj === "six" ? 0.38 : 0.25, all = new Part();
    for (let i = 0; i < n * 2; i++) { const x = (i % n - (n - 1) / 2) * step + (i < n ? 0.04 : -0.04), y = i < n ? 0 : 0.5; all.join(new Part().join(p, [-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2]), [x, y, i < n ? 0.14 : -0.16], [0, 0, 0], k); }
    all.add(plate(rect(step * n, 0.06, 0.02), 0.2, 0.015), { c: "#22304e", r: 0.5 }, [0, 0.47, -0.16]);
    for (const x of [-1, 1]) all.add(can(0.03, 0.47, 0.01, 10), { c: "#22304e", r: 0.5 }, [x * (step * n / 2 - 0.05), 0.235, -0.16]);
    extra(all, body);
  } else {
    const t = (f.thing = await make(name, S)); body.add(t.group); if (["bus", "van", "rat", "bed", "jet"].includes(name)) t.group.rotation.y = -0.8; // Turned a little: a bus is not a van, a bed is not a crate, and the long rat takes less room.
    for (const n of HIDE[name] || []) if (t.parts[n]) t.parts[n].visible = false;
    if (adj === "red") {
      const from = RED[name].map((c) => new Color(c)), to = [new Color("#e0201a"), new Color("#a8120f")];
      for (const m of Object.values(t.parts)) { const a = m.geometry.attributes.color.array; for (let i = 0; i < a.length; i += 3) from.forEach((c, k) => { if (Math.abs(a[i] - c.r) + Math.abs(a[i + 1] - c.g) + Math.abs(a[i + 2] - c.b) < 0.004) { a[i] = to[k].r; a[i + 1] = to[k].g; a[i + 2] = to[k].b; } }); }
    }
    if (FLAT[name]) { t.group.rotation.x = FLAT[name]; t.group.position.y = -new Box3().setFromObject(t.group, true).min.y; } // Its lowest edge stays on the floor.
    f.act = (film, seconds) => t.act(film, seconds).catch(() => {});
  }
  const k = size * (adj === "big" ? 1.5 : adj === "hot" ? 0.95 : 1), x = adj === "fat" ? 1.55 : 1;
  body.scale.set(k * x, k * (adj === "fat" ? 0.96 : 1), k * x); f.high = k;
  if (adj === "wet") {
    extra(new Part().add(can(0.6 * k, 0.025, 0.01, 26), DROP, [0, 0.014, 0.05]).add(ball(0.11, 10), DROP, [0.55 * k, 0.03, 0.3], [0, 0, 0], [1, 0.3, 1]));
    const drops = [0, 1].map((j) => { const p = new Part(); for (const [a, y] of [[-0.45, 0.2], [0.05, -0.05], [0.42, 0.12]]) p.add(lathe([[0, -0.07], [0.055, -0.045, 0.04], [0.04, 0.02, 0.03], [0, 0.1]], 10), DROP, [(a + j * 0.14) * k, y * k, (0.3 - j * 0.1) * k]); return extra(p); });
    f.tick = (time) => drops.forEach((m, j) => { const t = (time * 0.9 + j * 0.5) % 1; m.position.y = mix(k * 0.95, 0.08, t * t); });
  }
  if (adj === "hot") {
    extra(new Part().add(ring(0.6 * k, 0.4 * k, 0.03, 0.01, 28), HOT, [0, 0.025, 0]));
    // Flames round its foot, in two turns, so that they flicker.
    const flame = (h) => lathe([[0, 0], [h * 0.34, h * 0.14, 0.05], [h * 0.3, h * 0.4, 0.05], [h * 0.1, h * 0.76, 0.02], [0, h]], 10), fire = [0, 1].map((j) => { const p = new Part(); for (let i = j; i < 5; i += 2) { const a = (i / 4 - 0.5) * 2.2, h = i % 2 ? 0.36 : 0.46, x = Math.sin(a) * 0.62 * k, z = Math.cos(a) * 0.52 * k; p.add(flame(h), FLAME, [x, 0.02, z], [0, 0, -a * 8]).add(flame(h * 0.58), CORE, [x, 0.02, z + h * 0.2], [0, 0, -a * 8]); } return extra(p); });
    // Steam is a curl, thin at its end: two balls beside a bigger one look like a mouse.
    const puffs = [0, 1, 2].map((j) => { const p = new Part(); for (const [dx, dy, r] of [[0, 0, 0.09], [0.06, 0.1, 0.11], [-0.03, 0.2, 0.085], [0.05, 0.29, 0.055]]) p.add(ball(r, 10), STEAM, [dx, dy, 0]); return extra(p); });
    f.tick = (time) => { fire.forEach((m, j) => (m.scale.y = 0.85 + Math.sin(time * 13 + j * 2.6) * 0.28)); puffs.forEach((m, j) => { const t = (time * 0.55 + j / 3) % 1; m.position.set((j - 1) * 0.3 * k + Math.sin(t * 7 + j) * 0.07, k * (0.8 + t * 0.5), 0.22 * k); m.scale.setScalar(Math.sin(Math.PI * t) * 1.3 + 0.01); }); };
  }
  if (adj === "sad") {
    const tears = [-1, 1].map((s) => extra(new Part().add(lathe([[0, -0.1], [0.08, -0.06, 0.05], [0.055, 0.02, 0.04], [0, 0.15]], 10), DROP, [s * 0.3 * k, 0, 0.42 * k])));
    f.tick = (time) => { body.rotation.x = 0.3 + Math.sin(time * 1.3) * 0.04; body.scale.y = k * (0.86 + Math.sin(time * 1.3) * 0.02); tears.forEach((m, j) => { const t = (time * 0.75 + j * 0.5) % 1; m.position.y = mix(k * 0.62, 0.06, t * t); }); };
  }
  if (adj === "mad") {
    // An angry face, as every child draws it: thick brows down to the nose, over the eyes. And he stamps, with two puffs of steam from his head.
    const [ex, ey, ez, er] = EYES[name] || [0.1, 0.6, 0.5, 0.07], p = new Part(); for (const s of [-1, 1]) p.add(plate(rect(er * 3.1, er * 1.05, er * 0.4), er * 0.7, er * 0.18), BROW, [s * (ex + er * 0.25), ey + er * 0.98, ez + er * 0.62], [-8, 0, s * 27]);
    extra(p, body); const puffs = [-1, 1].map((s) => [s, extra(new Part().add(ball(0.075, 10), STEAM).add(ball(0.055, 8), STEAM, [s * 0.08, 0.05, 0]))]);
    f.tick = (time) => { const t = time % 1.6, fit = t < 0.7, u = clamp(t / 0.9); body.rotation.y = fit ? Math.sin(time * 46) * 0.05 : 0; body.position.y = fit ? Math.abs(Math.sin(time * 13.5)) * 0.1 * k : 0; puffs.forEach(([s, m]) => { m.visible = u < 1; m.position.set(s * k * (0.24 + u * 0.4), k * (ey + 0.2 + u * 0.34), ez * k * 0.7); m.scale.setScalar(k * (0.4 + 1.3 * Math.sin(Math.PI * Math.min(1, u * 0.92 + 0.08)))); }); };
  }
  f.free = () => { g.removeFromParent(); f.thing?.free(); for (const x of f.own) x.dispose(); };
  return f;
}
