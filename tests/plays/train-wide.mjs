// A block of two letters is wider than one of one: at the left end of the row, on a phone lying down, it is whole too. Prints WIDE.
import { solver } from "./train-first.mjs";
import { dice } from "./hands.mjs";

export default async (t) => {
  const { app, run, edges, log } = t, s = solver(t), lefts = {};
  // Words and throws of the dice at which such a block stood over the edge.
  for (const [word, seed] of [["brick", 16], ["bath", 23], ["dress", 63]]) {
    app.go("home"); await s.until(() => app.id === "home"); app.keep.setLevel("spell", 5, true); app.keep.own("gus").cargo = null; app.keep.due = () => [word];
    dice(seed); app.go("it"); await s.ready(); await run(1.8);
    lefts[word] = Math.round(Math.min(...s.loose().map((b) => edges(s.see().items[b.id].root).left)) * 10) / 10;
  }
  log("WIDE", JSON.stringify(lefts), Object.values(lefts).every((x) => x >= 8) ? "all" : "NOT");
};
