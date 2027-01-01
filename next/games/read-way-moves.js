/* How he moves on the road: one act for each word (run as body.js runs its own), and his walk.
   me: what a pose can not say. me.cue(name): what stands in the way answers, only when the word was the right one. me.leap(v), me.waist(bend, round), me.down(k): sitting on the ground, me.roll(k): over onto his side. */
import { ACTS } from "../engine/body.js";
import { clamp, ease } from "../engine/move.js";

const two = (arm, leg, more) => ({ armL: arm, armR: arm, legL: leg, legR: leg, ...more });
const CROUCH = two([-34, 10, 0, 22], undefined, { squat: 0.85, head: [0, 12] }), DEEP = two([-48, 10, 0, 16], undefined, { squat: 1.2, head: [0, -6] }), OVERHEAD = two([162, 18, 0, 10], [6, 2, 8], { head: [0, -16] }), TUCK = two([108, 40, 0, 30], [56, 6, 96]), READY = two([80, 24, 0, 20], [28, 4, 24]), LANDED = two([52, 36, 0, 30], undefined, { squat: 0.4, head: [0, 16] });
const STRETCH = two([158, 40, 0, 26], undefined, { head: [0, -24], squat: 0 }), SIT = two([-46, 24, 0, 8], [88, 14, 16], { head: [0, 8] });
const LIE = { armL: [40, 6, -30, 100], armR: [150, 10, 0, 90], legL: [48, 4, 70], legR: [66, 0, 78], head: [0, 16, -18] };
const PUSH = { armL: [72, 4, 0, 18], armR: [72, 4, 0, 18], legL: [36, 4, 40], legR: [2, 4, 40], head: [0, 10] }, PULL = two([60, 6, 0, 76], [12, 4, 26], { head: [0, -4] });
const CLAP = two([80, 0, -90, 66], undefined, { squat: 0.22, head: [0, 8] }), WIDE = two([74, 72, 0, 10], undefined, { head: [0, -8] });
const march = (k) => ({ legL: k > 0 ? [56 * k, 0, 100 * k] : [], legR: k < 0 ? [-56 * k, 0, -100 * k] : [], armL: [-55 * k, 8, 0, 80], armR: [55 * k, 8, 0, 80], head: [0, 4] });

export const MOVES = {
  // Sleepy, before the plates come: a great yawn, the head sinks, and the eyes stay shut.
  async yawn(go, b) { b.awake = 0.5; await go(0.35, STRETCH, { stiff: 1.1 }); b.awake = 0.07; await go(0.35, { squat: 0.2, head: [0, 20, 10] }, { stiff: 1 }); },
  async hop(go, b, me) {
    if (me.quick) { await go(0.1, CROUCH, { stiff: 2.4 }); me.leap(4.4); me.cue("leap"); await go(0.3, TUCK, { stiff: 2.6 }); await go(0.18, LANDED, { stiff: 2.4 }); return void (await go(0.08, {}, { stiff: 2 })); }
    await go(0.26, CROUCH, { stiff: 1.4 }); me.leap(5.8); await go(0.18, OVERHEAD, { stiff: 2 }); await go(0.24, TUCK, { stiff: 1.6 }); await go(0.3, READY, { stiff: 1.6 }); await go(0.28, LANDED, { stiff: 1.4 }); await go(0.22, {});
  },
  async jump(go, b, me) { await go(0.55, DEEP); me.cue("off"); me.leap(7.8); await go(0.3, OVERHEAD, { stiff: 2 }); await go(0.55, { armL: [166, 34, 0, 8], armR: [166, 34, 0, 8], legL: [68, 2, 58], legR: [-30, 2, 30], head: [0, -12] }, { stiff: 1.3 }); await go(0.4, READY, { stiff: 1.5 }); await go(0.4, LANDED); await go(0.3, {}); },
  // Winds up, swings through, and the arms keep him upright.
  async kick(go, b, me) {
    if (me.quick) { await go(0.2, { legR: [-34, 4, 70], armL: [50, 20], armR: [-36, 14] }, { stiff: 2.4 }); await go(0.12, { legR: [66, 0, 6], armL: [-40, 16], armR: [60, 16] }, { stiff: 3 }); me.cue("strike"); return void (await go(0.22, {}, { stiff: 2 })); }
    me.waist(-3, -10); await go(0.4, { legR: [-40, 4, 82], armL: [62, 20], armR: [-46, 14], head: [0, 16] }); me.waist(-12, 12); await go(0.13, { legR: [64, 0, 6], armL: [-44, 16], armR: [66, 16], head: [0, 18] }, { stiff: 2.4 }); me.cue("strike"); me.waist(-18, 16); await go(0.3, { legR: [92, 0, 34], armL: [-55, 30], armR: [88, 30] }, { stiff: 1.6 }); me.waist(); await go(0.55, {});
  },
  async dig(go, b, me) {
    for (let i = 0; i < (me.quick ? 1 : me.short ? 2 : 3); i++) {
      const L = i % 2 ? "R" : "L", R = i % 2 ? "L" : "R", s = i % 2 ? -1 : 1;
      me.waist(42, 12 * s); await go(0.3, { ["arm" + L]: [34, 6, 0, 8], ["arm" + R]: [74, 10, 0, 56], squat: 1.05, head: [0, 14] }, { stiff: 1.5 });
      me.cue("scoop"); me.waist(14, 32 * s); await go(0.27, { ["arm" + L]: [118, 74, 0, 30], ["arm" + R]: [40, 10, 0, 62], squat: 0.45, head: [28 * s, 0] }, { stiff: 1.8 });
    }
    me.waist(); await go(me.quick ? 0.08 : 0.45, two([8, 36, 0, 70], undefined, { head: [0, -8] }));
  },
  async clap(go, b, me) { await go(0.35, WIDE); for (let i = 0; i < 3; i++) { await go(0.24, CLAP, { stiff: 2.6, calm: 0.75 }); me.cue("clap"); if (i < 2) await go(0.3, WIDE, { stiff: 1.6 }); } await go(0.35, CLAP); await go(0.25, {}); },
  // A yawn, down onto his seat, a lean onto one arm, over onto his side; he breathes and snores; up again the same way, and a stretch.
  async nap(go, b, me) {
    me.cue("yawn"); b.awake = 0.6; await go(0.45, STRETCH, { stiff: 0.8 });
    await go(0.25, CROUCH, { stiff: 0.9 }); me.down(1); await go(0.45, SIT, { stiff: 0.9, calm: 0.8 });
    b.awake = 0.35; me.roll(0.4); await go(0.25, { ...SIT, armL: [-20, 60, 0, 10], head: [0, 14, -10] }, { stiff: 0.9, calm: 0.8 });
    me.roll(1); await go(0.5, LIE, { stiff: 0.9, calm: 0.85 }); b.awake = 0.05; me.cue("asleep");
    if (!me.short) { b.squat.kick(-0.5); await go(0.55, { ...LIE, armR: [146, 14, 0, 84], head: [0, 12, -18] }, { stiff: 0.5 }); await go(0.45, LIE, { stiff: 0.5 }); }
    b.awake = 0.5; me.cue("wake"); me.roll(0.4); await go(0.3, SIT, { calm: 0.8 }); me.roll(0); b.awake = 1; await go(0.3, { ...SIT, armL: STRETCH.armL, armR: STRETCH.armR, head: [0, -20] }, { calm: 0.8 });
    me.down(0); await go(0.35, CROUCH); await go(0.35, STRETCH, { stiff: 1 }); await go(0.2, {});
  },
  async run(go, b, me) { me.waist(22); for (let i = 0; i < (me.short ? 4 : 8); i++) await go(0.13, march(i % 2 ? -1 : 1), { stiff: 2.6, calm: 0.8 }); me.waist(); await go(0.25, {}); },
  async spin(go, b, me) { await go(0.28, CROUCH); me.cue("turning"); me.spin(1.3); await go(1.3, two([14, 80, 0, 14], undefined, { head: [0, -6] }), { stiff: 1.5 }); await go(0.5, { armL: [20, 52], armR: [20, 18], squat: 0.4, head: [-24, 8, -20], lean: [0, 8] }); await go(0.3, {}); },
  async stop(go, b, me) { me.cue("halt"); b.squat.kick(3); await go(1.3, { armR: [112, 34, 0, 16], armL: [4, 34, 0, 74], legL: [14, 2, 10], legR: [-8, 2, 8], head: [0, 6], lean: [-7, 0], grip: [0, -0.4] }, { stiff: 2, calm: 0.45 }); await go(0.35, {}); },
  async tip(go, b, me) { me.waist(40); await go(0.45, two([48, 2, 0, 8], undefined, { squat: 0.75, head: [0, 6], grip: [1, 1] })); me.cue("lift"); me.waist(-9); await go(0.5, two([92, 2, 0, 34], undefined, { squat: 0.12, grip: [1, 1] }), { stiff: 0.9 }); me.cue("flip"); me.waist(10, 34); await go(0.5, { armL: [150, 30], armR: [70, 0, -50, 30], legL: [10, 6, 14], head: [20, 0] }, { stiff: 1.5 }); me.waist(); await go(0.5, {}); },
  // Up onto his toes for the handle, hangs from both hands with his legs swinging, lets go and lands in his knees.
  async zip(go, b, me) {
    await go(0.3, CROUCH); const up = two([172, 9, 0, 6], [14, 0, 40], { head: [0, -10], grip: [1, 1] });
    await go(0.25, up, { stiff: 1.6 }); await me.cue("grab");
    const over = me.cue("ride"); for (let i = 0; i < 3; i++) await go(0.22, { ...up, legL: [34, 0, 44], legR: [-4, 0, 44] }, { stiff: 1.2 }).then(() => go(0.22, { ...up, legL: [-4, 0, 44], legR: [34, 0, 44] }, { stiff: 1.2 }));
    await over; b.squat.kick(7); await go(0.35, LANDED); await go(0.25, {});
  },
  async rock(go, b, me) { for (let i = 0; i < (me.short ? 2 : 4); i++) { const push = i % 2 === 0; me.waist(push ? 30 : -11); me.cue("push"); await go(0.42, push ? PUSH : PULL, { stiff: 1.2 }); } me.waist(); await go(0.4, {}); },
};
Object.assign(ACTS, MOVES);

/** His walk, for any of the four: leg lengths are taken from where his joints stand. */
export function walker(robot) {
  const at = (n) => robot.nodes[n].mid, hip = at("hipL"), knee = at("kneeL"), foot = at("footL"), thigh = Math.hypot(knee.y - hip.y, knee.z - hip.z), shin = Math.hypot(foot.y - knee.y, foot.z - knee.z), tall = hip.y - foot.y;
  const a0 = Math.atan2(knee.z - hip.z, hip.y - knee.y), b0 = Math.atan2(foot.z - knee.z, knee.y - foot.y), k = (thigh + shin) / 2.1;
  // The hip and knee for a foot that should be z ahead of the hip and y below it.
  const legs = (z, y) => {
    const d = clamp(Math.hypot(z, y), 0.2, thigh + shin - 0.004), to = Math.atan2(z, -y), a = to + Math.acos(clamp((thigh ** 2 + d * d - shin ** 2) / (2 * thigh * d), -1, 1)), b = to - Math.acos(clamp((shin ** 2 + d * d - thigh ** 2) / (2 * shin * d), -1, 1));
    return [((a - a0) * 180) / Math.PI, ((a - b - (a0 - b0)) * 180) / Math.PI];
  };
  const GAITS = { walk: { long: 1.6 * k, duty: 0.6, high: 0.55 * k, speed: 3.4 }, run: { long: 2.6 * k, duty: 0.34, high: 0.85 * k, speed: 7.5 } };
  /** One stride after x of road. A foot on the ground goes back exactly as fast as the road, so it never slides. */
  function stride(g, x, much) {
    const step = (p) => { p %= 1; if (p < g.duty) return [(g.duty / 2 - p) * g.long, 0]; const q = (p - g.duty) / (1 - g.duty); return [g.duty * g.long * (ease.inOut(q) - 0.5), Math.sin(q * Math.PI) * g.high * much]; };
    const a = step(g.duty / 2 + x / g.long), b = step(g.duty / 2 + x / g.long + 0.5), down = tall - much * (0.09 + 0.04 * Math.cos((x / g.long) * Math.PI * 4)) * k, swing = a[0] / ((g.duty * g.long) / 2), fast = g === GAITS.run;
    const [lL, kL] = legs(a[0], a[1] - down), [lR, kR] = legs(b[0], b[1] - down), arm = (fast ? 62 : 26) * swing * much, bent = fast ? 12 + 70 * much : 12 + 14 * much;
    return { pose: { legL: [lL, 0, kL], legR: [lR, 0, kR], armL: [6 - arm, 6, 0, bent], armR: [6 + arm, 6, 0, bent], head: [0, Math.cos((x / g.long) * Math.PI * 4) * 3 * much] }, twist: swing * 6 * much, up: fast && a[1] > 0 && b[1] > 0 ? 0.16 * k : 0 };
  }
  return { gaits: GAITS, stride, hip: hip.y };
}
