/* What the cargo ship needs beyond the spelling train's rules (spell-train-rules.js, used as they are): which word comes at the long level,
   what stays locked after a miss, which containers belong next, where the containers stand on the quay, and what is new at each ship. No screen needed. */
import { ask } from "../engine/words.js";
import { fits, pickWord, trayOf } from "./spell-train-rules.js";

export const LONG = ["dragon", "rocket"]; // dragon has no thing file, so ship-world.js builds it.
export const EXAMPLE = { level: 2, size: 3, gaps: 3, extra: 0 }; // The first ship of all: the crane shows one container, two are left for him.
export const QUAY = 0.45, STEP = 0.66;

/** Words he may well call by the same name: words.js never puts them side by side, so it is asked. */
export const twins = (a, b) => ask({ of: 2 }, { only: [a, b], may: [a], random: () => 0.5 }).all.length < 2;
/** The next word, never one that sounds to him like the ship before. At the long level every second ship takes a long one. */
export function nextWord(rules, { keep, used = [], nth = 0, random = Math.random }) {
  const no = [...used];
  for (let k = 0; ; k++) {
    const word = pickWord(rules, { keep, used: no, long: rules.size >= 6 && nth % 2 === 0 ? LONG : [], random });
    if (k > 8 || !used.length || !twins(used.at(-1), word)) return word;
    no.splice(no.length - 1, 0, word);
  }
}

export const full = (round) => round.trays.every((id) => id !== null);
/** After a pull: what is right stays on the ship for good. */
export const lock = (round, lamps) => round.trays.forEach((id, i) => lamps[i] && id !== null && (round.blocks[id].fixed = true));
/** The containers that belong into the open frames, from left to right: [{ tray, id }], none twice. */
export function wanted(round) {
  const taken = new Set();
  return round.parts.flatMap((text, tray) => {
    if (fits(round, tray)) return [];
    const b = round.blocks.find((x) => !x.fixed && x.text === text && !taken.has(x.id) && trayOf(round, x.id) < 0);
    if (!b) return [];
    taken.add(b.id);
    return [{ tray, id: b.id }];
  });
}

/** Where count containers stand on the quay, from left to right. Many: two rows, the back one on a wooden step. A phone keeps them close to the ship, four in a row. */
export function homes(count, { upright, phone }) {
  const two = upright && count > (phone ? 3 : 5), back = two ? Math.ceil(count / 2) : count, pitch = upright ? (phone ? 1.035 : 1.24) : count > 6 ? 1.1 : count > 5 ? 1.18 : 1.36;
  return [...Array(count)].map((_, i) => {
    const front = i >= back, n = front ? count - back : back, k = front ? i - back : i, z = !upright ? 3.6 : phone ? (!two ? 3.2 : front ? 4.15 : 3.05) : !two ? 4.3 : front ? 6.3 : 4.6;
    return { x: (k - (n - 1) / 2) * pitch, y: two && !front ? QUAY + STEP : QUAY, z };
  });
}

/** The frames on deck, one for each sound: always one row, read from left to right, on every screen. */
export const spots = (n) => [...Array(n)].map((_, i) => ({ x: (i - (n - 1) / 2) * 1.05 }));

/** What is new at each ship: its shape, colours, the hour, who comes along when it sails, and who is out on the water meanwhile. */
export const SHAPES = ["container", "tug", "ferry", "sail", "sub"];
export const visit = (n) => ({ shape: SHAPES[n % 5], colour: n % 4, time: n % 3, end: ["dolphins", "whale", "gulls"][(n + Math.floor(n / 3)) % 3], guest: ["boats", "tug", "sub"][(n + Math.floor(n / 4)) % 3] });
