/* The new app from this Mac, for the family alone: to its own browser, and to a phone or an iPad on the same Wi-Fi. Nothing goes online.
   KEY=<file> node scripts/next-preview.mjs [port] [folder]      prints both addresses; Ctrl-C stops it
   Only the app's own files are served, only to machines at home, and only to someone who has the whole address: it holds a secret word, kept in KEY so that it stays the same. Tested in tests/next-preview.mjs. */
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";
const [port = "4182", root = path.resolve(import.meta.dirname, "..")] = process.argv.slice(2), keep = process.env.KEY, base = path.resolve(root);
if (keep && !fs.existsSync(keep)) fs.writeFileSync(keep, crypto.randomBytes(6).toString("hex"), { mode: 0o600 });
const key = keep ? fs.readFileSync(keep, "utf8").trim() : crypto.randomBytes(6).toString("hex"), FOLDERS = ["next/", "audio/learn/voice/", "fonts/"], TYPES = { html: "text/html; charset=utf-8", js: "text/javascript", css: "text/css", json: "application/json", mp3: "audio/mpeg", woff2: "font/woff2" }, small = new Map();
const home = (ip = "") => /^(::ffff:)?(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)|^::1$/.test(ip);
const answer = (q, r) => {
  const no = (code) => void r.writeHead(code, { "cache-control": "no-store" }).end(); if (!home(q.socket.remoteAddress)) return void q.socket.destroy(); if (q.method !== "GET" && q.method !== "HEAD") return no(405);
  let what; try { what = decodeURIComponent(q.url.split("?")[0]); } catch (_) { return no(400); }
  if (!what.startsWith(`/${key}/`)) return no(404); what = what.slice(key.length + 2); if (what === "" || what === "next") return void r.writeHead(302, { location: `/${key}/next/` }).end(); if (what.endsWith("/")) what += "index.html";
  const file = path.resolve(base, what), type = TYPES[path.extname(file).slice(1)], inside = path.relative(base, file).split(path.sep).join("/"); if (!type || !FOLDERS.some((f) => inside.startsWith(f))) return no(404);
  let s; try { s = fs.statSync(file); } catch (_) { return no(404); } if (!s.isFile()) return no(404);
  // Every visit asks whether something is new; what is not new is not sent again.
  const tag = `"${s.size}-${Math.round(s.mtimeMs)}"`, head = { "content-type": type, etag: tag, "cache-control": "no-cache", "referrer-policy": "no-referrer", "x-content-type-options": "nosniff", "x-robots-tag": "noindex" }; if (q.headers["if-none-match"] === tag) return void r.writeHead(304, head).end();
  let body = fs.readFileSync(file); if (/text|json/.test(type) && /\bgzip\b/.test(q.headers["accept-encoding"] || "")) { if (small.get(file)?.tag !== tag) small.set(file, { tag, body: zlib.gzipSync(body) }); body = small.get(file).body; head["content-encoding"] = "gzip"; }
  head["content-length"] = body.length; r.writeHead(200, head); r.end(q.method === "HEAD" ? undefined : body);
};
const wifi = Object.values(os.networkInterfaces()).flat().find((a) => a.family === "IPv4" && !a.internal && home(a.address))?.address;
for (const [name, ip] of [["Mac", "127.0.0.1"], ["phone or iPad", wifi]]) if (ip) { const s = http.createServer(answer); s.on("error", (e) => console.log(`${name}: ${e.message}`)); s.listen(+port, ip, () => console.log(`${name}: http://${ip}:${s.address().port}/${key}/`)); }
