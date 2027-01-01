/* scripts/next-release.mjs writes the complete list and the SHA-256 of each file.
   Only a finished release takes over. Content shared by games or versions lives on disk once. */
const VERSION = "dev", FILES = {};
const SET = "aury-set-" + VERSION, LIST = "/list", STORE = "aury-files";
const sets = async () => (await caches.keys()).filter((k) => k.startsWith("aury-set-") && k !== SET);
const name = (url) => new URL(url, location.origin).pathname.replace(/(\/index)?\.html$/, "").replace(/(.)\/$/, "$1") || "/";
const key = (sum) => "/file/" + encodeURIComponent(sum);
const unique = new Map(Object.entries(FILES).map(([path, sum]) => [key(sum), path]));
let progress = 0, saving;
async function tell(state, client) {
  const who = client ? [client] : await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  for (const c of who) c.postMessage?.({ type: "aury", version: VERSION, state, progress });
}

async function download(path, sum) {
  const stop = new AbortController(), late = setTimeout(() => stop.abort(), 45000);
  try {
    const r = await fetch(path, { cache: "no-cache", integrity: "sha256-" + sum, signal: stop.signal });
    if (r.status !== 200) throw new Error(path);
    // Drop the original URL. Reused modules must resolve relative imports in their new folder.
    return new Response(await r.blob(), { headers: { "Content-Type": r.headers.get("content-type") || "application/octet-stream" } });
  } finally { clearTimeout(late); }
}

async function save() {
  const box = await caches.open(STORE);
  const have = new Set((await box.keys()).map((r) => new URL(r.url || r, location.origin).pathname));
  const todo = [...unique].filter(([k]) => !have.has(k)), total = todo.length;
  if (!total && await (await caches.open(SET)).match(LIST)) return;
  let done = 0, failed;
  progress = 0;
  if (total) await tell("saving");
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (!failed && todo.length) {
      const [k, path] = todo.pop();
      try {
        await box.put(k, await download(path, FILES[path]));
        const percent = Math.floor(++done * 100 / total);
        if (percent >= progress + 2 && percent < 100) { progress = percent; await tell("saving"); }
      } catch (e) { failed ||= e; }
    }
  }));
  if (failed) throw failed;
  await (await caches.open(SET)).put(LIST, new Response(JSON.stringify(FILES)));
}
function ensure() {
  return saving ||= save().catch(async (e) => {
    await tell(e.name === "QuotaExceededError" ? "full" : "failed");
    throw e;
  }).finally(() => { saving = null; });
}
self.addEventListener("install", (e) => e.waitUntil(ensure().then(() => self.skipWaiting())));
self.addEventListener("message", (e) => {
  if (e.data === "check files") e.waitUntil(ensure().then(() => tell("ready", e.source)).catch(() => {}));
});

self.addEventListener("activate", (e) => e.waitUntil((async () => {
  const old = await sets(), keep = new Set(unique.keys());
  // Keep the preceding release for a game already open, including its lazy imports.
  let previous;
  for (const k of old.reverse()) {
    const list = await (await caches.open(k)).match(LIST);
    if (!previous && list) {
      previous = k;
      for (const sum of Object.values(await list.json())) keep.add(key(sum));
    } else if (list || k !== old[0]) await caches.delete(k);
  }
  const box = await caches.open(STORE);
  for (const r of await box.keys()) if (!keep.has(new URL(r.url || r, location.origin).pathname)) await box.delete(r);
  await self.clients.claim();
  // Only the original, pre-3D start page needs a one-time migration. Never reload a game.
  if (old.length && !previous) for (const c of await self.clients.matchAll({ type: "window" })) if (name(c.url) === "/") c.navigate?.("/").catch(() => {});
  await tell("ready");
})()));

// A game left open across an update may ask for many more modules from its folder.
let preceding;
async function previousFiles() {
  for (const k of await sets()) {
    const list = await (await caches.open(k)).match(LIST);
    if (list) return list.json();
  }
  return {};
}

// Audio elements on phones often request part of a clip, even on the first play.
async function partial(r, range) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!match || !(match[1] || match[2])) return r;
  const blob = await r.blob(), n = blob.size;
  const start = match[1] ? Number(match[1]) : Math.max(0, n - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(n - 1, Number(match[2])) : n - 1;
  if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + n } });
  return new Response(blob.slice(start, end + 1, blob.type), { status: 206, headers: {
    "Accept-Ranges": "bytes", "Content-Range": `bytes ${start}-${end}/${n}`, "Content-Length": String(end - start + 1)
  } });
}
async function serve(request, path) {
  const sum = FILES[path] || (await (preceding ||= previousFiles()))[path];
  const box = await caches.open(STORE);
  let r = sum && await box.match(key(sum));
  if (!r && FILES[path]) {
    r = await download(path, sum);
    await box.put(key(sum), r.clone()).catch(() => {}); // Play online even on a full tablet.
  }
  if (!r) r = await caches.match(path); // Older releases stored files by URL.
  if (!r) return fetch(request);
  return request.headers.has("range") ? partial(r, request.headers.get("range")) : r;
}
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url), path = name(url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  if (path === "/report") return e.respondWith(Response.redirect(new URL("/grownups" + url.search, url), 307));
  if (FILES[path] || path.startsWith("/r/")) e.respondWith(serve(e.request, path));
});
