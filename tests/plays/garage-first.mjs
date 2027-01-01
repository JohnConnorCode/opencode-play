// A first visit with one finger: he drives, stands up, folds again, takes a ramp, jumps to a star, knocks a tower that builds itself, lets a friend out, changes over, goes home and finds it all again. Prints FIRST {…}.
import { RAMPS, TOWERS } from "../../next/games/garage-rules.js";

export const player = (p) => {
  const { app, stage, run, tap, log, wide, high } = p, g = () => app.now;
  const must = (ok, what) => { if (!ok) { const h = g()?.he; throw new Error(`${what} | ${h ? `${h.id} at ${h.way.x.toFixed(1)}, ${h.way.z.toFixed(1)} whole ${h.robot.whole.toFixed(2)} air ${h.air.toFixed(1)} stars ${g().stars}` : "no game"}`); } };
  const until = async (ok, seconds = 20, what = "waited in vain") => { for (let t = 0; t < seconds; t += 0.2) { if (ok()) return; await run(0.2); } must(ok(), what); };
  const at3 = (x, y, z) => stage.spot(stage.camera.position.clone().set(x, y, z));
  const on = (x, y, z) => { const [sx, sy] = at3(x, y, z); return sx > 8 && sy > 90 && sx < wide - 8 && sy < high - 30 ? { x: sx, y: sy } : null; };
  /** A finger on that spot of the rug; where it is out of the picture, on the way there. */
  const touchAt = async (x, z, y = 0) => {
    const h = g().he.way;
    for (let k = 1; k > 0.05; k -= 0.1) { const at = on(h.x + (x - h.x) * k, y * k, h.z + (z - h.z) * k); if (at) return void (await tap(at)); }
    must(false, `nowhere to touch toward ${x}, ${z}`);
  };
  // Where a star or a toy hangs before that spot on the screen, the finger takes that instead: after a few tries he is sent there outright.
  const drive = async (x, z, near = 2.6) => { for (let i = 0; i < 12; i++) { const h = g().he.way; if (Math.hypot(h.x - x, h.z - z) < near && g().he.robot.whole === 0) return; if (i < 6) await touchAt(x, z); else g().go({ x, z }); await run(1.6); } must(false, `never came to ${x}, ${z}`); };
  const him = () => { const h = g().he, [x, y] = at3(h.way.x, h.robot.group.position.y + (h.robot.whole > 0.5 ? 3 : 1.4), h.way.z); return { x, y }; };
  return { g, must, until, on, touchAt, drive, him, log };
};

export default async (p) => {
  const { app, run, tap, stage } = p, s = player(p), { g, must, until } = s, said = [];
  const say = app.sound.say; app.sound.say = (x, how) => (said.push(x), say.call(app.sound, x, how));
  app.go("home"); await run(0.3); app.go("it"); await run(2);
  const id = g().he.id, from = { x: g().he.way.x, z: g().he.way.z };
  must(g().he.robot.whole === 0 && !g().friend, "not a truck alone at the start");
  // A finger on the ground: he drives there.
  await s.touchAt(6, 6); await run(3);
  must(Math.hypot(g().he.way.x - from.x, g().he.way.z - from.z) > 3, "he did not drive");
  // A finger on him: he stands up. Another: a trick. A finger on the ground: he folds and drives.
  await tap(s.him()); await until(() => g().he.robot.whole === 1, 14, "he did not stand up");
  await run(2.5); await tap(s.him()); await run(3);
  await s.touchAt(-2, 3); await until(() => g().he.robot.whole === 0, 14, "he did not fold"); await run(3);
  // A ramp: one touch, and up and off he goes, over the old cars, through stars.
  const [rx, rz] = RAMPS[0]; let flew = 0, high = 0;
  await s.drive(-7, 2, 5);
  await s.touchAt(rx, rz, 0.75);
  for (let t = 0; t < 14; t += 0.1) { await run(0.1); if (g().he.flying) flew += 0.1; high = Math.max(high, g().he.air); }
  must(flew > 0.6 && high > 2.5, `no jump: ${flew.toFixed(1)} s, ${high.toFixed(1)} high`);
  const jumped = g().stars; must(jumped >= 1, "the jump took no star");
  // A star he points at: he goes under it and jumps.
  const star = g().world.stars.find((o) => !o.got && Math.abs(o.x) < 3 && o.z > 0) || g().world.stars.find((o) => !o.got);
  await s.drive(star.x, star.z + 7, 4); await run(1);
  const at = s.on(star.x, star.y, star.z); if (at) await tap(at); else g().reach(g().world.stars.indexOf(star));
  await until(() => star.got, 16, "he did not get the star"); await run(2);
  // Through a tower: it flies, and builds itself once he is gone.
  const [tx, tz] = TOWERS[0], tower = g().world.towers[0];
  await s.drive(tx + 7, tz, 3); g().go({ x: tx - 2, z: tz }); await until(() => tower.moved, 12, "the tower did not fall");
  await run(3); await s.drive(6, 8, 4); await until(() => !tower.moved, 30, "the tower did not come back");
  // The garage door: a friend comes out. A finger on him: now he is the one.
  await s.drive(0, -5, 4); await run(1.5);
  const door = s.on(0, 2.6, -17.8); if (door) await tap(door); else g().visit();
  await until(() => g().friend?.state === "with", 16, "no friend came out");
  const other = g().friend.id; must(other !== g().he.id, "the same one twice");
  // Left alone, the friend plays with him: all three games of his come round.
  const games = new Set();
  for (let t = 0; t < 45 && games.size < 3; t += 0.25) { await run(0.25); if (g().friend.playing) games.add(g().friend.play); }
  must(games.size === 3, `the friend played ${games.size} of its games`); await until(() => !g().friend.playing, 12);
  must(g().friend.way.z > -15.6, "the friend stayed in the house");
  const f = g().friend, fat = s.on(f.way.x, f.robot.whole > 0.5 ? 3 : 1.2, f.way.z); if (fat) await tap(fat); else g().swap();
  await run(1); if (g().he.id !== other) { await until(() => g().friend.state === "with" && g().he.air < 0.05, 8); g().swap(); await run(0.5); }
  must(g().he.id === other && g().friend.id === id, "they did not change over");
  await s.touchAt(3, 6); await run(3);
  // Home and back: all as he left it.
  const kept = { who: g().he.id, stars: g().stars, x: g().he.way.x, z: g().he.way.z, friend: g().friend.id };
  app.go("home"); await run(1); app.go("it"); await run(2);
  must(g().he.id === kept.who && g().stars === kept.stars && g().friend?.id === kept.friend && Math.hypot(g().he.way.x - kept.x, g().he.way.z - kept.z) < 1.5, "not as he left it: " + JSON.stringify(kept));
  // All ten stars, and new ones come.
  for (let i = 0; i < 10; i++) {
    const o = g().world.stars[i]; if (o.got) continue;
    for (let k = 0; k < 3 && !o.got; k++) { g().reach(i); await until(() => o.got || (!g().he.flying && k < 9), 3).catch(() => {}); for (let t = 0; t < 12 && !o.got; t += 0.3) await run(0.3); }
    must(o.got || g().world.stars.every((q) => !q.got), `star ${i} cannot be reached`);
  }
  await until(() => g().world.stars.every((o) => !o.got), 10, "no new stars");
  p.log("FIRST", JSON.stringify({ stars: g().stars, jumped, high: +high.toFixed(1), said: said.length }));
};
