/* Several fingers on the glass (next/engine/touch.js): the one that moves counts, whatever only lies there does nothing, and what he is moving stays his. Prints FINGERS {…} and one line WRONG … for each fault.
   PLAIN=1 node scripts/play.mjs next/games/workshop.js tests/plays/fingers.mjs out 390 664     next/games/planets.js: two fingers that both move go near and back, a resting one never does */
import { thumb } from "./thumb.mjs";
export default async ({ app, stage, run, tap, hold, log, wide, high }) => {
  const out = {}, wrong = (why) => log("WRONG", why), touch = app.touch, corner = { x: 14, y: high - 20 };
  // From p by so much, in this many pictures. more(i): whatever else happens meanwhile.
  const pull = async (p, dx, dy, finger = 1, more, n = 16) => { const f = await hold(p, finger); for (let i = 1; i <= n; i++) { f.to({ x: p.x + (dx * i) / n, y: p.y + (dy * i) / n }); await more?.(i); await run(1 / 30); } await f.off(); };
  const lies = () => thumb({ stage, hold, wide, high });
  if ((app.now.w || app.now).mode) { // The planets.
    app.keep.once("planets"); await run(5); const w = app.now.w || app.now, mid = { x: wide / 2, y: high * 0.55 }; if (w.mode !== "far") wrong("it begins " + w.mode);
    let off = await lies(); await run(1); for (const [dx, dy] of [[90, -120], [-110, 60], [30, -160]]) { await pull({ x: wide * 0.45, y: high * 0.62 }, dx, dy); await run(1.5); if (w.mode !== "far") wrong(`a resting thumb and a pull across the sky: ${w.mode} ${w.focus?.name || ""}`); } await off(); await run(1);
    const both = async (from, to) => { const a = await hold({ x: mid.x - from, y: mid.y }, 1), b = await hold({ x: mid.x + from, y: mid.y }, 2); for (let i = 1; i <= 14; i++) { const k = from + ((to - from) * i) / 14; a.to({ x: mid.x - k, y: mid.y }); b.to({ x: mid.x + k, y: mid.y }); await run(1 / 30); } await a.off(); await b.off(); await run(3.5); };
    await both(30, 110); out.near = w.mode; if (w.mode !== "near") wrong("two fingers that spread do not go near: " + w.mode); await both(120, 30); out.far = w.mode; if (w.mode !== "far") wrong("two fingers that pinch do not go back: " + w.mode);
    return log("FINGERS", JSON.stringify(out));
  }
  for (const n of ["count", "read", "spell"]) app.keep.once("gus:" + n); app.keep.put("gus", "done", 1); await app.go("workshop"); await run(6);
  const g = app.now, { robot, hands } = g, wait = async () => { hands.spin = 0; hands.to = null; await run(4.2); };
  const spots = []; for (let y = 60; y < high - 20; y += 14) for (let x = 20; x < wide - 20; x += 14) { const n = hands.touched(x, y)?.n, d = n && hands.does(n); if (d && !d.h && !d.g && touch.find(x, y)?.shape?.() === robot.group) spots.push({ x, y }); } const at = spots[Math.floor(spots.length / 2)], dx = at.x > wide / 2 ? -100 : 100;
  const turned = async (f) => { await wait(); const yaw = hands.yaw; await f(); return Math.round((hands.yaw - yaw) * 57.3); };
  const alone = (out.alone = await turned(() => pull(at, dx, 0))), same = (what, x) => { out[what] = x; if (Math.abs(x - alone) > Math.abs(alone) * 0.12 + 1) wrong(`${what}: ${x} degrees, alone ${alone}`); }; if (Math.abs(alone) < 30) wrong("he does not turn at all: " + alone);
  let off = await lies(); await run(2); same("a thumb that rests", await turned(() => pull(at, dx, 0))); same("and once more", await turned(() => pull(at, dx, 0)));
  // It rests for long: nobody waits for it, and what helps him comes.
  await run(4); if (touch.held) wrong("after a while the resting thumb still counts as his hand"); const before = app.guide.goal?.n || 0; await run(14); out.help = app.guide.goal?.n || 0; if (app.guide.goal && out.help <= before) wrong("no help while a thumb rests"); await off();
  same("a palm", await turned(async () => { const p = await hold({ ...corner, wide: 140 }, 9); await run(0.5); await pull(at, dx, 0); await p.off(); }));
  same("both at the same time", await turned(async () => { const p = await lies(); await pull(at, dx, 0); await p(); }));
  same("a thumb that slid first", await turned(async () => { const p = await hold(corner, 9); for (let i = 1; i < 8; i++) { p.to({ x: corner.x + i * 3, y: corner.y }); await run(1 / 30); } await run(1.6); await pull(at, dx, 0); await p.off(); }));
  same("a second finger that comes and moves", await turned(async () => { let b = null; await pull(at, dx, 0, 1, async (i) => { if (i === 5) b = await hold({ x: wide / 2, y: high * 0.9 }, 2); if (i > 5) b.to({ x: wide / 2 - i * 6, y: high * 0.9 - i * 3 }); }); await b.off(); }));
  same("a second one after he stopped", await turned(async () => { const f = await hold(at, 1); for (let i = 1; i <= 8; i++) { f.to({ x: at.x + (dx * i) / 16, y: at.y }); await run(1 / 30); } await run(1.5); const b = await hold(corner, 2); await run(0.3); for (let i = 9; i <= 16; i++) { f.to({ x: at.x + (dx * i) / 16, y: at.y }); await run(1 / 30); } await b.off(); await f.off(); }));
  // A tap counts beside a resting thumb, a long press is a tap as well, and the thumb that goes chooses nothing.
  let taps = 0; const thing = { at: () => robot.group.position.clone(), reach: () => 0, box: () => [40, 40], first: true, tap: () => taps++ }, spot = () => { const s = stage.spot(robot.group.position.clone()); return { x: s[0], y: s[1] }; }; await wait(); touch.add(thing);
  off = await lies(); await run(1); await tap(spot()); if (taps !== 1) wrong("a tap beside a resting thumb is lost"); await run(1); await off(); if (taps !== 1) wrong("the thumb that went counted as a tap"); const long = await hold(spot(), 1); await run(5); await long.off(); if (taps !== 2) wrong("a long press is lost"); touch.drop(thing);
  if (touch.on.size || touch.one) wrong("a finger is left over"); out.taps = taps; log("FINGERS", JSON.stringify(out));
};
