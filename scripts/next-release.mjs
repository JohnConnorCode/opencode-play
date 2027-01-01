/* Puts the whole site together in an empty folder, ready to be looked at (scripts/next-serve.mjs) and to go live. It sends nothing anywhere.
   node scripts/next-release.mjs <empty folder>       DRAFT=1: also while something is not saved in git yet, only for looking
   /                  the new app (next/index.html)              /grownups     his progress
   /r/<version>/…     all its files; the name changes with what is in them, so they may be kept for ever and never mix
   /r/audio, /r/fonts what it uses of the voices and letters from before
   /before            the start page of the app before this one; all its pages stay at their old addresses, /record too
   /sw.js             next/sw.js with the list of all that; /report leads to /grownups
   First it holds every screen to the standard (STANDARD.md): a child who is alone and cannot read finds every game and knows what to do (tests/next-child.mjs), made with the kit, sharp, named (tests/next-standard.mjs), and touched all over and weighed one by one (tests/next-touch.mjs). At the end a real browser measures whether the pictures come evenly (PLAYWRIGHT_MODULE=…, tests/plays/speed.cjs). Somebody has looked at every screen before that (tests/core.browser.cjs).
   What has passed is remembered for exactly these files, so that a second time costs nothing. ANYWAY=1 when his father says to put it live as it is.
   Tested in tests/next-release.mjs. */
import { preload } from "./next-first.mjs";
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(import.meta.dirname, ".."), out = path.resolve(process.argv[2] || ""), git = (...a) => execFileSync("git", ["-C", root, ...a], { encoding: "utf8", maxBuffer: 1 << 26 });
if (!process.argv[2] || (fs.existsSync(out) && fs.readdirSync(out).length)) throw new Error("needs an empty folder: node scripts/next-release.mjs <folder>");
const loose = git("status", "--porcelain").trim(); if (loose && !process.env.DRAFT) throw new Error("not everything is saved in git:\n" + loose.slice(0, 600));
const sum = (body) => crypto.createHash("sha256").update(body).digest("hex").slice(0, 10);
const strict = !process.env.DRAFT && !process.env.ANYWAY, state = strict && sum(git("ls-tree", "HEAD").split("\n").filter((l) => !/\.md$|\tdocs$/.test(l)).join("\n")), proofs = strict && path.resolve(root, git("rev-parse", "--git-path", "next-proofs").trim()), kept = strict && fs.existsSync(proofs) ? fs.readFileSync(proofs, "utf8") : "";
const prove = (what, ...args) => { if (!strict || kept.includes(`${what} ${state}\n`)) return; const { NODE_TEST_CONTEXT, ...env } = process.env; try { execFileSync(process.execPath, args, { env, cwd: root, stdio: ["ignore", "pipe", "inherit"], maxBuffer: 1 << 26 }); } catch (e) { throw new Error(`does not meet the standard (STANDARD.md), ${what}:\n` + String(e.stdout).slice(-3000)); } if (git("status", "--porcelain").trim()) throw new Error("Files changed during verification"); fs.appendFileSync(proofs, `${what} ${state}\n`); };
if (strict && !process.env.PLAYWRIGHT_MODULE && !kept.includes("pictures " + state)) throw new Error("needs a browser to measure how even the pictures come: PLAYWRIGHT_MODULE=<playwright> (DRAFT=1 only to look, ANYWAY=1 when his father says so)");
// Share the project's bounded game queue and remember full checks for this exact release tree.
prove("child", "scripts/check.mjs", "--required", ...execFileSync(process.execPath, [path.join(root, "tests/next-child.mjs"), "files"], { encoding: "utf8" }).trim().split("\n"));
prove("kit", "--test", "tests/next-standard.mjs");
prove("touch", "scripts/check.mjs", "--required", "tests/next-touch.mjs");
const read = (f) => fs.readFileSync(path.join(root, f)), put = (f, body) => { const to = path.join(out, f); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, body); }, copy = (f, to) => { const at = path.join(out, to); fs.mkdirSync(path.dirname(at), { recursive: true }); fs.copyFileSync(path.join(root, f), at, fs.constants.COPYFILE_FICLONE); };
const files = git("ls-files", "-z", "--cached", "--others", "--exclude-standard").split("\0").filter((f) => f && fs.existsSync(path.join(root, f)));

// Both generations use the same installer. Keep the old start page at /before.
const install = '<script src="/install.js" defer></script>';
const extras = '<link rel="manifest" href="/manifest.webmanifest" crossorigin="use-credentials" />\n    <link rel="apple-touch-icon" href="/icons/apple-180.png" />\n    <meta name="apple-mobile-web-app-title" content="Aury" />\n    ' + install;
const pages = ["next/index.html", "next/grownups/index.html"];
const mine = files.filter((f) => f.startsWith("next/") && !f.endsWith(".md") && !["next/sw.js", "next/install.js", ...pages].includes(f)).sort();
const earlier = files.filter((f) => /^(?:[\w.-]+|(?:audio|data|fonts|icons|learn-art|models|textures|vendor)\/.+)$/.test(f) && !/^\.|^(sw\.js|offline\.js|vercel\.json|report\.html|words-scene\.source\.js|manifest\.webmanifest|[^/]*\.md)$/.test(f)).sort();
const sums = new Map(), sizes = new Map(), all = {};
function digest(f) {
  if (!sums.has(f)) {
    const body = read(f), hash = crypto.createHash("sha256").update(body).digest("base64");
    sums.set(f, hash); sizes.set(hash, body.length);
  }
  return sums.get(f);
}
// A new sound, an older game, a change to the worker or a template all make a new release.
const version = sum([...mine, ...pages, ...earlier, "next/sw.js", "next/install.js", "manifest.webmanifest", "scripts/next-release.mjs", "scripts/next-first.mjs"].map((f) => f + digest(f)).join("\n")), at = `/r/${version}/`;
function writeText(f, body) {
  put(f, body);
  const hash = crypto.createHash("sha256").update(body).digest("base64");
  sizes.set(hash, Buffer.byteLength(body));
  all["/" + f.replace(/(\/index)?\.html$/, "").replace(/^index$/, "")] = hash;
}
function asset(f, to = "/" + f) { copy(f, to); all[to] = digest(f); }
for (const f of earlier) {
  if (f.endsWith(".html")) {
    const html = read(f).toString().replaceAll('href="index.html"', 'href="/"').replace('<script src="offline.js" defer></script>', "")
      .replace("https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js", "/vendor/three-r128.min.js")
      .replace("</head>", (body) => (f.includes("/") ? "" : (install + "\n")) + body);
    writeText(f === "index.html" ? "before.html" : f, html);
  } else if (/\.(css|js|mp3|woff2|png|jpe?g|webp|svg|glb|gz|json)$/.test(f) && !f.endsWith("/takes.json")) asset(f);
  else copy(f, f); // Credits and source recordings do not need to be downloaded for play.
}
asset("next/install.js", "/install.js");
for (const f of ["next/engine/grow.js", "next/engine/pull.js", ...mine.filter((f) => /^next\/sounds\/[^/]+\.mp3$/.test(f))]) asset(f);

// The new app, including the voices and fonts it shares with the earlier pages.
for (const f of mine) asset(f, at + f.slice(5));
for (const id of new Set(Object.values(JSON.parse(read("next/sounds/words.json"))))) if (!id.startsWith("n/")) asset(`audio/learn/voice/${id}.mp3`, `/r/audio/learn/voice/${id}.mp3`);
for (const f of mine.filter((f) => f.endsWith(".css"))) for (const [, u] of read(f).toString().matchAll(/url\("([^":]+)"\)/g)) { const from = path.normalize(path.join(path.dirname(f), u)); if (!from.startsWith("next/")) asset(from, "/r/" + from); }

// The two pages, with everything they ask for in this version's folder. What they name outside of it lies at the root of the site.
const page = (f, base, more = "") => (f === pages[0] ? preload(48) : read(f).toString()).replace(/(href|src)="((?:\.\.\/)+)([^"]+)"/g, (whole, what, up, rest) => { const to = path.normalize(path.join(path.dirname(f), up, rest)); return to.startsWith("next/") ? whole : `${what}="/${to.replace(/^index\.html$/, "before").replace(/\.html$/, "")}"`; }).replace('<meta charset="utf-8" />', `<meta charset="utf-8" />\n    <base href="${base}" />${more}`);
writeText("index.html", page(pages[0], at, '\n    <link rel="icon" href="/icons/apple-180.png" />\n    ' + extras));
writeText("grownups/index.html", page(pages[1], at + "grownups/", "\n    " + extras));
const look = read(pages[0]).toString().match(/name="theme-color" content="([^"]+)"/)[1];
writeText("manifest.webmanifest", JSON.stringify({ ...JSON.parse(read("manifest.webmanifest")), description: "Robots, words and numbers.", background_color: look, theme_color: look }, null, 2) + "\n");
put("sw.js", read("next/sw.js").toString().replace('VERSION = "dev", FILES = {}', () => `VERSION = "${version}", FILES = ${JSON.stringify(all)}`));
const site = JSON.parse(read("vercel.json")); site.redirects = [{ source: "/report", destination: "/grownups", permanent: false }];
site.headers.unshift({ source: `${at}(.*)`, headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
  ...["/sw.js", "/install.js", "/manifest.webmanifest"].map((source) => ({ source, headers: [{ key: "Cache-Control", value: "no-cache" }] })));
put("vercel.json", JSON.stringify(site, null, 2) + "\n"); put(".vercelignore", ".git\n.vercel\n.DS_Store\n**/.DS_Store\n.env*\nnode_modules\n");

// Is everything there that is asked for?
const missing = [], there = (url) => fs.existsSync(path.join(out, url)) || missing.push(url);
for (const f of mine.filter((f) => /\.js$/.test(f) && !f.endsWith("engine/three.js"))) for (const [, u] of read(f).toString().matchAll(/(?:from |import\()"(\.[^"]+)"/g)) there(at + path.normalize(path.join(path.dirname(f.slice(5)), u)));
for (const [f, base] of [["index.html", at], ["grownups/index.html", at + "grownups/"]]) for (const [, u] of fs.readFileSync(path.join(out, f), "utf8").matchAll(/<(?:link|script)[^>]* (?:href|src)="([^"]+)"/g)) there(new URL(u, "http://x" + base).pathname);
const size = [...new Set(Object.values(all))].reduce((n, hash) => n + sizes.get(hash), 0);
console.log(JSON.stringify({ version, files: Object.keys(all).length, mb: +(size / 1e6).toFixed(1), missing: [...new Set(missing)] })); if (missing.length && !process.env.DRAFT) process.exitCode = 1; else { prove("pictures", "tests/plays/speed.cjs", out); }
