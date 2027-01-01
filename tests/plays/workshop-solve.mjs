// Plays the workshop as he would when he knows how: every job, at every level, from wherever he is.
export function solver({ app, run, tap, log, who = "gus" }) {
  const until = async (f, most = 60, what = f) => { for (let i = 0; i < most * 20 && !f(); i++) await run(0.05); if (!f()) throw new Error("waited in vain: " + what + " | " + state()); };
  const now = () => app.now, w = () => app.now.w, V = () => new (app.now.robot.group.position.constructor)(), on = (o, y, z = 0) => () => o.localToWorld(V().set(0, y, z)), knob = () => now().lever.children[0].localToWorld(V().set(0, 0, 1.12));
  const inside = (at) => { const [x, y] = app.stage.spot(at()); return x > 0 && y > 0 && x < app.stage.wide && y < app.stage.high; }; // Letters come flying in from above: nobody can touch one before it is in sight.
  const state = () => JSON.stringify({ goal: w().goal?.n ?? null, busy: w().busy?.(), read: w().q, spell: w().now?.word, tray: w().tray?.items.map((i) => (i.slot ? "[" + i.name + "]" : i.name) + (i.held ? "HELD" : "") + (i.fixed ? "!" : "") + (i.slot ? ">" + i.slot.want + (i.slot.item === i ? "" : "?") : "") + "@" + i.x.x.toFixed(1) + "," + i.z.x.toFixed(1)).join(" "), slots: w().tray?.slots.map((s) => s.want + (s.off ? "-off" : "") + (s.item ? "=" + s.item.name : "")).join(" "), hands: now().hands.off || now().hands.job, body: now().body.busy, whole: now().robot.whole, x: now().crate.position.x.toFixed(1) });
  /** One step of a job: the right answer, at his own pace. */
  async function step(name) {
    const n = w().goal.n, more = () => !w().goal || w().goal.n > n; let tries = 0;
    while (!more() && tries++ < 60) {
      if (name === "read" && !w().busy()) { const it = w().tray.items.find((x) => x.name === w().q.right && !x.slot); if (it) await tap(on(it.mesh, 0.4, 0.4)); }
      if (name === "spell" && !w().busy()) { const s = w().tray.slots.find((x) => !x.item && !x.off), it = s && w().tray.items.find((x) => !x.fixed && !x.slot && x.name === s.want), wrong = w().tray.items.find((x) => !x.fixed && x.slot && x.slot.want !== x.name); if (wrong) await tap(on(wrong.mesh, 0.4, 0.3)); else if (it && inside(on(it.mesh, 0.4, 0.3))) await tap(on(it.mesh, 0.4, 0.3)); }
      if (name === "count" && !w().busy()) { const left = w().want() - w().count(); if (left > 9 && w().want() > 20) await tap(on(w().rack, 0)); else if (left > 0) await tap(on(w().pail, 0.6)); else if (left < 0) await tap(w().hole(w().count() - 1)); else { await run(0.5); if (!w().busy()) await tap(knob); await run(1); } }
      await run(0.7);
    }
    if (!more()) throw new Error("no way on in " + name + " " + state());
  }
  const which = () => w().name;
  return {
    state, step,
    /** If a job is running: to its end. */
    async finish() { while (w().goal) { const g = w().goal, n = g.n; await until(() => !w().goal || w().busy, 30); if (w().goal === g && g.n < 3) await step(which()); await until(() => !w().goal || w().goal.n !== n || w().goal !== g, 40); if (w().goal?.n === 3) await until(() => !w().goal, 40); } await until(() => !now().hands.off && !now().hands.job, 40, "his hands are free again"); },
    /** The next job, from the crate to the star. */
    async job() { if (now().robot.whole !== 1 && now().crate.position.x < -6) { now().hands.go(1); await until(() => now().robot.whole === 1); } await until(() => !now().body.busy && !now().hands.off && !now().hands.job && app.stage.spot(now().crate.getWorldPosition(V()))[0] > 15, 40, "the crate is there"); await run(0.6); const own = app.keep.own(who); own.trip = own.jobs; /* A job, not the trip outside that comes in between. */ await tap(on(now().crate, 0.5)); await until(() => w().goal, 20, "a job begins"); const name = which(); await this.finish(); return name; },
    async home() { await until(() => !w().goal && !now().hands.off && !now().hands.job, 40); await run(4); },
  };
}
