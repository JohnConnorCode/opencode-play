// The first visit: the app seats the first pair itself, then it is his, to the ride, the star and the new piece. HIS=1: he does not wait, he takes over.
// Also the solver the other plays use. Prints FIRST {…} for the test to read. PICTURES=1 draws it.
export function solver({ app, run, tap, drag }) {
  const w = () => app.now.w, V = (x = 0, y = 0, z = 0) => w().nodes[0].position.clone().set(x, y, z);
  const state = () => JSON.stringify({ phase: w().phase(), busy: w().busy(), k: w().k, q: w().q?.item, goal: w().goal?.n, tray: w().tray?.items.map((i) => i.name + (i.slot ? "@seat" : "") + (i.held ? " held" : "") + (i.gone ? " gone" : "")) });
  const until = async (f, most = 60) => { for (let i = 0; i < most * 20 && !f(); i++) await run(0.05); if (!f()) throw new Error("waited in vain: " + f + " | " + state()); };
  const item = (name) => w().tray?.items.find((x) => x.name === name && !x.gone);
  const mid = (it) => () => it.mesh.localToWorld(V(0, it.o.high / 2, 0));
  const seat = () => V(0.56, 2.05, 0.05);
  const asked = () => w().phase() === "ask" && !w().busy() && w().tray;
  /** What he pulled aside has glided back and the picture stands: only then does a finger reach for a card, or for the lever. */
  const still = async () => { const { yaw, pitch } = app.stage.sway, off = () => Math.abs(yaw.x - yaw.home) + Math.abs(pitch.x - pitch.home); let was = app.stage.spot(seat()); for (let i = 0; i < 100; i++) { await run(0.1); const now = app.stage.spot(seat()); if (off() < 0.02 && Math.hypot(now[0] - was[0], now[1] - was[1]) < 0.3) return; was = now; } throw new Error("the picture never stands still | " + state()); };
  /** One choice: the right one, or a wrong one. drag: pulled there instead of touched twice. */
  async function choose({ wrong = false, pull = false } = {}) {
    await until(asked); await still();
    const q = w().q, it = wrong ? w().tray.items.find((x) => x.name !== q.right && !x.gone) : item(q.right), count = w().tray.items.length;
    if (pull) await drag(mid(it), seat(), 0.5); else { await tap(mid(it)); await run(0.25); if (asked()) await tap(mid(it)); }
    await until(() => w().phase() !== "ask" || w().busy(), 5);
    return { q, it, count };
  }
  return {
    until, state, choose, mid, seat, asked, V,
    /** All pairs of this round, to the lever. */
    async round(how) { for (let i = 0; i < 12 && w().phase() !== "lever"; i++) { await until(() => asked() || w().phase() === "lever"); if (w().phase() !== "lever") await choose(how); await until(() => asked() || w().phase() === "lever"); } await until(() => w().phase() === "lever" && !w().busy()); },
    async lever() { await until(() => w().phase() === "lever" && !w().busy()); await run(0.4); await still(); await tap(() => w().knob()); await until(() => w().phase() === "ride", 5); },
    /** The ride, the star if it is full, and the next round stands there. */
    async home() { await until(asked, 90); },
    /** A whole job from wherever he is: to the next new round. */
    async job() {
      if (w().phase() === "ride") await until(() => w().phase() !== "ride", 90);
      await until(() => asked() || (w().phase() === "lever" && !w().busy()), 90);
      if (w().phase() !== "lever") await this.round();
      await this.lever(); await this.home();
    },
  };
}
export default async (p) => {
  const { app, run, picture, log, env } = p, s = solver(p), w = () => app.now.w, out = { lines: [], tried: [], rides: [] };
  out.sounds = []; const sound = app.sound.play; app.sound.play = (x, how) => (out.sounds.push(x), sound.call(app.sound, x, how));
  const say = app.sound.say, tried = app.keep.tried; app.sound.say = (x, how) => (out.lines.push(x), say.call(app.sound, x, how)); app.keep.tried = (t) => (out.tried.push(t.skill + " " + t.item), tried.call(app.keep, t));
  if (env.LEVEL) app.keep.setLevel("ear", +env.LEVEL, true);
  const look = (name) => env.PICTURES && picture(name);
  await s.until(s.asked); look("first passenger");
  if (env.HIS) await s.choose({ pull: true }); else await s.until(() => app.keep.data.seen["gus:coaster"] && w().goal.n === 0);
  out.shown = !env.HIS && out.tried.length === 0;
  await s.until(s.asked); look("second passenger");
  await s.choose({ wrong: true }); await s.until(s.asked); out.kept = w().tray.items.filter((x) => !x.gone).length;
  // After the second miss: the rule again, and the hand goes to the right one.
  const before = out.lines.length, helped = () => out.lines.slice(before).some((x) => x.startsWith("Which one")) && atRight();
  const atRight = () => { const f = app.guide.finger, it = w().tray?.items.find((x) => x.name === w().q.right && !x.gone); if (!f || !it) return false; const [x, y] = p.stage.spot(it.mesh.localToWorld(s.V(0, it.o.high / 2, 0))); return Math.hypot(f.x - x, f.y - y) < 40; };
  await s.choose({ wrong: true }); await s.until(helped, 12).catch(() => {}); out.helped = helped();
  await s.choose(); await s.until(() => s.asked() || w().phase() === "lever"); out.after2 = w().goal.n;
  await s.round(); out.atLever = w().goal.n; look("lever");
  // From the lever to the station: he touches nothing. From the station to the next three things, without a star.
  const timed = async (act) => { const t = app.stage.time; await act(); return +(app.stage.time - t).toFixed(1); };
  await s.lever(); out.rides.push(await timed(() => s.until(() => w().phase() !== "ride", 60))); out.back = await timed(() => s.until(() => w().phase() === "ask", 90)); await s.home(); out.first = { stars: app.keep.stars("gus"), coaster: app.keep.own("gus").coaster || 0, goal: w().goal.n };
  // The third that was held back comes with the next right one, and the star with it. A touch on the ride, on the train and beside it, and one on the show after it.
  await s.round(); await s.lever(); await run(3); const toots = () => out.sounds.filter((x) => x === "toot").length, before2 = toots(); await p.tap(() => w().nodes[0].localToWorld(s.V(0.7, 0.4, 0))); out.whistled = toots() > before2; const rider = w().riders().find((r) => { const [x, y] = p.stage.spot(r.mesh.localToWorld(s.V(0, 0.55, 0))); return x > 30 && y > 30 && x < p.wide - 30 && y < p.high - 30; }), heard = out.sounds.length; await p.tap(() => rider.mesh.localToWorld(s.V(0, 0.55, 0))); out.own = rider.acting > 0 && out.sounds.slice(heard).includes(rider.it.spec.sound); out.fast = w().run().pace; await p.tap({ x: 20, y: p.high - 30 }); out.hurried = w().run().pace > out.fast;
  out.rides.push(3 + await timed(() => s.until(() => w().phase() !== "ride", 60))); await run(0.5); await p.tap({ x: 20, y: p.high - 30 }); out.after = await timed(() => s.until(() => w().phase() === "ask", 30)); await s.home(); out.second = { stars: app.keep.stars("gus"), coaster: app.keep.own("gus").coaster || 0, pieces: ["loop", "splash"].filter((x) => w().track().has(x)) }; look("next round");
  await s.job(); out.third = { stars: app.keep.stars("gus"), coaster: app.keep.own("gus").coaster || 0 };
  out.wheees = out.sounds.filter((x) => x === "wheee").length; log("FIRST", JSON.stringify({ ...out, sounds: undefined }));
};
