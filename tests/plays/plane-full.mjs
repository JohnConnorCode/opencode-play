/* Spare places in every column: a hold filled to the top, in every column that has a stack, is never right, so only the sign tells him.
   Levels 1, 3, 7, 8 and 9, three numbers each. Prints FULL never right. */
import * as R from "../../next/games/plane-rules.js";
import { solver } from "./plane-hand.mjs";

export default async (t) => {
  const { app, run, tap, log } = t, s = solver(t), bad = [];
  app.keep.once("plane:watch");
  for (const level of [1, 3, 7, 8, 9]) {
    app.go("home"); await run(0.3); app.keep.setLevel("count", level, true); app.go("it"); await run(2);
    for (let round = 0; round < 3; round++) {
      await s.ready(); await run(0.5);
      const { q, want, flights, misses } = s.st(), places = R.places(q);
      for (const k in want) for (let i = s.st().have[k]; i < places[k].at.length; i++) { await tap(() => app.now.supply(k)); await run(0.25); }
      await run(1.5);
      if (R.total(s.st().have) <= R.total(want)) bad.push(`level ${level}: filled ${JSON.stringify(s.st().have)} is not too many for ${JSON.stringify(q)}`);
      await s.pull(); await s.until(() => s.st().misses > misses || s.st().flights > flights, 60);
      if (s.st().flights > flights) bad.push(`level ${level}: a full hold flew for ${JSON.stringify(q)}`);
      // Then as it should be, so that the next number comes.
      await s.load(); await s.pull(); await s.until(() => s.st().flights > flights, 90);
    }
  }
  if (bad.length) log("FAILED", bad.join("; ")); else log("FULL never right");
};
