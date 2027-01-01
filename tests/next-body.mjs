// The body: one right part for every question, never the same part twice running. Rules, and the game played as a child plays it, without a browser (scripts/play.mjs; what is looked for stands in tests/plays/planets-kit.mjs).
//   node --test tests/next-body.mjs     node scripts/check.mjs body
import test, { describe } from "node:test";
import assert from "node:assert/strict";
import { checks } from "./plays/planets-kit.mjs";
import { FACTS, PARTS, QUESTIONS, pick, right } from "../next/games/body-rules.js";

test("every question has one right part, and no other part is right too", () => {
  for (const x of QUESTIONS) assert.equal(right(x).length, 1, x.line);
  for (const p of PARTS) assert.ok(FACTS[p]?.length, p);
});
test("3000 questions a level: never the same part twice running, and the right one is never always the same", () => {
  let seed = 7; const rng = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (const level of [1, 2, 3, 4]) {
    const count = {}; let last = "";
    for (let i = 0; i < 3000; i++) {
      const x = pick(level, rng, last);
      assert.ok(PARTS.includes(x.answer) && x.choices.length >= 3 && x.choices.filter((c) => c === x.answer).length === 1, x.line);
      assert.notEqual(x.answer, last); last = x.answer; count[last] = (count[last] || 0) + 1;
    }
    assert.ok(Object.keys(count).length >= 4, level + ": " + Object.keys(count));
    assert.ok(QUESTIONS.filter((x) => x.level === level).length >= 4, "level " + level + " has too few questions");
    assert.ok(Math.max(...Object.values(count)) < 1300, level + ": " + JSON.stringify(count));
  }
});
test("short lines", () => { for (const x of QUESTIONS) assert.ok(x.line.split(" ").length <= 8, x.line); });

// Played: next/games/body.js, through scripts/play.mjs.
checks({ test, describe, assert, id: "body", child: (size, play) => test(`a child alone, who does only what voice and hand show, wins a star, nothing stuck (${size})`, play), lines: new Set(QUESTIONS.map((x) => x.line)) });

test("his finger: a shaky tap is a tap, a near miss does not step back, a pull is no answer", async () => {
  const { execFileSync } = await import("node:child_process"), { mkdtempSync, rmSync } = await import("node:fs"), { tmpdir } = await import("node:os"), path = await import("node:path");
  const out = mkdtempSync(path.join(tmpdir(), "body-finger-"));
  try {
    for (const size of [["390", "664"], ["844", "340"]]) {
      let text; try { text = execFileSync(process.execPath, ["scripts/play.mjs", "next/games/body.js", "tests/plays/body-finger.mjs", out, ...size], { cwd: path.resolve(import.meta.dirname, ".."), env: { ...process.env, PLAIN: "1", SEED: "4" }, encoding: "utf8", maxBuffer: 1 << 27 }); } catch (e) { text = e.stdout || String(e); }
      assert.doesNotMatch(text, /FAILED/, size.join(" × ") + " " + text.slice(text.indexOf("FAILED"), text.indexOf("FAILED") + 600));
    }
  } finally { rmSync(out, { recursive: true, force: true }); }
});
