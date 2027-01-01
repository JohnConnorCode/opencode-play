/* Loads the cargo plane as a child does: a touch on the stack sends one in, a touch in the belly takes it out, the handle says "done". */
export const solver = ({ app, run, tap, log }) => {
  const g = () => app.now, st = () => app.now.state();
  const until = async (f, most = 40) => { for (let i = 0; i < most * 10 && !f(); i++) await run(0.1); if (!f()) throw new Error("waited in vain " + f + " " + JSON.stringify(st())); };
  const ready = () => until(() => st().q && !st().busy && st().waiting);
  const KINDS = ["thousand", "hundred", "ten", "one", "two"];
  const load = async (off = {}) => {
    await ready(); const s = st();
    for (const k of KINDS) { if (!(k in s.want)) continue; const to = s.want[k] + (off[k] || 0); for (let i = 0; i < 80 && st().have[k] < to; i++) { await tap(() => g().supply(k)); await run(0.25); } for (let i = 0; i < 80 && st().have[k] > to; i++) { await tap(() => g().item(k)); await run(0.3); } }
    await run(1.2);
  };
  const pull = async () => { await tap(() => g().knob()); };
  return { until, ready, load, pull, st };
};
