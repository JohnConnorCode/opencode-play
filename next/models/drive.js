/* The drive gate: a ring like a giant tyre up a wooden ramp; behind it a drum of four little lands that turns like a revolving stage.
   His truck jumps through, drives off into the land, the drum turns on, and the truck backs out again. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, box, can, cog, disc, lathe, lump, plate, rect, ring, tube } from "../engine/shape.js";
import { AXIS } from "../engine/rig.js";
import { Spring, clamp, ease, mix } from "../engine/move.js";
import { Quaternion, Vector3 } from "../engine/three.js";

const TAU = Math.PI * 2, QUARTER = TAU / 4, LR = [-1,1], H = Math.SQRT1_2;
const { orange: O, cream: K, navy: N, iron: I, steel: S, brass: B, teal: T, yellow: Y, rubber: U, red: RED, snow: SNOW, lamp: LAMP } = C;
const ZD = -.75, ZR = .58, CY = 1.5, F = .52; // The drum's axis, the ring's plane and middle, the floor of the lands.
const HOME = { y: .49, z: .94, pitch: .33, yaw: .25 }; // Where the truck waits on the ramp.
const around = (n, f, from = 0) => { for (let i = 0; i < n; i++) { const a = from + (i / n) * TAU; f(Math.sin(a), Math.cos(a), (a * 180) / Math.PI, i); } };
// Short words: a any shape, b box, c can, g ring, t pipe, f flat plate.
function kit() {
  const p = new Part(), a = (shape, m, x, y, z, turn) => p.add(shape, m,[x,y,z], turn);
  return {
    p, a,
    b: (m, w, h, d, x, y, z, turn) => a(box(w, h, d, Math.min(w, h, d) * .3,0), m, x, y, z, turn),
    f: (m, w, h, round, d, x, y, z, turn, back = false) => a(plate(rect(w, h, round), d, Math.min(round, d) * .4, { steps: 1, rim: 1, back }), m, x, y, z, turn),
    c: (m, r, h, x, y, z, turn, seg = r < .06 ? 7 : r < .14 ? 9 : 12) => a(can(r, h, Math.min(.015, h * .3, r * .3), seg), m, x, y, z, turn),
    g: (m, r, inner, h, x, y, z, turn, seg = r < .3 ? 10 : 22) => a(ring(r, inner, h,.01, seg), m, x, y, z, turn),
    t: (m, points, r, sides = 6, smooth = 0) => p.add(tube(points, r, r, { sides, smooth }), m),
  };
}

// ---------- the ground, the ramp, the drum's foot ----------
function frame() {
  const { p, a, b, c, g, t, f } = kit();
  p.add(lathe([[0,-.4],[2.1,-.4],[2.15,.02,.06],[2.07,.1,.05],[0,.1]],32), C.earth);
  around(7, (x, z, _, i) => a(lump(.09 + (i % 3) * .022, { seg: 8, seed: i, flat: .65 }), i % 2 ? C.stone : C.slate, x * 1.92,.11, z * 1.92),.45);
  // The ramp, and a short road through the ring.
  const slope = Math.atan2(.42,1.22), deg = (slope * 180) / Math.PI;
  for (let i = 0; i < 7; i++) { const u = (i + .5) / 7; f(i % 2 ? C.plank : C.paleposts,.9,.177,.02,.05,0,.51 - u * .42,.78 + u * 1.22,[deg - 90,0,0], true); }
  for (const s of LR) {
    t(C.wood,[[s * .46,.49,.76],[s * .46,.1,1.95]],.045);
    for (const u of [.12,.45,.78]) c(I,.035,.08, s * .46,.53 - u * .41,.76 + u * 1.19);
    b(C.wood,.1,.36,.16, s * .34,.26,.92);
  }
  f(C.road,.8,.5,.05,.08,0,.51,.55,[-90,0,0], true); b(Y,.07,.02,.3,0,.552,.55);
  for (const s of LR) { f(N,.34,.46,.1,.48, s * .88,.32, ZR,[0,0,0], true); for (const y of [.22,.42]) c(S,.04,.03, s * .94, y, ZR + .25,[90,0,0]); }
  for (const s of LR) { p.add(lathe([[.1,-.08],[.24,-.08,.06],[.24,.08,.06],[.1,.08]],14,1,1), U,[s * 1.66,.18,.82]); g(s < 0 ? O : K,.13,.085,.03, s * 1.66,.265,.82); }
  c(N,1.18,.34,0,.27, ZD,[0,0,0],22);
  c(I,.11,.28,1.43,.23, ZD); b(I,.32,.1,.18,1.28,.15, ZD);
  return p;
}
// ---------- the ring ----------
function gate() {
  const { p, a, c, g } = kit(), flat = [90,0,0];
  a(lathe([[1.06,-.13],[1.11,-.19],[1.21,-.19,.07],[1.27,-.11],[1.27,.11],[1.21,.19,.07],[1.11,.19],[1.06,.13]],32,1,1), U,0, CY, ZR, flat);
  a(ring(1.09,.95,.4,.035,32), O,0, CY, ZR, flat);
  g(S,1.12,1.06,.035,0, CY, ZR + .2, flat);
  // Two rows of tread blocks.
  for (const s of LR) around(14, (x, y, deg) => p.add(plate(rect(.11,.2,.03),.17,.018, { steps: 1, rim: 1, back: false }), U,[x * 1.285,CY + y * 1.285,ZR + s * .095],[s < 0 ? 180 : 0,0,s < 0 ? deg - 90 : 90 - deg]), s < 0 ? TAU / 28 : 0);
  around(16, (x, y) => c(B,.052,.03, x * 1.005, CY + y * 1.005, ZR + .205, flat,6));
  around(8, (x, y) => c(S,.028,.03, x * 1.085, CY + y * 1.085, ZR + .22, flat), TAU / 16);
  return p;
}
function lamps() { // Every second lamp of the ring, lit: they step round it.
  const { p, c } = kit();
  around(8, (x, y) => c(LAMP,.063,.05, x * 1.005, CY + y * 1.005, ZR + .22,[90,0,0],8));
  return p;
}

// ---------- the four lands: each a quarter, its axis at 0, open toward +z ----------
const arc = (r, n, from = -1) => [...Array(n + 1)].map((_, i) => { const a = from * (Math.PI / 4) * (1 - (2 * i) / n); return [r * Math.sin(a),-r * Math.cos(a)]; });
const slab = (outline, d = .08) => plate(outline, d,0, { steps: 1, rim: 0, back: false });
// A place on one of its two walls (s: left or right): u out from the axis, o off the wall.
const onWall = (s, u, y, o = 0) => [s * H * (u - .018 - o),y,H * (u + .018 + o)];
function quarter(sky, high, far, line, floor) {
  const K2 = kit(), { p } = K2;
  p.add(slab([[0,0],...arc(1.14,6)]), floor,[0,F - .04,0],[-90,0,0]);
  for (const s of LR) {
    const turn = [0,-s * 45,0];
    p.add(slab(rect(1.12,2.04,.02),.03), sky, onWall(s,.56,1.54), turn);
    p.add(slab([[-.56,.3],[-.2,.18],[.2,.27],[.56,.16],[.56,.95],[-.56,.95]],.02), high, onWall(s,.56,1.6,.022), turn);
    p.add(slab([[-.56,0],[.56,0],...line.map(([x,y]) => [x * s,y]).sort((a,b) => b[0] - a[0])],.02), far, onWall(s,.56, F,.03), turn);
  }
  return K2;
}
// A leaf from its stalk out along +x, hanging toward its tip.
const blade = (long, wide, droop) => bend(ball(1,8), ([x,y,z]) => { const u = (x + 1) / 2; return [u * long,y * .024 + Math.sin(u * 3) * .04 - droop * u * u,z * wide]; });
const sways = (m, from) => like(m, { sway: (x, y) => clamp((y - from) * .8) * .7 });
function beach() {
  const { p, a, c, t, b } = quarter(C.sky, C.blue, C.shallow,[[-.56,.3],[-.2,.36],[.15,.29],[.56,.34]], C.sand);
  p.add(slab([...arc(1.14,6),...arc(.86,6,1)],.03), C.water,[0,F + .008,0],[-90,0,0]).add(slab([...arc(.89,6),...arc(.8,6,1)],.03), C.shallow,[0,F + .014,0],[-90,0,0]);
  // A palm with a bent trunk.
  p.add(tube([[-.56,F,.74],[-.57,.95,.72],[-.48,1.38,.7],[-.32,1.74,.69]],.085,.05, { sides: 7, smooth: 2 }), C.bark);
  for (const [x,y] of [[-.566,.82],[-.535,1.2],[-.44,1.5]]) a(ring(.092 - (y - .7) * .03,.05,.05,.012,8), C.bark, x, y,.71,[0,0,-(y - .7) * 22]);
  around(6, (x, z, deg, i) => a(blade(.4,.11,.25 + (i % 2) * .1), sways(i % 2 ? C.leaf : C.leaf2,1.4),-.32,1.77,.69,[0,deg,14]));
  for (const [x,z] of [[-.4,.72],[-.28,.76]]) a(ball(.07,10), C.brown, x,1.68, z);
  // A red and white ball, a sand castle, and the sun.
  around(6, (x, z, deg, i) => a(lathe([...Array(7)].map((_, j) => { const u = (j / 6) * Math.PI; return [Math.max(.001,Math.sin(u) * .15),-Math.cos(u) * .15]; }),2,1 / 6,1), i % 2 ? RED : C.white,.52, F + .15,.82,[0,deg,0]));
  c(C.wet,.13,.17,.3, F + .08,.4); for (const s of LR) { c(C.wet,.055,.28,.3 + s * .13, F + .13,.42); a(lathe([[0,0],[.075,0],[0,.11]],10), O,.3 + s * .13, F + .26,.42); }
  c(C.hole,.04,.02,.3, F + .05,.53,[90,0,0]);
  a(slab(disc(.16,14),.02), Y,...onWall(1,.55,2.12,.05),[0,-45,0]);
  for (const [u,y] of [[.5,1.95],[.66,1.96],[.58,2.03]]) a(slab(disc(.12,10),.02), C.white,...onWall(-1, u, y,.05 + u / 90),[0,45,0]);
  return p;
}
const dome = (r, seg = 14) => lathe([[r,0],[r * .93,r * .45],[r * .68,r * .8],[r * .34,r * .97],[0,r]], seg,1,1);
const cone = (r, h, seg = 6) => lathe([[0,0],[r,0,.012],[0,h]], seg,1,1);
function ice() {
  const { p, a, c, g, b } = quarter(C.sky, C.blue, SNOW,[[-.56,.22],[-.36,.62],[-.18,.34],[.08,.78],[.3,.36],[.44,.5],[.56,.24]], SNOW);
  // An igloo, block on block.
  a(dome(.27), SNOW,-.46, F,.76);
  for (const [y,r] of [[.09,.266],[.18,.216]]) g(C.sky, r, r - .03,.015,-.46, F + y,.76,[0,0,0],16);
  a(ring(.13,.08,.16,.015,10,.5,.25), C.white,-.34, F,.98,[90,0,0]); c(C.hole,.085,.02,-.34, F,.95,[90,0,0]);
  // Snow hills, a frozen lake, a cave of glowing ice.
  a(lump(.26, { seg: 10, seed: 2, flat: .8 }), SNOW,0, F,.32); a(lump(.16, { seg: 10, seed: 5, flat: .7 }), SNOW,.66, F,.8);
  c(C.mint,.23,.02,.28, F + .01,.9); g(C.white,.27,.22,.04,.28, F + .012,.9,[0,0,0],20);
  for (const [x,z,h,lean] of [[.42,.52,.46,-8],[.52,.58,.3,-30],[.33,.5,.26,22],[.5,.66,.18,-48]]) a(cone(.08, h,6), C.glow, x, F, z,[0,0,lean]);
  for (const [x,z,h] of [[-.5,.8,.34],[-.28,.92,.22],[.12,.9,.3],[.4,.84,.2],[.6,.76,.28],[-.62,.72,.2]]) a(cone(.06, h), C.sky, x,2.56, z,[180,0,0]);
  for (const s of LR) for (const [u,y] of [[.3,1.7],[.7,2.1],[.9,1.6],[.5,2.3],[.85,2.4]]) b(C.white,.05,.05,.02,...onWall(s, u, y + s * .07,.06),[0,-s * 45,45]);
  return p;
}
function jungle() {
  const { p, a, c, t } = quarter(Y, O, C.leaf3,[[-.56,.45],[-.42,.66],[-.25,.5],[-.06,.74],[.12,.46],[.34,.68],[.56,.42]], C.moss);
  // A waterfall off a rock into its pool.
  a(lump(.17, { seg: 10, seed: 3, flat: .75 }), C.rock,-.33,1.52,.42);
  p.add(tube([[-.34,1.62,.48],[-.35,1.45,.62],[-.36,1,.66],[-.37,F + .02,.68]],.07,.11, { sides: 7, smooth: 2 }), C.shallow);
  c(C.shallow,.2,.03,-.37, F + .012,.74); for (const [x,z] of [[-.48,.74],[-.36,.8],[-.25,.75]]) a(ball(.06,8), C.foam, x, F + .02, z);
  for (const [x,y,z,r] of [[-.34,.66,.45,.2],[-.34,1.08,.44,.17]]) a(lump(r, { seg: 8, seed: y * 9 }), C.rock, x, y, z);
  // A volcano with a glowing top.
  a(lathe([[.24,0],[.19,.3,.1],[.12,.9,.03],[.08,.88]],16,1,1), C.rock,.32, F,.52);
  a(ball(.095,10), C.amber,.32, F + .89,.52); t(C.amber,[[.32,F + .9,.62],[.34,F + .66,.68],[.3,F + .46,.72]],.032,6,2);
  for (const [x,y,r] of [[.34,1.63,.08],[.41,1.81,.11],[.31,2.02,.13]]) a(ball(r,10), C.cream, x, y,.5);
  // Big round leaves, and vines from above.
  for (const s of LR) {
    t(C.leaf3,[[s * .6,F,.82],[s * .66,F + .35,.84],[s * .6,F + .58,.86]],.028,6,2);
    for (const [deg,y,long] of [[s < 0 ? 15 : 165,.58,.36],[s < 0 ? -80 : -100,.44,.3]]) a(blade(long, long * .45,.1), sways(s < 0 ? C.leaf2 : C.leaf, F), s * .61, F + y,.85,[0,deg,18]);
    t(C.leaf3,[[s * .42,2.56,.8],[s * .5,2.3,.86],[s * .44,2.06,.84]],.022,5,2);
    for (const [x,y] of [[.46,2.1]]) a(blade(.19,.08,.05), sways(C.leaf,1.6), s * x, y,.85,[0,s < 0 ? 0 : 180,-30]);
  }
  return p;
}
function moon() {
  const { p, a, c, g, t, b, f } = quarter(N, C.ink, C.slate,[[-.56,.3],[-.38,.46],[-.24,.3],[.04,.34],[.24,.5],[.42,.32],[.56,.38]], C.stone);
  for (const [x,z,r] of [[-.42,.82,.19],[.1,.93,.13],[-.1,.45,.1],[.64,.88,.1]]) { a(ring(r, r * .66,.06,.025,10), C.stone, x, F + .012, z); c(C.slate, r * .7,.012, x, F + .006, z,[0,0,0],10); }
  a(lump(.13, { seg: 10, seed: 7, flat: .75 }), C.slate,-.55, F + .04,.66);
  // A little lander on four legs.
  const x = .38, z = .68;
  f(K,.28,.24,.07,.26, x, F + .34, z,[0,0,0], true); c(B,.17,.08, x, F + .2, z); c(I,.07,.07, x, F + .13, z);
  g(O,.075,.048,.03, x, F + .36, z + .14,[90,0,0]); c(C.glass,.052,.02, x, F + .36, z + .136,[90,0,0]);
  for (const sx of LR) for (const sz of LR) { t(B,[[x + sx * .12,F + .25,z + sz * .11],[x + sx * .21,F + .03,z + sz * .19]],.022,5); b(B,.09,.03,.09, x + sx * .21, F + .014, z + sz * .19); }
  c(S,.02,.12, x, F + .51, z); a(lathe([[0,0],[.09,.05,.008],[.1,.06],[0,.03]],12,1,1), S, x, F + .56, z,[30,0,0]);
  // The blue Earth, and stars.
  const e = onWall(-1,.82,1.9,.16);
  a(ball(.2,16), C.blue,...e);
  for (const [dx,dy,r] of [[.02,.08,.11],[.09,-.08,.08],[-.09,-.02,.07]]) a(lump(r, { seg: 8, seed: r * 40, swell: .5, flat: .8 }), C.green, e[0] + H * (.15 + dx), e[1] + dy, e[2] + H * (.15 - dx));
  for (const [s,u,y,r] of [[1,.25,2.2,1],[1,.55,1.75,.8],[1,.8,2.3,1.3],[1,.95,1.5,.7],[1,.4,1.35,.7],[-1,.2,1.4,.8],[-1,.3,2.3,1.2],[-1,.95,2.2,1],[-1,.9,1.4,.7],[1,.65,2.0,.6]]) for (const turn of [0,45]) b(LAMP,.065 * r,.02 * r,.02,...onWall(s, u, y,.05 + turn / 9000),[0,-s * 45,turn * 2]);
  return p;
}
// ---------- the drum: the lands, its posts, its roof ----------
function drum() {
  const { p, a, b, c, g, t } = kit();
  [beach,moon,jungle,ice].forEach((land, i) => p.join(land(),[0,0,ZD],[0,i * 90,0]));
  around(4, (x, z) => { c(B,.06,2.1, x * 1.14,1.54, ZD + z * 1.14); }, TAU / 8);
  // The toothed rim below, the tent roof above.
  g(B,1.2,1.1,.07,0,.45, ZD); around(28, (x, z, deg) => b(B,.085,.065,.09, x * 1.215,.45, ZD + z * 1.215,[0,deg,0]));
  c(K,1.15,.04,0,2.58, ZD,[0,0,0],24); g(B,1.22,1.1,.12,0,2.63, ZD);
  a(lathe([[1.2,2.66],[.86,2.82,.2],[.34,2.98,.2],[0,3.02]],28,1,1), T,0,0, ZD);
  around(8, (x, z) => { t(K,[[x * 1.18,2.69,ZD + z * 1.18],[x * .86,2.835,ZD + z * .86],[x * .36,2.985,ZD + z * .36]],.028,4); c(O,.05,.07, x * 1.19,2.69, ZD + z * 1.19); });
  c(B,.13,.08,0,3.05, ZD); c(S,.04,.16,0,3.14, ZD);
  a(ball(.13,10), C.warm,0,2.5, ZD);
  // Small things throw no shade: the drum is built in time.
  for (const piece of p.pieces) if (Math.max(...(piece.shape.solid?.box || [1])) < .15) piece.quiet = true;
  return p;
}
function pinion() {
  const { p, c } = kit();
  p.add(cog(.2,8,.11,0,.004), B,[1.43,.42,ZD],[-90,0,0]); c(N,.07,.07,1.43,.5, ZD); c(S,.035,.04,1.43,.54, ZD);
  return p;
}
function vane() { // Three cups that catch the wind on top of the roof.
  const { p, a, c, t } = kit();
  c(N,.075,.09,0,3.23, ZD); a(ball(.055,10), B,0,3.3, ZD);
  around(3, (x, z, deg, i) => {
    t(S,[[0,3.23,ZD],[x * .34,3.23,ZD + z * .34]],.022,6);
    a(lathe([[0,-.11],[.08,-.08,.02],[.11,0],[.085,0],[0,-.075]],8,1,1),[Y,O,RED][i], x * .34,3.23, ZD + z * .34,[0,deg,-90]);
  });
  return p;
}
// ---------- his truck, nose toward -z, wheels on y = 0 ----------
function truck() {
  const { p, a, b, c, f, t } = kit();
  b(I,.26,.08,.5,0,.21,0);
  a(box(.44,.17,.72,.07,2), RED,0,.33,0); a(box(.34,.08,.24,.035), RED,0,.43,-.21); b(Y,.08,.012,.22,0,.472,-.21);
  a(box(.38,.2,.3,.08), RED,0,.5,.05); a(box(.34,.035,.26,.016), K,0,.605,.05);
  f(C.glass,.3,.11,.035,.02,0,.51,-.102,[0,180,0]); f(C.glass,.26,.1,.03,.02,0,.51,.202);
  for (const s of LR) {
    f(C.glass,.19,.105,.035,.02, s * .191,.515,.05,[0,s * 90,0]);
    // Flames from the nose back along his sides.
    const flame = [[.34,-.06],[.32,.05],[.12,.06],[-.05,.035],[.04,.012],[-.2,-.005],[.01,-.025],[-.11,-.06]].map(([u,v]) => [u * s,v,.012]);
    a(slab(s > 0 ? flame : flame.reverse(),.016), Y, s * .224,.33,0,[0,s * 90,0]);
    c(LAMP,.045,.03, s * .13,.35,-.366,[90,0,0]); c(C.stop,.035,.03, s * .15,.36,.366,[90,0,0]);
    c(S,.032,.2, s * .14,.47,.31); c(C.hole,.02,.012, s * .14,.572,.31);
    for (const z of [-.21,.21]) a(ring(.225,.195,.1,.012,7,.5,0), N, s * .25,.19, z,[0,0,90]);
    c(S,.03,.56,0,.19, s * .21,[0,0,90]);
  }
  b(S,.4,.06,.07,0,.27,-.375); b(S,.4,.06,.07,0,.27,.375);
  t(S,[[-.2,.4,.23],[-.19,.67,.23],[.19,.67,.23],[.2,.4,.23]],.025,7);
  b(N,.3,.04,.05,0,.635,-.05); for (const x of [-.1,0,.1]) c(LAMP,.036,.03, x,.655,-.075,[90,0,0]);
  return p;
}
function wheels(z) { // Two huge black tyres with their tread.
  const { p, a, b, c } = kit(), side = [0,0,90];
  for (const s of LR) {
    const x = s * .275;
    a(lathe([[.08,-.06],[.18,-.08,.045],[.18,.08,.045],[.08,.06]],16,1,1), U, x,.19, z, side);
    around(10, (u, v, deg) => b(U,.13,.03,.045, x,.19 + v * .18, z + u * .18,[deg,0,0]));
    c(S,.095,.13, x,.19, z, side); c(O,.04,.19, x,.19, z, side);
    b(K,.022,.15,.03, s * .345,.19, z);
  }
  return p;
}
function whip() { const { p, a, t } = kit(); t(S,[[.17,.4,.3],[.17,.82,.31]],.018,5); a(ball(.045,10), O,.17,.84,.31); return p; }

export default {
  id: "drive", name: "Drive",
  spec: () => {
    const at = [0,HOME.y,HOME.z], on = (part) => new Part().join(part, at), hub = (z) => [0,HOME.y + .19,HOME.z + z];
    return {
      pulls: {},
      nodes: {
        drum: { from: [0,0,ZD], part: drum(), axis: "y" },
        frame: { part: frame() },
        ring: { from: [0,CY,ZR], part: gate(), axis: "z" },
        lamps: { up: "ring", from: [0,CY,ZR], part: lamps(), axis: "z" },
        pinion: { from: [1.43,.42,ZD], part: pinion(), axis: "y" },
        vane: { from: [0,3.23,ZD], part: vane(), axis: "y" },
        truck: { from: at, part: on(truck()) },
        front: { up: "truck", from: hub(-.21), part: on(wheels(-.21)), axis: "x" },
        back: { up: "truck", from: hub(.21), part: on(wheels(.21)), axis: "x" },
        whip: { up: "truck", from: [.17,HOME.y + .4,HOME.z + .3], part: on(whip()) },
      },
    };
  },
  live(rig, k) {
    const { truck: car, front, back, whip: aerial, drum: stage, ring: hoop, lamps: lit, pinion: motor, vane: wind } = rig.nodes;
    const world = new Spring(0,.85,.52), rock = new Spring(0,2.2,.22), sag = new Spring(0,3.4,.28), lean = new Spring(0,2.6,.14), Q = new Quaternion();
    car.shift = new Vector3();
    let time = 0, go = -1, blow = 1.8, chase = 0, step = 0, nudge = -1, hum = 2.5, rev = 1.5, was = HOME.z;
    const pose = { y: HOME.y, z: HOME.z, pitch: HOME.pitch, yaw: HOME.yaw, size: 1, squat: 0 };
    const dust = (n, size) => { for (const s of LR) k.puff([s * .28,pose.y + .04,pose.z + .3], n, { size, color: "#d9b98a", wide: 1.3 }); };
    const turnOn = (v) => { world.to += QUARTER; k.play("clunk", { gain: v }); rock.kick(.9); };
    // Where the truck is at every moment of the show.
    const drive = (t) => {
      let { y, z, pitch, yaw } = HOME, size = 1, squat = 0;
      if (t < .38) { const u = ease.inOut(t / .38); z += .04 * u; pitch += .08 * u; yaw *= 1 - u; squat = .2 * Math.sin(Math.PI * u * .85); }
      else if (t < .98) { const u = (t - .38) / .6; z = mix(.98,-.04, u); y = mix(.49, F, u) + 2.5 * u * (1 - u); pitch = mix(.55,-.4, ease.inOut(u)); yaw = 0; }
      else if (t < 1.4) { const u = ease.inOut((t - .98) / .42); z = mix(-.04,-.62, u); y = F + .05 * u + .1 * Math.abs(Math.sin(u * TAU)) * (1 - u); size = mix(1,.16, u); pitch = -.12 * (1 - u); yaw = 0; squat = .18 * Math.max(0,1 - (t - .98) / .2); }
      else if (t < 1.95) { z = -.62; y = F + .05; size = .16; pitch = 0; yaw = 0; }
      else if (t < 2.33) { const u = ease.inOut((t - 1.95) / .38); z = mix(-.62,-.04, u); y = F + .05 * (1 - u); size = mix(.16,1, u); pitch = -.12 * u; yaw = 0; }
      else if (t < 2.85) { const u = (t - 2.33) / .52; z = mix(-.04,.99, u); y = mix(F,.49, u) + 2.3 * u * (1 - u); pitch = mix(-.35,.5, ease.inOut(u)); yaw = 0; }
      else { const u = clamp((t - 2.85) / .35); z = mix(.99, HOME.z, ease.out(u)); pitch = mix(.5, HOME.pitch, ease.out(u)); yaw = HOME.yaw * u + .18 * Math.sin(u * Math.PI * 3) * (1 - u); squat = .16 * Math.sin(Math.PI * u); }
      Object.assign(pose, { y, z, pitch, yaw, size, squat });
    };
    const SHOW = [
      [.12,() => dust(3,.14)],
      [.38, () => { k.play("whoosh", { gain: .55 }); dust(5,.2); }],
      [.98, () => { sag.kick(1); k.puff([0,F + .05,-.1],9, { size: .16, wide: 1.5 }); }],
      [1.4,() => turnOn(.7)],
      [2.33, () => k.puff([0,F + .05,-.1],5, { size: .14, wide: 1.2 })],
      [2.86, () => { k.play("skid", { gain: .4 }); sag.kick(1.6); lean.kick(5); dust(5,.19); }],
    ];
    let next = 0;
    return {
      touch(node) {
        const scenery = node === "drum" || node === "ring" || node === "lamps" || node === "vane" || node === "pinion";
        if (node === "ring" || node === "lamps") { rock.kick(3); k.play("ding", { gain: .45 }); }
        if (node === "vane") { blow = 16; k.play("spin", { gain: .45 }); }
        if (scenery) {
          // Alone it goes on only when the truck is out and the last turn nearly done.
          if (go < 0 && world.to - world.x < .5) turnOn(.55); else { nudge = 0; k.play("clack", { gain: .4 }); }
        } else if (go < 0) { go = 0; next = 0; lean.kick(-3); k.play("engine", { gain: .55 }); }
        else { sag.kick(1.4); lean.kick(4); k.play("horn", { gain: .35, rate: 1.3 }); }
      },
      step(dt, near) {
        time += dt;
        if (go >= 0) {
          go += dt;
          while (next < SHOW.length && go >= SHOW[next][0]) SHOW[next++][1]();
          drive(Math.min(go,3.2));
          if (go > 3.2) { go = -1; drive(3.2); }
        } else if (near > .45 && !k.calm && (rev -= dt) < 0) { rev = 2 + Math.random() * 2.5; sag.kick(.7); lean.kick(2.5); k.puff([.14,pose.y + .55,pose.z + .34],2, { size: .09, wide: .3, up: .6 }); }
        // The truck: engine shaking, squatting, leaning.
        const shake = k.calm || go >= 0 ? 0 : near * .005 * Math.sin(time * 37) * (.6 + .4 * Math.sin(time * 2.1));
        sag.step(dt); car.shift.set(0, pose.y - HOME.y + shake, pose.z - HOME.z);
        car.pose.setFromAxisAngle(AXIS.y, pose.yaw).multiply(Q.setFromAxisAngle(AXIS.x, pose.pitch));
        const squat = clamp(pose.squat + sag.x * .5,-.2,.25);
        car.scale.set(pose.size * (1 + squat * .35), pose.size * (1 - squat), pose.size);
        // Wheels roll with the ground, and spin wildly while he gathers himself.
        const rolled = go >= 0 && go < .45 ? -26 * dt : (pose.z - was) / (.19 * pose.size);
        was = pose.z; front.spin += rolled; back.spin += rolled;
        aerial.pose.setFromAxisAngle(AXIS.x, clamp(lean.step(dt) * .8,-.7,.7)).multiply(Q.setFromAxisAngle(AXIS.z, clamp(lean.x * .4 + shake * 6,-.35,.35)));
        // The drum hums, now and then moves a little, and the motor's cog turns it.
        if (go < 0 && near > .4 && !k.calm && (hum -= dt) < 0) { hum = 3 + Math.random() * 3; nudge = 0; }
        if (nudge >= 0 && (nudge += dt) > 1.1) nudge = -1;
        world.step(dt); if (world.x > TAU) { world.x -= TAU; world.to -= TAU; }
        stage.spin = world.x + (nudge < 0 ? 0 : .07 * Math.sin((nudge / 1.1) * TAU) * (1 - nudge / 1.1));
        motor.spin = -6 * stage.spin;
        hoop.spin = rock.step(dt) * .6;
        // The lamps step round the ring, fast in the show.
        const fast = go >= 0 && go < 2.9;
        if ((chase -= dt) < 0) { chase = fast ? .09 : near > .4 ? .5 : 1.5; step = (step + 1) % 16; }
        lit.spin = (step * TAU) / 16; lit.visible = !fast || Math.floor(go * 8) % 3 !== 2;
        blow += ((near > .3 ? 1.9 : .25) - blow) * (1 - Math.exp(-dt * 1.1)); wind.spin = (wind.spin + blow * dt) % TAU;
        rig.awake = true; rig.step(dt);
      },
    };
  },
};
