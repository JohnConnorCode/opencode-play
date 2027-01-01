/* The robot story as a child alone meets it: he touches the page once, then only what the hand shows. Every page is read aloud word by word, the hand shows the way on, once more when he waits, and at the end he has the star. */
"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), open = require("./fake-page.cjs"), root = path.join(__dirname, "..");

test("a child alone, who only does what voice and hand tell him, hears the whole story and wins its star", async () => {
  const said = [], silent = [], run = (box, code, filename) => vm.runInContext(code, box, { filename }), read = (f) => fs.readFileSync(path.join(root, f), "utf8");
  const p = open("story-robot", { w: 390, h: 844, stubs: {
    "vendor/three-r128.min.js": () => {}, "adventures.js": () => {},
    // The page's own voice (learn-path.js), with an ear in place of the loudspeaker: each word takes a third of a second.
    "learn-path.js": (box) => {
      run(box, read("data/learn-voice-manifest.js"), "manifest"); const names = Object.fromEntries(Object.entries(box.LearnVoice.clips).map(([k, v]) => [v, k]));
      box.fetch = async (url) => { const id = path.basename(url, ".mp3"); if (!fs.existsSync(path.join(root, url))) { silent.push(id); throw new Error(url); } return { arrayBuffer: async () => names[id] }; };
      box.AudioContext = class { state = "running"; destination = {}; async resume() {} async decodeAudioData(x) { return x; } createBufferSource() { const n = { connect() {}, stop() { n.off = true; }, start() { said.push(n.buffer); box.setTimeout(() => n.off || n.onended(), 330); } }; return n; } };
      run(box, read("learn-path.js"), "learn-path.js");
    },
  } });
  const spot = (id, x) => (p.$(id).getBoundingClientRect = () => ({ left: x - 40, top: 660, width: 80, height: 80 })), at = { nextBtn: 300, finishBtn: 200 }; for (const id in at) spot(id, at[id]);
  run(p.box, read("story-robot.html").match(/<script>([\s\S]*?)<\/script>/)[1], "story-robot.html");
  const touch = (node) => { for (const e of ["pointerdown", "pointerup"]) (p.listeners[e] || []).forEach((f) => f({ target: node })); if (node.tagName === "BUTTON") node.click(); };
  const hand = () => p.document.querySelector(".pointing"), shows = () => Object.keys(at).find((id) => hand()?.style.translate === `${at[id]}px 700px`);
  touch(p.$("viewport"));
  for (let page = 1; page <= 6; page++) {
    said.length = 0; const text = p.$("lesson").querySelectorAll(".w").map((w) => w.textContent.toLowerCase().replace(/[“”".,!?:;]/g, ""));
    await p.wait(30, shows); assert.deepEqual(said, text, `page ${page} is read as it stands there`);
    assert.equal(shows(), page < 6 ? "nextBtn" : "finishBtn", `page ${page}: the way on`);
    if (page === 2) { await p.wait(5, () => !hand()); await p.wait(12, shows); } // He waits: it comes again.
    touch(p.$(shows()));
  }
  assert.equal(p.get("kid-stars"), 1); assert.deepEqual(silent, []);
});
