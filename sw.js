/* Keeps the app working without internet.
   The games and their code: one complete set per release, so old and new files never mix.
   Other pages: the newest from the internet, the kept copy when there is none.
   Pictures, sounds and models: the kept copy first, refreshed behind the scenes. */
const RELEASE = "52170553a3"; // Written by scripts/stamp-offline.cjs; tests/learn.cjs fails when it is out of date.
const SET = "aury-set-" + RELEASE, PAGES = "aury-pages", MEDIA = "aury-media";
const FIRST = ["/", "/spell", "/read", "/lesson", "/record", "/numbers", "/words", "/math", "/report",
  "/learn.css", "/way-home.css", "/home.css", "/home-planet.css", "/adventures.css", "/report.css", "/words.css", "/math.css",
  "/data/learn-words.js", "/data/learn-read.js", "/data/learn-lines.js", "/data/learn-facts.js", "/data/learn-worlds.js", "/data/learn-voice-manifest.js", "/data/letter-shapes.js", "/data/reading-words.js", "/data/reading-lines.js", "/data/word-voice-manifest.js", "/data/math-voice-manifest.js",
  "/learn-logic.js", "/next/engine/grow.js", "/next/engine/pull.js", "/learn-light.js", "/learn-3d.js", "/learn-stage.js", "/learn-core.js", "/learn-back.js", "/learn-know.js", "/learn-flow.js", "/learn-path.js", "/own-sounds.js", "/record.js", "/record.css", "/lesson-scene.js", "/lesson-robot.js", "/lesson-truck.js", "/lesson-gift.js", "/lesson-dino.js", "/lesson-digger.js", "/lesson-barn.js", "/lesson-base.js", "/lesson-story.js", "/book", "/book.js", "/book.css", "/lesson.js", "/lesson.css", "/run", "/run.css", "/hand.js", "/run.js", "/learn-run.js", "/run-world.js", "/run-drive.js", "/toy-kit.js", "/toy-max.js", "/toy-dragon.js", "/toy-jet.js", "/toy-rex.js", "/toy-scoop.js", "/big-stage.js", "/garage", "/garage.css", "/garage.js", "/garage-world.js", "/audio/path/sit.mp3", "/audio/path/nap.mp3", "/audio/path/sip.mp3", "/audio/path/tap.mp3", "/audio/path/tin.mp3", "/audio/path/tip.mp3", "/audio/path/pit.mp3", "/audio/path/pan.mp3", "/audio/path/pin.mp3", "/audio/path/ant.mp3", "/audio/path/pip-sat-in-a-pan.mp3", "/audio/path/pip-sat-in-a-tin.mp3", "/audio/path/pip-sat-at-a-tap.mp3", "/audio/path/an-ant-sat-in-a-pan.mp3", "/audio/path/an-ant-sat-in-a-tin.mp3", "/audio/path/an-ant-sat-at-a-tap.mp3", "/audio/path/a-pin-sat-in-a-pan.mp3", "/audio/path/a-pin-sat-in-a-tin.mp3", "/audio/path/sit-pip-in-a-pan.mp3", "/audio/path/sit-pip-in-a-tin.mp3", "/audio/path/sit-pip-at-a-tap.mp3", "/audio/path/sit-an-ant-in-a-pan.mp3", "/audio/path/sit-an-ant-in-a-tin.mp3", "/audio/path/sit-an-ant-at-a-tap.mp3", "/audio/path/tip-a-pin-in-a-pan.mp3", "/audio/path/tip-a-pin-in-a-tin.mp3", "/spell.js", "/letter-play.js", "/road-play.js", "/read.js", "/act-play.js", "/sound-play.js", "/hide-play.js", "/number-memory.js", "/number-play.js", "/numbers.js", "/report.js", "/offline.js",
  "/home.js", "/home-planet.js", "/home-scene.js", "/adventures.js", "/space-audio.js", "/vendor/three-r128.min.js",
  "/words-tracing.js", "/words-scene.js", "/words-voice.js", "/words.js", "/math-lessons.js", "/math-scene.js", "/math.js",
  "/fonts/grandstander.woff2", "/fonts/andika.woff2", "/fonts/andika-bold.woff2"];

// "/spell.html?word=cat" and "/spell" are one page.
const name = (url) => new URL(url, location.origin).pathname.replace(/\.html$/, "").replace(/^\/index$/, "/");
// A page that arrived by redirect can not be shown from a copy, so keep only what is in it.
const plain = async (r) => (r.redirected ? new Response(await r.blob(), { status: 200, headers: { "content-type": r.headers.get("content-type") } }) : r);
const store = (box, key, r) => box.put(key, r).catch(() => {}); // A full tablet still plays.

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const box = await caches.open(SET);
    await Promise.all(FIRST.map(async (path) => {
      const r = await fetch(path, { cache: "no-cache" });
      if (!r.ok) throw new Error(path); // All or nothing: the old set stays until the new one is complete.
      await box.put(path, await plain(r));
    }));
    if (await quiet()) self.skipWaiting();
  })());
});
// The new release takes over only while what he sees is the start page. In a game or a menu it waits until he is back there, or until the app is closed.
const quiet = async () => (await self.clients.matchAll({ type: "window", includeUncontrolled: true })).every((c) => c.visibilityState !== "visible" || name(c.url) === "/");
// The pages of older releases ask for it on every page and then load again under his finger ("use the new release"): only the start page gets it.
self.addEventListener("message", (e) => e.waitUntil((async () => { if (["a quiet moment", "use the new release"].includes(e.data) && (await quiet())) self.skipWaiting(); })()));
// A page that was opening in that very moment began with the old files, so it gets the rest of them from the old set too.
let changed = 0;
const ours = new Set(), before = async () => (await caches.keys()).filter((k) => k.startsWith("aury-set-") && k !== SET).reverse();
self.addEventListener("activate", (e) => { changed = Date.now(); e.waitUntil(self.clients.claim()); });
const settled = () => Date.now() - changed > 30000;
async function tidy() { if (settled() && !self.registration.installing && !self.registration.waiting) for (const key of await before()) await caches.delete(key); }

async function fresh(e) {
  const box = await caches.open(PAGES), key = name(e.request.url);
  const online = fetch(e.request).then(async (r) => {
    if (r.ok) e.waitUntil(store(box, key, await plain(r.clone())));
    return r;
  });
  e.waitUntil(online.catch(() => {}));
  // Never opened before and no internet: home, not the browser's error page.
  const kept = (await box.match(key)) || (e.request.mode === "navigate" ? null : undefined);
  if (!kept) return kept === null ? online.catch(async () => ((await caches.match("/")) ? Response.redirect("/", 302) : Response.error())) : online;
  const slow = new Promise((done) => setTimeout(() => done(kept), 4000)); // A connection that hangs is no connection.
  return Promise.race([online.catch(() => kept), slow]);
}
async function kept(e) {
  const box = await caches.open(MEDIA), key = new URL(e.request.url).pathname, copy = await box.match(key);
  if (copy && key.includes("/voice/")) return copy; // A new recording always has a new name.
  const online = fetch(e.request).then((r) => {
    if (r.status === 200) e.waitUntil(store(box, key, r.clone()));
    return r;
  });
  if (!copy) return online;
  e.waitUntil(online.catch(() => {})); // Show the kept one now, and have the newest ready next time.
  return copy;
}
async function inSet(e) {
  const key = name(e.request.url), page = e.request.mode === "navigate";
  if (!page && !settled() && "resultingClientId" in e && e.clientId && !ours.has(e.clientId)) for (const set of await before()) { const r = await (await caches.open(set)).match(key); if (r) return r; }
  return (await (await caches.open(SET)).match(key)) || fresh(e);
}
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.mode === "navigate") { ours.add(e.resultingClientId); e.waitUntil(tidy()); }
  if (e.request.method !== "GET" || url.origin !== location.origin || e.request.headers.has("range")) return;
  if (FIRST.includes(name(url))) return e.respondWith(inSet(e));
  const big = /\.(webp|png|jpe?g|svg|mp3|glb|gz|woff2)$/.test(url.pathname);
  e.respondWith(big ? kept(e) : fresh(e));
});
