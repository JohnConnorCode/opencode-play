/* Stories: a camp at bedtime. A tent, a lantern on its pole, a fire, and a small round robot on a log with a blue book on its knees.
   Touched, he opens it: light comes out, little stars go up, the lantern swings. */
import { plinth } from "../home/plinth.js";
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, lump, plate, rect, star, tube } from "../engine/shape.js";
import { Spring, clamp, ease } from "../engine/move.js";
import { Vector3 } from "../engine/three.js";

const TAU = Math.PI * 2, X = [0, 0, 90];
const cloth = like(C.canvas, "#e8452c"), inside = like(like(C.warm, "#ffb347"), { g: .5 }), bot = like(C.teal, "#17a9a0"), book = like(C.blue, "#2569d0"), page = like(like(C.lamp, "#fff6d8"), { g: .35 });
const rod = (a, b, r, seg = 8) => tube([a, b], r, r, { sides: seg, smooth: 0 });

const TENT = [-.55, 0, -.72], YAW = 16;
function tent() {
  const p = new Part();
  p.add(plate([[-1.08, .02, .04], [1.08, .02, .04], [0, 2.42, .12]], .92, .05, { steps: 3 }), cloth);
  // The open front: a warm inside, two flaps tied back, a cream hem.
  p.add(plate([[-.66, .05], [.66, .05], [0, 1.62, .1]], .03, .006, { steps: 2, back: false }), inside, [0, 0, .47]);
  [-1, 1].forEach((s) => {
    const flap = [[s * .66, .05, .02], [s * .24, .08, .2], [s * .42, .62, .2], [0, 1.64, .05]];
    p.add(plate(s < 0 ? flap : flap.reverse(), .06, .02, { steps: 3, back: false }), like(C.canvas, "#f4782e"), [0, 0, .51]);
    p.add(rod([s * 1.1, .03, .48], [0, 2.46, .48], .045), C.cream).add(rod([s * 1.1, .03, -.46], [0, 2.46, -.46], .04), C.cream);
    p.add(ball(.07, 8), C.yellow, [s * .46, .62, .56]);
  });
  p.add(rod([0, 2.44, -.55], [0, 2.44, .58], .05), C.wood).add(rod([0, 2.44, .2], [0, 2.82, .2], .022), C.wood).add(plate([[0, -.12], [.4, 0, .02], [0, .12]], .025, .004, { steps: 1 }), C.yellow, [.01, 2.7, .2]);
  p.add(plate(star(.15, .075, .02), .03, .008, { steps: 1, back: false }), C.gold, [0, 1.95, .49]);
  return new Part().join(p, TENT, [0, YAW, 0]);
}
const HOOK = [.98, 2.72, -.35];
function pole() {
  const p = new Part();
  p.add(lathe([[0, 0], [.19, 0, .03], [.13, .1, .04], [0, .12]], 14, 1, 1), C.darkwood, [1.6, 0, -.4]).add(rod([1.6, .05, -.4], [1.6, 2.9, -.37], .065, 10), C.post);
  p.add(tube([[1.6, 2.82, -.37], [1.32, 2.99, -.36], [HOOK[0], 2.9, -.35], HOOK], .038, .034, { sides: 7, smooth: 4 }), C.iron).add(ball(.085, 10), C.brass, [1.6, 2.94, -.37]);
  return p;
}
function lantern() {
  const p = new Part(), [x, y, z] = HOOK, at = (h) => [x, y - h, z];
  p.add(tube([at(0), at(.14)], .022, .022, { sides: 6, smooth: 0 }), C.iron).add(lathe([[0, -.02], [.25, -.02, .02], [.07, .13, .04], [0, .14]], 14, 1, 1), C.red, at(.28));
  p.add(lathe([[0, -.19], [.15, -.19, .03], [.21, 0, .12], [.15, .19, .03], [0, .19]], 16, 1, 1), C.lamp, at(.49));
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + .4, s = Math.sin(a), c = Math.cos(a); p.add(tube([[x + s * .17, y - .3, z + c * .17], [x + s * .23, y - .49, z + c * .23], [x + s * .17, y - .68, z + c * .17]], .022, .022, { sides: 5, smooth: 3 }), C.iron); }
  return p.add(lathe([[0, -.05], [.19, -.05, .02], [.17, .05, .02], [0, .05]], 14, 1, 1), C.red, at(.73));
}
const FIRE = [-.98, 0, .72];
function camp() {
  const p = new Part(), [x, , z] = FIRE;
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; p.add(lump(.14 + (i % 3) * .015, { seg: 9, seed: i, flat: .75 }), i % 2 ? C.stone : C.slate, [x + Math.sin(a) * .46, .11, z + Math.cos(a) * .46]); }
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + .5, s = Math.sin(a), c = Math.cos(a), from = [x + s * .46, .14, z + c * .46], to = [x - s * .12, .38, z - c * .12];
    p.add(rod(from, to, .095, 10), C.bark).add(ball(.085, 8), C.paleposts, from).add(ball(.1, 8), C.amber, to);
  }
  // The log he sits on, its rings showing.
  p.add(can(.27, 1.34, .05, 18), C.bark, [.42, .27, .2], X);
  [-1, 1].forEach((s) => p.add(can(.2, .03, 0, 16), C.paleposts, [.42 + s * .675, .27, .2], X).add(can(.085, .035, 0, 10), C.wood, [.42 + s * .68, .27, .2], X));
  return p;
}
function flames() {
  const p = new Part(), [x, , z] = FIRE, tongue = (r, h) => lathe([[0, 0], [r, r * .8, r], [r * .5, h * .6, .1], [.012, h, .02], [0, h]], 10, 1, 2);
  [[0, 0, .2, .95, C.stop], [-.17, .03, .12, .6, C.amber], [.18, -.02, .12, .68, C.amber], [.02, .14, .13, .62, C.warm], [-.02, .22, .07, .36, C.lamp]].forEach(([a, b, r, h, m]) => p.add(tongue(r, h), m, [x + a, .2, z + b], [0, 0, -a * 45]));
  return p;
}
const R = [.42, 0, .25], NECK = [R[0], 1.3, R[2]];
function robot() {
  const p = new Part(), [x, , z] = R;
  p.add(lathe([[0, .5], [.28, .52, .12], [.39, .82, .25], [.3, 1.18, .15], [.14, 1.27, .03], [0, 1.28]], 22), bot, [x, 0, z]);
  p.add(can(.13, .12, .02, 12), C.steel, [x, 1.3, z]);
  [-1, 1].forEach((s) => {
    p.add(tube([[x + s * .2, .63, z + .12], [x + s * .26, .66, z + .55], [x + s * .26, .33, z + .68]], .1, .09, { sides: 10, smooth: 4 }), C.cream).add(box(.25, .15, .37, .07), C.orange, [x + s * .27, .25, z + .76]);
    p.add(ball(.13, 12), C.orange, [x + s * .37, 1.08, z]);
    p.add(tube([[x + s * .4, 1.08, z + .02], [x + s * .58, .86, z + .3], [x + s * .5, .97, z + .62]], .085, .08, { sides: 10, smooth: 4 }), C.cream).add(ball(.115, 12), C.orange, [x + s * .49, .98, z + .66]);
  });
  return p;
}
function head() {
  const p = new Part(), [x, , z] = R, y = 1.74;
  p.add(ball(.47, 24), C.cream, [x, y, z]);
  const cap = [...Array(9)].map((_, i) => { const a = .84 * (1 - i / 8); return [Math.sin(a) * .478, Math.cos(a) * .478]; });
  p.add(lathe(cap, 28, 1, 1), like(like(C.navy, "#111a30"), { r: .12 }), [x, y - .01, z], [90, 0, 0]);
  [-1, 1].forEach((s) => {
    p.add(ball(.075, 12), C.glow, [x + s * .15, y + .02, z + .49], [0, 0, 0], [1, 1.25, .5]).add(can(.15, .13, .04, 14), C.orange, [x + s * .46, y, z], X).add(can(.065, .05, .01, 10), C.steel, [x + s * .54, y, z], X);
  });
  p.add(tube([[x - .09, y - .15, z + .49], [x, y - .19, z + .5], [x + .09, y - .15, z + .49]], .018, .018, { sides: 6, smooth: 4 }), C.glow);
  return p.add(rod([x, y + .43, z], [x, y + .66, z], .024), C.steel).add(ball(.085, 12), C.stop, [x, y + .7, z]);
}
// The book on his knees, tipped toward us; its spine on the left.
const TIP = 40, T = (TIP * Math.PI) / 180, B = [R[0], .94, R[2] + .7], W = .84, D = .6;
const lean = (x, y, z) => [B[0] + x, B[1] + y * Math.cos(T) - z * Math.sin(T), B[2] + y * Math.sin(T) + z * Math.cos(T)], tipped = (p) => new Part().join(p, B, [TIP, 0, 0]);
function pages() {
  const p = new Part();
  p.add(plate(rect(W, D, .04), .045, .015, { steps: 1 }), book, [0, -.05, 0], [-90, 0, 0]).add(box(W - .07, .065, D - .07, .02), page, [.01, .002, 0]);
  p.add(box(.012, .008, D - .12, 0, 0), C.slate, [0, .037, 0]);
  [-.21, .22].forEach((x) => [-.14, -.02, .1].forEach((z) => p.add(box(.26, .006, .035, 0, 0), C.slate, [x, .037, z])));
  p.add(box(.07, .012, .26, 0, 0), C.red, [.05, -.02, D / 2 + .06]);
  return tipped(p);
}
function cover() {
  const p = new Part().add(plate(rect(W, D, .04), .045, .015, { steps: 1 }), book, [0, .062, 0], [-90, 0, 0]);
  p.add(plate(star(.17, .085, .02), .02, .005, { steps: 1, back: false }), C.gold, [0, .09, 0], [-90, 0, 0]);
  [-1, 1].forEach((e) => p.add(box(.09, .02, .09, 0, 0), C.brass, [W / 2 - .06, .087, e * (D / 2 - .06)]));
  return tipped(p).add(rod(lean(-W / 2, .02, -D / 2), lean(-W / 2, .02, D / 2), .05, 8), book);
}
// Stars, tiny and hidden in the book until they rise.
const STARS = [[-.24, -.1], [.1, .08], [.28, -.12], [-.05, -.15], [.18, .15]];
const spark = (i) => new Part().add(plate(star(.075, .037, .008), .025, .006, { steps: 1 }), i % 2 ? C.warm : C.gold, lean(STARS[i][0], 0, STARS[i][1]), [0, 0, 0], .45);

export default {
  id: "stories", name: "Stories",
  spec: () => ({
    pulls: { open: { stiff: 1.8, calm: .4 }, swing: { stiff: 1.1, calm: .09 }, nod: { stiff: 1.6, calm: .35 } },
    nodes: {
      camp: { part: camp().join(plinth()).join(tent()).join(pole()).join(robot()).join(pages()) },
      cover: { from: lean(-W / 2, .02, 0), part: cover() },
      head: { from: NECK, part: head(), moves: [{ by: "nod", turn: ["x", 17] }] },
      lantern: { from: HOOK, part: lantern(), moves: [{ by: "swing", turn: ["z", 24] }] },
      fire: { from: [FIRE[0], .2, FIRE[2]], part: flames() },
      // Five stars, each on its own way up: the first three in one, the others in another.
      stars: { from: B, part: spark(0).join(spark(1)).join(spark(2)) },
      more: { from: B, part: spark(3).join(spark(4)) },
    },
  }),
  live(rig, k) {
    const { cover, head, fire, stars, more } = rig.nodes;
    const axis = new Vector3(0, -Math.sin(T), Math.cos(T)), Y = new Vector3(0, 1, 0), flare = new Spring(0, 2.4, .35);
    let time = 0, go = -1, wait = 0, smoke = 1;
    const set = () => {
      const o = rig.t.open.x;
      cover.pose.setFromAxisAngle(axis, clamp(o, -.02, 1.08) * 2.75);
      rig.awake = true;
    };
    // The stars come out one wide spread of light above the book, turn, and fade.
    const rise = (node, at, lag) => {
      const u = at < 0 ? 0 : clamp((at - lag) / 1.7), size = u > 0 && u < 1 ? 1 + 2.2 * Math.sin(Math.PI * u) ** .5 : 1;
      (node.shift ||= new Vector3()).set(0, ease.out(u) * (1.35 + lag), ease.out(u) * .25);
      node.scale.setScalar(size); node.visible = u > 0 && u < 1; node.pose.setFromAxisAngle(Y, Math.sin(u * 9) * .5);
    };
    set(); rise(stars, -1, 0); rise(more, -1, 0); rig.shape();
    return {
      touch(node) {
        if (node === "fire") { flare.kick(7); k.play("sizzle", { gain: .45 }); k.spark([FIRE[0], 1, FIRE[2]], 8, { color: "#ffb32a", size: .05, fast: 1.6 }); }
        if (node === "lantern") { rig.kick("swing", 8); k.play("creak", { gain: .4, rate: 1.4 }); }
        if (node === "head") { rig.kick("nod", 6); k.play("beep", { gain: .35, rate: 1.2 }); }
        if (go >= 0) { if (node === "cover" || node === "camp") rig.kick("nod", 3); return; }
        go = 0; wait = node === "fire" || node === "lantern" || node === "head" ? .3 : 0;
        if (!wait) { rig.to("open", 1).kick("open", 1.5); k.play("paper", { gain: .55 }); }
      },
      step(dt, near) {
        time += dt;
        if (go >= 0) {
          const was = go, at = (t) => was < t && go >= t; go += dt;
          if (wait && at(wait)) { rig.to("open", 1); k.play("paper", { gain: .55 }); }
          if (at(wait + .1)) rig.to("nod", 1);
          if (at(wait + .35)) { rig.kick("swing", 6); k.play("sparkle", { gain: .5 }); k.spark(lean(0, .2, 0), 14, { color: "#fff3b0", size: .05, fast: 1.5 }); }
          if (at(2.3)) { rig.to("open", 0).to("nod", 0); }
          if (at(2.55)) k.play("clack", { gain: .25, rate: 1.2 });
          if (go > 2.9) go = -1;
        }
        const u = go < 0 ? -1 : go - wait - .3;
        rise(stars, u, 0); rise(more, u, .25);
        // The fire never stands still.
        const calm = k.calm ? .35 : 1, much = (.08 + near * .1) * calm, f = flare.step(dt);
        fire.scale.set(1 + much * .5 * Math.sin(time * 7.3) + f * .15, 1 + much * Math.sin(time * 9.1) + much * .6 * Math.sin(time * 14.7) + f * .4, 1 + much * .4 * Math.sin(time * 6.1) + f * .15);
        fire.pose.setFromAxisAngle(Y, Math.sin(time * 2.3) * .25 * calm);
        if (go < 0) rig.t.swing.kick(Math.sin(time * 1.7) * dt * (.25 + near * .5) * calm);
        head.pose.setFromAxisAngle(Y, Math.sin(time * .8) * (.08 + near * .16) * calm * (1 - clamp(rig.t.open.x)));
        if (near > .5 && !k.calm && (smoke -= dt) < 0) { smoke = .9; k.puff([FIRE[0], 1.25, FIRE[2]], 1, { size: .12, color: "#d8d4cc", wide: .1, up: .8 }); }
        set(); rig.step(dt);
      },
    };
  },
};
