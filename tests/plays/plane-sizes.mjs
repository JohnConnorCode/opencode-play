/* Sizes tell the truth, measured from what is drawn: one of each on the apron and one of each in the hold.
   Ten, hundred and thousand each cover at least 1.3 times the screen of the one before; upright, what is in the hold is wide enough to count.
   Prints SIZES true. */
import { solver } from "./plane-hand.mjs";

export default async (t) => {
  const { app, stage, run, tap, spot, log, picture, wide, high } = t, s = solver(t), bad = [], out = {};
  const { Matrix4, Vector3 } = await import("../../next/engine/three.js");
  app.keep.once("plane:watch");
  /** The outline on the screen of one drawn thing: its area and its width. */
  const drawn = (kind, i) => {
    const m = app.now.gear[kind], M = new Matrix4(), at = [];
    m.updateWorldMatrix(true, false); m.geometry.computeBoundingBox(); m.getMatrixAt(i, M); M.premultiply(m.matrixWorld);
    const b = m.geometry.boundingBox;
    for (let c = 0; c < 8; c++) { const p = spot(new Vector3(c & 1 ? b.max.x : b.min.x, c & 2 ? b.max.y : b.min.y, c & 4 ? b.max.z : b.min.z).applyMatrix4(M)); at.push([p.x, p.y]); }
    at.sort((a, z) => a[0] - z[0] || a[1] - z[1]);
    const turn = (o, a, z) => (a[0] - o[0]) * (z[1] - o[1]) - (a[1] - o[1]) * (z[0] - o[0]);
    const half = (list) => { const h = []; for (const p of list) { while (h.length > 1 && turn(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
    const hull = [...half(at), ...half([...at].reverse())];
    return { left: at[0][0], right: at.at(-1)[0], top: Math.min(...at.map((p) => p[1])), bottom: Math.max(...at.map((p) => p[1])), area: Math.abs(hull.reduce((sum, p, k) => sum + p[0] * hull[(k + 1) % hull.length][1] - hull[(k + 1) % hull.length][0] * p[1], 0)) / 2, wide: at.at(-1)[0] - at[0][0] };
  };
  const ORDER = ["one", "ten", "hundred", "thousand"];
  for (const [level, item] of [[9, "1111"], [6, "10+9"], [7, "90+9"], [9, "3333"]]) {
    app.go("home"); await run(0.3); app.keep.setLevel("count", level, true); app.keep.due = () => [item]; app.keep.own("gus").flown = [];
    const dice = Math.random; Math.random = () => 0.1; app.go("it"); await run(1.5); Math.random = dice; await s.ready(); await run(1.5);
    const { want } = s.st(), kinds = ORDER.filter((k) => k in want), ground = {}, hold = {};
    for (const k of kinds) ground[k] = drawn(k, 0);
    // All the loaded pieces stand behind the pieces of the stack, which are drawn first.
    const stack = Object.fromEntries(kinds.map((k) => [k, app.now.gear[k].count]));
    await s.load(Object.fromEntries(kinds.map((k) => [k, want[k] ? 0 : 1]))); await run(2);
    for (const k of kinds) hold[k] = drawn(k, stack[k]);
    for (const [where, set] of [["apron", ground], ["hold", hold]]) {
      for (let i = 1; i < kinds.length; i++) { const times = set[kinds[i]].area / set[kinds[i - 1]].area; if (times < 1.3) bad.push(`${item}, ${where}: a ${kinds[i]} is only ${times.toFixed(2)} times a ${kinds[i - 1]}`); }
    }
    if (wide < high) for (const k of kinds) if (hold[k].wide < 26) bad.push(`${item}: a ${k} in the hold is ${Math.round(hold[k].wide)} points wide`);
    // Nothing on the apron, the handle neither, stands in front of what is in the hold.
    const front = kinds.flatMap((k) => [...Array(stack[k])].map((_, i) => drawn(k, i))).concat(t.edges(app.now.lever.base));
    for (const k of kinds) for (let i = stack[k]; i < app.now.gear[k].count; i++) {
      const a = drawn(k, i), size = (a.right - a.left) * (a.bottom - a.top);
      const hidden = Math.max(0, ...front.map((f) => Math.max(0, Math.min(a.right, f.right) - Math.max(a.left, f.left)) * Math.max(0, Math.min(a.bottom, f.bottom) - Math.max(a.top, f.top)) / size));
      if (hidden > 0.12) bad.push(`${item}: a ${k} in the hold is ${Math.round(hidden * 100)}% behind the apron`);
    }
    out[item] = Object.fromEntries(kinds.map((k) => [k, `${Math.round(ground[k].wide)}/${Math.round(hold[k].wide)}`]));
    if (item === "3333") picture("piles");
  }
  log("WIDE apron/hold", JSON.stringify(out));
  if (bad.length) log("FAILED", bad.join("; ")); else log("SIZES true");
};
