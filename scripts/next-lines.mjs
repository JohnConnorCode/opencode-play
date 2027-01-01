/* Everything the new build says aloud, read from the build itself: node scripts/next-lines.mjs → { words: [...], lines: [...] }. The voices are made from this list. */
import fs from "node:fs";
import path from "node:path";
import { ACTS, THINGS } from "../next/engine/words.js";
// Installation and update instructions are written for grown-ups, never spoken to a player.
const root = path.resolve(import.meta.dirname, "..", "next"), files = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(path.join(dir, f.name)) : f.name.endsWith(".js") && f.name !== "three.js" && !(dir === root && f.name === "install.js") && !dir.endsWith("grownups") ? [path.join(dir, f.name)] : []));
const ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" "), TENS = "twenty thirty forty fifty sixty seventy eighty ninety".split(" "), number = (n) => (n < 20 ? ONES[n] : n === 100 ? "one hundred" : TENS[Math.floor(n / 10) - 2] + (n % 10 ? "-" + ONES[n % 10] : ""));
const words = new Set([...Object.values(THINGS), ...Object.values(ACTS)].flat()), lines = new Set();
for (let n = 0; n <= 100; n++) words.add(number(n)); for (let n = 1; n < 10; n++) for (const x of ["hundred", "thousand"]) lines.add(`${ONES[n]} ${x}`); // Said by numbers() in engine/words.js.
for (const f of files(root).filter((f) => !f.includes("/models/"))) { const t = fs.readFileSync(f, "utf8"); for (const [, call] of t.matchAll(/\bsay\(((?:[^()"]|"[^"]*"|\((?:[^()"]|"[^"]*"|\((?:[^()"]|"[^"]*")*\))*\))*)\)/g)) for (const [, x] of call.matchAll(/"([^"]+)"/g)) if (/[a-z]{2}/.test(x) && x !== "sums") (/ /.test(x) ? lines : words).add(x); for (const [, x] of t.matchAll(/\b(?:line|call): "([^"]+)"/g)) lines.add(x); for (const [, all] of t.matchAll(/\blines: \{([^}]*)\}/g)) for (const [, x] of all.matchAll(/"([^"]+)"/g)) lines.add(x); }
// Whatever looks like a spoken sentence is one, wherever it stands: what the guide says (say: "…"), what is chosen between two.
for (const f of files(root).filter((f) => !f.includes("/models/"))) for (const [, x] of fs.readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/.*$/gm, "$1").matchAll(/"([A-Z][^"<>{}=;]* [^"<>{}=;]*[.!?])"/g)) lines.add(x);
for (const x of Object.keys((await import("../next/games/workshop-needs.js")).NEEDS)) lines.add(`Find the ${x}!`); // workshop-read.js
const doors = (await import("../next/games/house-rules.js")).poolFor; for (let level = 1; level <= 5; level++) for (const x of doors(level)) lines.add(`Find the ${x} door!`); // house.js
for (const x of Object.values((await import("../next/games/lab-rules.js")).THINGS)) lines.add(`Pull the ${x.name.replace("!", "").toLowerCase()}!`); // lab.js
{ const { question } = await import("../next/games/earth-rules.js"); let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647); for (let level = 1; level <= 4; level++) for (let i = 0; i < 4000; i++) lines.add(question(level, rnd).line); } // earth.js
// The names of things: whatever he touches that has one says it (engine/answer.js, touch.js), and every place on his world.
const names = new Set("Water Snow Grass Sand Sun Moon Gate Window Roof Chimney Sign Crate Barrel Rope Table Stage Track Tunnel Station Windsock Spanner Tyre Pipe Tank Seagull Lighthouse Container River Hill Mountain House Tower Boat Car Cow Sheep Star Door Ladder Wheel Curtain Light Plane Penguin Seal Snowman Igloo Shell Crab".split(" ")); // The ground, and what stands around in the games.
for (const f of files(root)) { const t = fs.readFileSync(f, "utf8"); for (const [, x] of t.matchAll(/(?:\bthing\(\{|\buserData\b)[^{}]*?\bname\s*[:=]\s*"([A-Z][^"]+)"/g)) names.add(x); for (const [, x] of t.matchAll(/\bsays: "([^"]+)"/g)) names.add(x); for (const [, call] of t.matchAll(/new Part\(([^()]*)\)/g)) for (const [, x] of call.matchAll(/"([A-Z][^"]+)"/g)) names.add(x); }
for (const f of files(path.join(root, "places"))) for (const [, x] of fs.readFileSync(f, "utf8").matchAll(/(?:\bthing\(|\{ name: )"([A-Z][^"]+)"/g)) names.add(x);
for (const f of files(path.join(root, "models"))) for (const x of [(await import(f)).default].flat()) if (x?.name) names.add(x.name);
for (const k of fs.readFileSync(path.join(root, "engine/life.js"), "utf8").match(/export const LIVING = \{([^}]*)\}/)?.[1].match(/\w+/g) || []) names.add(k);
for (const [, name] of (await import("../next/home/robots.js")).WHERE) names.add(name); names.add("Gus"); // The robots on his world say who they are.
for (const m of (await import("../next/home/moons.js")).MOONS) for (const x of [m.old, m.game]) if (x) names.add(x); // An earlier page beside its new game, and the game that hangs there.
// The start page: each game by its name, and until that is recorded what stands in data-or.
for (const [, or, name] of fs.readFileSync(path.join(root, "index.html"), "utf8").matchAll(/<a class="card[^"]*"[^>]*?data-id="\w+"(?: data-or="([^"]+)")?>.*?<b>([^<]+)<\/b>/g)) { names.add(name); for (const x of (or || "").split("|")) if (x) names.add(x); }
for (const x of names) (/ /.test(x) ? lines : words).add(x);
if (process.env.MORE) for (const x of fs.readFileSync(process.env.MORE, "utf8").split(/[|\n]/)) if (x.trim()) (/ /.test(x.trim()) ? lines : words).add(x.trim()); // To record what a game that is still being built will say.
console.log(JSON.stringify({ words: [...words], lines: [...lines].filter((x) => x !== "big rig"), names: [...names] }));
