/* A rolling lab in the air: a half pipe of planks hung from a balloon, with a ball that rolls, a cube that slides and a can. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, plate, ring, tube } from "../engine/shape.js";
import { Spring, clamp } from "../engine/move.js";

const { brass, teal, red, cream, iron, yellow, navy } = C;
const O = [0, 0, 0], FRONT = [90, 0, 0], RAD = Math.PI / 180, ALONG = 0.95, MID = 0.33, NECK = 0.5, LIP = 70 * RAD, DEPTH = 0.34;
const rim = (a, r, z = 0) => [Math.sin(a) * r, MID - Math.cos(a) * r, z];

function pipe() {
  const p = new Part(), pale = like(C.beam, "#e2aa66");
  for (let i = 0; i < 12; i++) { const a = -LIP + ((i + 0.5) / 12) * 2 * LIP; p.add(box(0.19, 0.072, 0.63, 0.022, 1), i % 2 ? C.beam : pale, rim(a, ALONG + 0.036), [0, 0, a / RAD]); }
  // Two round cheeks in teal hold the planks; their upper edges are brass rails.
  const arc = (r, from, to) => [...Array(11)].map((_, i) => { const a = from + ((to - from) * i) / 10; return [Math.sin(a) * r, MID - Math.cos(a) * r, i % 10 ? 0 : 0.04]; });
  const cap = (a, r) => [Math.sin(a) * r, MID - Math.cos(a) * r, 0.06];
  const cheek = plate([...arc(1.1, -LIP, LIP), cap(LIP + 0.085, 1.07), cap(LIP + 0.085, 0.975), ...arc(0.925, LIP, -LIP), cap(-LIP - 0.085, 0.975), cap(-LIP - 0.085, 1.07)], 0.06, 0.022, { steps: 2 });
  for (const s of [-1, 1]) {
    p.add(cheek, teal, [0, 0, s * DEPTH]).add(tube(arc(0.925, -LIP - 0.02, LIP + 0.02).map(([x, y]) => [x, y, s * DEPTH]), 0.027, 0.026, { sides: 6, smooth: 0 }), brass);
    p.add(tube(arc(1.055, -LIP, LIP).map(([x, y]) => [x, y, s * (DEPTH + 0.03)]), 0.012, 0.012, { sides: 5, smooth: 0, caps: false }), cream, O, O, 1, true);
    for (let i = -2; i <= 2; i++) p.add(ball(0.028, 6), brass, rim(i * 25 * RAD, 1.012, s * (DEPTH + 0.034)), O, 1, true);
    // A rod across each end, and the rope from it up to the balloon.
    const [x, y] = rim(s * (LIP + 0.05), 0.975);
    p.add(can(0.036, 0.74, 0.012, 10), brass, [x, y, 0], FRONT).add(ball(0.052, 8), brass, [x, y, 0.385]).add(ball(0.052, 8), brass, [x, y, -0.385]);
    p.add(ring(0.062, 0.03, 0.07, 0.014, 10), iron, [x, y, 0], FRONT).add(tube([[x, y + 0.04, 0], [s * 0.05, NECK, 0]], 0.022, 0.022, { sides: 7, smooth: 0 }), like(C.linen, "#d9ab6c"));
  }
  return p;
}
// Red and cream, gore by gore, with a brass cap and collar and a little flag.
function balloon() {
  const p = new Part(), gore = lathe([[0.07, 0.56], [0.2, 0.62], [0.37, 0.77], [0.46, 0.98], [0.43, 1.18], [0.3, 1.33], [0.14, 1.415], [0, 1.43]], 4, 0.125, 1);
  for (let i = 0; i < 8; i++) p.add(gore, i % 2 ? cream : red, O, [0, i * 45 - 22.5, 0], 1, true);
  p.add(can(0.095, 0.07, 0.02, 18), brass, [0, 0.555, 0]).add(ring(0.066, 0.025, 0.05, 0.012, 14), iron, [0, 0.5, 0]).add(ring(0.47, 0.43, 0.045, 0.012, 32), brass, [0, 0.99, 0]);
  p.add(lathe([[0, 1.4], [0.13, 1.405, 0.01], [0.09, 1.45, 0.02], [0, 1.46]], 20), brass).add(can(0.018, 0.09, 0.004, 8), iron, [0, 1.48, 0]).add(plate([[0, -0.045], [0.14, 0, 0.02], [0, 0.045]], 0.036, 0.008, { steps: 1 }), yellow, [0.012, 1.49, 0]);
  return p;
}

// What rolls: m heavy, w half as wide along the pipe, r its round, drag how soon it stops.
const THINGS = { cube: { at: -0.38, w: 0.14, r: 0.135, m: 1.3, drag: 1.2 }, ball: { at: 0, w: 0.19, r: 0.19, m: 2, drag: 0.12 }, can: { at: 0.34, w: 0.125, r: 0.125, m: 0.8, drag: 0.75 } };
const home = (name) => rim(THINGS[name].at / 0.8, ALONG - THINGS[name].r);
function thing(name) {
  const p = new Part(), [x, y] = home(name), r = THINGS[name].r;
  if (name === "ball") p.add(ball(r, 22), yellow, [x, y, 0]).add(ring(r + 0.006, r - 0.02, 0.07, 0.006, 24), red, [x, y, 0], [0, 0, 28]).add(ball(0.06, 10), navy, [x - 0.055, y + 0.078, r - 0.042], O, [1, 1, 0.6]).add(ball(0.036, 8), cream, [x + 0.07, y - 0.075, r - 0.028], O, [1, 1, 0.5]);
  else if (name === "cube") p.add(box(0.27, 0.27, 0.27, 0.075, 2), red, [x, y, 0]).add(ring(0.075, 0.042, 0.02, 0.008, 18), cream, [x, y, 0.135], FRONT).add(ring(0.075, 0.042, 0.02, 0.008, 18), cream, [x, y + 0.135, 0]).add(ball(0.026, 8), cream, [x, y, 0.136]);
  else {
    p.add(can(r, 0.3, 0.022, 20), C.blue, [x, y, 0], FRONT).add(ring(r + 0.008, r - 0.02, 0.11, 0.006, 20), cream, [x, y, 0], FRONT);
    for (const s of [-1, 1]) p.add(ring(r + 0.008, r - 0.03, 0.036, 0.01, 16), C.steel, [x, y, s * 0.14], FRONT);
    p.add(ball(0.032, 10), yellow, [x + 0.055, y + 0.035, 0.148], O, [1, 1, 0.5]).add(ring(0.04, 0.02, 0.02, 0.006, 12), C.steel, [x - 0.03, y - 0.02, 0.15], FRONT);
  }
  return p;
}

export default {
  id: "moon-rolling", name: "Rolling lab",
  spec: () => ({
    nodes: {
      balloon: { part: balloon() },
      pipe: { up: "balloon", from: [0, NECK, 0], part: pipe() },
      ...Object.fromEntries(Object.keys(THINGS).map((n) => [n, { up: "pipe", from: home(n), part: thing(n) }])),
    },
  }),
  live(rig, k) {
    const { balloon: top, pipe: deck } = rig.nodes, list = Object.entries(THINGS).map(([name, o]) => ({ ...o, name, o: rig.nodes[name], u: o.at, v: 0, hop: 0, up: 0 }));
    const [cube, round, tin] = list, tip = new Spring(0, 0.75, 0.3), bob = new Spring(0, 1.1, 0.25);
    let time = 0, go = -1, side = 1, clacked = 0;
    top.shift = top.rest.clone().set(0, 0, 0);
    for (const b of list) b.o.shift = b.o.rest.clone().set(0, 0, 0);
    const clack = (speed) => { if (speed > 0.9 && clacked <= 0) { clacked = 0.18; k.play("knock", { gain: clamp(speed * 0.2, 0.2, 0.6), rate: 1.1 }); } };
    // One small step of time: down the slope, rubbing, and against one another.
    const move = (h, lean) => {
      const brake = go >= 1.5 ? 1.8 : go < 0 ? 0.6 : 0; // It settles when the show is over.
      for (const b of list) {
        const a = b.u / 0.8 + lean;
        if (b === cube) { const pull = -9 * Math.sin(a), rub = 3.4 * Math.cos(a); if (Math.abs(b.v) < 0.02 && Math.abs(pull) < rub) b.v = 0; else { const was = b.v; b.v += (pull - rub * Math.sign(b.v || pull)) * h; if (was * b.v < 0 && Math.abs(pull) < rub) b.v = 0; } }
        else b.v += -(b === round ? 6.4 : 6) * Math.sin(a) * h;
        b.v -= b.v * (b.drag + brake) * h; b.u += b.v * h;
      }
      for (let pass = 0; pass < 3; pass++) {
        for (let i = 0; i < 2; i++) {
          const a = list[i], b = list[i + 1], over = a.u + a.w + b.w - b.u;
          if (over <= 0) continue;
          const sum = a.m + b.m, closing = a.v - b.v;
          a.u -= (over * b.m) / sum; b.u += (over * a.m) / sum;
          if (closing > 0) { const bounce = closing > 0.35 ? 0.55 : 0, j = ((1 + bounce) * closing * a.m * b.m) / sum; a.v -= j / a.m; b.v += j / b.m; clack(closing); }
        }
        for (const b of list) { const end = 0.99 - b.w; if (Math.abs(b.u) > end) { b.u = Math.sign(b.u) * end; if (b.v * b.u > 0) { clack(Math.abs(b.v)); b.v *= -0.4; } } }
      }
    };
    return {
      touch(node) {
        side = node === "cube" ? 1 : node === "can" ? -1 : -side;
        tip.kick(side * 1.1); bob.kick(node === "balloon" ? 1.8 : 0.8);
        // Down the pipe it is tipped to.
        round.v += -side * 1.9; tin.v += -side * 1.2; cube.v += -side * 0.9;
        const hit = list.find((b) => b.name === node);
        if (hit) { hit.up = Math.max(hit.up, hit === round ? 1.5 : 1.2); hit.v -= side * 0.6; }
        k.play("roll", { gain: 0.6 });
        if (node === "balloon") k.play("boing", { gain: 0.4 });
        if (go < 0 || go > 1.2) go = 0;
      },
      step(dt, near) {
        time += dt; clacked -= dt;
        if (go >= 0) {
          const was = go; go += dt;
          if (was < 0.25 && go >= 0.25) { k.play("boing", { gain: 0.5 }); round.up = Math.max(round.up, 1.3); cube.up = Math.max(cube.up, 0.8); }
          if (was < 0.9 && go >= 0.9) { side = -side; tip.kick(side * 1.0); round.v += -side * 1.6; tin.v += -side; cube.v += -side * 1.1; k.play("roll", { gain: 0.45, rate: 1.15 }); }
          if (go > 2.4) go = -1;
        }
        // At rest it sways by itself, so the ball never quite stops.
        tip.to = k.calm ? 0 : near * (0.095 * Math.sin(time * 2.4) + 0.035 * Math.sin(time * 0.9));
        const lean = clamp(tip.step(dt), -0.2, 0.2), n = Math.max(1, Math.ceil(dt * 120)), y = bob.step(dt);
        for (let i = 0; i < n; i++) move(dt / n, lean);
        top.shift.y = y * 0.35 + Math.sin(time * 1.6) * 0.03 * (0.3 + near);
        top.pose.set(0, Math.sin(time * 0.6) * 0.05 * near, Math.sin(time * 1.1) * 0.012 * near, 1).normalize();
        deck.pose.set(0, 0, Math.sin(lean / 2), Math.cos(lean / 2));
        for (const b of list) {
          b.up -= 7 * dt; b.hop += b.up * dt;
          if (b.hop < 0) { b.hop = 0; if (b.up < -0.8) { clack(-b.up); b.up *= -0.35; } else b.up = 0; }
          const a = b.u / 0.8, far = ALONG - b.r - b.hop * 0.6, at = rim(a, far), from = b.o.rest;
          b.o.shift.set(at[0] - from.x, at[1] - NECK - from.y, 0);
          const turn = b === cube ? a - b.at / 0.8 : -(a - b.at / 0.8) * (ALONG - b.r) / b.r;
          b.o.pose.set(0, 0, Math.sin(turn / 2), Math.cos(turn / 2));
        }
        rig.awake = true; rig.step(dt);
      },
    };
  },
};
