// What a child who knows it does on the bridge: takes off what is too much, lays what is missing, pushes Gus.
export const solver = ({ app, run, tap, drag, high }) => {
  const P = () => app.now.probe(), end = () => P().laid.reduce((a, b) => a + b.len, 0);
  const until = async (f, most = 90) => { for (let i = 0; i < most * 20 && !f(); i++) await run(0.05); if (!f()) throw new Error("waited in vain: " + f + " " + JSON.stringify({ q: P().q, phase: P().phase, laid: P().laid, x: P().truck.x })); };
  const ready = () => until(() => { const p = P(); return p.phase === "build" && !p.watch && p.truck.speed === 0 && p.truck.x > p.truck.wait - 0.3 && p.laid.every((b) => !b.air); });
  const lay = async (len) => { const s = P().shelf.find((x) => x.len === len), before = end(); await drag(s, [before + len / 2, 0.2, 0], 0.45); await run(0.9); if (end() !== before + len) throw new Error(`a beam of ${len} did not stay: ${before} of ${P().q.n}`); };
  const off = async () => { const b = P().laid.at(-1), before = P().laid.length; await drag([b.x, b.y, 0.6], { x: 40, y: high - 40 }, 0.45); await run(0.8); if (P().laid.length !== before - 1) throw new Error("a beam cannot be taken off " + JSON.stringify({ q: P().q, b, laid: P().laid, phase: P().phase, high })); };
  // The longest beam in the rack that does not go past. None: the one cube is on the bridge and only a cube would fit.
  const best = () => { const left = P().q.n - end(), fit = P().shelf.filter((s) => s.has && s.len <= left).map((s) => s.len); return fit.length ? Math.max(...fit) : 0; };
  const build = async () => { await ready(); while (end() > P().q.n) await off(); while (end() < P().q.n) { const l = best(); if (l) await lay(l); else await off(); } await run(0.3); };
  const push = () => tap(() => P().truck.at);
  // One whole bridge: built, sent, and the next one there.
  const bridge = async () => { await build(); const q = P().q; await push(); await until(() => P().q !== q); await ready(); return q; };
  return { P, end, until, ready, lay, off, best, build, push, bridge };
};
