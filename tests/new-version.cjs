/* How a new version comes in (sw.js), without a browser: it waits through every game, comes in on the start page, never mixes two versions, and cleans up later.
   On December 23 a menu of choices appeared, loaded again and lost most of its choices under his finger, because a new version took over the open page. */
const { test } = require("node:test");
const fs = require("fs"), vm = require("vm"), assert = require("node:assert"), SW = fs.readFileSync(__dirname + "/../sw.js", "utf8"), version = (name) => SW.replace(/RELEASE = "[^"]*"/, `RELEASE = "${name}"`);
const boxes = new Map(); // The device's caches, shared by all versions.
const caches = { keys: async () => [...boxes.keys()], delete: async (k) => boxes.delete(k), match: async () => undefined, open: async (k) => { if (!boxes.has(k)) boxes.set(k, new Map()); const b = boxes.get(k); return { match: async (x) => b.get(x), put: async (x, r) => void b.set(x, r), keys: async () => [...b.keys()] }; } };
function worker(code, serve, windows) {
  const on = {}, me = { skipped: false, claimed: false, now: 1e12 }, reg = { installing: null, waiting: null };
  const self = { registration: reg, addEventListener: (k, f) => (on[k] = f), skipWaiting: () => (me.skipped = true), clients: { claim: async () => (me.claimed = true), matchAll: async () => windows() } };
  class FakeDate extends Date { static now() { return me.now; } }
  vm.runInNewContext(code, { self, caches, location: { origin: "https://a.b" }, URL, Set, Date: FakeDate, Promise, setTimeout, console, Response: class { constructor(b) { this.b = b; } static redirect() {} static error() {} }, fetch: async (p) => ({ ok: true, status: 200, redirected: false, body: serve + " " + (p.url || p), clone() { return this; }, headers: { get: () => "" } }) });
  me.reg = reg;
  const run = async (k, e = {}) => { let w = []; on[k]?.({ waitUntil: (p) => w.push(p), ...e }); await Promise.all(w); };
  me.install = () => run("install"); me.activate = () => run("activate"); me.message = (data, url) => run("message", { data, source: { url } });
  me.fetch = async (url, { page = false, from = "", to = "" } = {}) => { let r, w = []; on.fetch({ request: { url: "https://a.b" + url, method: "GET", mode: page ? "navigate" : "no-cors", headers: { has: () => false } }, clientId: page ? "" : from, resultingClientId: to, respondWith: (p) => (r = p), waitUntil: (p) => w.push(Promise.resolve(p)) }); const a = await r; await Promise.all(w); return a?.body; };
  return me;
}
const see = (...urls) => () => urls.map((u) => ({ url: "https://a.b" + u.replace("~", ""), visibilityState: u[0] === "~" ? "hidden" : "visible" }));
test("a new version waits in a game, comes in on the start page, and never mixes with the old one", async () => {
  let windows = see("/spell"); const W = () => windows();
  const old = worker(version("one"), "OLD", W); await old.install(); await old.activate(); assert.equal(await old.fetch("/spell.html", { page: true }), "OLD /spell");
  const neu = worker(version("two"), "NEW", W);
  // It arrives while he is in a game: it waits, whatever the old page asks for.
  await neu.install(); assert.equal(neu.skipped, false, "in a game it waits"); await neu.message("use the new release", "https://a.b/spell"); assert.equal(neu.skipped, false, "an old page can not swap a game away");
  // Back on the start page it comes in. A second, hidden window does not hold it up.
  windows = see("/", "~/numbers"); await neu.message("use the new release", "https://a.b/"); assert.equal(neu.skipped, true, "on the start page it comes in");
  await neu.activate(); assert.ok(neu.claimed); assert.equal(boxes.size, 2, "nothing is thrown away in the moment of the change");
  // A page that was opening just then gets the rest of its own files; a page opened after it gets only new ones.
  assert.equal(await neu.fetch("/spell.js", { from: "page-of-the-old" }), "OLD /spell.js"); assert.equal(await neu.fetch("/spell", { page: true, to: "p2" }), "NEW /spell"); assert.equal(await neu.fetch("/spell.js", { from: "p2" }), "NEW /spell.js");
  assert.equal(boxes.size, 2 + 0, "still both"); neu.now += 31000; await neu.fetch("/", { page: true, to: "p3" }); await new Promise((r) => setTimeout(r, 20)); assert.equal([...boxes.keys()].filter((k) => k.startsWith("aury-set-")).length, 1, "later the old set goes"); assert.equal(await neu.fetch("/spell.js", { from: "anyone" }), "NEW /spell.js");
  // It arrives while the start page is open: in at once, without a word from the page.
  windows = see("/index.html"); const next = worker(version("three"), "NEXT", W); await next.install(); assert.equal(next.skipped, true, "on the start page a new one comes in at once");
  // While another version is being fetched or waits, nobody throws its files away.
  boxes.set("aury-set-later", new Map()); neu.reg.waiting = {}; await neu.fetch("/", { page: true, to: "p4" }); assert.ok(boxes.has("aury-set-later")); neu.reg.waiting = null; await neu.fetch("/", { page: true, to: "p5" }); await new Promise((r) => setTimeout(r, 20)); assert.ok(!boxes.has("aury-set-later"));
});
test("no page loads again by itself, and every menu waits until it is complete", () => {
  const read = (f) => fs.readFileSync(`${__dirname}/../${f}`, "utf8");
  assert.doesNotMatch(read("offline.js"), /location\.reload|controllerchange/);
  for (const page of ["spell", "read", "numbers"]) assert.match(read(page + ".html"), /<main id="menu" class="menu" hidden>/, page);
  for (const id of ["worlds", "openRoad", "openName", "openMagic", "openBook", "openBuild"]) assert.doesNotMatch(read("spell.html").match(new RegExp(`<[^>]*id="${id}"[^>]*>`))[0], /hidden/, `${id} is there for him`);
});
