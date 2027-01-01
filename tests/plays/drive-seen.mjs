/* Out with Gus: he drives, runs into things, unfolds, folds, and goes through the gate. env PLACE=ice. */
export default async ({ app, run, tap, drag, shot, picture, env, log }) => {
  const he = () => app.now.robot.group.position.clone(); if (env.PLACE) { await app.go("it", { place: env.PLACE }); }
  // No fixed spot on the screen: a narrow one does not show it. A ground spot is brought toward him until it shows; a tap on a toy takes one that stands in the picture.
  const shows = (p) => { const s = app.stage.spot(p); return s[2] < 1 && s[0] > 20 && s[0] < app.stage.wide - 20 && s[1] > app.stage.high * 0.25 && s[1] < app.stage.high - 20; };
  const near = (x, z) => () => { const m = he(), p = m.clone().set(x, 0, z); for (let i = 0; i < 20 && !shows(p); i++) p.lerp(m.clone().setY(0), 0.15); return p; };
  const stands = () => { const m = he(), g = app.now.door.group.position; return [...app.touch.things].filter((t) => !t.off?.()).map((t) => t.at()).find((p) => p && shows(p) && Math.hypot(p.x - m.x, p.z - m.z) > 2.5 && Math.hypot(p.x - g.x, p.z - g.z) > 3) ?? near(-4.4, 1.4)(); };
  await run(2.4); const l = [shot()], a = he(); await drag(near(a.x, a.z - 1.6), near(3, -1), 1.4); await run(0.8); l.push(shot()); await tap(stands); await run(2.2); l.push(shot()); await tap(() => he().setY(he().y + 0.9)); await run(3); l.push(shot()); await tap(near(1, 3)); await run(4); l.push(shot());
  const g = app.now.door.group.position; await tap(near(g.x, 1.2)); await run(2.6); await tap(() => g.clone().setY(1.2)); for (let i = 0; i < 40 && app.now.door.group.position === g; i++) await run(0.2); await run(1.2); l.push(shot()); picture(env.PLACE || "beach", l);
};
