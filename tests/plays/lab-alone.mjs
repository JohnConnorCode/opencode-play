// The rolling lab, played by a child who is alone (planets-kit.mjs). Only the names of the things stand here, for what a fault is called.
import { playsAlone } from "./planets-kit.mjs";
export const name = (app, stage) => {
  const v = app.now.see(), on = (n, p) => { const [x, y] = stage.spot(p); return [n, { x, y }]; };
  return [...(v.lever ? [on("lever", v.lever)] : []), ...(v.flag ? [on("flag", v.flag.position)] : []), ...(v.stock || []).map((s) => on(s.id + " on the shelf", s.m.position)),
    ...(v.lanes || []).flatMap((l, i) => [["wheel", l.wheel], ["thing", l.body], ["bell", l.bell], ["rug board", l.board]].flatMap(([n, o]) => (o ? [on(`${n} ${i}`, o.position)] : [])))];
};
export default playsAlone("lab", name);
