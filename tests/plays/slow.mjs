/* What is slow in a game is slow every time, at the same moment. What this computer was busy with meanwhile is not. So a play runs again until no slow moment is left that every run shares:
   what is left in the end is the game's own.   assert.deepEqual(await slow(() => play("seen", PHONE, { SLOWS: "1" }), 8), [])   run() gives what scripts/play.mjs printed; most: milliseconds of thinking for one picture. */
export async function slow(run, most, tries = 8) {
  let left;
  for (let k = 0; k < tries; k++) {
    const line = (await run()).match(/over 4 ms of thinking: (.*)/); if (!line) throw new Error("no times: SLOWS=1 is missing, or the play broke off");
    const now = line[1].split(" ").filter(Boolean).map((x) => x.split(":").map(Number)).filter((x) => x[1] >= most);
    left = left ? left.filter(([t]) => now.some(([u]) => Math.abs(u - t) < 0.5)) : now; if (!left.length) return [];
  }
  return left.map(([t, ms]) => `${ms} ms at ${t} s`);
}
