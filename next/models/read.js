/* Read: a giant pop-up book open on a lectern, with a little green dragon standing up out of its pages and a castle behind.
   The book is written flat (spine along z) and tipped toward him; the leaf that turns is two sheets, one for each side, so that its curve lies right on both. */
import { plinth } from "../home/plinth.js";
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, plate, rect, star, tube } from "../engine/shape.js";
import { fit } from "../engine/print.js";
import { clamp, ease } from "../engine/move.js";
import { Vector3 } from "../engine/three.js";

const TILT = 24, T = (TILT * Math.PI) / 180, COS = Math.cos(T), SIN = Math.sin(T), Y0 = .95, Z0 = .2, DEEP = .3; // DEEP: the second sheet waits this far under the first pages, out of sight.
const W = (x, y, z) => [x, Y0 + y * COS - z * SIN, Z0 + y * SIN + z * COS], tipped = (p) => new Part().join(p, [0, Y0, Z0], [TILT, 0, 0]);
const NORMAL = new Vector3(0, COS, SIN), SPINE = new Vector3(0, -SIN, COS), HINGE = .2, SLOPE = 7;
const green = like(C.green, "#45bb4d"), deep = like(C.green, "#247f37"), belly = like(C.cream, "#ffe9a8"), violet = C.violet;

// A page seen from its end, s: which side. low: how far above the block; thick.
const TOP = [[1.55, .2, .03], [.4, .34, .25], [.02, .12]];
const side = (s, pts) => { const o = pts.map(([x, y, r]) => [x * s, y, r]); return s > 0 ? o : o.reverse(); };
const sheet = (s, low, thick, to = 1.55) => side(s, [...[...TOP].reverse().map(([x, y, r]) => [Math.min(x, to), y + low, r]), ...TOP.map(([x, y, r]) => [Math.min(x, to), y + low + thick, r])]);
const high = (x) => .34 - (x - .4) * .122;
// Something lying on a page: written facing +z, laid flat, leaned as the page leans.
const lay = (p, what, s, x, z, up) => p.join(new Part().join(what, [0, 0, 0], [-90, 0, 0]), [s * x, high(x) + up, z], [0, 0, -s * SLOPE]);
const words = (text) => fit(text, 1.12, .7, { high: 1.3, paint: C.ink, thick: .035, round: .012 });
const bars = (n, wide) => { const p = new Part(); for (let i = 0; i < n; i++) p.add(box(wide * (i === n - 1 ? .6 : 1), .075, .012, 0, 0), C.slate, [i === n - 1 ? -wide * .2 : 0, -i * .17, 0]); return p; };
const sunny = () => { const p = new Part().add(plate(star(.27, .18, .03, 9), .025, .006, { steps: 1, back: false }), C.amber); return p.add(can(.14, .03, 0, 16), C.yellow, [0, 0, .02], [90, 0, 0]); };
const paw = () => { const p = new Part().add(can(.12, .02, 0, 14), C.brown, [0, -.04, 0], [90, 0, 0]); [[-.15, .08], [-.055, .16], [.055, .16], [.15, .08]].forEach(([x, y]) => p.add(can(.05, .02, 0, 10), C.brown, [x, y, 0], [90, 0, 0])); return p; };

function book() {
  const p = new Part();
  p.add(box(3.36, .11, 2.02, .05), C.dark, [0, 0, 0]).add(can(.1, 2.06, .03, 12), C.dark, [0, .02, 0], [90, 0, 0]);
  [-1, 1].forEach((s) => {
    p.add(plate(side(s, [[.02, .05], [1.55, .05, .02], ...TOP]), 1.86, .012, { steps: 2, rim: 1 }), C.gold);
    p.add(plate(sheet(s, .002, .035), 1.89, .008, { steps: 3, rim: 1 }), C.cream);
    [.1, .15].forEach((y) => p.add(box(1.46, .012, .01, 0, 0), C.brass, [s * .8, y, .934]));
    [-1, 1].forEach((e) => p.add(box(.24, .14, .24, .04), C.brass, [s * 1.57, .005, e * .9]));
  });
  lay(p, words("sun"), -1, .84, .34, .045);
  lay(p, sunny(), -1, .9, -.45, .05);
  lay(p, bars(4, .9), 1, .85, -.12, .042);
  lay(p, new Part().add(plate(star(.2, .1, .02), .02, .005, { steps: 1, back: false }), C.red), 1, .85, .6, .045);
  return tipped(p);
}
// The sheet that turns: on the right it shows a little writing, on the left the next word.
function leaf(s) {
  const p = new Part().add(plate(sheet(s, .09, .018, 1.5), 1.8, .004, { steps: 2, rim: 1 }), C.white);
  if (s > 0) { lay(p, bars(3, .9), 1, .85, .28, .12); lay(p, paw(), 1, 1.1, -.45, .125); }
  else { lay(p, words("dog"), -1, .84, .34, .12); lay(p, paw(), -1, .9, -.45, .125); }
  return p;
}
function lectern() {
  const p = new Part();
  p.add(lathe([[0, 0], [.86, 0, .04], [.82, .13, .05], [.34, .2, .08], [.24, .55, .1], [.34, .8], [0, .8]], 24, 1, 1), C.darkwood, [0, 0, .15]);
  p.add(box(1.7, .16, 1.1, .05), C.wood, W(0, -.13, 0), [TILT, 0, 0]);
  // The ribbon, out of the spine and over the front.
  p.add(tube([W(.02, .16, .5), W(.06, .15, 1.0), W(.16, -.06, 1.12), W(.2, -.42, 1.1)], .05, .05, { sides: 6, smooth: 4 }), C.sky);
  return p;
}
function castle() {
  const p = new Part();
  [[-1.02, -.85, .34, 2.45, C.red], [-.42, -1.12, .23, 1.95, C.blue]].forEach(([x, z, r, h, roof]) => {
    p.add(lathe([[0, 0], [r * 1.12, 0, .03], [r, .3], [r, h - .12], [r * 1.18, h - .06, .02], [r * 1.18, h, .02], [0, h]], 18, 1, 1), C.stone, [x, 0, z]);
    p.add(lathe([[0, h], [r * 1.32, h, .03], [r * .55, h + r * 1.1, .2], [0, h + r * 2.1]], 18, 1, 1), roof, [x, 0, z]);
    p.add(ball(.05, 8), C.gold, [x, h + r * 2.1, z]);
    p.add(plate([[-.075, -.11], [.075, -.11], [.075, .06, .07], [-.075, .06, .07]], .05, .012, { steps: 2, back: false }), C.warm, [x, h - .38, z + r]);
  });
  p.add(tube([[-1.02, 3.05, -.85], [-1.02, 3.28, -.85]], .018, .018, { sides: 6, smooth: 0 }), C.iron).add(plate([[0, -.1], [.34, 0, .02], [0, .1]], .02, .004, { steps: 1 }), C.yellow, [-1.01, 3.19, -.85]);
  return p;
}

// The dragon, written round its own seat.
const D = W(.62, .3, -.52);
function dragon() {
  const p = new Part(), at = (x, y, z) => [D[0] + x, D[1] + y, D[2] + z], both = (f) => [-1, 1].forEach(f);
  p.add(tube([at(.1, .2, -.1), at(.55, .1, .05), at(.68, .14, .45), at(.42, .12, .66)], .2, .045, { sides: 10, smooth: 5 }), green);
  p.add(plate([[-.11, 0, .02], [0, -.05, .02], [.11, 0, .02], [0, .17, .02]], .05, .012, { steps: 1 }), C.orange, at(.36, .18, .68), [0, 0, 70]);
  p.add(lathe([[0, 0], [.33, .04, .12], [.38, .34, .2], [.24, .68, .2], [.16, .92], [0, .96]], 22), green, at(0, 0, 0));
  p.add(ball(.27, 16), belly, at(0, .34, .16), [0, 0, 0], [.9, 1.15, .8]);
  both((s) => {
    p.add(ball(.15, 12), deep, at(s * .26, .14, .22), [0, 0, 0], [1, .9, 1.35]);
    p.add(tube([at(s * .25, .6, .1), at(s * .33, .44, .3), at(s * .2, .48, .43)], .085, .07, { sides: 8, smooth: 3 }), green);
  });
  // Head: a big round one, a soft muzzle, large eyes.
  p.add(ball(.37, 22), green, at(0, 1.2, .04)).add(ball(.23, 16), green, at(0, 1.08, .33), [0, 0, 0], [1.1, .82, 1]);
  both((s) => {
    p.add(ball(.135, 14), C.white, at(s * .16, 1.33, .32)).add(ball(.075, 10), C.ink, at(s * .15, 1.33, .43)).add(ball(.025, 6), C.lamp, at(s * .125, 1.37, .495));
    p.add(ball(.032, 8), deep, at(s * .085, 1.13, .545)).add(ball(.065, 10), C.pink, at(s * .27, 1.11, .32), [0, 0, 0], [1, .7, .5]);
    p.add(lathe([[0, 0], [.085, 0, .02], [.015, .24, .03], [0, .25]], 10, 1, 1), C.cream, at(s * .2, 1.45, -.02), [-12, 0, -s * 24]);
  });
  p.add(tube([at(-.11, .995, .5), at(0, .955, .545), at(.11, .995, .5)], .018, .018, { sides: 6, smooth: 4 }), C.ink);
  [[0, 1.57, 0, .1], [0, 1.45, -.24, .09], [0, .9, -.22, .11], [0, .62, -.34, .12], [0, .34, -.4, .1]].forEach(([x, y, z, r]) => p.add(lathe([[0, -.04], [r, -.02, .02], [.012, r * 1.5, .02], [0, r * 1.55]], 8, 1, 1), C.orange, at(x, y, z), [z < -.1 ? -55 : -15, 0, 0]));
  return p;
}
// One wing, the left: its root at 0,0, scalloped below. The other is its mirror picture.
const ROOT = (s) => [D[0] + s * .24, D[1] + .76, D[2] - .2];
function wing() {
  const at = ROOT(-1), p = new Part();
  p.add(plate([[0, -.1], [-.24, .02, .1], [-.42, -.14], [-.52, .09, .1], [-.75, .02], [-.72, .56, .1], [-.3, .42, .2], [0, .14, .05]], .045, .014, { steps: 2 }), C.orange, at);
  return p.add(tube([[at[0], at[1] + .08, at[2] + .02], [at[0] - .32, at[1] + .43, at[2] + .02], [at[0] - .72, at[1] + .57, at[2] + .02]], .055, .025, { sides: 7, smooth: 4 }), deep);
}

export default {
  id: "read", name: "Read",
  spec: () => ({
    nodes: {
      book: { part: lectern().join(book()).join(castle()).join(plinth(C.grass2, C.teal)) },
      leaf: { from: W(0, HINGE, 0), part: tipped(leaf(1)) },
      back: { from: W(0, HINGE - DEEP, 0), part: new Part().join(tipped(leaf(-1)), [0, -DEEP * COS, -DEEP * SIN]) },
      dragon: { from: D, part: dragon() },
      wingL: { up: "dragon", from: ROOT(-1), part: wing() },
      wingR: { up: "dragon", from: ROOT(1), like: "wingL" },
    },
  }),
  live(rig, k) {
    const { leaf, back, dragon, wingL, wingR } = rig.nodes, Y = new Vector3(0, 1, 0);
    const lift = NORMAL.clone().multiplyScalar(DEEP);
    let time = 0, go = -1, wait = 0, left = false, turn = 1, beat = 0, flap = 0;
    // turn: 0 … 1 of one turning, 1 at rest. left: the side it lies on, or is on its way to.
    const set = () => {
      const a = (left ? ease.inOut(turn) : 1 - ease.inOut(turn)) * Math.PI, over = a > Math.PI / 2;
      leaf.visible = !over; back.visible = over;
      leaf.pose.setFromAxisAngle(SPINE, over ? 0 : a); back.pose.setFromAxisAngle(SPINE, over ? a - Math.PI : 0);
      (back.shift ||= new Vector3()).copy(lift);
      rig.awake = true;
    };
    set(); rig.shape();
    return {
      touch(node) {
        if (go >= 0) { beat = 1; k.play("yip", { gain: .35, rate: 1.4 }); return; }
        go = 0; beat = 1;
        wait = node === "dragon" || node === "wingL" || node === "wingR" ? .3 : 0;
        if (wait) k.play("yip", { gain: .4, rate: 1.3 }); else k.play("flap", { gain: .5 });
      },
      step(dt, near) {
        time += dt;
        let duck = 0;
        if (go >= 0) {
          const was = go, at = (t) => was < t && go >= t; go += dt;
          // The dragon ducks, the page goes over it, up it pops, and puffs.
          duck = go < 1 ? ease.out(clamp(go / .22)) : 1 - ease.out(clamp((go - 1) / .25));
          if (go > 1 && go < 1.7) duck -= .16 * Math.sin((go - 1.25) * 14) * (1 - (go - 1) / .7) * (go > 1.25 ? 1 : 0);
          if (wait && at(wait)) k.play("flap", { gain: .5 });
          if (at(wait + .001)) { left = !left; turn = 0; }
          if (at(1.02)) k.play("boing", { gain: .4, rate: 1.3 });
          if (at(1.5)) {
            k.play("puff", { gain: .5 }); beat = 1;
            for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; k.puff([D[0] - .12 + Math.cos(a) * .24, D[1] + 1.12 + Math.sin(a) * .24, D[2] + .9], 1, { size: .12, color: "#ffffff", wide: .12, up: .35 }); }
          }
          if (go > 2.4) go = -1;
        }
        turn = Math.min(1, turn + dt / .75);
        set();
        // Breath, a look about, and wings that beat.
        beat = Math.max(0, beat - dt * .6); flap += dt * (2.2 + near * 1.6 + beat * 11);
        const calm = k.calm ? .4 : 1, b = Math.sin(flap) * (.14 + near * .14 + beat * .4) * calm, breathe = .022 * Math.sin(time * 2.4) * calm;
        wingL.pose.setFromAxisAngle(Y, b); wingR.pose.setFromAxisAngle(Y, -b);
        dragon.scale.set(1 + duck * .18 - breathe * .5, Math.max(.12, 1 - duck * .86 + breathe), 1 + duck * .18);
        dragon.pose.setFromAxisAngle(Y, Math.sin(time * .9) * (.08 + near * .14) * calm);
        rig.step(dt);
      },
    };
  },
};
