/* The files the first screen needs, all asked for at once: writes them into next/index.html as modulepreload. Without the list a phone finds out about them one after the other, a round trip each time.
   node scripts/next-first.mjs            writes the list          --check   only says whether it is right (tests/next-first.mjs) */
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(import.meta.dirname, "../next"), page = path.join(root, "index.html"), found = new Set(), look = (f) => {
  if (found.has(f)) return; found.add(f);
  if (!f.endsWith("engine/three.js")) for (const [, to] of fs.readFileSync(f, "utf8").matchAll(/^(?:import|export)\b[^;]*?from "(\.[^"]+)";/gm)) look(path.resolve(path.dirname(f), to));
};
const was = fs.readFileSync(page, "utf8"), first = was.match(/start\("(\w+)"\)/)[1];
// Where a screen lies stands in app.js (home) or in games.js (everything else).
const lists = ["app.js", "games.js"].map((f) => fs.readFileSync(path.join(root, f), "utf8")).join("\n");
look(path.join(root, "app.js")); look(path.join(root, lists.match(new RegExp(`\\b${first}: (?:\\(\\) =>|\\{[^\\n]*load: \\(\\) =>) import\\("\\./([^"]+)"\\)`))[1]));
const list = [...found].map((f) => path.relative(root, f)).sort((a, b) => fs.statSync(path.join(root, b)).size - fs.statSync(path.join(root, a)).size);
// The packaged app has a budget of 48 hints. Smaller modules still load through their imports.
export const preload = (limit) => was.replace(/(    <link rel="modulepreload"[^\n]*\n)+/, list.slice(0, limit).map((f) => `    <link rel="modulepreload" href="${f}" />\n`).join(""));
if (import.meta.filename === process.argv[1]) {
  if (!process.argv.includes("--check")) {
    fs.writeFileSync(page, preload());
    console.log(`${list.length} files, ${Math.round(list.reduce((n, f) => n + fs.statSync(path.join(root, f)).size, 0) / 1024)} kB`);
  } else {
    const have = new Set([...was.matchAll(/<link rel="modulepreload" href="([^"]+)"/g)].map((m) => m[1]));
    const bad = [...list.filter((f) => !have.has(f)).map((f) => "not asked for ahead: " + f), ...[...have].filter((f) => !list.includes(f)).map((f) => "asked for and not needed: " + f)];
    console.log(bad.join("\n") || "the list is right"); process.exitCode = bad.length ? 1 : 0;
  }
}
