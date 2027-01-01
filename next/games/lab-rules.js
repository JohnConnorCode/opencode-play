/* The Rolling lab: how things roll, and which experiment comes. Rules only.
   The motion is that of the old lab (ramps-physics.js, proven against it in tests/next-lab.mjs), for more things and more rugs:
   a ball that rolls gets going by g (sin a - resistance cos a) / (1 + k), where k says how much of the push goes into turning it (a solid ball 0.4, a hollow one more);
   where a rug is too slippery to turn it, it slides; a brick only slides; a duck walks by itself. Time counts, not pictures.
   Ladder "know": the question is always the same, who comes first, and the levels say what differs: 1 the height, much; 2 the rug; 3 the thing; 4 two of them, or nothing at all. */
export const G = 9.81, R = 0.18, RUN = 2.6, LINE = 0.55, MAT = 0.78;
/** How high the top of a ramp clicks in. */
export const HEIGHTS = [0.25, 0.45, 0.8, 1.05, 1.35];
/** c: what a rolling thing loses on it; grip: how much it can turn it; slide: what a sliding thing loses. */
export const SURFACES = {
  wood: { c: 0.012, grip: 0.5, slide: 0.3 },
  ice: { c: 0.004, grip: 0.03, slide: 0.03 },
  grass: { c: 0.09, grip: 0.6, slide: 0.45 },
  felt: { c: 0.15, grip: 0.9, slide: 0.7 },
  sand: { c: 0.25, grip: 0.7, slide: 0.6 },
};
/** k: the share that goes into turning; c: how much more it loses than the wooden ball; floats: what it does in water. */
export const THINGS = {
  ball: { name: "Ball", k: 0.4, c: 1, floats: true },
  steel: { name: "Ball", k: 0.4, c: 1, floats: false },
  rubber: { name: "Ball", k: 0.4, c: 2.6, floats: true },
  beach: { name: "Ball", k: 2 / 3, c: 3, floats: true },
  snow: { name: "Snow", k: 0.4, c: 1.9, floats: true },
  pumpkin: { name: "Pumpkin", k: 0.55, c: 2.6, floats: true },
  wheel: { name: "Wheel", k: 0.8, c: 1, floats: false },
  brick: { name: "Brick", slides: true, floats: false },
  truck: { name: "Monster truck!", k: 0.2, c: 1.3, floats: false },
  robot: { name: "Robot", k: 0.45, c: 1.2, floats: false },
  egg: { name: "Egg", k: 0.45, c: 1.6, floats: true },
  barrel: { name: "Barrel", k: 0.6, c: 1.4, floats: true },
  duck: { name: "Duck", walks: true, floats: true },
};
export const IDS = Object.keys(THINGS), RUGS = Object.keys(SURFACES);
/** What can be built at the end of a lane, one after the other. "dominoes" is what stands there before he builds. */
export const PIECES = ["dominoes", "loop", "jump", "bend", "water", "funnel"];
const WALK = { wood: 1.15, grass: 0.8, felt: 0.9, sand: 0.6 }, BRAKE = (5 / 7) * G * 0.6;

/** One lane from the top to where it lies still. arrival: when it reaches the line, Infinity if it never does. */
export function track(height, surface = "wood", id = "ball") {
  const top = SURFACES[surface], it = THINGS[id];
  if (!(height > 0) || !top || !it) throw new RangeError("No such ramp");
  const length = Math.hypot(RUN, height), angle = Math.atan2(height, RUN), sin = Math.sin(angle), cos = Math.cos(angle);
  const slides = !!it.slides || (!it.walks && (it.k / (1 + it.k)) * Math.tan(angle) > top.grip), walks = !!it.walks && surface !== "ice";
  // (A duck on ice goes down on its belly, like anything slippery.)
  const acceleration = walks ? 0 : slides || it.walks ? G * (sin - (it.walks ? top.slide : top.slide) * cos) : (G * (sin - top.c * it.c * cos)) / (1 + it.k);
  const lane = { height, surface, thing: id, length, angle, slides: slides || (!!it.walks && !walks), walks, acceleration, moves: walks || acceleration > 1e-6 };
  const floor = walks ? 0 : lane.slides ? G * 0.3 : (G * 0.02 * it.c) / (1 + it.k);
  if (!lane.moves) return Object.assign(lane, { rampTime: 0, rampSpeed: 0, floor, floorTime: 0, matSpeed: 0, matTime: 0, arrival: Infinity, duration: 0 });
  const rampSpeed = walks ? WALK[surface] : Math.sqrt(2 * acceleration * length), rampTime = walks ? length / rampSpeed : rampSpeed / acceleration;
  const reach = (d) => (floor ? (2 * d) / (rampSpeed + Math.sqrt(rampSpeed ** 2 - 2 * floor * d)) : d / rampSpeed);
  const short = floor && rampSpeed ** 2 <= 2 * floor * MAT, floorTime = short ? rampSpeed / floor : reach(MAT);
  const matSpeed = short ? 0 : rampSpeed - floor * floorTime, matTime = matSpeed / BRAKE;
  return Object.assign(lane, { rampSpeed, rampTime, floor, floorTime, matSpeed, matTime, arrival: floor && rampSpeed ** 2 < 2 * floor * LINE ? Infinity : rampTime + reach(LINE), duration: rampTime + floorTime + matTime });
}

/** Where it is after so long. on: still on the ramp, s along it from the top; else x on the floor, from where the ramp ends. gone: all the way it has come. */
export function sample(lane, time) {
  const t = Math.min(Math.max(0, time), lane.duration);
  if (t < lane.rampTime) { const s = lane.walks ? lane.rampSpeed * t : 0.5 * lane.acceleration * t * t; return { on: true, s, x: 0, gone: s, speed: lane.walks ? lane.rampSpeed : lane.acceleration * t }; }
  if (!lane.moves) return { on: true, s: 0, x: 0, gone: 0, speed: 0 };
  let e = t - lane.rampTime, x, speed;
  if (e <= lane.floorTime) { x = lane.rampSpeed * e - 0.5 * lane.floor * e * e; speed = lane.rampSpeed - lane.floor * e; }
  else { e -= lane.floorTime; x = MAT + lane.matSpeed * e - 0.5 * BRAKE * e * e; speed = Math.max(0, lane.matSpeed - BRAKE * e); }
  return { on: false, s: lane.length, x, gone: lane.length + x, speed: time >= lane.duration ? 0 : speed };
}

/** Both lanes. winner: "blue", "orange", "both" (at the same moment), or null where neither ever gets there. */
export function race(heights, surfaces, things) {
  const lanes = [0, 1].map((i) => track(heights[i], surfaces[i], things[i])), [a, b] = lanes.map((l) => l.arrival);
  const winner = !isFinite(a) && !isFinite(b) ? null : Math.abs(a - b) <= 0.02 * Math.min(a, b) ? "both" : a < b ? "blue" : "orange";
  return { lanes, winner, duration: Math.max(lanes[0].duration, lanes[1].duration) };
}

/** Is one plainly before the other, or the two plainly together? What a child could not see is never asked. */
export function plain({ lanes: [a, b], winner }) {
  if (!winner) return false;
  if (winner === "both") return true;
  const [first, last] = [a.arrival, b.arrival].sort((x, y) => x - y);
  return !isFinite(last) || (last - first >= 0.2 && last / first >= 1.15);
}

const ROLL = ["ball", "steel", "rubber", "snow", "pumpkin", "wheel"];
const one = (list, rnd) => list[Math.floor(rnd() * list.length)];
const other = (list, not, rnd) => one(list.filter((x) => x !== not), rnd);

/* What differs, and the two settings before they are put to a lane each. */
function make(level, rnd) {
  const thing = one(ROLL, rnd), at = 2 + Math.floor(rnd() * 2);
  if (level === 1) { const low = Math.floor(rnd() * 2); return { kind: "height", h: [low, low + 2 + Math.floor(rnd() * (HEIGHTS.length - low - 2))], rug: ["wood", "wood"], thing: [thing, thing] }; }
  if (level === 2) { const rug = one(RUGS, rnd), b = one(["ball", "steel", "snow", "wheel"], rnd); return { kind: "rug", h: [at, at], rug: [rug, other(RUGS, rug, rnd)], thing: [b, b] }; }
  if (level === 3) { const a = one(IDS, rnd), h = 2 + Math.floor(rnd() * 3); return { kind: "thing", h: [h, h], rug: ["wood", "wood"], thing: [a, other(IDS, a, rnd)] }; }
  if (rnd() < 0.34) {
    // Nothing differs: or only what does not count, wood or steel, heavy or light.
    const rug = one(["wood", "wood", "ice", "grass"], rnd), pair = rnd() < 0.5 && rug !== "ice" ? ["ball", "steel"] : [thing, thing];
    return { kind: "same", h: [at, at], rug: [rug, rug], thing: pair };
  }
  const h = [at, at], rug = ["wood", "wood"], things = [thing, thing], two = one([["h", "rug"], ["h", "thing"], ["rug", "thing"]], rnd);
  if (two.includes("h")) h[1] = other([0, 1, 2, 3, 4], at, rnd);
  if (two.includes("rug")) rug[1] = other(RUGS, "wood", rnd);
  if (two.includes("thing")) things[1] = other(ROLL, thing, rnd);
  return { kind: "two", h, rug, thing: things };
}

/** The next experiment of this level, not the one just done. h: notches; rug, thing: [blue, orange]; winner: which comes first. */
export function question(level, rnd = Math.random, last = "") {
  const n = Math.min(4, Math.max(1, level));
  for (let tries = 0; ; tries++) {
    const q = make(n, rnd), turn = rnd() < 0.5; // Either side wins as often as the other.
    if (turn) for (const k of ["h", "rug", "thing"]) q[k] = [q[k][1], q[k][0]];
    const result = race(q.h.map((i) => HEIGHTS[i]), q.rug, q.thing), key = JSON.stringify([q.h, q.rug, q.thing]);
    if (!plain(result) || (tries < 40 && key === last)) continue;
    // Two that differ and still arrive together is for the one who knows both: it stays out, "same" is where together lives.
    if (result.winner === "both" && q.kind !== "same") continue;
    return { ...q, level: n, winner: result.winner, key, line: "Which one comes first?" };
  }
}

/** The race of two, with one difference only, and one a child can name: the height, ice or grass, a ball or a brick, or nothing that counts (both at once). */
export function duel(level, rnd = Math.random, last = "") {
  const kinds = ["height", "rug", "thing", "same"].slice(0, Math.min(4, Math.max(1, level)));
  for (let tries = 0; ; tries++) {
    const kind = one(kinds, rnd), h = [3, 3], rug = ["wood", "wood"], thing = ["ball", "ball"];
    if (kind === "height") { h[0] = Math.floor(rnd() * 2); h[1] = h[0] + 2 + Math.floor(rnd() * (HEIGHTS.length - h[0] - 2)); }
    if (kind === "rug") { rug[0] = "ice"; rug[1] = "grass"; h[0] = h[1] = 2 + Math.floor(rnd() * 2); }
    if (kind === "thing") { thing[1] = "brick"; h[0] = h[1] = 3 + Math.floor(rnd() * 2); }
    if (kind === "same") { thing[1] = "steel"; h[0] = h[1] = 2 + Math.floor(rnd() * 3); }
    if (rnd() < 0.5) for (const two of [h, rug, thing]) two.reverse();
    const result = race(h.map((i) => HEIGHTS[i]), rug, thing), key = JSON.stringify([h, rug, thing]);
    if (!plain(result) || (tries < 40 && key === last)) continue;
    return { kind, h, rug, thing, level, winner: result.winner, key, line: "Which one will be first?" };
  }
}

/** Roll it to a number. Each block under the ramp carries what rolls one number farther, whatever it is: n blocks, the n-th stone. top: how far he counts (5, 10, 20). */
export const course = (top) => (top <= 5 ? { steps: 5, base: 0 } : top <= 10 ? { steps: 10, base: 0 } : { steps: 10, base: 10 });
/** The stone to aim for: not the one the ramp is set for just now (there is something to do), not the last one again, and no more than four presses away. */
export function aim({ steps, base }, set, last = 0, rnd = Math.random) {
  const all = Array.from({ length: steps }, (_, i) => base + i + 1).filter((n) => n !== base + set && n !== last && n > base + 1 && Math.abs(n - base - set) <= 4);
  return one(all, rnd);
}
/** One short line about why, said after he has seen it. */
export function why(q) {
  if (q.winner === "both") return q.thing[0] === q.thing[1] ? "Both at once!" : "Heavy or light, both at once!";
  const win = q.winner === "blue" ? 0 : 1, lose = 1 - win;
  if (q.h[win] !== q.h[lose] && q.rug[0] === q.rug[1] && q.thing[0] === q.thing[1]) return "Higher is faster!";
  if (q.rug[0] !== q.rug[1] && q.thing[0] === q.thing[1]) return q.rug[win] === "ice" ? "Ice is slippery!" : { wood: "Wood is smooth.", grass: "Grass is slow.", felt: "The rug is soft and slow.", sand: "Sand is slow.", ice: "Ice is slippery!" }[q.rug[lose]];
  if (q.thing[0] !== q.thing[1] && q.h[0] === q.h[1] && q.rug[0] === q.rug[1]) {
    const slow = { brick: "A brick only slides.", duck: "The duck walks by itself.", wheel: "The wheel is slow to turn.", beach: "The beach ball is all air.", rubber: "The rubber ball is squashy.", snow: "Snow is sticky.", pumpkin: "The pumpkin is bumpy." }[q.thing[lose]];
    return slow || "This one was faster.";
  }
  return "This one was faster.";
}

/** Fast enough for the loop, with a radius r? (Metres a second.) A rolling ball needs less than a sliding brick; a duck walks, it does not fly round. */
export const loops = (lane, speed, r) => !lane.walks && speed * speed >= G * r * (lane.slides ? 5 : 1 + 4 / (1 + THINGS[lane.thing].k));

/** What each full star leaves for good, one after the other. */
export const GIFTS = ["flag", "balloon", "kite", "lamps", "duck", "tulips", "rainbow", "bird", "rocket", "butterfly", "windsock", "star"];
