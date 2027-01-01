/* A little round planet with an open workshop on top: a roof on two posts, a lift with a toy car, a tool board, and a wrench on a bolt. */
import { C, like } from "../engine/colors.js";
import { Part, ball, bolt, box, can, lathe, plate, rect, ring, tube } from "../engine/shape.js";
import { Spring } from "../engine/move.js";

const { cream, red, teal, iron, steel, brass, yellow, orange, navy, rubber, glass } = C;
const PI = Math.PI, O = [0, 0, 0], FRONT = [90, 0, 0], X = [0, 0, -90], DECK = -0.04;
// Where the car stands on its lift, and the bolt the wrench turns.
const CAR = [-0.1, DECK + 0.13, 0.14], NUT = [0.56, 0.2, 0.36];

function planet() {
  const p = new Part();
  // Underneath: a rocky bottom, then brown earth, with a band of sand in it.
  p.add(lathe([[0, -0.98], [0.42, -0.9, 0.2], [0.68, -0.64]], 26), C.rock, O, O, 1, true).add(lathe([[0.68, -0.64], [0.742, -0.49]], 26), C.sand, O, O, 1, true).add(lathe([[0.742, -0.49], [0.76, -0.36, 0.2], [0.73, -0.11, 0.1]], 26), C.earth, O, O, 1, true);
  p.add(lathe([[0.72, -0.14], [0.775, -0.11, 0.03], [0.74, -0.045, 0.03], [0.66, -0.04]], 28), C.grass, O, O, 1, true);
  p.add(lathe([[0.67, -0.07], [0.665, DECK, 0.012], [0, DECK]], 28), C.stone, O, O, 1, true).add(ring(0.6, 0.55, 0.018, 0.006, 20), yellow, [0, DECK, 0], O, 1, true);
  // Two posts carry the roof: red tiles on a beam, a lamp under the middle.
  for (const s of [-1, 1]) {
    const x = s * 0.5;
    p.add(can(0.085, 0.07, 0.022, 12), iron, [x, DECK + 0.03, -0.27]).add(box(0.085, 0.74, 0.085, 0.024), C.post, [x, DECK + 0.37, -0.27]);
    p.add(tube([[x, 0.5, -0.27], [x * 0.66, 0.68, -0.27]], 0.026, 0.026, { sides: 6, smooth: 0, caps: false }), C.darkwood);
    p.add(box(0.63, 0.055, 0.56, 0.022), red, [s * 0.28, 0.77, -0.22], [0, 0, -s * 17]);
    for (let i = 0; i < 3; i++) p.add(tube([[s * (0.1 + i * 0.2), 0.862 - i * 0.0611, -0.5], [s * (0.1 + i * 0.2), 0.862 - i * 0.0611, 0.06]], 0.022, 0.022, { sides: 5, smooth: 0, caps: false }), C.dark);
  }
  p.add(box(1.08, 0.07, 0.07, 0.022), C.wood, [0, 0.69, -0.27]).add(can(0.035, 0.6, 0.012, 10), yellow, [0, 0.862, -0.22], FRONT);
  p.add(tube([[0, 0.67, -0.24], [0, 0.63, -0.17], [0, 0.6, -0.14]], 0.018, 0.018, { sides: 6, smooth: 3, caps: false }), iron).add(lathe([[0.1, 0.55], [0.085, 0.585, 0.02], [0.03, 0.615, 0.015], [0, 0.62]], 14), teal, [0, 0, -0.14]).add(ball(0.045, 10), C.lamp, [0, 0.55, -0.14]);
  // The tool board between the posts: a hammer, a spanner, a saw, a screwdriver.
  p.add(box(0.86, 0.36, 0.045, 0.018), C.plank, [0, 0.4, -0.3]).add(plate(rect(0.9, 0.4, 0.05), 0.024, 0.008, { back: false, steps: 1 }), teal, [0, 0.4, -0.325]);
  const Z = -0.262;
  p.add(box(0.04, 0.2, 0.034, 0.012, 0), C.darkwood, [-0.31, 0.37, Z]).add(box(0.13, 0.065, 0.055, 0.018), iron, [-0.31, 0.49, Z]);
  p.add(box(0.036, 0.18, 0.026, 0.01, 0), steel, [-0.13, 0.39, Z]).add(ring(0.05, 0.022, 0.028, 0.008, 10, 0.72, 0.64), steel, [-0.13, 0.5, Z], FRONT).add(ring(0.036, 0.016, 0.028, 0.008, 8), steel, [-0.13, 0.28, Z], FRONT);
  p.add(plate([[0.03, 0.29, 0.012], [0.16, 0.29, 0.012], [0.11, 0.53, 0.02], [0.07, 0.53, 0.02]], 0.022, 0.006, { steps: 1 }), steel, [0, 0, Z - 0.006]).add(ring(0.058, 0.026, 0.038, 0.012, 10), red, [0.09, 0.53, Z], FRONT);
  p.add(can(0.036, 0.11, 0.014, 10), yellow, [0.29, 0.47, Z]).add(can(0.017, 0.15, 0.004, 8), steel, [0.29, 0.34, Z]);
  for (const x of [-0.31, -0.13, 0.09, 0.29]) p.add(bolt(0.018, 0.02), brass, [x, 0.56, -0.272], O, 1, true);
  // The lift's foot, a pile of tyres, a tool box, and the stand with the bolt.
  p.add(can(0.14, 0.06, 0.02, 18), iron, [CAR[0], DECK + 0.02, CAR[2]]).add(can(0.075, 0.12, 0.016, 16), navy, [CAR[0], DECK + 0.06, CAR[2]]);
  for (let i = 0; i < 2; i++) p.add(ring(0.12 - i * 0.006, 0.055, 0.085, 0.028, 14), rubber, [-0.57, DECK + 0.043 + i * 0.088, 0.14]);
  p.add(can(0.05, 0.02, 0.006, 10), cream, [-0.57, DECK + 0.18, 0.14]);
  p.add(box(0.24, 0.12, 0.13, 0.026), red, [0.45, DECK + 0.06, -0.09], [0, -24, 0]).add(tube([[0.38, DECK + 0.115, -0.12], [0.4, DECK + 0.18, -0.11], [0.5, DECK + 0.18, -0.07], [0.52, DECK + 0.115, -0.06]], 0.018, 0.018, { sides: 6, smooth: 0, caps: false }), steel);
  p.add(can(0.09, 0.05, 0.016, 16), iron, [NUT[0], DECK + 0.02, NUT[2] - 0.09]).add(can(0.04, NUT[1] - DECK, 0.01, 12), teal, [NUT[0], (NUT[1] + DECK) / 2, NUT[2] - 0.09]).add(box(0.1, 0.1, 0.06, 0.022), teal, [NUT[0], NUT[1], NUT[2] - 0.07]);
  return p;
}
// The lift's table on its steel ram, and the toy car on it (side on, nose to +x).
function lift() {
  const p = new Part(), [x, y, z] = CAR;
  p.add(can(0.05, 0.3, 0.012, 12), steel, [x, y - 0.17, z]).add(box(0.58, 0.04, 0.3, 0.016), orange, [x, y - 0.018, z]);
  for (const s of [-1, 1]) p.add(box(0.05, 0.05, 0.31, 0.018), yellow, [x + s * 0.285, y - 0.008, z]);
  const up = y + 0.012;
  p.add(box(0.14, 0.04, 0.17, 0.012), iron, [x, up + 0.04, z]);
  p.add(plate([[-0.25, 0.06, 0.04], [0.25, 0.06, 0.04], [0.262, 0.148, 0.05], [0.13, 0.165, 0.04], [0.06, 0.265, 0.05], [-0.14, 0.265, 0.06], [-0.19, 0.17, 0.04], [-0.262, 0.15, 0.04]], 0.2, 0.03, { steps: 1 }), teal, [x, up, z]);
  for (const s of [-1, 1]) {
    for (const w of [[[-0.165, 0.175, 0.012], [-0.062, 0.175, 0.008], [-0.062, 0.243, 0.008], [-0.128, 0.243, 0.028]], [[-0.035, 0.175, 0.008], [0.105, 0.175, 0.012], [0.052, 0.243, 0.028], [-0.035, 0.243, 0.008]]]) p.add(plate(w, 0.012, 0.003, { steps: 1 }), glass, [x, up, z + s * 0.102]);
    p.add(box(0.05, 0.012, 0.016, 0.004, 0), steel, [x - 0.005, up + 0.15, z + s * 0.104]).add(box(0.46, 0.022, 0.014, 0.006, 0), cream, [x, up + 0.105, z + s * 0.103]);
    for (const w of [-0.15, 0.15]) p.add(ring(0.092, 0.07, 0.022, 0.008, 6, 0.5, 0.25), cream, [x + w, up + 0.065, z + s * 0.108], FRONT);
  }
  p.add(ball(0.03, 8), C.lamp, [x + 0.252, up + 0.118, z + 0.05]).add(ball(0.03, 8), C.lamp, [x + 0.252, up + 0.118, z - 0.05]).add(ball(0.026, 8), C.stop, [x - 0.253, up + 0.12, z]);
  p.add(box(0.03, 0.035, 0.22, 0.012), steel, [x + 0.262, up + 0.075, z]).add(box(0.03, 0.035, 0.22, 0.012), steel, [x - 0.262, up + 0.075, z]);
  return p;
}
// One pair of the car's wheels, round its own middle.
function axle() {
  const p = new Part().add(can(0.014, 0.26, 0.004, 8), steel, O, FRONT), tyre = lathe([[0.035, -0.028], [0.06, -0.036, 0.01], [0.073, -0.028, 0.018], [0.073, 0.028, 0.018], [0.06, 0.036, 0.01], [0.035, 0.028]], 12, 1, 1);
  for (const s of [-1, 1]) {
    p.add(tyre, rubber, [0, 0, s * 0.128], FRONT).add(can(0.042, 0.078, 0.01, 10), cream, [0, 0, s * 0.128], FRONT).add(box(0.066, 0.02, 0.016, 0.006, 0), red, [0, 0, s * 0.17]);
  }
  return p;
}
// A big open spanner on the head of the bolt, written with its handle toward +x.
function spanner() {
  const [x, y, z] = NUT, p = new Part(), at = (r, a, round = 0.012) => [Math.cos(a) * r, Math.sin(a) * r, round];
  const jaw = [...Array(10)].map((_, i) => at(0.135, PI + 0.75 + (i / 9) * (PI * 2 - 1.5), i % 9 ? 0 : 0.022)), inner = [...Array(7)].map((_, i) => at(0.074, PI - 0.55 - (i / 6) * (PI * 2 - 1.1), i % 6 ? 0 : 0.022));
  const shape = [...jaw, ...inner];
  p.add(plate(shape, 0.05, 0.012, { steps: 1 }), steel, [x, y, z + 0.035]);
  p.add(plate([[0.11, -0.038, 0.014], [0.34, -0.034, 0.02], [0.34, 0.034, 0.02], [0.11, 0.038, 0.014]], 0.042, 0.012, { steps: 1 }), steel, [x, y, z + 0.035]).add(ring(0.062, 0.026, 0.046, 0.014, 14), steel, [x + 0.38, y, z + 0.035], FRONT);
  p.add(box(0.14, 0.072, 0.064, 0.024), red, [x + 0.23, y, z + 0.035]);
  p.add(can(0.066, 0.07, 0.008, 6), brass, [x, y, z + 0.03], FRONT).add(can(0.035, 0.05, 0.008, 12), iron, [x, y, z + 0.075], FRONT).add(can(0.026, 0.09, 0.004, 10), iron, [x, y, z - 0.035], FRONT);
  return p;
}

export default {
  id: "moon-garage", name: "Garage",
  spec: () => {
    const wheels = axle(), [x, y, z] = CAR, pair = (s) => ({ up: "lift", from: [x + s * 0.15, y + 0.075, z], own: wheels, axis: "z" });
    return {
      pulls: { high: { stiff: 1.15, calm: 0.45 } },
      nodes: {
        planet: { part: planet() },
        lift: { from: CAR, part: lift(), moves: [{ by: "high", go: [0, 0.2, 0] }] },
        front: pair(1), back: pair(-1),
        spanner: { from: NUT, part: spanner() },
      },
    };
  },
  live(rig, k) {
    const { lift: table, spanner: key } = rig.nodes, shake = new Spring(0, 3, 0.2), turn = new Spring(1.9, 2.2, 0.4);
    let time = 0, go = -1, rate = 0, fidget = 2.5;
    table.shift = table.rest.clone().set(0, 0, 0);
    const pose = () => key.pose.set(0, 0, Math.sin(turn.x / 2), Math.cos(turn.x / 2));
    pose(); rig.shape();
    const twist = (to, gain) => { turn.to = to; if (gain) k.play("ratchet", { gain, rate: to > 1.5 ? 1.2 : 1 }); };
    return {
      touch(node) {
        shake.kick(node === "planet" ? 0.7 : 1.3);
        if (node === "spanner") { turn.kick(-9); k.play("clink", { gain: 0.5 }); }
        if (node === "front" || node === "back") rate += 12;
        if (go >= 0) { rate += 8; return k.play("click", { gain: 0.5 }); }
        go = 0; rig.kick("high", -1.2); k.play("lift", { gain: 0.6 });
      },
      step(dt, near) {
        time += dt;
        if (go >= 0) {
          const was = go; go += dt;
          const past = (t) => was < t && go >= t;
          if (past(0.15)) rig.to("high", 1);
          if (past(0.45)) k.play("whirr", { gain: 0.45 });
          // The spanner takes three good turns at its bolt.
          if (past(0.5)) twist(0.55, 0.6);
          if (past(0.85)) twist(2.3);
          if (past(1.1)) twist(0.55, 0.6);
          if (past(1.4)) twist(2.3);
          if (past(1.65)) { twist(0.7, 0.5); k.spark([NUT[0], NUT[1], NUT[2] + 0.12], 9, { color: "#ffd75a", size: 0.08 }); }
          if (past(1.95)) { rig.to("high", 0); twist(1.9); }
          if (past(2.3)) { rig.kick("high", -1.5); shake.kick(2.2); k.play("clunk", { gain: 0.6 }); for (const s of [-1, 1]) k.puff([CAR[0] + s * 0.3, DECK + 0.05, CAR[2] + 0.1], 4, { size: 0.11, wide: 0.6 }); }
          if (go > 2.8) go = -1;
        } else if (near > 0.5 && (fidget -= dt) < 0) { fidget = 2 + Math.random() * 2.5; turn.to = turn.to > 1.5 ? 1.05 : 1.9; rate += 3; }
        // Its wheels run while it is up in the air.
        const up = go >= 0.3 && go < 2;
        rate += ((up ? 17 : 0.8 * near) - rate) * (1 - Math.exp(-dt * (up ? 5 : 1.8)));
        rig.spin("front", -dt * rate); rig.spin("back", -dt * rate);
        const s = shake.step(dt); turn.step(dt); pose();
        table.shift.y = s * 0.05 + Math.sin(time * 1.8) * 0.006 * near + (up ? Math.sin(time * 41) * 0.004 : 0);
        table.pose.set(0, 0, s * 0.045, 1).normalize();
        rig.awake = true; rig.step(dt);
      },
    };
  },
};
