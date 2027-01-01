// He waits, and no free floor does anything but the right one at the second help; the guest names itself when tapped; the very first time all free doors knock. Then home in the middle and back: the same house. Prints QUIET {…}.
import { solver } from "./house-first.mjs";
export default async (t) => {
  const { app, stage, run, tap, log } = t, s = solver(t), see = () => s.see(), heard = [], out = {};
  const say = app.sound.say, play = app.sound.play;
  let knocks = 0;
  app.sound.say = (x, o) => { heard.push([+stage.time.toFixed(1), x]); return say.call(app.sound, x, o); };
  app.sound.play = (x, o) => { if (x === "knock") knocks++; return play.call(app.sound, x, o); };
  const free = () => see().doors.map((_, i) => i + 1).filter((f) => !see().res[f]);
  // What stirs on a free floor, picture by picture: its curtain, its door, its light, its card.
  const watch = async (seconds) => {
    const stirred = new Map(), from = stage.time, note = (f, what) => { if (!stirred.has(f + " " + what)) stirred.set(f + " " + what, +(stage.time - from).toFixed(1)); };
    const probe = () => {
      const v = see(), h = v.house;
      for (const f of free()) {
        const i = f - 1;
        if (Math.abs(h.blindAt[i].v) > 0.02 || h.blindAt[i].x > 0.02) note(f, "curtain");
        if (Math.abs(h.doorAt[i].v) > 0.02 || Math.abs(h.doorAt[i].x) > 0.02) note(f, "door");
        if (v.lit[i]) note(f, "lit");
        if (h.plates.live.now.has(h.plates.live.list[i])) note(f, "card");
        if (v.mark.visible && Math.abs(v.mark.position.y - v.plate(f).y + h.group.position.y) < 0.1) note(f, "mark");
      }
    };
    stage.steps.add(probe); await run(seconds); stage.steps.delete(probe);
    return [...stirred].map(([k, at]) => { const [f, what] = k.split(" "); return { floor: +f, what, at }; });
  };
  const open = async () => { app.go("home"); await s.until(() => app.id === "home"); await run(0.3); app.go("it"); await s.until(() => app.id === "it" && app.now?.see); };

  // 1. The first time: after "Now you!" the hand shows the one right door by itself, and no free floor stirs.
  await s.until(() => heard.some(([, x]) => x === "Now you!"), 40); await s.ready();
  const door = s.floor(see().lift.rider); let shown = 99; const from0 = stage.time;
  const look = () => { const f = app.guide.finger; if (!f?.down || shown < 99) return; const [x, y] = stage.spot(see().plate(door)); if (Math.hypot(f.x - x, f.y - y) < 40) shown = +(stage.time - from0).toFixed(1); };
  knocks = 0; stage.steps.add(look); const first = await watch(8); stage.steps.delete(look);
  out.first = { shown, other: first.length, knocks };

  // 2. Any other time: 31 seconds of waiting.
  app.keep.setLevel("read", 5, true); await open(); await s.ready(); await run(0.3);
  const right = s.floor(see().lift.rider), name = see().lift.rider.name;
  heard.length = 0; knocks = 0; const from = stage.time, long = await watch(31);
  out.wait = { right, floors: [...new Set(long.map((x) => x.floor))], what: long.map((x) => x.what).sort(), early: long.filter((x) => x.at < 3).length, knocks, names: heard.filter(([, x]) => x === `Find the ${name} door!`).map(([at]) => Math.round(at - from)), other: heard.filter(([, x]) => x !== `Find the ${name} door!`).length };

  // 3. Tapped, it names itself, not twice within 2 seconds: who stands before the lift, and one who waits.
  const said = async (f) => { heard.length = 0; await f(); await run(0.8); return heard.map(([, x]) => x); };
  const it = see().lift.rider, tapIt = () => tap(see().mid(it.spot));
  out.tap = { front: await said(async () => { await tapIt(); await run(0.3); await tapIt(); }), again: await said(async () => { await run(1.5); await tapIt(); }) };
  const other = see().items.find((x) => x.where === "path");
  out.tap.waits = await said(() => tap(see().mid(other.spot))); await s.ready();
  // And through the lift, when the finger is on the cage.
  const next = see().lift.rider;
  await run(2.5); out.tap.cage = await said(() => tap(see().cage())); await s.ready();
  out.tap.names = [it.name, other.name, next.name];

  // 4. One at home, then away and back: the same house.
  await s.go(s.floor(see().lift.rider)); await s.until(() => see().items.some((x) => x.where === "in"), 8); await run(2.5); await s.ready();
  const snap = () => { const v = see(); return { doors: v.doors, at: v.res.flatMap((r, f) => (r ? [[f, r.it.name, r.it.kind]] : [])), waits: v.items.filter((x) => x.where !== "in").map((x) => x.name).sort(), homes: v.homes, parts: v.goal.n, level: app.keep.level("read") }; };
  const before = snap(); await open(); await s.ready(); await run(1);
  const after = snap(), r = see().res.find((x) => x?.room), f = see().res.indexOf(r);
  out.back = { before, after, curtain: +see().house.blindAt[f - 1].x.toFixed(2), inRoom: r.it.mesh.parent === r.room.group && r.room.group.parent === see().house.group };
  // Home the moment his door was right, before his part of the star has flown; then in the middle of the show for a whole one.
  const score = () => app.keep.stars("gus") * 3 + (app.keep.own("gus").part?.house || 0), had = score(), who = see().lift.rider;
  await tap(see().door(s.floor(who))); await s.until(() => who.where === "in", 12); await open(); await s.ready(); out.part = score() - had;
  app.keep.put("gus", "part", { ...app.keep.own("gus").part, house: 2 }); await open(); await s.ready(); const full = score(); heard.length = 0;
  await tap(see().door(s.floor(see().lift.rider))); await s.until(() => heard.some(([, x]) => x === "A star!"), 20); await run(0.2); await open(); await s.ready(); out.star = score() - full;
  // Another level set by a grown-up: a new house. And one that does not fit at all.
  app.keep.setLevel("read", 2, true); await open(); await s.ready();
  out.level = { homes: see().homes, level: app.keep.own("gus")["house-now"].level };
  out.odd = [];
  for (const odd of [{ level: 2, doors: ["no", "such", "word", "here"], things: ["no", "such", "word"], home: [] }, { level: 2 }, "rubbish"]) { app.keep.put("gus", "house-now", odd); await open(); await s.ready(); out.odd.push(see().homes); }
  // Filled, it is forgotten, and the next house is another one.
  await s.go(s.floor(see().lift.rider)); await s.until(() => see().items.some((x) => x.where === "in"), 8); await run(2.5); await s.ready();
  await open(); const was = see().house; await s.fill(0);
  out.full = { next: see().house !== was, homes: see().homes, kept: app.keep.own("gus")["house-now"]?.home.length ?? null };
  log("QUIET", JSON.stringify(out));
};
