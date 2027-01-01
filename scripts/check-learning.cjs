/* One release check: every test there is, the rules first, then each page in a real browser, one after the other. */
const { spawnSync } = require("node:child_process"),
  fs = require("node:fs"),
  path = require("node:path");
const root = path.resolve(__dirname, "..");
// A new test file belongs to it by itself. The group is the first part of its name; what needs no browser is "rules".
const groups = { rules: [["--test"]] };
for (const file of fs.readdirSync(path.join(root, "tests")).sort()) {
  if (!file.endsWith(".cjs") || file === "fake-page.cjs") continue;
  if (file.endsWith(".browser.cjs"))
    (groups[file.split(/[.-]/)[0]] ||= []).push(["tests/" + file]);
  else groups.rules[0].push("tests/" + file);
}
const requested = process.argv.slice(2);
const publish = requested.includes("--publish");
const selected = requested.filter((value) => value !== "--publish");
const { STAND_IN } = require("../learn-path.js");
if (publish && STAND_IN.length) {
  console.error(`The reading lesson still plays stand-ins instead of a person's voice: ${STAND_IN.join(", ")}. See docs/reading-path.md.`);
  process.exit(1);
}
if (publish && selected.length) {
  console.error(
    "Publishing requires every check group. Use --publish without a group filter.",
  );
  process.exit(2);
}
if (selected.includes("--help")) {
  console.log(
    `Usage: node scripts/check-learning.cjs [${Object.keys(groups).join(" ")}]\n` +
      "No arguments checks all groups. --publish verifies every group before a production Vercel deployment. Set PLAYWRIGHT_MODULE to an installed package.\nVoice tests default to Chromium; set WORD_VOICE_BROWSERS to request installed Firefox/WebKit engines.",
  );
  process.exit(0);
}
for (const group of selected.length ? selected : Object.keys(groups)) {
  if (!groups[group]) {
    console.error("Unknown check group: " + group);
    process.exit(2);
  }
  for (const args of groups[group]) {
    console.log(
      "\nChecking " +
        group +
        ": " +
        args.filter((a) => !a.startsWith("--")).join(", "),
    );
    const result = spawnSync(process.execPath, args, {
      cwd: root,
      stdio: "inherit",
      env: {
        ...process.env,
        WORD_VOICE_BROWSERS: process.env.WORD_VOICE_BROWSERS || "Chrome",
      },
    });
    if (result.error) {
      console.error(result.error.message);
      process.exit(1);
    }
    if (result.status !== 0) {
      console.error("Check failed. Fix this before publishing.");
      process.exit(result.status || 1);
    }
  }
}
console.log(
  "\nAll requested learning checks passed. Only the selected browser engines were verified.",
);

if (publish) {
  const result = spawnSync("vercel", ["deploy", "--prod", "--yes"], {
    cwd: root,
    stdio: "inherit",
    env: process.env,
  });
  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }
  if (result.status !== 0) process.exit(result.status || 1);
}
