/* Each place on the hill has a small toy of its own from the first turn.
   One mesh, made locally. The moving model grows up in its place. */
import { C } from "../engine/colors.js";
import { Part, ball, box, can, coarse, plate, ring, star, tube } from "../engine/shape.js";
import { fit } from "../engine/print.js";
import { boat, bridge, house } from "../engine/town.js";
import { car, engine } from "../engine/rail.js";

const made = new Map(), sides = [-1, 1], front = [90, 0, 0];
export const title = (id) => ({ workshop: "Robots", way: "Walk", lab: "Rolling lab" })[id] || id[0].toUpperCase() + id.slice(1);
export function miniature(id) {
  if (made.has(id)) return made.get(id);
  const detail = coarse(0.18);
  try { made.set(id, build(id)); } finally { coarse(detail); }
  return made.get(id);
}
function build(id) {
  const water = ["bridge", "ship", "earth"].includes(id);
  const p = new Part().add(can(2.1, 0.32, 0.09, 32), C.navy, [0, 0.13, 0])
    .add(can(2.04, 0.12, 0.05, 32), water ? C.blue : C.cream, [0, 0.3, 0])
    .add(ring(1.95, 1.86, 0.04, 0.01, 32), C.brass, [0, 0.36, 0]);
  const orb = (r, color, x, y, z) => p.add(ball(r, 18), color, [x, y, z]);
  const letter = (text, color, x, y, z, size) => p.join(fit(text, size, size, { paint: color, thick: 0.14, round: 0.025 }), [x, y, z]);
  if (id === "house") p.join(house({ far: true, roof: "red", floors: 2 }), [0, 0.36, 0], [0, -20, 0], 0.78);
  else if (id === "bridge") p.join(bridge({ long: 3.9, high: 1.65 }), [0, 0.42, 0], [0, 16, 0]);
  else if (id === "ship") p.join(boat({ size: 1.55 }), [0, 0.72, 0], [0, 56, 0]);
  else if (["train", "drive", "races", "garage"].includes(id)) {
    const { body, wheel, wheels } = id === "train" ? engine() : car({ kind: id === "drive" ? "truck" : id === "garage" ? "van" : "car" });
    for (const [x, y, z, r] of wheels) body.join(wheel, [x, y, z], undefined, r);
    p.join(body, [0, 0.4, 0], [0, -24, 0], 1.4);
  } else if (id === "read" || id === "stories") {
    for (const s of sides) {
      p.add(box(1.65, 2.2, 0.21, 0.1), id === "read" ? C.teal : C.red, [s * 0.81, 1.56, 0], [-12, -s * 17, 0]);
      p.add(box(1.48, 2, 0.15), C.cream, [s * 0.76, 1.59, 0.16], [-12, -s * 17, 0]);
      if (id === "read") letter(s < 0 ? "A" : "a", C.navy, s * 0.8, 1.6, 0.48, 1.05);
      else p.add(plate(star(0.58), 0.12), s < 0 ? C.yellow : C.red, [s * 0.8, 1.6, 0.46]);
    }
  } else if (["math", "letters", "spell", "blocks"].includes(id)) {
    const marks = { math: "1+2", letters: "ABC", spell: "cat", blocks: "123" }[id];
    for (const [i, x] of [-0.74, 0, 0.74].entries()) {
      const y = i === 1 ? 2.46 : 1.06;
      p.add(box(1.38, 1.38, 1.38, 0.15), [C.red, C.teal, C.blue][i], [x, y, 0]);
      letter(marks[i], C.cream, x, y, 0.7, 0.94);
    }
  } else if (id === "planets" || id === "earth") {
    orb(1.32, id === "earth" ? C.blue : C.orange, 0, 1.82, 0);
    if (id === "planets") p.add(ring(2.04, 1.5, 0.15, 0.05, 30), C.yellow, [0, 1.82, 0], [5, 0, 22]);
    else for (const [x, y, z, r] of [[-0.7, 2.36, 0.62, 0.64], [0.8, 1.8, 0.7, 0.58], [0.4, 1.2, 0.9, 0.35]]) orb(r, C.leaf2, x, y, z);
  } else if (id === "coaster" || id === "lab" || id === "marbles") {
    if (id === "coaster") {
      p.add(ring(1.53, 1.24, 0.56, 0.07, 32), C.red, [0, 1.87, 0], front);
      p.add(box(1.15, 0.55, 0.8), C.yellow, [0, 3.65, 0]);
    } else for (const s of sides) {
      const y = 1.82 + s * 0.72;
      p.add(box(3.2, 0.2, 0.7), C.teal, [0, y, 0], [0, 0, -s * 17]);
      orb(0.45, s < 0 ? C.yellow : C.red, -s * 0.55, y + 0.74, 0);
      p.add(can(0.09, 2.56), C.navy, [s * 1.18, 1.64, -0.3]);
    }
  } else if (id === "rocket" || id === "plane") {
    const r = new Part().add(can(0.49, 2.25), C.cream).add(can(0.5, 0.85, 0.08, 18, 0.06), C.red, [0, 1.52, 0])
      .add(can(0.29, 0.15), C.blue, [0, 0.38, 0.46], front);
    if (id === "plane") r.add(box(3.8, 0.83, 0.17), C.orange).add(box(1.5, 0.52, 0.17), C.red, [0, -1.02, 0]);
    else for (const s of sides) r.add(box(0.34, 1.15, 0.42), C.red, [s * 0.6, -0.65, 0], [0, 0, s * 22]);
    p.join(r, [0, 1.92, 0], id === "plane" ? [50, 25, -19] : [0, 0, -12]);
  } else if (id === "theatre") {
    p.add(box(3.4, 2.48, 0.3), C.navy, [0, 1.62, 0]).add(box(3.7, 0.48, 0.8), C.red, [0, 2.96, 0]);
    for (const s of sides) p.add(can(0.43, 2.48), C.red, [s * 1.46, 1.62, 0.24]);
    p.add(plate(star(0.87), 0.26), C.yellow, [0, 1.74, 0.26]);
  } else {
    const robot = id !== "body";
    p.add(box(1.48, 1.23, 0.99, 0.27), robot ? C.orange : C.teal, [0, 1.66, 0]);
    p.add(robot ? box(1.83, 1.32, 1.36, 0.34) : ball(0.82), robot ? C.cream : C.skin, [0, 2.96, 0]);
    if (robot) p.add(box(1.56, 0.8, 0.33, 0.15), C.navy, [0, 2.97, 0.57]);
    for (const s of sides) {
      orb(0.15, robot ? C.mint : C.navy, s * 0.32, 3.02, 0.74);
      p.add(tube([[s * 0.46, 1.92, 0], [s * 1.27, 1.62, 0.2]], 0.22, 0.2), robot ? C.navy : C.skin);
      p.add(box(0.61, 0.76, 0.89, 0.13), C.blue, [s * 0.42, 0.75, id === "way" ? s * 0.4 : 0]);
    }
  }
  return p.build(undefined, 0);
}
