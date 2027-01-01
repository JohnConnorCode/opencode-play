/* All his robots. Which one he plays with now is kept (keep.own("gus").who), so he meets the same one outside. Each has his own stars and presents: keep.own(id). */
export const ROBOTS = { gus: () => import("./gus.js"), dig: () => import("./dig.js"), rex: () => import("./rex.js"), zap: () => import("./zap.js") };
/** who: the one that was touched, or the one he had last. Gives back his whole file: { default: spec, PAINT, tricks, wear }. */
export async function robot(keep, who) { const id = ROBOTS[who] ? who : ROBOTS[keep.own("gus").who] ? keep.own("gus").who : "gus"; if (keep.own("gus").who !== id) keep.put("gus", "who", id); return ROBOTS[id](); }
