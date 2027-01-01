/* The flower beds, trees and distant shore. Their geometry can arrive while the first marble rolls in. */
import { C } from "../engine/colors.js";
import { Part, ball, ring } from "../engine/shape.js";
import { bush, chance, flower, mushroom, stone, tree, tuft } from "../engine/nature.js";
import { hill, island, mountain } from "../engine/heights.js";
import { house, lighthouse, windmill } from "../engine/town.js";
import { MILL, scenery } from "./marbles-land.js";

export function garden() {
  const land = scenery(), far = scenery(), mill = windmill({ far: true });
  const rnd = chance(71), { abs } = Math, TAU = Math.PI * 2;
  for (const [x, z, size, kind] of [[-10.6, -6.6, 1.5, "apple"], [10.8, -7, 1.55, "round"], [-13.6, -2.4, 1.35, "fir"], [13.8, -3.4, 1.4, "blossom"], [-15.5, -9.4, 1.5, "tall"], [16, -10, 1.4, "fir"], [-13, 3.6, 1, "round"], [13, 4.2, 1, "apple"]])
    land.add(tree({ kind, seed: Math.round(abs(x)), far: z < -7.5 || abs(x) > 12 }), [x, z], { size, turn: rnd() * TAU });
  for (const [x, z, size, seed] of [[-8.4, -5.6, 1.25, 1], [8.6, -5.8, 1.35, 2], [-6.6, 2.7, 0.8, 3], [6.6, 2.7, 0.8, 5]]) land.add(bush({ seed }), [x, z], { size });
  for (const [x, z, size, seed] of [[7.4, -10.6, 0.9, 2], [-6.4, -10.8, 0.75, 1], [-11.5, -11.4, 1.1, 3], [12.8, -11.6, 0.8, 5]]) land.add(stone({ seed }), [x, z], { size });
  for (const [x, z, seed] of [[-8.9, -2.1, 0], [9.2, 0.4, 2]]) land.add(mushroom({ seed }), [x, z], { size: seed === 1 ? 0.7 : 1 });
  for (const s of [-1, 1]) land.add(new Part("Ball").add(ball(0.55), s < 0 ? C.red : C.yellow, [0, 0.55, 0]).add(ring(0.565, 0.5, 0.1, 0.02), C.cream, [0, 0.55, 0]), [s * 5.4, 3.9]);
  // Flowers in a bed along the fence and round the paving, grass tufts between.
  const bed = (i, row) => (i < 9 ? [-11.5 + i * 2.8 + rnd(), -8.2 - rnd() * 0.6 + row, 0.8 + rnd() * 0.35, rnd() * 6] : [(i % 2 ? -1 : 1) * (7.3 + rnd() * 1.8), -4.4 + (i - 9) * 1.3 + row, 0.75 + rnd() * 0.3, rnd() * 6]);
  // They lie in the ground's own mesh: no draw of their own and no shadow, and each still answers by itself.
  const daisy = flower({ seed: 1, kind: "daisy" }), tulip = flower({ seed: 2, kind: "tulip", color: "red" }), grass = tuft({ seed: 3 });
  const plant = (part, [x, z, size, turn]) => land.floor.join(part, [x, 0, z], [0, turn * 57, 0], size);
  for (let i = 0; i < 14; i++) plant(daisy, bed(i, 0));
  for (let i = 0; i < 11; i++) plant(tulip, bed(i, 0.5));
  for (let i = 0; i < 30; i++) { const x = ((i * 7.31) % 24) - 12, z = -11 + ((i * 3.77) % 15.5), off = Math.hypot(x, z + 1.6) < 7.3 || (abs(x) < 5.4 && z > 0.6); plant(grass, [off ? x + (x < 0 ? -7 : 7) : x, z, 0.8 + (i % 3) * 0.2, i]); }

  // Across the water: islands with palms and the lighthouse, a village and the windmill on the headlands, mountains at the back.
  far.add(island({ seed: 2, r: 2.6, far: true }), [-10.5, -23]).add(island({ seed: 4, r: 2.1, kind: "rocks", far: true }), [8, -25.5]).add(lighthouse({ far: true }), [7.6, -25.5], { y: 0.35 });
  for (const [x, z, r, high, woods, seed] of [[-22, -36, 8, 3.2, 6, 1], [21, -38, 9, 3.6, 7, 2], [-7, -38, 5.5, 2.2, 3, 4], [6, -43, 7, 2.6, 2, 5]]) far.add(hill({ seed, r, high, woods, far: true }), [x, z]);
  for (const [x, y, z, size, seed, turn] of [[4, 2.3, -41.6, 0.85, 0, -0.2], [6.6, 2.4, -42.6, 0.9, 1, 0.15], [9, 1.7, -41.4, 0.75, 2, 0.4], [-20, 2.9, -35, 0.85, 3, 0.3], [23, 3.2, -37, 0.8, 4, -0.4]]) far.add(house({ seed, far: true }), [x, z], { y, size, turn });
  far.add(mill.still, [MILL.at[0], MILL.at[2]], { y: MILL.at[1], size: MILL.size });
  for (const [x, z, r, high, seed] of [[-36, -52, 9, 11, 2], [-17, -58, 10, 14, 3], [3, -63, 12, 17, 5], [23, -57, 10, 13.5, 7], [42, -50, 9, 11, 9]]) far.add(mountain({ seed, r, high, far: true }), [x, z]);
  land.floor.join(far.things);
  return { ...land.shapes(), sails: mill.sails.build([0, 0, 0], 0.3) };
}
