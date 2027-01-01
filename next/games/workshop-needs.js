/* What can happen to the robot, and what the right thing then does for him. One entry for each word that can help.
   start(w, thing)            shows the trouble, without a word. Gives back { over(), pause(on) }.
   fix(w, thing, trouble)     the thing's big moment. thing.group stands above the opened box. Gives back where the star's part flies from.
   line: what is wrong, said once. It never names the thing that helps.
   NOT: what must not stand beside it, because it would help as well, or a child could well think so.
   Sounds: rain, splash (there), steam (a soft hiss), slip (a short squeak), brr (teeth of tin), buzz (a fly, loop), whoosh, plop, tada. */
import { Mesh, Vector3 } from "../engine/three.js";
import { Part, ball, can, disc, plate, ring } from "../engine/shape.js";
import { C, like } from "../engine/colors.js";
import { Spring, ease, mix } from "../engine/move.js";

const L = (s) => s.split(" ");
/* For each need, every word that must never be offered as the wrong box beside it: he could read it, be right in his own way, and be told no.
     fits: it would help as well.   seen: it names something that is there to see in this trouble.   same: it can be called by the same name as what helps.
   seen everywhere in the workshop: the boxes themselves, Gus the truck and his hands, legs and wings, the wheels on the wall, the bench. */
const SEEN = "box chest truck hand leg wing cog bench";
export const NEVER = {
  hat: { fits: "tent lid pot pan tub bag cup can jug van bus sub ship map flag sun fan mop hut shed shop rug vest wig desk" },
  fan: { fits: "tub bath jug cup mug can milk hat map flag jet lid pot tent hut shed", same: "sun" },
  mop: { fits: "tub net sock can pot jug map flag hat bag bed rug brush vest dress wig mug cup pan", seen: "tin mug" },
  net: { fits: "web frog pot can hen hat bag cup jug pan lid tub cat fox dog pup fan mop flag tent stick brush", seen: "bug moth ant bat duck chick hen nest wing", same: "bug moth" },
  jet: { fits: "cat net pin pen hen duck chick bug fan frog bed drum web log mop flag peg van map stick bench desk brick bus ship nest bat moth ant", seen: "string" },
  sun: { fits: "hat sock bed tent cup bag pot pan jug lamp van bus log cat hen vest rug wig dress bath tub mug milk bun hut shed nest dog pup chick" },
  bag: { fits: "tub pot net can cup pan jug van mop web hat sock bus ship tent dog cat bed lid mug tin sub shed hut shop nest pup brush rug gift", seen: "top egg nut drum" },
  lamp: { fits: "sun flag log bed lid plug", seen: "bug" },
};
export const NOT = Object.fromEntries(Object.entries(NEVER).map(([need, v]) => [need, L([v.fits, v.seen, v.same, SEEN].filter(Boolean).join(" ")).filter((x) => x !== need)]));
const any = (a, b) => a + Math.random() * (b - a), P = (...a) => new Vector3(...a), WHITE = like(C.linen, "#eef3f8"), GREY = like(C.felt, "#8fa0b8");
const COVER = { armL: [34, 118, 0, 104], armR: [34, 118, 0, 104], head: [0, 14], squat: 0.22 }, HOT = { armL: [4, 4, 0, 4], armR: [4, 4, 0, 4], head: [0, 20, 6], lean: [5, 0], squat: 0.4 };
// He does it over and over, until help is there.
const again = (w, act, gap) => { let left = 0.1, off = false; const stop = w.run((dt) => { if (off || w.body.busy) return; if ((left -= dt) < 0) { left = gap; typeof act === "string" ? w.body.act(act) : act(); } }); return { pause(on) { off = on; if (!on) left = 0.4; }, over() { stop(); } }; };

// The balls make one sound in two seconds at most, whatever they do.
let plopped = -9;
const plop = (w, gain, rate = 1) => { const now = w.app.stage.time; if (now - plopped < 2 && now >= plopped) return; plopped = now; w.app.sound.play("plop", { gain, rate }); };
export const NEEDS = {
  // Rain, only on him. The hat stays on until the job is over.
  hat: {
    line: "Oh no, rain!",
    stays: true,
    start(w) {
      const p = new Part(); for (const [x, y, r] of [[-0.62, 0, 0.36], [-0.2, 0.14, 0.48], [0.32, 0.1, 0.42], [0.72, -0.02, 0.3], [0, -0.08, 0.42]]) p.add(ball(r, 14), GREY, [x, y, 0], [0, 0, 0], [1, 0.82, 0.9]);
      const cloud = w.mesh(p, [0, 9, 0.25]), y = new Spring(9.5, 0.8, 0.8), a = again(w, () => w.body.pose(COVER), 0.5); let t = 0, falls = true, brim = 0.72; y.to = 6.62 + w.more;
      const stop = w.run((dt, time) => { cloud.position.y = y.step(dt); cloud.position.x = Math.sin(time * 1.3) * 0.08; if (!falls) return; t += dt; while (t > 0.05) { t -= 0.05; const at = w.front.localToWorld(P(any(-0.85, 0.85), y.x - 0.35, any(-0.1, 0.9))), top = w.head(1.05), d = Math.hypot(at.x - top.x, at.z - top.z); w.bits.drop(at, d < brim ? top.y : 0); } });
      const rain = w.app.sound.loop("rain", { gain: 0.22 }); w.app.sound.play("splash", { gain: 0.3 });
      return { ...a, cloud, seen: [cloud], wide: () => (brim = 0.95), over() { a.over(); falls = false; rain.stop(); y.to = 10; w.play(1.4, null).then(() => { stop(); cloud.removeFromParent(); }).catch(() => {}); } };
    },
    async fix(w, t, s) { s.over && (s.pause(true)); await w.fly(t.group, () => w.crown(), { size: 1.15, seconds: 0.8 }); w.wear(t.group); s.wide(); w.app.sound.play("tada", { gain: 0.6 }); w.body.look(null); w.body.pose({ armL: [20, 150, 0, 76], armR: [-24, 34, -50, 82], head: [0, -10, 6] }); await w.wait(1.3); s.over(); return w.head(1.4); },
  },
  // Too hot: he steams.
  fan: {
    line: "Gus is hot!",
    start(w) { let t = 0; const a = again(w, () => w.body.pose(HOT), 0.5), stop = w.run((dt) => { t += dt; if (t > 0.3) { t = 0; w.bits.puff(w.head(0.9), 1, { color: "#ffffff", size: 0.3, wide: 0.25, up: 1.9 }); if (Math.random() < 0.6) { const p = w.head(0.55); p.x += any(-0.4, 0.4); p.z += 0.4; w.bits.drop(p, 0, { fast: 0.5 }); } w.body.squat.kick(0.5); } }); w.app.sound.play("steam", { gain: 0.5 }); return { ...a, over() { a.over(); stop(); } }; },
    async fix(w, t, s) {
      await w.fly(t.group, () => w.front.localToWorld(P(w.side() ? 2.6 : -1.5, 0, 1.75)), { size: 1.9, seconds: 0.7, turn: w.side() ? -0.9 : 0.75 }); w.thud(t.group); s.over();
      const wind = w.run(() => { if (Math.random() < 0.55) { const from = t.group.localToWorld(P(any(-0.3, 0.3), any(0.4, 1), 0.2)), v = w.head(any(-1.6, 0.8)).sub(from).setLength(any(6, 8)); w.bits.add({ kind: "snow", p: from, v, life: 0.5, big: 0.035, c: w.white }); } });
      w.app.sound.play("fan", { gain: 0.8 }); w.body.pose({ armL: [-20, 74, 0, 10], armR: [-20, 74, 0, 10], head: [0, -18], lean: [-7, 0] }, { stiff: 0.7 }); w.body.awake = 0.4;
      await t.act(w.app.film); w.body.awake = 1; wind(); return t.group.localToWorld(P(0, 0.7, 0.3));
    },
  },
  // Oil on the floor: he stands in the middle of it and slips. So big that it is seen on both sides of him, over the boxes.
  mop: {
    line: "Oil on the floor!",
    start(w) {
      const OIL = like({ ...C.ink, r: 0.16 }, "#0b0a10"), p = new Part(); for (const [x, z, a, b] of [[0, -0.45, 1.9, 1.5], [1.6, -0.85, 0.85, 0.7], [-1.6, -0.3, 0.85, 0.75], [2.55, -0.35, 0.2, 0.18], [-2.55, -0.75, 0.22, 0.2]]) p.add(plate(disc(1, 30), 0.03, 0.01, { back: false }), OIL, [x, 0, z], [-90, 0, 0], [a, b, 1]);
      const spot = w.mesh(p, [0, 0.02, 0]), a = again(w, () => { if (!w.tray?.items.length) w.app.sound.play("slip", { gain: 0.6 }); w.body.act("tip"); }, 1.2); w.play(0.9, (k) => spot.scale.setScalar(ease.out(k) + 0.001)); return { ...a, spot, over() { a.over(); } };
    },
    async fix(w, t, s) {
      const at = () => w.front.localToWorld(P(-1.7, 0.05, 1.5)); await w.fly(t.group, at, { size: 1.9, seconds: 0.7 }); s.over(); t.parts.puddle.visible = false;
      const g = t.group, y = g.position.y; w.body.look(() => g.getWorldPosition(P())); w.app.sound.play("splosh");
      await w.play(2.1, (k) => { g.position.x = -1.7 * Math.cos(k * Math.PI * 4); g.position.y = y; g.rotation.z = 0.24 * Math.sin(k * Math.PI * 4); s.spot.scale.setScalar(Math.max(0.001, 1 - ease.inOut(k) * 1.02)); }, (k) => k);
      s.spot.removeFromParent(); for (let i = 0; i < 5; i++) w.bits.spark(w.front.localToWorld(P(-1.6 + i * 0.8, 0.1, 1.2)), 4, { color: "#dff6ff" }); return g.localToWorld(P(0, 0.8, 0.2));
    },
  },
  // A fly that will not leave him alone.
  net: {
    line: "Look! Something flies.",
    start(w, t) {
      const fly = new Mesh(t.parts.fly.geometry, t.parts.fly.material), a = again(w, () => w.body.pose({ armL: [any(40, 90), any(90, 140), 0, 40], armR: [any(30, 80), any(80, 130), 0, 50], squat: any(0, 0.3) }, { stiff: 1.6 }), 0.55), at = P(), hum = w.app.sound.loop("buzz", { gain: 0.2 }); let free = true, time = 0; fly.scale.setScalar(3.4); fly.castShadow = true; w.front.add(fly);
      const stop = w.run((dt) => { time += dt; const h = w.front.worldToLocal(w.head(0.55)); at.set(h.x + Math.cos(time * 2.9) * 1.25, h.y + Math.sin(time * 4.3) * 0.5, h.z + 0.35 + Math.sin(time * 2.9) * 0.9); if (free) fly.position.lerp(at, Math.min(1, dt * 9)); fly.rotation.set(0, Math.sin(time * 40) * 0.9, Math.sin(time * 5) * 0.3); hum.set({ gain: 0.2, rate: 1 + Math.sin(time * 5) * 0.15 }); });
      w.body.look(() => fly.getWorldPosition(P())); return { ...a, fly, seen: [fly], pause(on) { a.pause(on); if (!on) w.body.look(() => fly.getWorldPosition(P())); }, catch: () => (free = false), over() { a.over(); stop(); hum.stop(); fly.removeFromParent(); } };
    },
    async fix(w, t, s) {
      await w.fly(t.group, () => w.front.localToWorld(P(w.side() ? 1.7 : 0.6, 2.4, 2)), { size: 1.75, seconds: 0.7 }); s.catch(); t.parts.fly.visible = false;
      const from = s.fly.position.clone(), to = () => w.front.worldToLocal(t.parts.fly.getWorldPosition(P())); await w.play(0.4, (k) => s.fly.position.lerpVectors(from, to(), k)); t.parts.fly.visible = true; s.over(); w.body.look(() => t.group.getWorldPosition(P()));
      w.app.sound.play("swish"); await t.act(w.app.film); return t.group.localToWorld(P(0, 0.6, 0.2));
    },
  },
  // His balloon hangs up there, and he can not reach it.
  jet: {
    line: "The balloon is away!",
    start(w) {
      const b = w.mesh(new Part().add(ball(0.42, 22), C.red, [0, 0, 0], [0, 0, 0], [1, 1.16, 1]).add(can(0.05, 0.07, 0.01, 10), C.dark, [0, -0.5, 0]).add(can(0.008, 1, 0, 5), WHITE, [0, -1.02, 0]), [1.15, 9, 0.3]), y = new Spring(9, 0.7, 0.7); y.to = 6.35 + w.more; let free = true;
      const stop = w.run((dt, time) => { if (free) { b.position.y = y.step(dt); b.position.x = 1.15 + Math.sin(time * 0.9) * 0.12; } }), a = again(w, async () => { w.body.pose({ armL: [20, 160, 0, 4], armR: [-20, 20, 0, 30], head: [-14, -22] }, { stiff: 1.2 }); await w.wait(0.35); if (!w.body.busy) w.body.jump(4.2); }, 1.5);
      w.body.look(() => b.getWorldPosition(P())); return { ...a, b, seen: [b], pause(on) { a.pause(on); if (!on) w.body.look(() => b.getWorldPosition(P())); }, take: () => (free = false), over() { a.over(); stop(); } };
    },
    async fix(w, t, s) {
      s.over(); s.take(); const g = t.group, a = w.front.worldToLocal(g.getWorldPosition(P())), way = (k) => { const r = 0.9 + k * 6.3; return P(Math.sin(r - 0.9) * 1.75 + mix(a.x, 0, Math.min(1, k * 4)), k < 0.5 ? mix(a.y, 6.1, ease.inOut(k * 2)) : mix(6.1, 3.2, ease.inOut(k * 2 - 1)), mix(a.z, 0.4 + Math.cos(r - 0.9) * 1.7, Math.min(1, k * 3))); }, back = P(); let got = false; w.app.sound.play("plane", { gain: 0.7 });
      if (t.parts.flame) t.parts.flame.visible = true; w.body.look(() => g.getWorldPosition(P()));
      await w.play(2.6, (k) => { const p = way(k), q = way(Math.min(1, k + 0.02)); g.position.copy(p); g.scale.setScalar(mix(0.9, 1.35, Math.min(1, k * 3))); if (p.distanceTo(q) > 0.001) { back.copy(q).sub(p); g.rotation.set(-Math.atan2(back.y, Math.hypot(back.x, back.z)), Math.atan2(back.x, back.z), -Math.cos(k * 6.3) * 0.5, "YXZ"); } if (!got && k > 0.46) { got = true; w.app.sound.play("whoosh"); } if (got) s.b.position.lerp(back.copy(p).add(P(0, 0.75, -0.3)), 0.25); w.bits.puff(g.getWorldPosition(P()), 1, { size: 0.16, wide: 0.2, up: 0.1, color: "#ffffff" }); }, (k) => k);
      w.play(1.6, (k) => { s.b.position.y += k * 0.09; }, (k) => k).then(() => s.b.removeFromParent()).catch(() => {});
      const from = g.getWorldPosition(P()), p0 = g.position.clone(), r0 = g.rotation.clone(); w.play(1.5, (k) => { g.position.set(p0.x + k * k * 5.5, p0.y + k * k * 5, p0.z + k * 1.2); g.rotation.set(mix(r0.x, -0.7, Math.min(1, k * 3)), mix(r0.y, Math.PI / 2 - 0.3, Math.min(1, k * 3)), mix(r0.z, 0.3, k)); }, (k) => k).catch(() => {}); return from;
    },
  },
  // Cold: snow falls and he shakes.
  sun: {
    line: "Brr! It is cold.",
    start(w) { let t = 0, falls = true; const a = again(w, "shiver", 0.5), stop = w.run((dt) => { t += dt; while (t > 0.07) { t -= 0.07; if (falls) w.bits.snow(w.front.localToWorld(P(any(-2.4, 2.4), 7.4, any(-1, 2.4))), 0); if (falls && Math.random() < 0.06) w.bits.puff(w.head(0.35).add(P(0.3, 0, 0.7)), 1, { size: 0.2, wide: 0.3, up: 0.5, color: "#ffffff" }); } }); w.app.stage.dim.to = 0.62; w.app.sound.play("brr", { gain: 0.6 }); return { ...a, over() { a.over(); falls = false; w.app.stage.dim.to = 1; w.play(6, null).then(stop).catch(() => {}); } }; },
    async fix(w, t, s) { const g = t.group; w.body.look(() => g.getWorldPosition(P())); await w.fly(g, () => w.front.localToWorld(P(w.side() ? 1.9 : -1.35, 4.5, 0.9)), { size: 1.7, seconds: 1.1 }); s.over(); w.app.stage.dim.to = 1.22; w.app.sound.play("shine"); w.body.act("cheer"); await t.act(w.app.film); w.app.stage.dim.to = 1; return g.localToWorld(P(0, 0.5, 0.2)); },
  },
  // His balls have rolled all over the floor. They lie still there: a word waits to be read, and nothing may hop or clatter over it.
  bag: {
    line: "The balls roll away!",
    start(w) {
      const list = [["#e23a24", -1.55, 1.1], ["#ffc02a", 1.5, 1.35], ["#12a19a", -0.75, 2.35], ["#f4661b", 0.8, 2.55], ["#2f7de0", 0.02, 1.95]].map(([c, x, z], i) => { const m = w.mesh(new Part().add(ball(0.24), like(C.red, c)).add(ring(0.246, 0.226, 0.05, 0.01, 22), C.cream, [0, 0, 0], [70, 0, 30]), [0, 0.24, 0.9]); m.home = [x, z]; return m; }), a = again(w, "shrug", 1.4); let free = true, t = 0;
      // They roll out from under him to where they stay, before anything is said, with one plop.
      const stop = w.run((dt) => { if (!free || t >= 1) return; t = Math.min(1, t + dt / 0.45); for (const m of list) { const k = ease.out(t); m.position.set(m.home[0] * k, 0.24, mix(0.9, m.home[1], k)); m.rotation.z = -m.home[0] * k * 4; m.rotation.x = (m.home[1] - 0.9) * k * 4; } if (t === 1) plop(w, 0.3); });
      return { ...a, list, seen: list, take: () => (free = false), over() { a.over(); stop(); } };
    },
    async fix(w, t, s) {
      await w.fly(t.group, () => w.front.localToWorld(P(w.side() ? 0.2 : 0, 0, 2.9)), { size: 1.7, seconds: 0.7 }); w.thud(t.group); s.take(); const g = t.group, k0 = g.scale.x; if (t.parts.goods) t.parts.goods.visible = false; w.body.look(() => g.getWorldPosition(P()));
      for (const [i, m] of s.list.entries()) { const from = m.position.clone(), to = g.position; await w.play(0.34, (k) => { m.position.lerpVectors(from, P(to.x, 1.35, to.z), k); m.position.y += Math.sin(Math.PI * k) * 1.5; m.scale.setScalar(k > 0.8 ? mix(1, 0.4, (k - 0.8) * 5) : 1); }, (k) => k); m.removeFromParent(); plop(w, 0.6, 0.9 + i * 0.1); g.scale.set(k0 * 1.1, k0 * 0.92, k0 * 1.1); w.play(0.22, (k) => g.scale.set(k0 * mix(1.1, 1, k), k0 * mix(0.92, 1, k), k0 * mix(1.1, 1, k))); }
      s.over(); return g.localToWorld(P(0, 1, 0));
    },
  },
  // The light goes out.
  lamp: {
    line: "It is dark!",
    start(w) { w.app.stage.dim.to = 0.2; w.app.sound.play("click", { gain: 0.8 }); const a = again(w, () => w.body.pose({ armL: [58, 24, 0, 30], armR: [58, 24, 0, 30], head: [any(-40, 40), 4], squat: 0.2 }, { stiff: 0.7 }), 0.9); return { ...a, over() { a.over(); w.app.stage.dim.to = 1; } }; },
    async fix(w, t, s) { await w.fly(t.group, () => w.front.localToWorld(P(w.side() ? 2.5 : -1.45, 0, 1.7)), { size: 2, seconds: 0.7 }); w.thud(t.group); w.play(0.7, null).then(() => { w.app.stage.dim.stiff = 2; s.over(); w.app.stage.dim.stiff = 0.8; }).catch(() => {}); w.app.sound.play("click"); w.body.look(() => t.group.getWorldPosition(P())); await t.act(w.app.film); return t.group.localToWorld(P(0, 0.8, 0.2)); },
  },
};
