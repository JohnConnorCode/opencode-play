/* The Rolling lab: what a thing does past the finish line, in what he has built there (or before the dominoes). A show: who came first is settled at the line.
   after(…) gives where it is so long after the line: x along the floor, y its middle, z away from its lane, and a word at the moments that are heard. */
import { DOMINO, END, FINISH, HALF, SCALE } from "./lab-world.js";
import { THINGS, loops } from "./lab-rules.js";

const { sin, cos, acos, min, max, PI } = Math, TAU = PI * 2, G = 9.81, LOOP = 0.7;
const ease = (k) => k * k * (3 - 2 * k), slow = (k) => 1 - (1 - k) * (1 - k);
/** Where the finger finds what is built. */
export const MIDDLE = { dominoes: [END + 1.1, 0.4], loop: [END + 1, 0.75], jump: [END + 1.2, 0.3], bend: [END + 0.9, 0.3], water: [END + 1.15, 0.4], funnel: [END + 1.15, 0.8] };

/** speed: at the line, in the ramps' own measure; rate: how much slower than true it is all shown; side: -1 the blue lane, 1 the orange; first: it was not beaten. */
export function after(piece, { speed, rate, thing, lane, side, first }, u) {
  const half = HALF[thing], v = max(0.7, speed * SCALE * rate), out = { x: FINISH + v * u, y: half, z: 0 };
  if (piece === "dominoes") {
    const to = DOMINO.from - 0.09 - half - (first ? 0 : 0.3), k = min(1, u / min(1.2, max(0.25, (2 * (to - FINISH)) / v)));
    out.x = FINISH + (to - FINISH) * slow(k); if (k >= 1) out.mark = first ? "knock" : "rest";
    return out;
  }
  const to = piece === "loop" ? END + 1 : piece === "funnel" ? END + 0.3 : END, approach = (to - FINISH) / v;
  if (u < approach) return out;
  const t = u - approach; out.x = to;
  if (THINGS[thing].walks && piece !== "water" && piece !== "bend") { out.x = to - (piece === "loop" ? 0.2 : half); out.mark = "quack"; return out; }
  if (piece === "loop") {
    const r = max(0.24, LOOP - half);
    if (loops(lane, speed, LOOP / SCALE)) {
      const turn = min(TAU, (t * max(3.4, v)) / 0.6);
      out.x = to + r * sin(turn); out.y = LOOP - r * cos(turn); out.mark = "round";
      if (turn >= TAU) { const k = min(1, (t - (TAU * 0.6) / max(3.4, v)) / 0.8); out.x = to + 1.3 * slow(k); out.y = half; out.mark = "out"; }
      return out;
    }
    // Not fast enough: part of the way up, and back again.
    const up = min(1.45, acos(max(-0.1, 1 - (speed * speed * (1 + (THINGS[thing].k || 0))) / (2 * G * (LOOP / SCALE)))));
    if (t < 1) { const a = up * sin(PI * t); out.x = to + r * sin(a); out.y = LOOP - r * cos(a); out.mark = "climb"; }
    else { out.x = to - 0.9 * slow(min(1, (t - 1) / 0.8)); out.mark = "back"; }
    return out;
  }
  if (piece === "jump") {
    const climb = 0.85 / v;
    if (v < 1.5) { const k = sin(PI * min(1, t / 1.1)); out.x = to + 0.45 * k; out.y = half + 0.2 * k; if (t >= 1.1) { out.x = to - 0.4 * slow(min(1, t - 1.1)); out.mark = "back"; } return out; }
    if (t < climb) { out.x = to + v * t; out.y = half + 0.36 * min(1, (v * t) / 0.85); return out; }
    const range = min(1.7, max(0.55, (v * v) / 9)), k = min(1, (t - climb) / 0.55);
    out.x = to + 0.85 + range * k; out.y = half + 0.36 * (1 - k) + range * 0.45 * 4 * k * (1 - k) + (k >= 1 ? 0.1 : 0); out.mark = k < 1 ? "fly" : "land";
    return out;
  }
  if (piece === "water") {
    const climb = 0.35 / v;
    if (t < climb) { out.x = to + v * t; out.y = half + 0.58 * min(1, (v * t) / 0.35); return out; }
    const k = min(1, (t - climb) / 0.4), floats = THINGS[thing].floats;
    out.x = to + 0.35 + 0.8 * k; out.y = (half + 0.58) * (1 - k) + (floats ? 0.66 : 0.37) * k + 0.4 * sin(PI * k);
    if (k >= 1) { out.mark = floats ? "float" : "sink"; if (floats) { out.y = 0.66 + 0.05 * sin((t - climb) * 4); out.x += 0.12 * sin((t - climb) * 1.3); } }
    return out;
  }
  if (piece === "funnel") {
    const mid = END + 1.15;
    if (t < 0.4) { const k = t / 0.4; out.x = to + (mid - 0.78 - to) * k; out.y = half + (1.12 - half) * k + 0.5 * sin(PI * k); out.mark = "hop"; return out; }
    if (THINGS[thing].slides || THINGS[thing].walks) { const k = min(1, (t - 0.4) / 0.4); out.x = mid - 0.78 + 0.78 * k; out.y = 1.12 - 0.6 * k + 0.3 * sin(PI * k); out.mark = k < 1 ? "hop" : "in"; return out; }
    const k = min(1, (t - 0.4) / 2.4), r = 0.78 * (1 - k) + 0.05, a = PI + TAU * 3.2 * k * k + 4 * k;
    out.x = mid + cos(a) * r; out.z = sin(a) * r; out.y = 1.12 - 0.62 * k * k; out.mark = "spin";
    if (k >= 1) { const e = ease(min(1, (t - 2.8) / 0.8)); out.x = mid + 1.25 * e; out.y = 0.5 + (half - 0.5) * min(1, e * 2); out.z = 0; out.mark = "out"; }
    return out;
  }
  // The bend: a quarter of a circle away from the other lane.
  const a = min(1.35, (v * t) / 1.45);
  out.x = to + 1.45 * sin(a); out.z = side * 1.45 * (1 - cos(a)); if (a >= 1.35) out.mark = "rest";
  return out;
}
