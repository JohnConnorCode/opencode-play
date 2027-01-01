/* At night he still sees the robot, what stands in the road and the road: what stands there is never much darker than by day.
   Prints NIGHT {word: night brightness as a part of day's}. */
import { AIR } from "../../next/games/read-way-road.js";
import { solver } from "./way-first.mjs";
import { force } from "./way-must.mjs";

export default async (t) => {
  const { app, stage, run, log, shot, picture, env } = t, s = solver(t), out = {};
  app.keep.once("gus:way");
  const grey = (d, i) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
  for (const word of (env.WORDS || "nap,spin,stop,clap,rock,tip").split(",")) {
    await force(t, s, 1, word, "night"); await run(3);
    const here = s.see().here, lit = async (name) => { s.see().air(name, true); stage.tone(AIR[name].light, 0.01); await run(0.05); };
    const seen = shot(); if (env.NAME) picture(env.NAME + "-" + word, [seen]);
    here.group.visible = false; const bare = shot(); here.group.visible = true;
    // The same by day: the sun and the sky of the village.
    await lit("village"); const day = shot(); await lit("night");
    let a = 0, b = 0;
    for (let i = 0; i < seen.data.length; i += 3) if (Math.abs(seen.data[i] - bare.data[i]) + Math.abs(seen.data[i + 1] - bare.data[i + 1]) + Math.abs(seen.data[i + 2] - bare.data[i + 2]) > 24) { a += grey(seen.data, i); b += grey(day.data, i); }
    out[word] = +(a / b).toFixed(2);
  }
  log("NIGHT", JSON.stringify(out));
};
