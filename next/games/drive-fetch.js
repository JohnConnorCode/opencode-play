/* Read, to fetch. The board shows one printed word, from level 6 two ("big cat"); three things wait about, each place in its own way (drive-find.js). He reads the board and drives to the thing. What he fetches hops onto the truck: the right one stays there, any other one says its own name, looks round and hops back onto its stand. Three on the truck are a star.
   Only a touch on the thing itself, or a drag that ends where it is, is his answer: a touch on the ground beside it is just driving, and what he brushes only hops.
   The very first time there is one thing only, and the robot drives there by itself if nobody does: so he sees what the board is for.
   After a miss everything stays (task.js): the letters of the board light up from left to right, and the things say their names, one after the other, so he can compare. After the second miss the word is said, slowly, and the right one hops; he still drives there himself, and the third of the star waits for the next word.
   The word is said when the thing is on the truck, never before. A touch on the board lights its letters up one by one. When he does nothing: the hand (engine/guide.js), "Read the word!" and the letters.
   While a word is up the things stand in one good field before the gate (field()), and the picture looks there and holds still: never from above, never turned.
   He rolls to his own place in front of them first, and wherever he points while the word is up, he stays in the picture and in front. The sign moves to the side clear of the gate. */
import { Box3, Group, Vector3 } from "../engine/three.js";
import { Spring, clamp, ease, mix } from "../engine/move.js";
import { Task } from "../engine/task.js";
import { make } from "../engine/thing.js";
import { actor } from "../engine/looks.js";
import { Board } from "./drive-board.js";
import { finder } from "./drive-find.js";
import { question } from "./drive-words.js";

const STAND = 1.1, LOAD = 0.9, DECK = [[0.5, 0.99, -1.06], [-0.5, 0.99, -1.06], [0, 0.99, -1.74]], V = new Vector3(), BOX = new Box3();
export const PITCH = 0.55, HIGH = 2.9, BIG = 1.83; // How far down the picture looks, how tall a thing is, and how much taller a big one.
const LOW = { beach: 0.98, ice: 0.08, jungle: 3, moon: 0 }, TURN = ["bus", "van", "rat", "bed", "jet"]; // Where each place holds its things; who shows better from a little to the side.
/** Where the things stand and where he waits: items [{ noun, big, half, deep (towards the eye), low, top }]; gate [x, z]; tall: of an upright screen, how wide it is for its height (a tablet has room to put the third further forward). Two of one noun stand side by side, so that big is
    seen to be big. Upright, two (the pair, or the narrow ones: the gate must show) stand at the back, before them the third and he; lying, all three in a row and he in front of them. free(x, z): may he stand there.
    Gives { at: [[x, z] …] as items, x, z: his place, front: no nearer to the back does he stop, see: the boxes the picture looks at }. */
export function field(items, tall, [door, gz], free = () => true, random = Math.random, other = false) {
  const gx = door * 0.3; // A little towards the gate, wherever it stands.
  const twin = items.find((a) => items.some((b) => b !== a && b.noun === a.noun)), order = twin ? [...items.filter((x) => x.noun === twin.noun).sort((a, b) => a.big - b.big), ...items.filter((x) => x.noun !== twin.noun)] : tall ? [...items].sort((a, b) => a.half - b.half) : items;
  const [a, b, c] = order, at = new Map(), T = Math.tan(PITCH), zp = gz + (tall ? 3.8 : 4.4), gap = 0.3, flip = random() < 0.5 ? -1 : 1, set = (t, x, z) => at.set(t, [gx + flip * x, z]);
  const deep = Math.max(a.deep, b?.deep || 0), behind = zp - 0.3, clear = zp + deep / 2 + 2 + Math.max(0.5, (2.7 - Math.min(a.low, b ? b.low : 9)) / T); // His cab under the lowest of them.
  let want = [gx, clear];
  if (!b) set(a, tall ? 0 : 3, zp);
  else if (!c) { set(a, -gap - a.half, zp); set(b, gap + b.half, zp); }
  else if (tall) {
    const w = 2 * (a.half + b.half) + gap, zc = Math.min(tall > 0.65 ? 7.3 : 6.6, zp + (c.top - Math.min(a.low, b.low)) / T + (deep + c.deep) / 2 + 0.4); set(a, a.half - w / 2, zp - (twin ? 0.5 : 0.8)); set(b, w / 2 - b.half, zp - (twin ? 0.5 : 0.3)); // The back row well back, most above the third: it covers nothing.
    set(c, -1.7, zc);
    want = [gx + flip * Math.max(2.3, c.half), Math.max(clear, zc)]; // Beside the third: further off where it is a wide one.
  } else { const mid = a.half + b.half + gap / 2 - c.half; set(b, mid - 0.8 - b.half, zp); set(a, mid - 0.8 - 2 * b.half - gap - a.half, zp); set(c, mid + 0.8 + c.half, zp); } // The gate shows between them.
  want[1] = Math.min(want[1], 7);
  const spots = [0, 0.6, -0.6].flatMap((dz) => [0, 0.7, -0.7, 1.6, -1.6, 3, -3].map((dx) => [want[0] + flip * dx, want[1] + dz])), beside = ([x]) => !(c && tall) || flip * (x - at.get(c)[0]) >= c.half + 1.4; // Not where he and the third, in front with him, would cover each other.
  const good = spots.find((p) => free(...p) && beside(p)); if (!good && !other) return field(items, tall, [door, gz], free, () => (flip < 0 ? 0.9 : 0.1), true); // No room on that side: the other way about.
  const [x, z] = good || spots.find((p) => free(...p)) || want;
  const see = items.map((t) => { const [tx, tz] = at.get(t), h = Math.max(t.half, t.wide) + 0.2; return [tx - h, t.low, tz - t.deep / 2, tx + h, t.top, tz + t.deep / 2]; });
  see.push([x - 2.1 /* He may come to stand crosswise. */, 0, z - 2.2, x + 2.1, 2.7, z + 2.9], [door - 2.3, 1, gz, door + 2.3, 4.3, gz]); // The whole gate, under the sign.
  return { at: items.map((t) => at.get(t)), x, z, front: behind, see };
}

export default async function fetch(d) {
  const { app, place, robot, body, drive, hands, bits, name, own } = d, { stage, sound, keep } = app, S = stage.paint.solid, had = [...(own.fetched || [])], board = (d.board = new Board(app, bits, d.id)), things = (d.things = []), deck = [];
  let wanted = null, busy = true, choose = null, since = 0, show = !keep.data.seen["gus:fetch"], mine = false, his = false, task = null, spot = null, seen_ = null, away = false; const open = () => things.filter((t) => !t.gone && !t.on);
  const he = robot.group.position, onDeck = (i, up = 0) => robot.group.localToWorld(new Vector3(...DECK[i % 3]).add(V.set(0, up, 0))), way = finder(name, d);
  // The sign: as big to the finger as to the eye, star and ropes and all, and nothing else takes a touch there.
  const off = app.touch.add({ drives: true, at: () => board.middle(), box: () => board.half(), first: true, off: () => !!board.gone, tap: () => { his = true; sound.play("tap", { gain: 0.4 }); board.swing.kick(0.8); board.sweep().catch(() => {}); } });
  const centre = (t) => V.set(t.at.x, t.group.position.y + t.hold.mid, t.at.z), seen = (t) => t.hold.half.map((x) => Math.max(30, d.points(name === "moon" ? x * 0.86 : x))); // Round: no corners.
  // Sent somewhere by a tap, or pulled: whoever he was bound for is forgotten.
  d.aim = () => { his = true; wanted = null; };
  // Pulled near the thing the board names, he is eased onto it.
  d.help = () => { const t = !busy && !away && open().find((x) => x.word === d.q.right); return t ? { x: t.at.x, z: t.at.z, r: t.hold.near + 3.2 } : null; };
  // The sign and the gate: the sign goes to the side where it is clear of the gate; where none is, the gate is taken into the picture, below the sign.
  const gateRect = () => { const g = d.door; let r = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < 12; i++) { const s = stage.spot(V.set(g.x + Math.cos(i * 0.52) * 2.3, g.y + 1.93 + Math.sin(i * 0.52) * 2.3, g.z - 0.2)); if (s[2] > 1) return null; r = [Math.min(r[0], s[0]), Math.min(r[1], s[1]), Math.max(r[2], s[0]), Math.max(r[3], s[1])]; } return r; };
  const clear = () => { const g = gateRect(); if (!g) return; const hit = (side) => { const r = board.rect(side); return r[0] < g[2] && r[2] > g[0] && r[1] < g[3] && r[3] > g[1]; }; if (!hit(board.side)) return; const free = ["mid", "right", "left"].find((x) => !hit(x)); if (free) board.side = free; };
  d.view = () => spot && { see: spot.see, pitch: PITCH };
  // What of the picture he takes, standing at (x, z), and what a thing takes: [left, top, right, bottom].
  const frame = (x, y, z, yaw, l, w, h) => { const s = Math.sin(yaw), c = Math.cos(yaw), r = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < 8; i++) { const a = i & 1 ? l : -l, b = i & 2 ? w : -w, p = stage.spot(V.set(x + s * a + c * b, y + (i & 4 ? h : 0), z + c * a - s * b)); r[0] = Math.min(r[0], p[0]); r[1] = Math.min(r[1], p[1]); r[2] = Math.max(r[2], p[0]); r[3] = Math.max(r[3], p[1]); } return r; };
  const his_ = (p, yaw = drive.way.yaw) => frame(p.x, place.floor.high(p.x, p.z), p.z, yaw, 2.05, 1.2, 2.68), its = (t) => frame(t.at.x, t.group.position.y + t.low, t.at.z, 0, 0.3, t.half * 0.85, t.high);
  const over = (a, b) => (Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]))) / Math.max(1, (a[2] - a[0]) * (a[3] - a[1]));
  // Is any of him outside the picture, or under the sign?
  d.out = (p = he, l = 2.05, w = 1.2, yaw = drive.way.yaw) => { if (!spot) return false; const r = frame(p.x, place.floor.high(p.x, p.z), p.z, yaw, l, w, 2.68); return Math.max(0, -r[0], r[2] - stage.wide, r[3] - stage.high, (board.gone ? 0 : board.high) - r[1]); }; // How far he sticks out.
  d.hidden = (p = he, yaw) => { const me = his_(p, yaw); return Math.max(0, ...open().filter((t) => t.at.z > p.z - 0.5).map((t) => over(me, its(t)))); }; // How much of him is behind a thing.
  d.covered = (list = open()) => { const me = his_(he); return Math.max(0, ...list.filter((t) => t.at.z > he.z - 0.5).map((t) => over(me, its(t))), ...list.map((t) => over(its(t), me))); }; // Either way round (for the tests too).
  // Aim for a full truck inside the picture. The 30-point grace while he moves is not room to park.
  d.keep = (g) => { if (!spot) return g; const q = g.clone(), home = V.set(spot.x, 0, spot.z).clone(); q.z = Math.max(q.z, spot.front); for (let i = 0; i < 14; i++, q.lerp(home, 0.2)) { if (d.out(q, 2.4, 2.4, Math.PI / 2) === 0) return q; } return home; };
  d.under = (p) => !away && open().find((t) => { const c = stage.spot(centre(t)), [x, y] = seen(t); return Math.abs(p.x - c[0]) < 0.7 * x && Math.abs(p.y - c[1]) < 0.8 * y && app.touch.meets(t.thing.group, p.x, p.y) !== null; }); // A thing in front of the gate.
  d.busy = () => busy; d.home = () => spot && new Vector3(spot.x, 0, spot.z); // He stops with his middle short of his aim.
  d.sink = (on) => { away = on; for (const t of open()) t.size.to = on ? 0 : 1; }; // Out of the way while he goes to the gate.
  const stop = d.run((dt, time) => {
    if ((since += dt) > 0.3) { since = 0; if (!board.gone) clear(); }
    for (const t of things) { const y = t.hop.step(dt), k = Math.max(0.001, t.size.step(dt)), l = t.lean.step(dt); t.group.scale.setScalar(k); t.hold.tick(dt, time); t.thing.tick?.(time); if (!t.on && !t.air) t.hold.rest(t.thing.group, time, y, l); }
    for (const t of deck) t.thing.tick?.(time);
    if (app.touch.held) his = true; // From now on it is his.
    if (busy) return void (seen_ = null); const w = drive.way;
    // Word up: no step behind the things; and sent somewhere, all of him stays in the picture. (Pulled, the drive's own edge does that: Way.fence.)
    let out = away || w.hand || w.direct ? 0 : d.out(); if (!away && seen_) { const [x, z, was] = seen_; if (w.z < spot.front && z >= spot.front && z - w.z < 1) w.z = spot.front; if (!w.hand && out > 30 && out > was && Math.hypot(w.x - x, w.z - z) < 1) { w.x = x; w.z = z; w.wall = w.v > 0 ? 0.8 : 0; if (!w.wall) w.rear = false; w.v = 0; w.vx = w.vz = 0; out = was; if ((w.since += 9 * dt) > 5 && w.goal) w.near(20); } } // Held: straight on, as if pulled. Never put elsewhere before his eyes.
    seen_ = [w.x, w.z, out];
    const sin = Math.sin(w.yaw), cos = Math.cos(w.yaw);
    for (const t of open()) {
      const dx = t.at.x - he.x, dz = t.at.z - he.z, f = clamp(dx * sin + dz * cos, -1.7, 1.5), near = Math.hypot(dx - sin * f, dz - cos * f);
      // The one he wants: he brakes in time and stops with his nose at it, not on top of it.
      if (t === wanted && !robot.air) { const e = clamp(dx * sin + dz * cos, -2.05, 2.05), gap = Math.hypot(dx - sin * e, dz - cos * e), v = Math.abs(w.v); if (gap <= t.hold.near + v * 0.16 + v * v * 0.03) { wanted = null; w.v *= 0.6; choose?.(t); return; } continue; }
      // Pulled into it, nose first: that is his answer. Then he has to leave it before it counts again.
      const gap = Math.hypot(dx, dz), ahead = (dx * sin + dz * cos) / (gap || 1); if (near > t.hold.near + 0.9) t.armed = true;
      if (w.hand && t.armed && !robot.air && ahead > 0.5 && near <= t.hold.near + Math.abs(w.v) * 0.08) { t.armed = false; wanted = null; choose?.(t); return; }
      if (near > STAND + 0.8) t.met = false; else if (near < STAND + 0.55 && !t.met) { t.met = true; t.hop.kick(3); if (time - (t.knocked ?? -9) > 1) { t.knocked = time; sound.play("wood", { gain: 0.4 }); } }
    }
  });
  const names = async () => { for (const t of open()) { t.hop.kick(3.4); await d.race(sound.say(t.line)); } }, right_ = () => open().find((t) => t.word === d.q.right), told = () => { const t = right_(); if (!t) return; t.hop.kick(4.4); bits.spark(centre(t).clone(), 8); sound.say(t.line, t.line === t.word ? { slow: true } : undefined); };
  // For a child alone (engine/guide.js), one goal: "Read the word!". The things hop and none is named: the first try is his. After two misses, or when he stays quiet, the hand goes to the right one (which then gives no third of the star).
  // A touch on the gate while a word is up keeps him here and says it again; a second one, soon after, takes him.
  let goal = null, showing = false, asked = -9;
  const ask = () => {
    const left = open(), right = Math.max(0, left.findIndex((t) => t.word === d.q.right)), among = left.map((t, i) => ({ at: () => centre(t).clone(), hop: () => { if (!i) { const at = app.touch.last; d.wait(1.3).then(() => (busy || app.touch.last !== at ? 0 : board.sweep())).catch(() => {}); /* After the voice. */ } d.wait(i * 0.3).then(() => { t.hop.kick(3.4); sound.play("wood", { gain: 0.3, rate: 1 + i * 0.1 }); }).catch(() => {}); } }));
    goal = app.guide.find({ key: "fetch", say: "Read the word!", among, right, after: 0.3, gave: () => task.give(), off: () => busy || away || showing });
    if (task.misses > 1) goal.missed = task.misses;
  };
  d.stays = () => { if (board.gone || board.goal.n >= 3 || stage.time - (d.invited ?? -99) < 12) return false; // Just shown where the gate leads: one touch.
     const sure = stage.time - asked < 6; asked = stage.time; if (sure) return false; board.swing.kick(0.8); goal?.again(); return true; };
  // A thing of a word, or of two: "wet cat" stands there wet.
  const build = async ({ word, adj, line }) => {
    if (!adj) { const m = await d.race(make(word, S)), group = new Group(); group.add(m.group); if (TURN.includes(word)) m.group.rotation.y = -0.6; return { group, model: m.group, act: () => d.play(m.spec.long || 2.4, (k) => m.spec.act?.(m.parts, k), (k) => k), free: m.free }; }
    const a = await d.race(actor(app, { word, adj, name: line }, 1)), model = a.thing?.group || a.g, group = a.thing ? a.g : new Group(); if (!a.thing) group.add(a.g); a.g.traverse((o) => { o.castShadow = o.receiveShadow = true; }); if (TURN.includes(word) && a.thing) model.rotation.y = -0.45; return { group, model, tick: a.tick, act: async () => a.act?.(app.film), free: a.free };
  };
  // Each as tall as the next, a big one taller by far; a flat thing (a pan, a rug) is tipped up to show its face.
  const hold = (spec, thing, i, twin) => {
    const measure = () => { thing.group.updateMatrixWorld(true); return BOX.setFromObject(thing.model, true).getSize(V).clone(); }; let m = measure();
    if (m.y < 0.5 * Math.max(m.x, m.z)) { thing.model.rotation.x = Math.max(thing.model.rotation.x, 0.9); measure(); thing.model.position.y -= BOX.min.y / thing.model.parent.scale.y; m = measure(); }
    if (m.z > m.x) thing.model.scale.z *= Math.max(0.65, m.x / m.z); if (m.x > 1.15 * m.y) thing.model.scale.x *= Math.max(0.75, (1.15 * m.y) / m.x); m = measure(); // Long or wide: less room, same height.
    BOX.getCenter(V); thing.model.position.x -= V.x / thing.model.parent.scale.x; thing.model.position.z -= V.z / thing.model.parent.scale.z; // A handle must not push it to one side.
    const big = Math.min(HIGH / m.y, (HIGH * 1.6) / m.x, spec.adj ? 9 : (HIGH * 1.4) / m.z /* A deep one (the cup on its saucer) would stand before its neighbour. Of two words they stay as they were: smaller, they were too small. */) * (spec.adj === "sad" ? 1.18 : 1) * (spec.adj === "big" ? (twin ? BIG : 1.3) : 1) * (stage.wide > stage.high ? 1 : twin ? 1.29 : spec.adj === "big" ? 1 : 1.28); thing.group.scale.setScalar(big);
    const at = new Vector3(), group = new Group(), h = way.hold({ w: m.x * big, h: m.y * big, d: m.z * big, wet: spec.adj === "wet" }, i, at);
    group.add(h.group); h.seat.add(thing.group); thing.group.position.set(0, h.y, 0); group.scale.setScalar(0.001);
    return { word: spec.item, noun: spec.word, line: spec.line, thing, group, hold: h, at, hop: new Spring(0, 2.6, 0.3), lean: new Spring(0, 1.6, 0.2), size: new Spring(0, 2, 0.45), big, on: false, gone: false, half: Math.min(h.half[0], (m.x * big) / 2 + 0.45), wide: (m.x * big) / 2, deep: m.z * big, low: name === "moon" ? h.mid - (m.y * big) / 2 : LOW[name], high: m.y * big, isBig: spec.adj === "big" };
  };
  const put = (t, i) => {
    place.group.add(t.group);
    t.pick = () => { t.hop.kick(3); sound.play("tap", { gain: 0.4 }); if (busy) return; his = true; wanted = t; task.pick(); d.go(t.at); }; t.drop = app.touch.add({ drives: true, at: () => centre(t), box: () => seen(t).map((x) => x * 0.75), off: () => busy || away || t.gone || t.on, first: true, tap: t.pick });
    things.push(t); d.wait(0.12 * i).then(() => { t.size.to = 1; t.hop.kick(4); sound.play("pop", { gain: 0.5, rate: 1 + i * 0.12 }); bits.puff(t.group.position.clone().setY(t.group.position.y + 0.2), 5); }).catch(() => {});
  };
  const gone = async (t, quick) => { if (t.gone) return; t.gone = true; t.size.to = 0; if (!quick) bits.puff(centre(t).clone(), 5); await d.wait(0.5); t.drop(); t.group.removeFromParent(); t.hold.dispose(); if (!t.on) t.thing.free(); };
  // An arc through the air to where to() says.
  const fly = async (g, to, size, seconds = 0.62, arc = 1.5) => { const a = g.position.clone(), k0 = g.scale.x, r = g.quaternion.clone(); await d.play(seconds, (t) => { const k = ease.inOut(t); g.position.lerpVectors(a, g.parent.worldToLocal(to()), k); g.position.y += Math.sin(Math.PI * t) * arc; g.scale.setScalar(mix(k0, size, k)); g.quaternion.copy(r); }, (t) => t); };

  // Found with help: it rides, hops off and is gone. Only what stays counts.
  const hopOff = async (t) => { const g = t.thing.group, p = robot.group.localToWorld(V.set(-2.3, 0, -0.6)).clone(); await d.wait(1.1); deck.splice(deck.indexOf(t), 1); place.group.attach(g); sound.play("boing", { gain: 0.4, rate: 0.9 }); await fly(g, () => p.setY(place.floor.high(p.x, p.z)), 1.1); await d.play(0.3, (k) => g.scale.setScalar(1.1 * (1 - k) + 0.001), ease.in); bits.puff(p.clone().setY(p.y + 0.3), 5); t.thing.free(); };
  // The first by itself, letter by letter.
  const example = async () => { showing = true; try { await d.wait(1.5); if (his || busy) return; await board.sweep(); await d.wait(0.4); const t = things.find((x) => !x.gone && !x.on && x.word === d.q.right); if (his || busy || !t) return; t.hop.kick(3); task.give(); wanted = t; d.go(t.at); } catch (e) { if (!e.left) throw e; } finally { showing = false; } };
  // First the picture and his place, then the things.
  const lay = async (q) => {
    const made = await Promise.all(q.all.map((x) => build(q.things[x]))), held = q.all.map((x, i) => hold(q.things[x], made[i], i, q.all.some((y) => y !== x && q.things[y].word === q.things[x].word)));
    spot = field(held.map((t) => ({ noun: t.noun, big: t.isBig, half: t.half, wide: t.wide, deep: t.deep, low: t.low, top: t.low + t.high })), stage.wide < stage.high && stage.wide / stage.high, [d.gate.x, d.gate.z], d.free);
    held.forEach((t, i) => { const [x, z] = spot.at[i]; t.at.set(x, 0, z); t.group.position.set(x, place.floor.high(x, z), z); });
    const there = () => Math.hypot(he.x - spot.x, he.z - spot.z) < 1.8 && !robot.whole && d.covered(held) < 0.03 && !d.out();
    const free = () => !away && !robot.whole && !d.hands.busy && !app.touch.held && !drive.way.hand; /* Never out from under his finger. */ if (free() && !there()) { d.go(d.home()); drive.way.near(20); /* Straight, as if he were pulled there. */ } for (let k = 0; k < 45 && free() && drive.going && !there(); k++) await d.wait(0.1); // Once; not while he stands or leaves.
    if (free() && !there() && (d.covered(held) >= 0.03 || d.out())) /* Never put away before his eyes: only from where nobody sees him. */ { bits.puff(he.clone(), 6); drive.put(spot.x, spot.z, Math.PI); }
    if (!away) drive.stop(); held.forEach(put); await d.wait(0.7); busy = false;
  };

  // Whatever happens, even when he leaves in the middle of it: nothing of it stays behind. drive.js calls it too.
  const clean = (d.end = () => { if (d.end !== clean) return; d.end = null; off(); stop(); goal?.done(); d.stays = d.aim = d.help = d.view = d.keep = d.hidden = d.out = d.home = d.sink = d.under = null; for (const t of [...things, ...deck]) { t.drop(); t.group.removeFromParent(); t.thing.free(); } way.close(); board.close(); d.board = null; d.things = []; });
  try {
    while (board.goal.n < 3) {
      const q = show ? { right: "bus", all: Math.random() < 0.5 ? ["bus", "cat"] : ["cat", "bus"], things: { cat: { item: "cat", word: "cat", line: "cat" }, bus: { item: "bus", word: "bus", line: "bus" } } } : question(keep.rules("read"), { place: name, had, on: deck.map((t) => t.noun), keep });
      had.push(q.right); had.splice(0, had.length - 5); keep.put(d.id, "fetched", [...had]); task = new Task(app, { game: "drive", skill: "read", item: q.right }); wanted = null; d.q = q; if (show) sound.say("Watch me!");
      await d.race(board.show(q.right)); await d.wait(0.35); await lay(q); his = false; if (mine) { mine = false; sound.say("Now you!"); }
      if (show) example(); ask();
      for (let right = false; !right; ) {
        const t = await d.race(new Promise((yes) => (choose = yes))); busy = true; choose = null; drive.stop(); right = t.word === q.right; const third = right && (!show || his) && task.hit(); if (third) board.goal.won();
        const g = t.thing.group, i = deck.length, load = LOAD * t.big * 0.45; await d.wait(0.12); t.air = true; t.met = true; drive.nose.kick(1.1); g.rotation.z = 0; await d.race(t.hold.open(g)); // What holds it gives way, the place's own way,
        sound.play("boing", { gain: 0.5 }); place.group.attach(g); await fly(g, () => onDeck(i), load, t.hold.slow, t.hold.arc); drive.nose.kick(0.9); sound.play(right ? "lock" : "wood"); sound.say(t.line);
        if (right) {
          goal?.done(); t.on = true; robot.sit.attach(g); deck.push(t); bits.spark(onDeck(i, 0.6), 8); for (const o of things) if (o !== t) gone(o); gone(t, true); t.thing.act().catch(() => {});
          await d.wait(0.5); if (third) await board.goal.add(onDeck(i, 0.7)); else { board.goal.swing.kick(0.4); await hopOff(t); } if (show) { show = false; keep.once("gus:fetch"); mine = !his; } await d.wait(0.5);
        } else {
          // Not the board's: it says its name, and goes back. He can compare.
          const n = task.miss(); robot.sit.attach(g); await d.play(0.9, (k) => (g.rotation.y = Math.sin(k * Math.PI * 2) * 0.7), (k) => k); board.swing.kick(-1.6); place.group.attach(g); sound.play("boing", { gain: 0.5, rate: 0.85 });
          const home = () => t.hold.seat.localToWorld(new Vector3(0, t.hold.y, 0)), closing = d.race(t.hold.close()); await Promise.all([fly(g, home, t.big, t.hold.slow ? 0.9 : 0.55, t.hold.arc), closing]); // Back where it was, and all is as before round it.
          t.hold.seat.attach(g); g.position.set(0, t.hold.y, 0); g.rotation.set(0, 0, 0); g.scale.setScalar(t.big); t.air = false; t.met = true; sound.play("wood", { gain: 0.5 });
          await board.sweep(); if (n > 1) told(); else await names(); busy = false; ask();
        }
      }
      for (const t of [...things]) if (t.gone) things.splice(things.indexOf(t), 1);
    }
    // Three on the truck: they hop down round him, he stands up, and the star is his.
    const n = keep.stars(d.id), star = board.goal, spots = [[-2.1, 1.5], [0, 2.7], [2.1, 1.5]].map(([x, z]) => robot.group.localToWorld(new Vector3(x, 0, z))).map((p) => (Math.hypot(p.x, p.z) > 8 ? p.multiplyScalar(8 / Math.hypot(p.x, p.z)) : p));
    await Promise.all(deck.map(async (t, i) => { await d.wait(i * 0.16); const g = t.thing.group; place.group.attach(g); sound.play("boing", { gain: 0.4, rate: 1 + i * 0.12 }); const p = spots[i]; await fly(g, () => p.clone().setY(place.floor.high(p.x, p.z)), 1.1); }));
    d.view = null; while (robot.whole < 1) { if (!drive.going) d.stand(); await d.wait(0.1); } sound.say(d.lines.star); body.look(() => star.where()); keep.star(d.id, "fetch"); await d.race(star.give(() => d.x.where(n))); d.x.stars(); sound.play("lock"); body.squat.kick(1.6); body.look(null); bits.paper(robot.nodes.head.localToWorld(new Vector3(0, 1.2, 0)), 30);
    for (const t of deck) t.thing.act().catch(() => {}); d.race(body.act("cheer")).catch(() => {}); await d.wait(0.7); board.leave(); // He goes on cheering.
    await Promise.all(deck.map(async (t) => { const g = t.thing.group, k = g.scale.x; await d.play(0.35, (x) => g.scale.setScalar(k * (1 - x) + 0.001), ease.in); bits.puff(g.position.clone().setY(g.position.y + 0.3), 5); }));
  } finally { clean(); }
}
