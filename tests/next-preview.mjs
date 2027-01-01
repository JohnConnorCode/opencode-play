/* The preview for the family: nobody gets anything without the secret word, and with it only the app. node --test tests/next-preview.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import http from "node:http";
import path from "node:path";
const root = path.resolve(import.meta.dirname, "..");
// As it was typed: a browser would tidy up a path like /../ before it asks.
const ask = (port, p, headers = {}, method = "GET") => new Promise((yes, no) => http.request({ host: "127.0.0.1", port, path: p, method, headers }, (r) => { let n = 0; r.on("data", (d) => (n += d.length)); r.on("end", () => yes({ code: r.statusCode, head: r.headers, n })); }).on("error", no).end());
test("only with the secret word, only the app's own files, and nothing twice", async (t) => {
  const p = spawn("node", [path.join(root, "scripts/next-preview.mjs"), "0"], { env: { ...process.env, KEY: "" } }); t.after(() => p.kill());
  const [, port, key] = await new Promise((yes, no) => { let all = ""; p.stdout.on("data", (d) => { all += d; const m = all.match(/127\.0\.0\.1:(\d+)\/([0-9a-f]{12})\//); if (m) yes(m); }); p.on("exit", () => no(new Error("it stopped: " + all))); });
  for (const bad of ["/", "/next/index.html", "/000000000000/next/index.html", `/${key}/README.md`, `/${key}/scripts/next-preview.mjs`, `/${key}/next/../package.json`, `/${key}/next/%2e%2e/index.html`, `/${key}/next/README.md`, `/${key}/next/nothing.js`, `/${key}/next/engine`]) assert.equal((await ask(port, bad)).code, 404, bad);
  assert.equal((await ask(port, `/${key}/next/index.html`, {}, "POST")).code, 405); assert.equal((await ask(port, `/${key}/`)).head.location, `/${key}/next/`);
  const page = await ask(port, `/${key}/next/`); assert.equal(page.code, 200); assert.match(page.head["content-type"], /html/);
  const engine = `/${key}/next/engine/three.js`, whole = await ask(port, engine), small = await ask(port, engine, { "accept-encoding": "gzip, br" }); assert.ok(small.n < whole.n / 3, `${whole.n} → ${small.n}`); assert.equal((await ask(port, engine, { "if-none-match": whole.head.etag })).code, 304);
});
