// He chooses every floor himself: taps on floors and on the ring, what is said, who comes last, how long it takes, the hop from before the lift into it, and that the house stays alive. Prints CHOICE {…}. SHEET=out.png keeps two pictures.
import { solver } from "./house-first.mjs";
import * as W from "../../next/games/house-world.js";
import { png } from "../../scripts/draw.mjs";
export default async (t) => {
  const { app, stage, run, tap, hold, shot, log, env } = t, s = solver(t), see = () => s.see(), heard = [], out = {}, pictures = [];
  const say = app.sound.say, letter = app.sound.letter;
  app.sound.say = (x, o) => { heard.push(o?.slow ? x + " (slow)" : x); return say.call(app.sound, x, o); };
  app.sound.letter = (x) => { heard.push("letter " + x); return letter.call(app.sound, x); };
  const lifted = () => see().lift.rider, floors = () => see().doors.map((_, i) => i + 1);
  // A point of floor f: over its curtain or its card, near its lower or upper edge.
  const on = (f, x, part) => { const p = see().window(f); p.x += x - W.RX; p.y += W.FH * part - 0.7; const [a, b] = stage.spot(p); return { x: a, y: b }; };
  const settled = () => s.until(() => see().phase === "play" && see().lift.goal === null && !see().zoom, 20);
  // From his finger to the guest in the cage and the lift on its way, picture by picture. A floor counts when the finger comes off, the rope as soon as it is on it.
  const hop = async (p, rope) => {
    const it = lifted(); let caged = 0, gone = 0;
    const probe = () => { caged ||= it.where === "cage" ? stage.time : 0; gone ||= Math.abs(see().lift.y.x) > 0.02 ? stage.time : 0; };
    let from = stage.time; stage.steps.add(probe);
    const finger = await hold(p); if (rope) await run(0.3); else from = stage.time; await finger.off(); await run(0.8); stage.steps.delete(probe);
    return { in: +(caged - from).toFixed(2), goes: +(gone - from).toFixed(2) };
  };
  const tried = [], keep = app.keep.tried; app.keep.tried = (x) => (tried.push(x), keep.call(app.keep, x));
  const score = () => app.keep.stars("gus") * 3 + see().goal.n;
  // Which floors blink, in order, and whether the lift hops.
  const watch = async (seconds) => { const seen = [], lit = []; let hop = 0; const y = see().lift.level * W.FH; for (let k = 0; k < seconds * 20; k++) { await run(0.05); see().lit.forEach((v, i) => { if (v && !lit[i]) seen.push(i + 1); lit[i] = v; }); hop = Math.max(hop, Math.abs(see().lift.y.x - y)); } return { seen, hop: hop > 0.04 }; };
  const home = async (f) => { const it = lifted(); await tap(on(f, W.PX, 0.5)); await s.until(() => it.where === "in", 15); return it; };
  app.keep.once("gus:house"); app.keep.setLevel("read", 1, true);
  app.go("home"); await run(0.3); app.go("it"); await s.until(() => app.id === "it" && app.now?.see); await s.ready(); await run(0.5);
  out.floor = Math.round(W.FH * see().ppu);

  // 1. The ring: it hops, and the free doors blink one after the other.
  await s.until(() => see().lift.rider?.where === "front", 9);
  await tap(see().handle()); out.ring = await watch(2.5);
  out.ring.free = floors(); out.ring.floor = see().lift.level; out.ring.back = lifted().where;
  await run(1); out.hop = { rope: await hop(see().handle(), true) }; await run(2.5); out.hop.back = lifted().where;

  // 3. He waits: the name slowly; then its letters light up on its plate; then the name again.
  heard.length = 0; const first = lifted(), right = s.floor(first);
  const marks = [], waits = [];
  for (let turn = 0; turn < 3; turn++) {
    let blinked = [];
    for (let k = 0; k < 130; k++) { await run(0.05); see().lit.forEach((v, i) => v && !blinked.includes(i + 1) && blinked.push(i + 1)); const m = see().mark; if (m.visible) marks.push([turn, Math.round((m.position.y - W.FH / 2) / W.FH), +m.position.x.toFixed(2)]); }
    waits.push({ blinked: blinked.length, heard: heard.splice(0) });
  }
  out.wait = { waits, name: first.name, lettersAt: [...new Set(marks.map((m) => m[0]))], rightDoor: marks.every((m) => m[1] === right), steps: new Set(marks.map((m) => m[2])).size, given: first.task.given };
  const parts = see().goal.n; await home(right); await run(1); await s.ready(); out.wait.part = see().goal.n - parts;

  // 4. While he thinks: somebody at home does something and whose turn it is wants to go, every 3 to 4 seconds.
  const alive = { home: [], lift: [] };
  for (let k = 0, was = {}; k < 240; k++) {
    await run(0.05); const v = see(), now = { home: v.res.some((r) => r?.hop > 0.5), lift: v.lift.rider?.fidget > 0.5 };
    for (const n in alive) { if (now[n] && !was[n]) alive[n].push(k * 0.05); was[n] = now[n]; }
  }
  out.alive = Object.fromEntries(Object.entries(alive).map(([n, at]) => [n, Math.max(...at.map((x, i) => x - (at[i - 1] ?? 0)), 12 - (at.at(-1) ?? 0)).toFixed(1) * 1]));

  // 1 and 3. A tap anywhere on a floor sends the lift there: the curtain near the floor's foot, the card near its top. One word at a time.
  await settled(); await s.ready();
  const it = lifted(), [w1, w2] = floors().filter((f) => f !== s.floor(it) && !see().res[f]);
  heard.length = 0; out.hop.floor = await hop(on(w1, W.RX, 0.06)); await s.until(() => it.task.misses === 1, 5); const at1 = see().lift.level; await settled(); await run(0.6);
  out.back = [it.where, see().lift.level];
  out.tap = { curtain: at1 === w1, heard1: heard.splice(0), want1: [see().doors[w1 - 1], it.name + " (slow)", `Find the ${it.name} door!`] };
  await tap(on(w2, W.PX, 0.94)); await s.until(() => it.task.misses === 2, 5); const at2 = see().lift.level; await settled(); await run(0.6);
  out.tap.card = at2 === w2; out.tap.heard2 = heard.splice(0); out.tap.want2 = [see().doors[w2 - 1], it.name + " (slow)", `Find the ${it.name} door!`];
  // Somebody lives there: that one looks out and its name is said. A visit, no miss.
  const taken = right, r = see().res[taken]; let out2 = 0;
  await tap(on(taken, W.RX, 0.5)); for (let k = 0; k < 90; k++) { await run(0.05); out2 = Math.max(out2, r.it.mesh.position.z); }
  await settled(); await run(0.8); out.taken = { misses: it.task.misses, looks: out2 > 0.25, heard: heard.splice(0).slice(0, 1), owner: r.it.name, stays: it.where };

  // 2 and 4. He sends his three himself, each a choice between two shut curtains or more; then the fourth comes home by itself.
  const times = [], house = see().house, lived = () => house.res.filter((r) => r?.room).length, shut = () => house.n - lived();
  let guest = lifted();
  while (house.homes < house.n - 1) {
    const third = house.homes === house.n - 2;
    if (third) { await s.ready(); await run(5); out.last = { shut: shut(), waits: guest.where, homes: house.homes, of: house.n }; }
    const before = score(), records = tried.length;
    await tap(on(s.floor(guest), W.RX, 0.5)); await s.until(() => guest.where === "in", 15);
    const from = stage.time;
    if (third) {
      const fourth = house.spare[0];
      await s.until(() => fourth.where === "sky", 10); await run(0.45); if (env.SHEET) pictures.push(shot());
      await s.until(() => lived() === house.n, 10); await run(0.5); if (env.SHEET) pictures.push(shot());
      const tricks = house.res.filter((r) => r?.room).length;
      await s.until(() => see().house !== house && see().phase === "play" && see().lift.rider?.where === "front", 30); out.house = +(stage.time - from).toFixed(1);
      out.fourth = { rooms: tricks, named: heard.includes(fourth.name), records: tried.length - records, parts: score() - before };
      break;
    }
    await s.until(() => see().lift.rider && see().lift.rider !== guest && see().lift.rider.where === "front" && see().lift.goal === null && see().phase === "play", 30); times.push(+(stage.time - from).toFixed(1)); guest = lifted();
  }
  out.next = times;
  if (env.SHEET) png(env.SHEET, pictures, 2);
  log("CHOICE", JSON.stringify(out));
};
