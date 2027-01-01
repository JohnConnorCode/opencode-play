// The golden rim on an empty place is a light, not a thing: a finger on it gets what is behind, never something without a name. Prints RIMS.
import { solver } from "./ship-first.mjs";
import { Vector3 } from "../../next/engine/three.js";

export default async (t) => {
  const { app, run, tap, spot, log } = t, s = solver(t);
  app.go("it"); await s.ready(); await run(1);
  // Every third tap on what waits, its sounds knock in the empty places.
  for (let i = 0; i < 3; i++) { await tap(s.see().passenger.middle); await run(0.3); }
  await run(0.8);
  const i = s.see().round.trays.indexOf(null), p = spot(s.see().frame(i).add(new Vector3(-0.56, 0, 0.36))), hit = app.answer.under(p.x, p.y);
  log("RIMS", hit && hit.color.getHexString() === "ffc21a" ? "answer to a finger" : "only a light");
};
