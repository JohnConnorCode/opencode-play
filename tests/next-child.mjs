/* Can a child who is alone and cannot read play it? (STANDARD.md, section 2.) Everything the start page opens stands in one of three lists.
   PROVEN: a check plays it as such a child: a voice says what to do, a hand shows it, quiet brings help, a wrong touch helps. LATER: his father said, not before the core works. OWED: still to do.
   LATER and OWED may only get shorter. Whatever is new or comes back has to be PROVEN.
   node --test tests/next-child.mjs          node tests/next-child.mjs files      which checks these are, for scripts/next-release.mjs */
import { readFileSync, readdirSync } from "node:fs";
export const PROVEN = {
  earth: ["older-fingers.cjs", "a child alone turns the Earth"],
  races: ["run-page.cjs", "a child alone"], garage: ["run-map.cjs", "the garage alone"], math: ["number-child.cjs", "the menu names a game by itself"],
  read: ["reading-alone.cjs", "read: the menu speaks"], spell: ["reading-alone.cjs", "spell: the menu speaks"], letters: ["reading-alone.cjs", "tracing opens on one word"],
  workshop: ["next-workshop.mjs", "a child alone"], train: ["next-train.mjs", "a child alone"], blocks: ["math-child.cjs", "it speaks at once, shows its hand once"],
  stories: ["story-child.cjs", "a child alone"], bridge: ["next-bridge.mjs", "a child alone"], plane: ["next-plane.mjs", "a child alone"], ship: ["next-ship.mjs", "a child alone"], way: ["next-way.mjs", "a child alone"],
  marbles: ["next-marbles.mjs", "a child alone"], theatre: ["next-theatre.mjs", "a child alone"], home: ["next-home.mjs", "a child alone"],
  drive: ["next-drive.mjs", "a child alone"], coaster: ["next-coaster.mjs", "a child alone"], house: ["next-house.mjs", "a child alone"],
  race: ["next-race.mjs", "a child alone"], planets: ["next-planets.mjs", "a child alone"], body: ["next-body.mjs", "a child alone"], lab: ["next-lab.mjs", "a child alone"],
  "new garage": ["next-garage.mjs", "a child alone"], "new earth": ["next-earth.mjs", "a child alone"], // They hang above the clouds; the pages from before keep the place on his world and the name.
};
export const LATER = [], OWED = [];
export const FILES = [...new Set(["next-child.mjs", "next-home.mjs", ...Object.values(PROVEN).map(([f]) => f), "learn-run.cjs"])].map((f) => "tests/" + f);
const root = new URL("../", import.meta.url), read = (f) => readFileSync(new URL(f, root), "utf8");
if (process.argv[2] === "files") console.log(FILES.join("\n"));
else {
  const { test } = await import("node:test"), { default: assert } = await import("node:assert/strict");
  // What his world opens (next/home/home.js): a page beside the app (PAGES, moons.js) or a game of this app. The races page is "races", the four robots are the one "workshop", and the rocket leads to the earlier small worlds.
  const { AROUND } = await import("../next/home/home.js"), { PAGES, MOONS } = await import("../next/home/moons.js"), cards = [...AROUND.filter((id) => id !== "rocket"), ...MOONS.filter((m) => m.game).map((m) => (PAGES[m.to] ? "new " : "") + m.to)].map((id) => ({ id, href: PAGES[id] ? `../${PAGES[id]}.html` : "#" + id.replace("new ", "") })); // Also the game that hangs above the clouds.
  test("everything the start page opens is proven for a child alone, or stands on a list that only gets shorter", () => {
    assert.ok(cards.length >= 24, "games are gone"); const all = [...Object.keys(PROVEN), ...LATER, ...OWED];
    assert.deepEqual([...cards.map((c) => c.id), "home"].sort(), [...all].sort()); assert.equal(new Set(all).size, all.length); assert.ok(!LATER.length && !OWED.length, "a list grew");
    for (const [id, [file, name]] of Object.entries(PROVEN)) assert.match(read("tests/" + file), new RegExp("test\\([\"`]" + name), id + " has no check any more");
  });
  test("every page that is proven has the voice that says it and the hand that shows it", () => {
    assert.match(read("next/home/home.js"), /\bguide\.(do|find)\(/, "the world does not use the guide");
    for (const c of cards.filter((c) => PROVEN[c.id])) {
      if (c.href[0] === "#") { // A game of the new app: its first line names its file (next/games.js), its house stands above every game (tests/next-home.mjs).
        const file = read("next/games.js").match(new RegExp(`\\b${c.href.slice(1)}: \\{.*import\\("\\./games/([\\w-]+)\\.js"\\)`))[1], all = readdirSync(new URL("next/games/", root)).filter((f) => f.startsWith(file) && f.endsWith(".js")).map((f) => read("next/games/" + f)).join("\n");
        assert.match(all, /\bguide\.(do|find)\(/, c.id + " does not use the guide"); continue;
      }
      const page = c.href.slice(3), code = [...read(page).matchAll(/<script[^>]* src="([^":]+\.js)"/g)].map((m) => m[1]).filter((f) => !/^(vendor|data)\//.test(f)).map(read).join("\n");
      assert.match(code, /\bhand\b/i, page + " has no hand"); assert.match(code, /voice-manifest|LearnVoice|WordVoice|\.say\(/, page + " has no voice"); assert.match(read(page), /class="way-home"/, page + " has no way home");
    }
  });
}
