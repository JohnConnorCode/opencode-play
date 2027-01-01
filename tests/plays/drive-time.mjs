/* No dead time. The first time: "Watch me!" within three seconds. After a star the next word comes within six, whether he stands still (STILL, sooner) or drives about;
   while he is busy with a toy it waits until he has done. Prints TIME {…}. */
export default async ({ app, run, tap, env, log, wide: W, high: H }) => {
  const bad = [], out = { bad }, said = [], say = app.sound.say, s = app.stage; app.sound.say = (x, o) => (said.push([x, s.time]), say.call(app.sound, x, o));
  const until = async (what, f, most = 40) => { for (let i = 0; i < most * 10; i++) { if (f()) return true; await run(0.1); } bad.push("never: " + what); log("TIME", JSON.stringify(out)); throw new Error("never: " + what); };
  app.keep.put("gus", "done", 1); await app.go(env.GAME || "drive", { place: "beach" }); let t = s.time; const g = app.now, d = g.d;
  await until("Watch me", () => said.some(([x]) => x === "Watch me!")); out.watch = +(said.find(([x]) => x === "Watch me!")[1] - t).toFixed(1); if (out.watch > 3) bad.push(`"Watch me!" after ${out.watch} s`);
  const free = () => d.things.filter((x) => !x.gone && !x.on), on = () => d.things.filter((x) => x.on).length;
  const round = async () => {
    const stars = app.keep.stars("gus");
    for (let n = 0; n < 6 && app.keep.stars("gus") === stars; n++) {
      await until("his turn", () => app.keep.stars("gus") > stars || (d.q && !d.busy() && free().some((x) => x.word === d.q.right)), 60); if (app.keep.stars("gus") > stars) break;
      await run(1.2); const x = free().find((x) => x.word === d.q.right); if (!x) continue; const q = d.q; await tap(() => { const at = x.thing.group.getWorldPosition(x.group.position.clone()); at.y += 0.4; return at; });
      await until("the next", () => app.keep.stars("gus") > stars || (d.q !== q && d.q), 60);
    }
    await until("the star", () => app.keep.stars("gus") > stars, 40); const at = s.time; await until("the board gone", () => !d.board, 30); return at;
  };
  // A toy somewhere on the screen that answers a touch.
  const toy = () => { for (const y of s.place.toys) { if (!y.tap) continue; const p = s.spot(y.at); if (y.at.z > -2 /* A tap drives him there too: not up towards the gate. */ && p[0] > 30 && p[0] < W - 30 && p[1] > H * 0.25 && p[1] < H - 30 && p[2] < 1 && !app.touch.find(p[0], p[1]) && Math.hypot(y.at.x - g.d.door.x, y.at.z - g.d.door.z) > 6) return p; /* Far from the gate: a touch drives him there too. */ } };
  const next = async () => { await until("a word again", () => d.board?.text, 30); return s.time; };
  // Standing still.
  t = await round(); out.still = +((await next()) - t).toFixed(1); if (out.still > 5) bad.push(`standing still, the next word after ${out.still} s`);
  // Driving about: a touch on the ground every second and a half.
  t = await round(); for (let i = 0; !d.board?.text && i < 200; i++) { if (!(i % 15)) { const x = W * (i % 30 ? 0.3 : 0.7), y = H * 0.75; if (!app.touch.find(x, y) && !s.place.toys.some((t) => { const p = s.spot(t.at); return Math.hypot(p[0] - x, p[1] - y) < 60; })) await tap({ x, y }); } await run(0.1); }
  out.driving = +((await next()) - t).toFixed(1); if (out.driving > 6) bad.push(`driving about, the next word after ${out.driving} s`);
  // Busy with a toy for ten seconds.
  await round(); g.drive.put(0, 2, 3.14); await run(0.5); let taps = 0; t = s.time; // In the middle, where there are toys round about.
   while (s.time - t < 10) { const p = toy(); if (!p) { g.drive.put(0, 2, 3.14); await run(0.2); continue; } /* Drove away from them all: that is no playing. */ await tap({ x: p[0], y: p[1] }); taps++; await run(1); if (taps && d.board?.text) { bad.push(`a word comes while he plays with a toy (${taps} taps, ${(s.time - t).toFixed(1)} s)`); break; } }
  out.taps = taps; if (taps < 5) bad.push("no toy to tap"); out.there = app.now === g; if (!out.there) bad.push("the toy took him away"); t = s.time; out.after = +((await next()) - t).toFixed(1); if (out.after > 6) bad.push(`after the toy, the next word after ${out.after} s`);
  log("TIME", JSON.stringify(out));
};
