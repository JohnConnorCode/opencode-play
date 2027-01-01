/* Every check that needs no screen, side by side, and only those whose files changed since they were green.
   node scripts/check.mjs              all that are not green for exactly these files
   node scripts/check.mjs train way    of these, the ones with such a word in their name        ALL=1: also what is green        LIST=1: only names them
   At most AT_ONCE (5) at a time on this machine, whoever starts them, and at most three plays of all of them together (scripts/slots.mjs, which also waits for memory and disk). Each may use 200 MB.
   Green is remembered by the content of all files a check reads, itself included, so a second time costs nothing. What needs a screen: tests/core.browser.cjs. */
import { execFileSync, spawn } from "node:child_process";
import { slot } from "./slots.mjs";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(import.meta.dirname, ".."), rel = (f) => path.relative(root, f), words = process.argv.slice(2), most = +process.env.AT_ONCE || 5;
const kept = path.resolve(root, execFileSync("git", ["-C", root, "rev-parse", "--git-path", "green"], { encoding: "utf8" }).trim()); fs.mkdirSync(kept, { recursive: true });
const texts = new Map(), text = (f) => texts.get(f) ?? texts.set(f, fs.readFileSync(f)).get(f), isFile = (f) => f.startsWith(root + path.sep) && fs.existsSync(f) && fs.statSync(f).isFile();

/* ---------- what a check reads: every file whose name stands in it, in quotes, and what stands in those ---------- */
const links = new Map(), named = (f) => links.get(f) ?? links.set(f, /\.(m?js|cjs|html|css)$/.test(f) && !/three(\.min)?\.js$/.test(f) ? [...String(text(f)).matchAll(/["'`(]((?:\.{0,2}\/)*[\w./-]+\.(?:m?js|cjs|html|css|json|webp))\b/g)].flatMap(([, n]) => [path.resolve(path.dirname(f), n), path.join(root, n), path.join(root, "next", n)].filter(isFile).slice(0, 1)) : []).get(f);
function reads(test) {
  const own = String(text(test)), game = path.basename(test).match(/^next-(\w+)\.mjs$/)?.[1], plays = fs.readdirSync(path.join(root, "tests/plays")).filter((f) => /scripts\/play\.mjs/.test(own) && f.startsWith(game + "-")).map((f) => path.join(root, "tests/plays", f)), all = new Set([test, ...plays]);
  for (const f of all) if (!(f.endsWith("next/games.js") && !/\bGAMES\b/.test(own))) for (const n of named(f)) all.add(n); // The list of games leads to all of them: only for a check of every game.
  const h = crypto.createHash("sha256"); for (const f of [...all].sort()) h.update(rel(f)).update(text(f));
  if (/sounds?\b|voice/.test(own)) for (const d of ["next/sounds", "audio"]) h.update(fs.readdirSync(path.join(root, d), { recursive: true }).sort().join());
  return h.digest("hex");
}

// Releases name the exact files. A missing test or a filtered run cannot certify a release.
const required = words[0] === "--required" && new Set(words.slice(1));
const tests = fs.readdirSync(path.join(root, "tests")).filter((f) => /\.(mjs|cjs)$/.test(f) && !/\.browser\.cjs$|^(stand|fake-page|act-play|hide-play|letter-play)\./.test(f) && (required ? required.has("tests/" + f) : !words.length || words.some((w) => f.includes(w)))).map((f) => ({ name: f.replace(/\.\w+$/, ""), file: path.join(root, "tests", f) }));
if (required && execFileSync("git", ["-C", root, "status", "--porcelain"], { encoding: "utf8" }).trim()) throw new Error("Release checks need a clean tree");
if (required && (!tests.length || tests.length !== required.size || process.env.LIST || process.env.ONLY || process.env.ROAD)) throw new Error("The release needs every required test file without filters");
// A release also covers dynamically imported files. Only reuse complete checks from that release's tree.
const revision = required && execFileSync("git", ["-C", root, "rev-parse", "HEAD^{tree}"], { encoding: "utf8" }).trim();
const proof = (t) => path.join(kept, (required ? "release-" : "") + t.name);
const partial = process.env.ONLY || process.env.ROAD;
for (const t of tests) { t.hash = revision || reads(t.file); t.green = !partial && !process.env.ALL && fs.existsSync(proof(t)) && fs.readFileSync(proof(t), "utf8") === "right " + t.hash; }
const todo = tests.filter((t) => !t.green); console.log(`${tests.length - todo.length} green already, ${todo.length} to run${process.env.LIST ? ": " + todo.map((t) => t.name).join(" ") : ""}`); if (process.env.LIST) process.exit(0);
let red = 0; const { NODE_TEST_CONTEXT, ...env } = { ...process.env, NODE_OPTIONS: "--max-old-space-size=200" };
async function check(t) {
  const leave = await slot("checks", most), from = Date.now(); let out = "";
  const code = await new Promise((yes) => { const p = spawn(process.execPath, ["--test", "--test-reporter=tap", t.file], { cwd: root, env }), late = setTimeout(() => p.kill(), 36e5); for (const s of [p.stdout, p.stderr]) s.on("data", (d) => (out = (out + d).slice(-4e6))); p.on("close", (c) => { clearTimeout(late); yes(c); }); }); leave();
  const secs = Math.round((Date.now() - from) / 1000), bad = [...out.matchAll(/^ *not ok \d+ - (.*)\n(?:.*\n){0,8}? *error: (?:\|-\n *)?(.*)/gm)].filter(([, n]) => !n.endsWith(".mjs") && !n.endsWith(".cjs"));
  const right = +out.match(/^# pass (\d+)/m)?.[1] || 0; // Nothing right means that nothing was looked at.
  if (code === 0 && right) {
    if (!partial) {
      fs.writeFileSync(proof(t), "right " + t.hash);
      if (required) fs.writeFileSync(path.join(kept, t.name), "right " + reads(t.file));
    }
    console.log(`ok   ${t.name}  ${right} right  ${secs} s`); } else { red++; console.log(`RED  ${t.name}  ${secs} s\n${(bad.length ? bad.map(([, n, e]) => `       ${n.slice(0, 150)}\n         ${e.slice(0, 260)}`) : [out.slice(-900)]).join("\n")}`); }
}
if (!Number.isSafeInteger(most) || most < 1) throw new Error("AT_ONCE must be a positive integer");
await Promise.all(Array.from({ length: Math.min(most, todo.length) }, async () => {
  while (todo.length) await check(todo.shift());
}));
console.log(red ? `${red} red` : "all green"); process.exit(red ? 1 : 0);
