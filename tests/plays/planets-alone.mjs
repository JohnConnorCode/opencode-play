// The planets, played by a child who is alone (planets-kit.mjs). Only the names of the things stand here, for what a fault is called.
import { playsAlone } from "./planets-kit.mjs";
export const name = (app, stage) => {
  const v = app.now.see(), out = ["sun", "mercury", "venus", "earth", "mars", "jupiter", "saturn", "uranus", "neptune", "moon"].map((id) => { const [x, y] = v.spot(id); return [id, { x, y }]; });
  if (v.rocket) { const [x, y] = stage.spot(v.rocket); out.push(["rocket", { x, y }]); }
  return out;
};
export default playsAlone("planets", name);
