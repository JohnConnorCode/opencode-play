// The rope beside the curtain comes down with his finger and springs back, a tap says what it is, and the hook the star hangs on has the star's name. Prints HANDS {…}.
import { Vector3 } from "../../next/engine/three.js";
import { half } from "../../next/games/theatre-stage.js";
export default async ({ app, stage, run, tap, hold, log, wide, high }) => {
  const P = () => app.now.probe(), out = {}, said = [], say = app.sound.say; app.sound.say = (x, o) => (said.push(x), say.call(app.sound, x, o));
  app.keep.once("gus:theatre"); app.go("it"); await run(0.3);
  for (let i = 0; i < 400 && !(app.now?.probe && !P().busy && P().items.length); i++) await run(0.05); await run(1.5);
  const at = (x, y, z) => { const [a, b] = stage.spot(new Vector3(x, y, z)); return { x: a, y: b }; }, rope = at(half(wide / high > 1.2) - 0.16, 1.7, 0.72), thing = app.touch.find(rope.x, rope.y), pole = thing?.shape?.();
  const y = pole?.position.y, f = await hold(rope); f.to({ x: rope.x, y: rope.y + 25 }); await run(0.1); f.to({ x: rope.x, y: rope.y + 50 }); await run(0.2);
  out.down = +(y - pole.position.y).toFixed(2); out.view = +Math.abs(stage.sway.yaw.x - stage.sway.yaw.home).toFixed(3); await f.off(); await run(2); out.back = Math.abs(pole.position.y - y) < 0.03;
  said.length = 0; await run(1.5); await tap(rope); await run(0.3); out.tap = said.join();
  const hook = at(0, 4.9, 0.93), hit = app.answer.under(hook.x, hook.y); out.hook = hit && app.answer.thing(hit)?.name;
  log("HANDS", JSON.stringify(out));
};
