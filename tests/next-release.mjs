/* The finished site, put together in a folder of its own and looked at without a browser: everything is there, the pages from before keep their addresses, the start is light, and one version never mixes with another. node --test tests/next-release.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import crypto from "node:crypto";
import zlib from "node:zlib";
import { serve } from "../scripts/next-serve.mjs";
const root = path.resolve(import.meta.dirname, ".."), dir = fs.mkdtempSync(path.join(os.tmpdir(), "site-")), site = process.env.PREVIEW_OUT || path.join(dir, "site");
const made = JSON.parse(execFileSync("node", [path.join(root, "scripts/next-release.mjs"), site], { env: { ...process.env, DRAFT: "1" }, encoding: "utf8", maxBuffer: 1 << 26 })), file = (f) => fs.readFileSync(path.join(site, f), "utf8"), at = `/r/${made.version}/`;
test.after(() => fs.rmSync(dir, { recursive: true, force: true }));

test("nothing is missing, and nothing lies there that is not for him", () => {
  assert.deepEqual(made.missing, []);
  for (const f of ["before.html", "spell.html", "record.html", "own-sounds.js", "solar.html", "garage.html", "manifest.webmanifest", "icons/apple-180.png", "sw.js"]) assert.ok(fs.existsSync(path.join(site, f)), f);
  const kept = fs.readdirSync(path.join(site, "next"), { recursive: true }).map(String).sort(); assert.deepEqual(kept.filter((f) => !f.startsWith("sounds")), ["engine", "engine/grow.js", "engine/pull.js"], "two files for the earlier pages, at the address they ask"); assert.deepEqual(kept.filter((f) => f.startsWith("sounds/")), fs.readdirSync(path.join(root, "next/sounds")).filter((f) => f.endsWith(".mp3")).map((f) => "sounds/" + f).sort(), "the engine and the crashes of the Races and the Garage, where hand.js asks for them"); assert.equal(fs.readFileSync(path.join(site, "next/engine/grow.js"), "utf8"), fs.readFileSync(path.join(site, at, "engine/grow.js"), "utf8"));
  for (const f of ["tests", "scripts", "docs", ".git", ".env.local", at + "README.md", at + "sw.js"]) assert.ok(!fs.existsSync(path.join(site, f)), f);
  assert.deepEqual(fs.readdirSync(site).filter((f) => /\.md$/i.test(f)), [], "his father's orders and our notes are nobody else's"); assert.ok(fs.existsSync(path.join(root, "CLAUDE.md")), "looked for the wrong name");
  assert.match(file("models/README.md"), /CC BY 4\.0/, "the credit its licence asks for");
  assert.doesNotMatch(file("index.html"), /127\.0\.0\.1|localhost/);
});
test("the first screen is light: what has to arrive before he sees it", () => {
  const list = [...file("index.html").matchAll(/rel="modulepreload" href="([^"]+)"/g)].map((m) => m[1]), kb = [...list, "app.css"].reduce((n, f) => n + zlib.gzipSync(fs.readFileSync(path.join(site, at, f))).length, 0) / 1024;
  assert.ok(list.length <= 48, list.length + " files"); assert.ok(kb < 430, Math.round(kb) + " kB on the way");
});
test("the site answers as the live one does: short names, his progress, the old addresses, what may be kept for ever", async () => {
  const s = serve(site).listen(0, "127.0.0.1"); await new Promise((f) => s.once("listening", f)); const get = (u) => fetch(`http://127.0.0.1:${s.address().port}${u}`, { redirect: "manual" });
  for (const [u, what] of [["/", at], ["/grownups", at + "grownups/"]]) { const r = await get(u); assert.equal(r.status, 200); assert.match(await r.text(), new RegExp(`<base href="${what}"`)); }
  for (const [u, to] of [["/report", "/grownups"], ["/report.html", "/report"], ["/grownups/", "/grownups"], ["/index.html", "/"]]) { const r = await get(u); assert.ok([307, 308].includes(r.status)); assert.equal(r.headers.get("location"), to); }
  for (const u of ["/spell", "/record", "/before", "/solar"]) assert.equal((await get(u)).status, 200, u);
  assert.match((await get(at + "app.js")).headers.get("cache-control"), /immutable/); assert.doesNotMatch((await get("/sw.js")).headers.get("cache-control"), /immutable/); assert.equal((await get("/")).headers.get("x-robots-tag"), "noindex, nofollow"); assert.equal((await get("/vercel.json")).status, 404); s.close();
});
test("every link of the two pages leads to something that is there", () => {
  for (const [f, base] of [["index.html", at], ["grownups/index.html", at + "grownups/"]]) for (const [, u] of file(f).matchAll(/<(?:a|link|script)[^>]* (?:href|src)="([^"#]+)"/g)) { const p = new URL(u, "http://x" + base).pathname; assert.ok([p, p + ".html", p + "/index.html"].some((x) => { const y = path.join(site, x); return fs.existsSync(y) && fs.statSync(y).isFile(); }), `${f}: ${u}`); }
});

/* ---------- sw.js in a made-up browser: several versions, one device ---------- */
function device() {
  const boxes = new Map(), box = (k) => { const b = boxes.get(k) || boxes.set(k, new Map()).get(k); return { match: async (x) => b.get(x)?.clone(), put: async (x, r) => void b.set(x, r), keys: async () => [...b.keys()], delete: async (x) => b.delete(x) }; };
  const caches = { keys: async () => [...boxes.keys()], delete: async (k) => boxes.delete(k), open: async (k) => box(k), match: async (x) => { for (const b of boxes.values()) if (b.has(x)) return b.get(x).clone(); } };
  const me = { boxes, windows: [], went: [], net: async (p) => new Response("net " + p) };
  me.worker = (code) => {
    const on = {}, w = { skipped: false, asked: [] }, self = { registration: {}, addEventListener: (k, f) => (on[k] = f), skipWaiting: () => (w.skipped = true), clients: { claim: async () => (w.claimed = true), matchAll: async () => me.windows.map((u) => ({ url: "https://a.b" + u, visibilityState: "visible", navigate: (to) => { me.went.push(u + " > " + to); return w.over; } })) } }; // As in a real browser: the page it opens comes only when "activate" is over.
    const fetch = async (p, how) => { const u = new URL(p.url || p, "https://a.b"); w.asked.push(u.pathname); return me.net(u.pathname, w, how?.signal); };
    vm.runInNewContext(code, { self, caches, location: { origin: "https://a.b" }, URL, Set, Map, Date, Promise, Object, Array, JSON, setTimeout: (f, ms) => setTimeout(f, ms / (me.quick || 1)), clearTimeout, AbortController, console, Response, fetch });
    const run = async (k) => { let over, late; w.over = new Promise((f) => (over = f)); const l = []; on[k]?.({ waitUntil: (p) => l.push(p) }); await Promise.race([Promise.all(l), new Promise((_, no) => (late = setTimeout(() => no(new Error(k + " waits for itself")), 2000)))]).finally(() => clearTimeout(late)); over(); }; w.install = () => run("install"); w.activate = () => run("activate");
    w.get = async (u, page = false, range = "") => { let r; const l = []; on.fetch({ request: { url: "https://a.b" + u, method: "GET", mode: page ? "navigate" : "cors", headers: new Headers(range ? { range } : {}) }, clientId: "c", resultingClientId: "d", respondWith: (p) => (r = p), waitUntil: (p) => l.push(Promise.resolve(p).catch(() => {})) }); const a = await r; if (range) return a; await Promise.all(l); return a && a.type !== "error" ? a.text() : undefined; };
    return w;
  };
  return me;
}
const code = (version, files) => fs.readFileSync(path.join(root, "next/sw.js"), "utf8").replace('VERSION = "dev", FILES = {}', () => `VERSION = "${version}", FILES = ${JSON.stringify(files)}`), dead = async () => { throw new Error("no internet"); };
const games = { "/spell": "s", "/learn-core.js": "l" };
const ONE = { ...games, "/": "p1", "/grownups": "g1", "/r/one/app.js": "a1", "/r/one/three.js": "t", "/r/audio/x.mp3": "x" }, TWO = { ...games, "/": "p2", "/grownups": "g1", "/r/two/app.js": "a2", "/r/two/three.js": "t", "/r/audio/x.mp3": "x" };

test("from the app before this one to this one: the start page changes at once, a game he is in goes on, and nothing of his is touched", async () => {
  const d = device(), was = fs.readFileSync(path.join(root, "sw.js"), "utf8"); d.windows = ["/", "/spell"]; const old = d.worker(was); await old.install(); await old.activate(); assert.match(await old.get("/spell", true), /net \/spell/);
  const now = d.worker(code("one", ONE)); await now.install(); assert.equal(now.skipped, true); await now.activate(); assert.ok(now.claimed); assert.deepEqual(d.went, ["/ > /"]);
  assert.equal(await now.get("/learn-core.js"), "net /learn-core.js", "the game he is in still gets its files"); d.net = dead; assert.equal(await now.get("/", true), "net /"); assert.equal(await now.get("/r/one/app.js"), "net /r/one/app.js"); assert.equal(await now.get("/spell", true), "net /spell", "the older pages work without internet as before");
});
test("a line that never answers: no request stays open for ever, so the next version, or today's, can take over", async () => {
  const d = device(), now = d.worker(code("one", ONE)); await now.install(); await now.activate(); await now.get("/spell", true); d.quick = 50; d.net = (p, w, signal) => new Promise((_, no) => signal?.addEventListener("abort", () => no(new Error("too late"))));
  const soon = (p) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("still open")), 1500))]);
  assert.equal(await soon(now.get("/", true)), "net /"); assert.equal(await soon(now.get("/spell", true)), "net /spell"); const update = d.worker(code("two", TWO)); await assert.rejects(soon(update.install()), /too late/); assert.equal(update.skipped, false);
});
test("a new version: only what changed is fetched, an open page keeps its own files, and the one before the last goes", async () => {
  const d = device(), a = d.worker(code("one", ONE)); await a.install(); await a.activate(); d.windows = ["/"]; const b = d.worker(code("two", TWO)); await b.install(); await b.activate();
  assert.deepEqual(b.asked.sort(), ["/", "/r/two/app.js"]); assert.deepEqual(d.went, [], "no page loads again under his finger"); assert.equal(await b.get("/r/one/app.js"), "net /r/one/app.js"); assert.equal(await b.get("/r/two/three.js"), "net /r/one/three.js", "the same file under its new name");
  const c = d.worker(code("three", { "/": "p3" })); await c.install(); await c.activate(); assert.deepEqual([...d.boxes.keys()].filter((k) => k.startsWith("aury-set-")), ["aury-set-two", "aury-set-three"]);
});
test("a file that does not arrive: the old version stays, and the next time it goes on from there", async () => {
  const d = device(), a = d.worker(code("one", ONE)); await a.install(); await a.activate(); d.net = async (p) => (p.includes("app") ? new Response("", { status: 500 }) : new Response("net " + p));
  const b = d.worker(code("two", TWO)); await assert.rejects(b.install()); assert.equal(b.skipped, false); d.net = async (p) => new Response("net " + p); const again = d.worker(code("two", TWO)); await again.install(); assert.ok(!again.asked.includes("/r/two/three.js")); assert.equal(again.skipped, true);
});
test("even a fast connection cannot substitute a new page before the rest of the release is ready", async () => {
  const d = device(), a = d.worker(code("one", ONE)); await a.install(); await a.activate(); d.net = async () => new Response("newer"); assert.equal(await a.get("/", true), "net /"); assert.equal(await a.get("/grownups/", true), "net /grownups"); assert.equal(await a.get("/?kept", true), "net /");
  d.net = () => new Promise(() => {}); const t = Date.now(); let r; const race = a.get("/", true); r = await Promise.race([race, new Promise((f) => setTimeout(() => f("too late"), 2000))]); assert.equal(r, "net /"); assert.ok(Date.now() - t < 1500); d.net = async () => new Response("", { status: 503 }); assert.equal(await a.get("/", true), "net /");
});
test("the complete game library, standalone launch and install controls ship together", () => {
  const manifest = JSON.parse(file("manifest.webmanifest"));
  assert.deepEqual([manifest.id, manifest.scope, manifest.start_url, manifest.display], ["/", "/", "/", "standalone"]);
  const files = JSON.parse(file("sw.js").match(/FILES = (\{.*\});/)[1]);
  for (const p of ["/", "/grownups", "/before", "/run", "/garage", "/solar", "/earth", "/spell", "/body", "/words", "/record", "/story-robot", "/survival", "/install.js", "/manifest.webmanifest", "/models/body-atlas.glb.gz", "/textures/earth-day-hires.jpg", "/icons/apple-180.png", ...manifest.icons.map((i) => i.src)]) assert.ok(files[p], p);
  for (const page of ["index.html", "grownups/index.html"]) {
    assert.match(file(page), /rel="manifest" href="\/manifest.webmanifest" crossorigin="use-credentials"/);
    assert.match(file(page), /<script src="\/install.js" defer>/);
  }
  for (const [url, sum] of Object.entries(files)) {
    const f = url === "/" ? "index.html" : url === "/grownups" ? "grownups/index.html" : path.extname(url) ? url : url + ".html";
    const content = fs.readFileSync(path.join(site, f));
    assert.equal(crypto.createHash("sha256").update(content).digest("base64"), sum, f);
    if (f.endsWith(".html")) assert.doesNotMatch(content.toString(), /<script[^>]+src="https?:/);
  }
  for (const f of fs.readdirSync(site, { recursive: true })) {
    if (!/\.(html|css|js|mp3|webp|png|jpg|gz|glb|woff2)$/.test(f) || f === "sw.js") continue;
    const url = "/" + f.replace(/(\/index)?\.html$/, "").replace(/^index$/, "");
    assert.ok(files[url], "missing offline " + url);
  }
});
test("duplicate files, short links, query strings and partial audio work offline before a game is visited", async () => {
  const d = device(), a = d.worker(code("one", { ...ONE, "/audio/x.mp3": "x" }));
  await a.install(); await a.activate(); d.net = dead;
  assert.equal(a.asked.filter((p) => p.endsWith("x.mp3")).length, 1);
  assert.equal(await a.get("/spell.html?word=cat", true), "net /spell");
  assert.equal(await a.get("/grownups/index.html", true), "net /grownups");
  assert.equal(await a.get("/index.html", true), "net /");
  const clip = await a.get("/r/audio/x.mp3", false, "bytes=0-2");
  assert.equal(clip.status, 206); assert.equal(await clip.text(), "net"); assert.match(clip.headers.get("content-range"), /^bytes 0-2\//);
  assert.equal(await (await a.get("/audio/x.mp3", false, "bytes=-3")).text(), "mp3");
  assert.equal((await a.get("/audio/x.mp3", false, "bytes=999-")).status, 416);
  assert.equal(await a.get("/audio/x.mp3", false), "net /audio/x.mp3");
});
