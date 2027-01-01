/* The ship in its harbour: a stone basin, a fat cargo ship that rides the water, and a crane that lays one more crate on board. The form is rocket.js. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bend, box, brick as bk, can, clockwise, disc, lathe, plate, rect, ring, tube } from "../engine/shape.js";
import { Spring, clamp } from "../engine/move.js";
import { Quaternion, Vector3 } from "../engine/three.js";

const TAU = Math.PI * 2, X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1), D = 180 / Math.PI, P = () => new Part();
const YAW = -16 / D, CZ = -.1; // How the ship lies.
const PX = 1.3, PZ = -1.1, REST = 23 / D, OVER = -47.4 / D, HX = PX, HZ = PZ + 1.55; // The crane's foot; where its arm waits, and where the hold is; under its wheel.
const flat = [-90,0,0], rod = (a, b, r = .019, sides = 6) => tube([a,b], r, r, { sides, smooth: 0, caps: false });
const at = (deg, r, y = 0) => [Math.sin(deg / D) * r, y, Math.cos(deg / D) * r], both = [-1,1];
const hull = (s, w, y) => [s * .961 - w * .276,y,CZ + s * .276 + w * .961]; // From the ship's own measures.

const foam = (x, y, z) => { const s = x * .961 + (z - CZ) * .276, w = (z - CZ) * .961 - x * .276, d = Math.hypot(Math.max(0, Math.abs(s) - 1.45), Math.max(0, Math.abs(w) - .52 + Math.max(0, s - .45) * .48)); return Math.max(clamp((Math.hypot(x, z) - 1.42) / .34) * .86, clamp(1 - d / .3) * .78); };
const stones = (p, n, deg, h, y, r0, r1, paint, odd = paint) => { const arc = (r, s) => [-1,-.33,.33,1].map((k, i) => { const a = Math.PI / 2 + (k * s * deg) / 2 / D; return [Math.cos(a) * r, Math.sin(a) * r, i % 3 ? 0 : .07]; }), g = plate([...arc(r1, 1), ...arc(r0, -1)], h, .045, { back: false, steps: 1 }); for (let i = 0; i < n; i++) p.add(g, i % 3 === 1 ? odd : paint, [0,y,0], [-90, 0, (i * 360) / n + y * 30 - 180]); };
function basin() {
  const p = P();
  p.add(lathe([[0,-.4], [2.06,-.4], [2.08,-.36,.03], [2.08,-.09], [1.78,-.09], [0,-.09]], 40), C.slate);
  p.add(lathe([1.77,1.67,1.52,1.33,1.08,.75,.38,0].map((r) => [r,0]), 48), like(C.water, { sway: foam }), [0,0,0], [0,0,0], 1, true);
  stones(p, 15, 23, .28, -.23, 1.8, 2.14, C.slate);
  stones(p, 18, 19, .24, 0, 1.75, 2.15, C.stone, like(C.stone, "#a7adbb"));
  // Old tyres on their ropes, and bollards with rope round them.
  for (const a of [-132,-34,5,108,176]) p.add(ring(.14, .07, .09, .03, 14), C.rubber, at(a, 1.72, -.01), [90,0,-a]).add(tube([at(a, 1.71, .1), at(a, 1.74, .15), at(a, 1.87, .12)], .018, .018, { sides: 6, smooth: 2 }), C.paleposts);
  for (const a of [-112,-18,55,162]) p.add(lathe([[.11,.11], [.065,.16,.02], [.065,.23], [.11,.26,.02], [.09,.31,.03], [0,.32]], 12), C.iron, at(a, 1.94)).add(ring(.11, .06, .07, .03, 10), C.paleposts, at(a, 1.94, .18));
  // A wooden jetty at the left, on its posts, with a lamp.
  for (let i = 0; i < 9; i++) p.add(box(.105, .05, .46, .014), like(C.beam, i % 2 ? "#dfa25c" : "#cd8c48"), [-1.75 + i * .117,.15,.78]);
  for (const s of both) { p.add(box(1.04, .06, .07, .02), C.darkwood, [-1.28,.1,.78 + s * .17]); for (const x of [-1.28,-.83]) p.add(can(.058, .43, .02, 12), C.post, [x,.005,.78 + s * .23]); }
  p.add(rod([-.83,.18,.55], [-.83,.64,.55], .025, 8), C.iron).add(ball(.065, 12), C.warm, [-.83,.67,.55]).add(can(.08, .035, .012, 12), C.navy, [-.83,.73,.55]);
  // The crane's pier and its portal: four legs on wheels.
  p.add(box(.76, .44, .76, .05), C.stone, [PX,-.09,PZ], [0,REST * D,0]);
  const leg = P();
  for (const x of both) for (const z of both) leg.add(rod([x * .29,.18,z * .29], [x * .21,1.0,z * .21], .05, 8), C.orange).add(box(.14, .08, .2, .025), C.navy, [x * .29,.21,z * .29]).add(can(.055, .17, .02, 10), C.iron, [x * .29,.17,z * .29], [0,0,90]);
  for (let i = 0; i < 4; i++) leg.join(P().add(rod([-.28,.32,.28], [.22,.9,.22], .022), C.orange).add(rod([.28,.32,.28], [-.22,.9,.22], .022), C.orange).add(rod([-.25,.6,.25], [.25,.6,.25], .03), C.navy), [0,0,0], [0,i * 90,0]);
  leg.add(box(.58, .08, .58, .03), C.navy, [0,1.01,0]).add(ring(.25, .12, .12, .02, 24), C.steel, [0,1.09,0]);
  return p.join(leg, [PX,0,PZ], [0,REST * D,0]);
}

// The ship, bow toward +x.
const SIDE = [[-1.53,.2,.22], [-1.28,.47,.35], [-.6,.545,.6], [.42,.535,.6], [1.08,.39,.6]];
const outline = (k) => [...SIDE.map(([x,w,r]) => [x * k,-w * k,r]), [1.54 * k,0,.1], ...SIDE.map(([x,w,r]) => [x * k,w * k,r]).reverse()];
const edge = (y, k) => [[-1.56 * k,y,0], ...SIDE.map(([x,w]) => [x * k,y,w * k]), [1.53 * k,y,0], ...SIDE.map(([x,w]) => [x * k,y,-w * k]).reverse()];
const side = (k, h, low, rake) => bend(plate(outline(k), h, .04, { rim: 2, steps: 2 }), ([x,y,z]) => { const t = clamp(z / h + .5); return [x + (t - 1) * rake * Math.max(0, x - 1) * 2, y * (low + (1 - low) * t), z]; });
const pane = (p, x, y, z, turn, w, h) => { const a = w / 2 + .012, b = h / 2 + .012; p.join(P().add(tube([[-a,-b,0], [a,-b,0], [a,b,0], [-a,b,0]], .024, .024, { sides: 6, smooth: 0, closed: true }), C.brass).add(plate(rect(w, h, .02), .02, .006, { back: false, steps: 1 }), C.glass, [0,0,-.006]).add(bk(.018, h, .012), C.brass, [0,0,.008]), [x,y,z], turn); };
function crate(p, paint, x, y, z) {
  const t = P().add(box(.29, .29, .29, .03), paint);
  for (const a of both) for (const b of both) t.add(bk(.05, .31, .05), C.paleposts, [a * .13,0,b * .13]).add(bk(.21, .042, .042), C.plank, [0,a * .135,b * .135]).add(bk(.042, .042, .21), C.plank, [a * .135,b * .135,0]);
  for (const s of both) t.add(bk(.31, .038, .016), C.plank, [0,0,s * .148], [0,0,s * 43]);
  p.join(t, [x,y,z]);
}
function ship() {
  const p = P();
  p.add(side(.975, .4, .68, .1), C.red, [0,-.04,0], flat, 1, true).add(side(1, .36, .93, .07), C.navy, [0,.32,0], flat, 1, true);
  p.add(plate(outline(.95), .04, .012, { back: false, steps: 2 }), C.plank, [0,.51,0], flat, 1, true);
  for (const [y,r,k] of [[.5,.032,1], [.7,.024,.985]]) p.add(tube(edge(y, k), r, r, { sides: 5, smooth: 3, closed: true }), C.cream);
  for (const [x,y,z] of edge(.6, .983)) p.add(rod([x,y - .1,z], [x,y + .1,z], .022), C.cream);
  for (const s of both) {
    for (const [x,w,a] of [[-.95,.5,6], [-.45,.53,0], [.05,.525,0], [.55,.5,-11]]) { const turn = [s * 90,0,a], z = s * w; p.add(ring(.085, .052, .05, .016, 12), C.brass, [x,.33,z], turn).add(can(.058, .025, .008, 10), C.glass, [x,.33,z], turn); }
    // The anchor, hung at the bow.
    p.join(P().add(ring(.06, .028, .04, .012, 10), C.steel, [0,.19,0], [90,0,0]).add(rod([0,.15,0], [0,-.09,0], .024, 8), C.iron).add(rod([-.08,.09,0], [.08,.09,0]), C.iron).add(tube([[-.11,0,0], [-.07,-.08,0], [0,-.1,0], [.07,-.08,0], [.11,0,0]], .028, .028, { sides: 8, smooth: 2 }), C.iron), [1.17,.27,s * .325], [0, s > 0 ? 38 : 142, 0]);
  }
  // Deck at the bow, with the winch for the anchor.
  p.add(plate([[.8,-.39,.05], [1.08,-.34,.3], [1.46,0,.05], [1.08,.34,.3], [.8,.39,.05]], .11, .03, { back: false, steps: 2 }), C.plank, [0,.58,0], flat, 1, true);
  // The bridge house, two floors.
  p.add(box(.92, .47, .74, .08), C.white, [-.88,.75,0]).add(box(.96, .05, .8, .02), C.teal, [-.88,.99,0]);
  p.add(box(.5, .42, .66, .08), C.white, [-.65,1.21,0]).add(box(.6, .08, .76, .035), C.red, [-.65,1.45,0]);
  for (const z of [-.19,0,.19]) pane(p, -.393, 1.23, z, [0,90,0], .11, .17);
  for (const s of both) {
    const turn = [0, s > 0 ? 0 : 180, 0];
    for (const x of [-.76,-.55]) pane(p, x, 1.23, s * .333, turn, .12, .17);
    pane(p, -.66, .76, s * .373, turn, .11, .14);
    p.add(plate([[-.085,-.17,.03], [.085,-.17,.03], [.085,.17,.08], [-.085,.17,.08]], .035, .012, { back: false }), C.teal, [-.89,.72,s * .372], turn).add(ball(.022, 8), C.brass, [-.84,.72,s * .395]);
    p.add(ring(.135, .075, .065, .03, 18), C.red, [-1.14,.76,s * .385], [90,0,0]);
    for (let i = 0; i < 4; i++) { const a = (i + .5) * (TAU / 4); p.add(bk(.045, .08, .075), C.white, [-1.14 + Math.sin(a) * .104, .76 + Math.cos(a) * .104, s * .387], [0,0,-a * D], 1, true); }
  }
  p.add(rod([-.43,.96,.3], [-.33,.95,.3], .022), C.iron); // The bell's arm.
  // The funnel.
  for (const [line,paint] of [[[[.25,.99], [.245,1.08,.02], [.21,1.12,.02], [.2,2.4]], C.red], [[[.205,1.97], [.225,1.99,.012], [.222,2.17,.012], [.2,2.19]], C.cream], [[[.2,2.36], [.235,2.38,.012], [.235,2.5,.015], [.215,2.56,.02], [.17,2.56], [.15,2.45]], C.navy]]) p.add(lathe(line, 20), paint, [-1.13,0,0]);
  p.add(can(.165, .02, .005, 16), C.hole, [-1.13,2.46,0]);
  // Mast and lamps, the radar's foot.
  p.add(rod([-.78,1.48,0], [-.78,2.15,0], .035, 10), C.cream).add(rod([-.78,1.93,-.2], [-.78,1.93,.2], .022, 8), C.cream).add(ball(.065, 12), C.lamp, [-.78,2.2,0]).add(can(.072, .03, .01, 12), C.navy, [-.78,2.265,0]);
  p.add(can(.055, .14, .015, 10), C.navy, [-.52,1.54,0]);
  // The open hold and four crates.
  p.add(plate(rect(.94, .8, .09), .13, .02, { holes: [clockwise(rect(.78, .66, .05))], back: false, steps: 2 }), C.yellow, [.17,.585,0], flat, 1, true);
  for (const [x,z,c] of [[0,-.165,C.blue], [.34,-.165,C.red], [0,.165,C.green], [.34,.165,C.violet]]) crate(p, c, x, .69, z);
  return P().join(p, [0,0,CZ]);
}
const radar = () => { const p = P().add(can(.045, .08, .012, 10), C.steel, [-.52,1.65,CZ]).add(box(.36, .085, .055, .022), C.white, [-.52,1.72,CZ]).add(bk(.3, .035, .02), C.iron, [-.52,1.72,CZ + .032]); for (const s of both) p.add(box(.05, .095, .065, .015), C.red, [-.52 + s * .19,1.72,CZ]); return p; };
const bell = () => P().add(ring(.035, .015, .03, .008, 10), C.iron, [-.33,.93,.3 + CZ], [0,0,90]).add(lathe([[.04,.75], [.085,.76,.012], [.062,.8,.02], [.05,.87,.03], [0,.91]], 14), C.brass, [-.33,0,.3 + CZ]).add(ball(.028, 8), C.iron, [-.33,.745,.3 + CZ]);
const mooring = (a) => ({ from: at(a, 1.94, .22), part: P().join(P().add(tube([[0,0,0], [.25,-.055,0], [.5,-.075,0], [.75,-.055,0], [1,0,0]], .022, .022, { sides: 6, smooth: 3 }), C.paleposts), at(a, 1.94, .22)) });
function buoy() {
  const p = P().add(lathe([[0,-.14], [.14,-.11,.03], [.2,.02,.04], [.17,.11,.03], [.07,.3,.02], [0,.31]], 20), C.red).add(ring(.185, .13, .05, .018, 20), C.cream, [0,.11,0]);
  for (let i = 0; i < 3; i++) p.add(rod(at(i * 120, .07, .27), at(i * 120, .055, .45)), C.navy);
  return p.add(can(.085, .035, .012, 12), C.navy, [0,.45,0]).add(ball(.07, 14), C.amber, [0,.52,0]).add(can(.05, .03, .01, 10), C.navy, [0,.59,0]);
}
// The crane's house and arm, built looking along +z.
function cab() {
  const t = P().add(box(.54, .46, .62, .09), C.orange, [0,1.37,-.06]).add(box(.6, .07, .68, .03), C.cream, [0,1.63,-.06]).add(box(.46, .34, .2, .05), C.navy, [0,1.31,-.44]);
  for (const s of both) {
    pane(t, s * .273, 1.42, .06, [0,s * 90,0], .2, .18); pane(t, s * .14, 1.34, .253, [0,0,0], .13, .17);
    // The arm: two ladders of steel that meet at the wheel.
    const up = (k) => [s * (.13 - .06 * k), 1.78 + 1.14 * k, .12 + 1.33 * k], down = (k) => [s * (.17 - .1 * k), 1.5 + 1.22 * k, .26 + 1.17 * k];
    t.add(rod(up(0), up(1), .032, 8), C.yellow).add(rod(down(0), down(1), .032, 8), C.yellow).add(rod(down(0), up(0), .028), C.yellow);
    for (let i = 0; i < 6; i++) t.add(rod(down(i / 6), up((i + .5) / 6)), C.yellow).add(rod(up((i + .5) / 6), down((i + 1) / 6)), C.yellow);
    t.add(plate(disc(.13, 10), .03, .01, { steps: 1 }), C.navy, [s * .068,2.8,1.44], [0,90,0]).add(rod([s * .2,1.62,-.3], [0,2.14,-.2], .026), C.navy);
  }
  for (const k of [.25,.6,.95]) t.add(rod([-.13 + .06 * k,1.78 + 1.14 * k,.12 + 1.33 * k], [.13 - .06 * k,1.78 + 1.14 * k,.12 + 1.33 * k], .022), C.yellow);
  t.add(rod([-.19,1.52,.25], [.19,1.52,.25], .045, 8), C.iron).add(ring(.11, .04, .085, .022, 18), C.steel, [0,2.8,1.44], [0,0,90]).add(can(.035, .18, .01, 10), C.brass, [0,2.8,1.44], [0,0,90]);
  // Its rope, from the drum over the top.
  t.add(rod([0,2.14,-.2], [0,2.93,1.43]), C.iron).add(can(.04, .12, .01, 10), C.brass, [0,2.14,-.2], [0,0,90]).add(can(.1, .24, .02, 14), C.iron, [0,1.74,-.24], [0,0,90]).add(rod([0,1.82,-.24], [0,2.14,-.2]), C.iron).add(ball(.05, 10), C.amber, [.16,1.69,.16]);
  return P().join(t, [PX,0,PZ]);
}
function hook() {
  const p = P().add(box(.11, .12, .09, .035), C.navy, [HX,.62,HZ]).add(ring(.04, .015, .11, .01, 10), C.brass, [HX,.62,HZ], [90,0,0]).add(tube([[HX,.57,HZ], [HX - .015,.5,HZ], [HX + .03,.46,HZ], [HX + .07,.51,HZ]], .02, .018, { sides: 8 }), C.steel);
  for (const a of both) for (const b of both) p.add(rod([HX,.49,HZ], [HX + a * .125,.425,HZ + b * .125]), C.iron);
  crate(p, C.yellow, HX, .277, HZ);
  return p;
}

export default {
  id: "ship", name: "Ship",
  spec: () => ({
    nodes: {
      basin: { part: basin() },
      ship: { from: [0,0,CZ], part: ship() },
      radar: { up: "ship", from: [-.52,1.65,CZ], part: radar(), axis: "y" },
      bell: { up: "ship", from: [-.33,.93,.3 + CZ], part: bell() },
      stern: mooring(-112),
      bow: mooring(55),
      buoy: { from: [.72,0,1.12], part: P().join(buoy(), [.72,0,1.12]) },
      cab: { from: [PX,1.1,PZ], part: cab() },
      cable: { up: "cab", from: [HX,2.8,HZ], part: P().add(can(.019, 1, .005, 6), C.iron, [HX,2.3,HZ]) },
      hook: { up: "cab", from: [HX,.62,HZ], part: hook() },
    },
  }),
  live(rig, k) {
    const { nodes: n } = rig, { ship: boat, cab: house, buoy: red, cable: line, hook: load } = n;
    const all = [[0,.85,.72], [.62,1.25,.66], [0,1.5,.22], [0,1.1,.14], [0,1.5,.1], [0,.62,.12]].map((a) => new Spring(...a)), [swing,high,dip,bob,ding,sway] = all;
    const yaw = new Quaternion().setFromAxisAngle(Y, YAW), q = new Quaternion(), v = new Vector3(), ties = [[n.stern, new Vector3(-1.38, .66, -.32)], [n.bow, new Vector3(1.22, .68, .24)]];
    boat.shift = new Vector3(); red.shift = new Vector3(); for (const [o] of ties) o.from = o.rest.clone();
    let time = 0, go = -1, fast = 1, smoke = 1, horned = -9, idle = 3;
    const play = (name, gain, rate) => k.play(name, { gain, rate });
    const puff = (at, size, wide, up, color) => k.puff(at, 1, { size, wide, up, color });
    const rings = () => { for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; puff(hull(Math.sin(a) * 1.55, Math.cos(a) * .66, .04), .12, .8, .1, "#ffffff"); } };
    const horn = () => { if (time - horned < .5) return; horned = time; play("horn", .5); const [x,y,z] = hull(-1.13, 0, 2.66); for (let i = 0; i < 9; i++) puff([x + Math.sin((i / 9) * TAU) * .17, y, z + Math.cos((i / 9) * TAU) * .17], .13, .15, .7); };
    const pose = (near) => {
      const soft = (k.calm ? .25 : 1) * (.35 + .65 * near), gust = soft * (.75 + .45 * Math.sin(time * .23) * Math.sin(time * .37 + 2));
      boat.shift.y = (.026 * Math.sin(time * 1.7) + .012 * Math.sin(time * 2.63 + 1)) * gust + dip.x;
      boat.pose.copy(yaw).multiply(q.setFromAxisAngle(X, .028 * Math.sin(time * 1.23) * gust + dip.x * .45)).multiply(q.setFromAxisAngle(Z, .013 * Math.sin(time * .91 + 2) * gust + dip.x * .16));
      red.shift.y = .03 * Math.sin(time * 1.7 - 1.4) * soft + bob.x * .5;
      red.pose.setFromAxisAngle(Z, .1 * Math.sin(time * 1.31 - 2) * soft + bob.x).multiply(q.setFromAxisAngle(X, .07 * Math.sin(time * .97) * soft));
      n.bell.pose.setFromAxisAngle(X, ding.x + boat.shift.y * .8);
      const turned = (OVER - REST) * swing.x;
      house.pose.setFromAxisAngle(Y, REST + turned + .012 * Math.sin(time * .6) * soft);
      rig.awake = true; rig.step(0);
      // The hook hangs from the wheel, and swings behind it.
      const lean = sway.x + .018 * Math.sin(time * 1.45) * soft, long = 2.8 - high.x;
      line.scale.y = long - .04; line.rotation.z = lean; load.position.x = line.position.x + Math.sin(lean) * long; load.position.y = line.position.y - Math.cos(lean) * long; load.rotation.set(0, YAW - REST - turned, lean * .6, "ZYX");
      for (const [o,end] of ties) { v.copy(end).applyQuaternion(boat.quaternion).add(boat.position).sub(o.from); const l = v.length(); o.scale.x = l; o.rotation.set(0, Math.atan2(-v.z, v.x), Math.asin(v.y / l), "YZX"); }
    };
    pose(1);
    return {
      touch(node) {
        dip.kick(-.22); bob.kick(1.1);
        if (node === "buoy") play("bell", .35, 1.5);
        if (node === "bell") { ding.kick(7); play("bell", .5, 1.15); }
        if (node === "radar") { fast = 9; play("whirr", .35, 1.3); }
        if (/cab|hook/.test(node)) { sway.kick(.9); swing.kick(-.35); play("crane", .4); } else sway.kick(.3);
        horn();
        if (go < 0) { go = 0; high.to = 1.92; swing.kick(-.5); play("ratchet", .3); rings(); }
      },
      step(dt, near) {
        time += dt;
        if (go >= 0) {
          const was = go; go += dt;
          const at = (s) => go >= s && was < s;
          if (at(.3)) { swing.to = 1; play("crane", .4); }
          if (at(1.12)) high.to = 1.34;
          if (at(1.55)) { dip.kick(-.75); ding.kick(3); play("crate", .55); rings(); }
          if (at(1.95)) high.to = 1.92;
          if (at(2.15)) { swing.to = 0; dip.kick(.3); }
          if (at(2.7)) high.to = .62;
          if (at(3.02)) play("wood-down", .3);
          if (go > 3.15) go = -1;
        }
        // Left alone, the crane tries the weight of its crate now and then.
        if (go < 0 && near > .5 && !k.calm && (idle -= dt) < 0) { idle = 4 + Math.random() * 4; high.kick(.7); sway.kick(.2); dip.kick(-.05); }
        for (const s of all) s.step(dt);
        fast += (1 - fast) * (1 - Math.exp(-dt * 1.4));
        rig.spin("radar", dt * 1.7 * fast * (.3 + .7 * near));
        if (near > .4 && !k.calm && (smoke -= dt) < 0) { smoke = 1.1 + Math.random() * 1.5; puff(hull(-1.13, 0, 2.66), .1 + Math.random() * .06, .15, .6); }
        pose(near); if (go > 1.45 && go < 2) load.position.y += boat.shift.y * clamp((go - 1.45) * 6); // On board, the crate rides with the ship.
      },
    };
  },
};
