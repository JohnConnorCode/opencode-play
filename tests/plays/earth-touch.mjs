// He moves what he touches: the globe turns only when the globe is pulled; the Moon, an animal and the bubble answer by themselves. Prints TOUCH when all holds.
export default async (p) => {
  const { app, stage, run, drag, log, wide, high } = p;
  if (!app.now?.world) app.go("earth");
  for (let i = 0; i < 100 && !app.now?.world; i++) await run(0.1);
  const g = () => app.now, fail = (why) => { throw new Error(why); };
  app.keep.once("earth:watch"); app.keep.once("earth:hand"); await run(1.5);
  const turned = () => Math.abs(g().turn.yaw.x - yaw) + Math.abs(g().turn.tilt.x - tilt); let yaw, tilt;
  const still = async (what, from) => { await run(2); yaw = g().turn.yaw.x; tilt = g().turn.tilt.x; const [x, y] = from(); await drag({ x, y }, { x: x + (x > wide / 2 ? -90 : 90), y: y + 30 }, 0.4); await run(0.3); if (turned() > 0.02) fail(`a pull on ${what} turns the globe by ${turned().toFixed(2)}`); };
  await still("the Moon", () => { for (let i = 0; i < 200 && g().moonAt.position.z < 0; i++) stage.turn((stage.last || 0) + 16); return stage.spot(g().moonAt.position); });
  await still("an animal", () => stage.spot(g().world.all.find((x) => x.kind === "animal" && x.shown && x.near() > 0.8).where()));
  await still("the sky", () => [wide * 0.12, high * 0.9]);
  g().ask(); for (let i = 0; i < 100 && !(g().question() && !g().busy()); i++) await run(0.1);
  await still("the bubble", () => stage.spot(g().wish.position));
  // And the globe itself does turn.
  await run(2); yaw = g().turn.yaw.x; tilt = g().turn.tilt.x;
  const [cx, cy] = stage.spot(g().sunAt.position.clone().set(0, 0, 0));
  let dy = 40; while (dy < 140 && app.touch.find(cx - 60, cy + dy)) dy += 10; // A finger on somebody there moves only him.
  await drag({ x: cx - 60, y: cy + dy }, { x: cx + 60, y: cy + dy }, 0.3); await run(0.5); if (turned() < 0.3) fail("a pull on the globe does not turn it");
  log("TOUCH", "all holds");
};
