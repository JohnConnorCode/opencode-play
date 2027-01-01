/* From his right answer to the next plates: nine seconds at most, for every word, with the star's own show on every third. Prints PACE {most, over, thirds}. */
import { LINES, WAY } from "../../next/games/read-way-rules.js";
import { solver } from "./way-first.mjs";
import { force } from "./way-must.mjs";

export default async (t) => {
  const { app, stage, log } = t, s = solver(t), over = [];
  let most = 0, thirds = 0;
  app.keep.once("gus:way");
  const all = [...Object.keys(WAY).map((w) => [1, w]), ...["big hop", "six hops", "big dig", "six digs", "big kick", "six kicks", "red van"].map((w) => [6, w]), ...Object.values(LINES).map((l) => [7, l.line])];
  for (const [level, word] of all) {
    await force(t, s, level, word);
    const q = s.see().q;
    if (s.see().goal.n === 2) thirds++;
    await s.give(s.right());
    const from = stage.time;
    await s.until(() => s.see().q !== q && s.see().cards.length && !s.see().cards[0].hidden, 40);
    const took = stage.time - from; most = Math.max(most, took); if (took > 9) over.push(`${word} ${took.toFixed(1)}`);
  }
  log("PACE", JSON.stringify({ most: +most.toFixed(1), over, thirds }));
};
