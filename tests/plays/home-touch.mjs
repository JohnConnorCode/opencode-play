// Every place of his world is touched once, as he would touch it: which game or page opens and how long it takes. Prints TOUCH {…}; fails when one opens nothing or another one.
//   PLAIN=1 node scripts/play.mjs next/home/home.js tests/plays/home-touch.mjs out 820 1180
import { PAGES } from "../../next/home/moons.js";
import { AROUND } from "../../next/home/home.js";
export default async ({ app, stage, run, tap, log }) => {
  const go = app.go.bind(app), out = {}; let went = null, at = 0;
  app.go = async (id, how) => { if (id === "it") return go(id, how); went = [id, +(stage.time - at).toFixed(2)]; };
  globalThis.location = { ...globalThis.location, origin: "https://aury.test", href: "https://aury.test/", protocol: "https:", assign: (u) => (went = [new URL(u).pathname, +(stage.time - at).toFixed(2)]) };
  for (const id of AROUND) {
    app.leave(); await go("it", { from: id }); await run(2.5); const p = app.now.places.find((q) => q.id === id); stage.scene.updateMatrixWorld(true); const [u, v] = stage.spot(app.now.heart(p)); let spot = null; // Where his finger means it: exactly what is drawn, or its ground.
    for (let d = 0; d <= 120 && !spot; d += 8) for (const [dx, dy] of [[0, 0], [0, d], [0, -d], [-d, 0], [d, 0]]) if (!spot && app.now.meant({ x: u + dx, y: v + dy }).z?.p === p) spot = { x: u + dx, y: v + dy };
    if (!spot) throw new Error("no finger finds " + id); went = null; at = stage.time; await tap(spot); await run(2.5); out[id] = went;
    const want = PAGES[id] ? "/" + PAGES[id] : id === "rocket" ? "space" : id; if (went?.[0] !== want) throw new Error(id + " opens " + (went?.[0] || "nothing") + ", not " + want);
  }
  log("TOUCH", JSON.stringify(out));
};
