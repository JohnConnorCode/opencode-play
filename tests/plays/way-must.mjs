/* Every thing that can stand in the road, one after the other: what the word is about is inside the screen and under no plate,
   the plates are big enough and apart, and on two lines no letter touches the other line. Prints MUST all clear {…}. */
import { word as print } from "../../next/engine/print.js";
import { Part } from "../../next/engine/shape.js";
import { LINES, WAY, PAIRS, order } from "../../next/games/read-way-rules.js";
import { solver } from "./way-first.mjs";

/** The question itself, put where the game keeps the one he left unread: then it is there when he comes back. */
export async function force({ app, run }, s, level, word, land) {
  const line = Object.keys(LINES).find((k) => LINES[k].line === word), [adj, second] = word.split(" ");
  let q;
  if (line) q = { kind: "line", act: LINES[line].act, thing: line, land: LINES[line].lands[0], plates: [word, ...LINES[line].near.map((x) => x.line)] };
  else if (PAIRS[word] && (adj === "big" || adj === "six")) { const act = second.replace(/s$/, ""); q = { kind: adj, act, thing: WAY[act].thing, land: WAY[act].lands[0], plates: [word, adj === "six" ? "big " + act : "six " + act + "s", "red van"] }; }
  else if (PAIRS[word]) q = { kind: "thing", act: "wave", thing: "wish", land: "wood", plates: [word, (adj === "red" ? "wet " : "red ") + second, adj + (second === "van" ? " bus" : " van")] };
  else q = { kind: "act", act: word, thing: WAY[word].thing, land: WAY[word].lands[0], plates: [word, ...["hop", "dig", "nap"].filter((w) => w !== word).slice(0, 2)] };
  q.word = word; if (land) q.land = land;
  const n = order(level).indexOf(q.land);
  if (app.now?.see) { app.go("home"); await s.until(() => app.id === "home"); }
  app.keep.setLevel("read", level, true); app.keep.put("gus", "road", n); app.keep.put("gus", "way-q", { level, n, q, misses: 0, given: false });
  app.go("way"); await s.until(() => app.id === "way" && app.now?.see && s.see().q, 60); await s.ready(); await run(0.2);
  if (s.see().q.word !== word) throw new Error("not this one: " + word + " " + s.see().q.word);
}
/** Read it, and stand before the next one. */
export async function next({ run }, s) { const q = s.see().q; await s.give(s.right()); await s.until(() => s.see().q !== q && s.reading(), 60); await run(0.2); }

export default async (t) => {
  const { app, stage, run, edges, log, wide, high } = t, s = solver(t), bad = [];
  let small = 999;
  app.keep.once("gus:way");
  const boxOf = (row, size, y) => { const g = new Part().join(print(row, { high: size, thick: 1, round: 0, paint: { c: "#000000" } }), [0, y, 0]).build([0, 0, 0], 0); g.computeBoundingBox(); return g.boundingBox; };
  const all = [...Object.keys(WAY).map((w) => [1, w]), ...["big hop", "six hops", "big dig", "six digs", "big kick", "six kicks", "red van", "wet cup"].map((w) => [6, w]), ...Object.values(LINES).map((l) => [7, l.line])];
  for (const [level, word] of all) {
    await force(t, s, level, word); await run(1.2);
    const v = s.see(), plates = v.cards.map((c) => { const [x, y] = c.home; return { left: x - c.w / 2, right: x + c.w / 2, top: y - c.h / 2, bottom: y + c.h / 2 }; });
    for (const b of plates) {
      small = Math.min(small, b.right - b.left, b.bottom - b.top);
      if (b.left < -1 || b.top < -1 || b.right > wide + 1 || b.bottom > high - 23) bad.push(word + ": a plate outside or at the very bottom");
    }
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) if (plates[j].left < plates[i].right && plates[j].right > plates[i].left && plates[j].top < plates[i].bottom && plates[j].bottom > plates[i].top) bad.push(word + ": plates touch");
    v.here.group.updateMatrixWorld(true); stage.camera.updateMatrixWorld();
    const P = app.now.robot.group.position.clone();
    for (const p of v.here.must) {
      const [x, y] = stage.spot(P.set(...p).applyMatrix4(v.here.group.matrixWorld));
      if (x < 0 || x > wide || y < 0 || y > high) bad.push(`${word}: off the screen ${p}`);
      else if (plates.some((b) => x > b.left + 3 && x < b.right - 3 && y > b.top + 3 && y < b.bottom - 3)) bad.push(`${word}: under a plate ${p}`);
    }
    const him = edges(app.now.robot.group);
    if (him.left < -wide * 0.04 || him.top < -wide * 0.04 || him.right > wide * 1.04 || him.bottom > high + 1) bad.push(`${word}: the robot cut ${[him.left, him.top, him.right, him.bottom].map(Math.round)}`);
    if (plates.some((b) => b.left < him.right - 6 && b.right > him.left + 6 && b.top < him.bottom - 6 && b.bottom > him.top + 6)) bad.push(word + ": a plate over the robot");
    for (const c of v.cards) {
      // Two words and lines have as much free plate above them as below.
      if (c.text.includes(" ")) {
        const boxes = c.rows.map((row, i) => boxOf(row, c.high, c.ys[i])), half = c.h * 0.4, up = half - Math.max(...boxes.map((b) => b.max.y)), down = half + Math.min(...boxes.map((b) => b.min.y));
        if (up < c.h * 0.05 || down < c.h * 0.05 || Math.abs(up - down) > c.h * 0.09) bad.push(`${c.text}: ${(up / c.h).toFixed(2)} free above, ${(down / c.h).toFixed(2)} below`);
      }
      if (c.rows.length < 2) continue;
      const a = boxOf(c.rows[0], c.high, c.ys[0]), b = boxOf(c.rows[1], c.high, c.ys[1]), half = (c.h - c.h * 0.07) / 2;
      if (a.min.y <= b.max.y) bad.push(`${c.text}: the two lines touch`);
      if (a.max.y > half || b.min.y < -half) bad.push(`${c.text}: letters off the plate`);
    }
  }
  log("MUST", bad.length ? "NOT clear: " + [...new Set(bad)].join("; ") : "all clear", JSON.stringify({ small: Math.round(small), things: all.length }));
};
