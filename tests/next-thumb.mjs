/* The hand that holds the phone (next/engine/touch.js): its thumb lies on the glass the whole time and trembles, a palm touches it, a second finger comes. Nothing of it stops him, chooses for him or keeps the help away: in every game a child who only does what voice and hand tell him still wins his star.
   node --test tests/next-thumb.mjs     ONLY="ship way": just these. The world and the sky above it: next-home.mjs. */
import { execFile } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
const root = path.resolve(import.meta.dirname, ".."), out = mkdtempSync(path.join(tmpdir(), "thumb-")), only = process.env.ONLY?.split(" "); test.after(() => rmSync(out, { recursive: true, force: true }));
const play = (game, name, size, env = {}) => new Promise((yes) => execFile("node", ["--max-old-space-size=300", "--no-warnings", "scripts/play.mjs", `next/games/${game}.js`, `tests/plays/${name}.mjs`, out, ...size.split(" ")], { cwd: root, env: { ...process.env, PLAIN: "1", SEED: "4", ...env }, maxBuffer: 1 << 24 }, (e, text, err) => yes(text + (e ? err : ""))));
const GAMES = ["workshop", "marbles", "bridge", "house", "theatre", "plane", "ship", "read-way", "spell-train", "coaster", "race", "planets", "body", "lab", "drive"], calm = (text) => assert.doesNotMatch(text, /FAILED/, text.slice(-600));
for (const g of GAMES) if (!only || only.includes(g)) for (const [size, side] of [["390 664", "right"], ["844 340", "left"]]) test(`${g}: a thumb lies on the glass, and he wins his star all the same (${size.replace(" ", " × ")})`, async () => {
  const text = await play(g, g === "drive" ? "drive-alone" : "alone", size, { THUMB: side, MOST: "480" }); calm(text); assert.deepEqual(JSON.parse(text.match(/ALONE (\{.*\})/)?.[1] || '{"bad":["it did not finish"]}').bad, []);
});
for (const g of ["workshop", "planets"]) if (!only || only.includes(g)) for (const size of ["390 664", "844 340"]) test(g === "planets" ? `two fingers go near and back only when both move (${size.replace(" ", " × ")})` : `the finger that moves is the one that counts: thumb, palm, a second finger before, with and after it (${size.replace(" ", " × ")})`, async () => {
  const text = await play(g, "fingers", size, { SEED: "3" }); calm(text); assert.deepEqual(text.match(/WRONG.*/g) || [], []); assert.match(text, /FINGERS \{/);
});
