/* A finished site folder (scripts/next-release.mjs) as the live site serves it: short page names, redirects, headers. Only for this computer; with KEY=<file> also for a phone on the same Wi-Fi.
   node scripts/next-serve.mjs <folder> [port]      SLOW=300: every answer that many milliseconds later. The folder may be swapped while it runs: DIR in a file, node scripts/next-serve.mjs @file
   KEY=<file>: also on the Wi-Fi, only to machines at home and only to someone who once opened the whole address: it holds the secret word kept in that file, and from then on a cookie carries it. Nothing goes online.
   WIFI_ONLY=en0 with an existing KEY adds just the phone listener to a running Mac preview. */
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";
const TYPES = { html: "text/html; charset=utf-8", js: "text/javascript", css: "text/css", json: "application/json", webmanifest: "application/manifest+json", mp3: "audio/mpeg", woff2: "font/woff2", png: "image/png", jpg: "image/jpeg", webp: "image/webp", svg: "image/svg+xml", glb: "model/gltf-binary" }, small = new Map();
const home = (ip = "") => /^(::ffff:)?(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)|^::1$/.test(ip);
export function serve(dir, { slow = 0, shut = () => false, word = "" } = {}) {
  const base = () => path.resolve(dir.startsWith("@") ? fs.readFileSync(dir.slice(1), "utf8").trim() : dir);
  return http.createServer(async (q, r) => {
    if (word) {
      if (!home(q.socket.remoteAddress)) return void q.socket.destroy();
      if (q.url === `/${word}` || q.url === `/${word}/`) return void r.writeHead(302, { location: "/", "set-cookie": `word=${word}; Path=/; Max-Age=2592000; HttpOnly; SameSite=Lax`, "cache-control": "no-store" }).end();
      if (!(q.headers.cookie || "").split("; ").includes("word=" + word)) return void r.writeHead(404, { "cache-control": "no-store" }).end();
    }
    let url;
    try { url = decodeURIComponent(q.url.split("?")[0]); } catch { return void r.writeHead(400).end(); }
    if (url.includes("\0")) return void r.writeHead(400).end();
    const root = base(), site = JSON.parse(fs.readFileSync(path.join(root, "vercel.json"), "utf8")), ask = q.url.includes("?") ? q.url.slice(q.url.indexOf("?")) : ""; if (slow) await new Promise((f) => setTimeout(f, slow)); if (shut(url)) return void q.socket.destroy();
    const rx = (s) => new RegExp("^" + s.replace(/:(\w+)/g, "([^/]+)") + "$"), go = (to, code = 308) => void r.writeHead(code, { location: to + ask }).end(), to = (site.redirects || []).find((x) => rx(x.source).test(url)); if (to) return go(to.destination, 307);
    if (/\.html$/.test(url)) return go(url.replace(/(\/index)?\.html$/, "") || "/"); if (url.length > 1 && url.endsWith("/")) return go(url.slice(0, -1));
    const file = [url, url + ".html", path.join(url, "index.html")].map((x) => path.join(root, x)).find((x) => x.startsWith(root + path.sep) && fs.existsSync(x) && fs.statSync(x).isFile()); if (!file || /(^|\/)\.|vercel\.json$/.test(path.relative(root, file))) return void r.writeHead(404).end("not here");
    const head = { "content-type": TYPES[path.extname(file).slice(1)] || "application/octet-stream", "cache-control": "public, max-age=0, must-revalidate" }; for (const h of site.headers || []) if (rx(h.source).test(url)) for (const x of h.headers) head[x.key.toLowerCase()] = x.value;
    let body = fs.readFileSync(file); head.etag = `"${body.length}-${Math.round(fs.statSync(file).mtimeMs)}"`; if (q.headers["if-none-match"] === head.etag) return void r.writeHead(304, head).end();
    if (/text|json/.test(head["content-type"]) && /\bgzip\b/.test(q.headers["accept-encoding"] || "")) { if (!small.has(file + head.etag)) small.set(file + head.etag, zlib.gzipSync(body)); body = small.get(file + head.etag); head["content-encoding"] = "gzip"; }
    r.writeHead(200, { ...head, "content-length": body.length }); r.end(q.method === "HEAD" ? undefined : body);
  });
}
export function wifiAddress(interfaces, device) {
  const entries = device ? interfaces[device] || [] : Object.values(interfaces).flat();
  return entries.find((a) => a.family === "IPv4" && !a.internal && home(a.address))?.address;
}
if (import.meta.filename === process.argv[1]) {
  const [, , dir, port = "4191"] = process.argv, keep = process.env.KEY, device = process.env.WIFI_ONLY;
  if (keep && !device && !fs.existsSync(keep)) fs.writeFileSync(keep, crypto.randomBytes(6).toString("hex"), { mode: 0o600 });
  const word = keep ? fs.readFileSync(keep, "utf8").trim() : "";
  if ((device || keep) && !word) throw new Error("A phone preview needs a nonempty KEY file");
  const listen = (name, ip) => serve(dir, { slow: +process.env.SLOW || 0, word }).listen(+port, ip, function () { console.log(`${name}: http://${ip}:${this.address().port}/${word}`); });
  if (!device) listen("Mac", "127.0.0.1");
  if (word) {
    let phone;
    const follow = () => {
      const ip = wifiAddress(os.networkInterfaces(), device);
      if (phone?.address()?.address === ip) return;
      phone?.close();
      phone = ip && listen("phone or iPad", ip);
      phone?.once("error", (e) => console.error("Phone preview:", e.message));
    };
    follow();
    setInterval(follow, 5000);
  }
}
