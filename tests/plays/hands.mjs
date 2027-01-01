/* What a play does with its fingers and its eyes, the same without a browser (scripts/play.mjs) and in a real one (tests/plays/real.cjs). */
import { Vector3 } from "../../next/engine/three.js";
export function hands({ stage, wide: W, high: H, send, say, run }) {
  const spot = (p) => { p = typeof p === "function" ? p() : p; if (p && !Array.isArray(p) && p.z === undefined) return p; const s = stage.spot(Array.isArray(p) ? new Vector3(...p) : p); return { x: s[0], y: s[1] }; };
  async function hold(p, finger = 1) { let at = spot(p); if (at.x < 0 || at.y < 0 || at.x > W || at.y > H) say("TOUCH OUTSIDE THE SCREEN", Math.round(at.x), Math.round(at.y)); send("pointerdown", at, finger); await run(1 / 60); return { to: (q) => { at = spot(q); send("pointermove", at, finger); }, off: async (how = "pointerup") => { send(how, at, finger); await run(1 / 60); }, get at() { return at; } }; }
  const tap = async (p) => { const f = await hold(p); await run(0.06); await f.off(); };
  async function drag(p, q, seconds = 0.6) { const f = await hold(p), a = { ...f.at }, k = Math.max(2, Math.round(seconds * 60)); for (let i = 1; i <= k; i++) { const b = spot(q), t = i / k; f.to({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }); await run(1 / 60); } await f.off(); }
  const E = new Vector3();
  function edges(...list) {
    stage.scene.updateMatrixWorld(true); stage.camera.updateMatrixWorld(true); const b = { left: 1e9, top: 1e9, right: -1e9, bottom: -1e9 };
    for (const o of list) o.traverseVisible((m) => { const a = m.geometry?.attributes.position; if (!a) return; const step = Math.max(1, Math.floor(a.count / 1500)); for (let i = 0; i < a.count; i += step) { E.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld).project(stage.camera); const x = ((E.x + 1) / 2) * W, y = ((1 - E.y) / 2) * H; b.left = Math.min(b.left, x); b.right = Math.max(b.right, x); b.top = Math.min(b.top, y); b.bottom = Math.max(b.bottom, y); } });
    return b;
  }
  return { spot, hold, tap, drag, edges };
}
/** The same game again, to the last throw of the dice. */
export const dice = (seed) => { let s = +seed * 104729; Math.random = () => ((s = (s * 48271) % 2147483647) / 2147483647); };
