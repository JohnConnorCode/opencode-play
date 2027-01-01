/* The finished site at home: with a secret word nobody gets anything until the whole address was opened once. node --test tests/next-serve.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { serve, wifiAddress } from "../scripts/next-serve.mjs";
test("the phone follows its Wi-Fi interface and never binds to a public or unrelated address", () => {
  const iface = (address) => [{ family: "IPv4", address, internal: false }];
  const net = { vpn: iface("10.0.0.1"), en0: iface("192.168.15.81") };
  assert.equal(wifiAddress(net, "en0"), "192.168.15.81");
  net.en0 = iface("10.136.151.174");
  assert.equal(wifiAddress(net, "en0"), "10.136.151.174");
  net.en0 = iface("203.0.113.1");
  assert.equal(wifiAddress(net, "en0"), undefined);
  delete net.en0;
  assert.equal(wifiAddress(net, "en0"), undefined);
});
const ask = (port, p, headers = {}) => new Promise((yes, no) => http.request({ host: "127.0.0.1", port, path: p, headers }, (r) => { let body = ""; r.on("data", (d) => (body += d)); r.on("end", () => yes({ code: r.statusCode, head: r.headers, body })); }).on("error", no).end());
const open = async (t, more) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "site-")); t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  for (const [f, body] of [["vercel.json", "{}"], ["index.html", "the world"], ["before.html", "the old start page"]]) fs.writeFileSync(path.join(dir, f), body);
  const s = serve(dir, more); t.after(() => s.close()); await new Promise((f) => s.listen(0, "127.0.0.1", f)); return s.address().port;
};
test("with the word: nothing before the whole address was opened, then every page, the earlier ones too", async (t) => {
  const word = "0123456789ab", port = await open(t, { word });
  for (const [p, cookie] of [["/", ""], ["/before", ""], ["/000000000000", ""], ["/", "word=000000000000"], ["/", "xword=" + word], [`/${word}x`, ""], [`/${word}/before`, ""]]) { const a = await ask(port, p, { cookie }); assert.deepEqual([a.code, a.body], [404, ""], p + " " + cookie); }
  const first = await ask(port, "/" + word); assert.deepEqual([first.code, first.head.location], [302, "/"]);
  const cookie = first.head["set-cookie"][0].split(";")[0];
  assert.equal((await ask(port, "/%zz", { cookie })).code, 400);
  assert.equal((await ask(port, "/", { cookie })).body, "the world"); assert.equal((await ask(port, "/before", { cookie: "a=b; " + cookie })).body, "the old start page");
  assert.equal((await ask(port, "/vercel.json", { cookie })).code, 404); assert.equal((await ask(port, "/%2e%2e/%2e%2e/etc/hosts", { cookie })).code, 404);
});
test("without the word it is as the live site", async (t) => { const port = await open(t); assert.equal((await ask(port, "/")).body, "the world"); });
