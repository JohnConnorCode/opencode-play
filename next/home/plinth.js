/* The round plate a place of his world stands on (home/home.js): its upper side is y = 0, so that a toy simply stands on it. */
import { C } from "../engine/colors.js";
import { Part, lathe, ring } from "../engine/shape.js";

export const plinth = (top = C.grass2, side = C.earth) => new Part()
  .add(lathe([[0, -0.5], [2.06, -0.5], [2.15, -0.4, 0.08], [2.15, -0.07, 0.05], [2.08, -0.02], [0, -0.02]], 40, 1, 1), side)
  .add(lathe([[2.13, -0.06], [2.11, 0, 0.03], [2.02, 0.012], [0, 0.012]], 40, 1, 1), top);
/** For the small worlds that float (moon-….js): with a cup of brass below them. */
export const cup = (side = C.navy) => plinth(C.plaster, side).add(lathe([[0.62, 0], [0.5, 0.1, 0.05], [0.3, 0.2, 0.05], [0.34, 0.34, 0.05], [0.72, 0.52, 0.03], [0.66, 0.54, 0.02], [0, 0.36]], 36), C.brass).add(ring(1.72, 1.6, 0.05, 0.02, 48), C.gold, [0, 0.02, 0]);
