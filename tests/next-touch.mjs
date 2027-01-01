/* Every screen as a finger meets it (STANDARD.md, part 6): each opens on its own, is touched all over and measured by scripts/try.mjs, on an iPad held upright and on a phone lying down; the four places of the drive and each robot in his hall too. The landing and the sky above it have a check of their own (next-home.mjs).
   It fails when a spot gives no answer, a thing has no name or a name no voice, the view does not turn and glide, or a screen is heavier or slower than the standard allows.
   One after the other and small, so that it may run beside anything:  node --test tests/next-touch.mjs     ONLY="ship way": just these. */
import { execFile } from "node:child_process";
import path from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import { GAMES } from "../next/games.js";
const root = path.resolve(import.meta.dirname, ".."), only = process.env.ONLY?.split(" ");
const SCREENS = Object.keys(GAMES).flatMap((id) => (id === "drive" ? ["beach", "ice", "jungle", "moon"].map((p) => [id, "--place", p]) : id === "workshop" ? ["gus", "rex", "zap", "dig"].map((w) => [id, "--who", w]) : [[id]]));
const look = (args) => new Promise((done) => execFile(process.execPath, ["--max-old-space-size=200", path.join(root, "scripts/try.mjs"), ...args], { cwd: root, maxBuffer: 1 << 24 }, (e, out, err) => done({ no: out.split("\n").filter((l) => l.startsWith("NO")), end: out.trim().split("\n").at(-1), err: e && !out.includes("to repair") ? String(err).slice(0, 600) : "" })));
for (const [id, ...how] of SCREENS) if (!only || only.includes(id)) for (const size of ["820x1180", "844x390"])
  test(`${[id, ...how.slice(1)].join(" ")} at ${size}`, async () => { const r = await look([id, size, ...how]); assert.equal(r.err, ""); assert.deepEqual(r.no, []); });
