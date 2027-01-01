/* An igloo of snow blocks: someone in a fur hood looks out of the door. */
import { C, like } from "../engine/colors.js";
import { Part, ball, box, lathe, plate, ring } from "../engine/shape.js";
import { ease, ramp } from "../engine/move.js";
const SNOW = like(like(C.white, "#f4fbff"), { r: 0.55 }), SEAM = like(C.sky, { r: 0.6 }), ICE = like(C.sky, "#a9dcf2"), DARK = like(C.navy, { r: 0.8 }), FUR = like(C.brown, "#b9773c"), PARKA = like(C.orange, { r: 0.6 }), SKIN = C.skin, EYE = like(C.glass, "#10131f");
const R = 0.5, TALL = 1.2, Y = 0.05, IN = [0, 0.17, 0.2];
export default {
  parts() {
    const house = new Part(), friend = new Part();
    house.add(lathe([[0, 0], [0.56, 0], [0.54, Y], [0, Y]], 20), ICE);
    const dome = [...Array(6)].map((_, i) => [Math.cos((i / 12) * Math.PI) * R, Y + Math.sin((i / 12) * Math.PI) * R * TALL]);
    house.add(lathe([...dome, [0, Y + R * TALL]], 20), SNOW);
    // The joints between the blocks: rings round the dome, and short cuts that change place from row to row.
    const rows = [0, 0.34, 0.68, 1.02];
    rows.forEach((a, row) => {
      if (row) house.add(ring(Math.cos(a) * R + 0.008, Math.cos(a) * R - 0.02, 0.022, 0, 16), SEAM, [0, Y + Math.sin(a) * R * TALL, 0], [0, 0, 0], 1, true);
      const mid = a + 0.17, n = [10, 9, 7, 4][row];
      for (let i = 0; i < n; i++) {
        const b = ((i + (row % 2) * 0.5) / n) * Math.PI * 2, r = R + 0.002;
        house.add(box(0.022, 0.2, 0.012, 0, 0), SEAM, [Math.sin(b) * Math.cos(mid) * r, Y + Math.sin(mid) * r * TALL, Math.cos(b) * Math.cos(mid) * r], [(-mid * 180) / Math.PI, (b * 180) / Math.PI, 0], 1, true);
      }
    });
    // The door: a short tunnel of blocks with the dark inside.
    house.add(ring(0.27, 0.17, 0.22, 0, 14, 0.5, -0.25), SNOW, [0, Y, 0.48], [-90, 0, 0]);
    house.add(plate([...Array(9)].map((_, i) => { const a = (i / 8) * Math.PI; return [Math.cos(a) * 0.2, Math.sin(a) * 0.2]; }), 0.02, 0.006, { rim: 1, steps: 1, back: false }), DARK, [0, Y, 0.52]);
    for (let i = 1; i < 5; i++) { const a = (i / 5) * Math.PI; house.add(box(0.11, 0.018, 0.012, 0, 0), SEAM, [Math.cos(a) * 0.22, Y + Math.sin(a) * 0.22, 0.592], [0, 0, (a * 180) / Math.PI], 1, true); }
    const [x, y, z] = IN;
    friend.add(ball(1, 10), PARKA, [x, y - 0.07, z], [0, 0, 0], [0.11, 0.08, 0.08]);
    friend.add(ball(0.1, 12), FUR, [x, y + 0.06, z - 0.01]).add(ball(0.07, 10), SKIN, [x, y + 0.055, z + 0.05]);
    for (const s of [-1, 1]) friend.add(ball(0.013, 6), EYE, [x + s * 0.027, y + 0.07, z + 0.117], [0, 0, 0], 1, true);
    friend.add(ring(0.028, 0.018, 0.01, 0, 8, 0.4, -0.2), EYE, [x, y + 0.055, z + 0.118], [90, 0, 0], 1, true);
    friend.add(ball(0.035, 8), PARKA, [x + 0.12, y - 0.02, z + 0.02]);
    return { house, friend };
  },
  from: { friend: IN },
  act(p, t) {
    const out = ease.back(ramp(t, 0.14, 0.4)) - ease.inOut(ramp(t, 0.74, 0.94)), shiver = Math.sin(Math.PI * ramp(t, 0, 0.16));
    p.house.scale.set(1 + 0.02 * shiver, 1 - 0.04 * shiver, 1 + 0.02 * shiver);
    p.friend.position.set(0, IN[1], IN[2] + 0.4 * out);
    p.friend.scale.setScalar(1 + 0.3 * out);
    p.friend.rotation.z = 0.3 * Math.sin(ramp(t, 0.4, 0.74) * Math.PI * 4);
  },
  long: 2.2, sound: "brr", view: [14, 18],
};
