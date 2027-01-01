/* Shared controller failure ownership. Browser suites separately play real MP3s. */
const { test } = require("node:test"),
  assert = require("node:assert/strict"),
  vm = require("node:vm"),
  fs = require("node:fs"),
  path = require("node:path");
const source = fs.readFileSync(
  path.join(__dirname, "../words-voice.js"),
  "utf8",
);
function fixture({ native = false, blocked = false } = {}) {
  const timers = new Map();
  let now = 0,
    id = 0;
  class Audio {
    constructor() {
      this.src = "";
      this.paused = true;
      this.ended = false;
      this.duration = 18;
      Audio.last = this;
    }
    play() {
      if (blocked)
        return Promise.reject(
          Object.assign(Error("Blocked"), { name: "NotAllowedError" }),
        );
      this.paused = false;
      return Promise.resolve();
    }
    pause() {
      this.paused = true;
    }
    removeAttribute() {
      this.src = "";
    }
    load() {
      this.ended = false;
    }
  }
  const synth = new EventTarget();
  let voices = native
    ? [{ name: "English", lang: "en-US", voiceURI: "test" }]
    : [];
  synth.getVoices = () => voices;
  synth.cancels = 0;
  synth.cancel = () => {
    synth.cancels++;
    const old = synth.active;
    synth.active = null;
    old?.onerror?.({ error: "canceled" });
  };
  synth.speak = (u) => {
    synth.active = u;
  };
  const window = new EventTarget();
  Object.assign(window, {
    Audio,
    speechSynthesis: synth,
    SpeechSynthesisUtterance: class {
      constructor(text) {
        this.text = text;
      }
    },
    WordRocketVoicePack: {
      packs: [{ id: "rocket-warm", label: "Warm" }],
      clips: { cat: "cat" },
      base: "audio/words",
    },
  });
  const document = new EventTarget();
  document.hidden = false;
  document.querySelector = () => null;
  vm.runInNewContext(source, {
    window,
    document,
    Event,
    SpeechSynthesisUtterance: window.SpeechSynthesisUtterance,
    Audio,
    setTimeout: (fn, delay) => {
      const next = ++id;
      timers.set(next, { fn, time: now + delay });
      return next;
    },
    clearTimeout: (key) => timers.delete(key),
  });
  const advance = async (ms) => {
    const end = now + ms;
    while (true) {
      const due = [...timers.entries()]
        .filter(([, v]) => v.time <= end)
        .sort((a, b) => a[1].time - b[1].time)[0];
      if (!due) break;
      now = due[1].time;
      timers.delete(due[0]);
      due[1].fn();
      await Promise.resolve();
    }
    now = end;
    await Promise.resolve();
  };
  return {
    voice: window.WordRocketVoice,
    media: Audio.last,
    synth,
    timers,
    advance,
  };
}
const included = { enabled: true, source: "rocket-warm" };
test("blocked playback releases media, handlers and watchdog before another action", async () => {
  const f = fixture({ blocked: true });
  assert.equal(await f.voice.say("cat", included), "failed");
  assert.equal(f.media.src, "");
  assert.ok(f.media.paused);
  assert.equal(f.media.onended, null);
  assert.equal(f.media.onerror, null);
  assert.equal(f.media.onplaying, null);
  assert.equal(f.timers.size, 0);
});
test("late recording callbacks cannot finish the native fallback", async () => {
  const f = fixture({ native: true });
  let result;
  const done = f.voice.say("cat", included).then((value) => {
    result = value;
  });
  const lateEnd = f.media.onended;
  f.media.onerror();
  assert.ok(f.synth.active);
  f.media.ended = true;
  lateEnd();
  await Promise.resolve();
  assert.ok(f.voice.active, "fallback still owns playback");
  assert.equal(result, undefined);
  f.synth.active.onend();
  await done;
  assert.equal(result, "ended");
  assert.equal(f.timers.size, 0);
});
test("a recording that never starts recovers within four seconds", async () => {
  const f = fixture();
  let result;
  f.voice.say("cat", included).then((value) => {
    result = value;
  });
  await f.advance(4050);
  assert.equal(result, "failed");
  assert.equal(f.voice.active, false);
  assert.ok(f.media.paused);
  assert.equal(f.media.src, "");
  assert.equal(f.timers.size, 0);
});
test("a hung short device utterance recovers without leaving speech queued", async () => {
  const f = fixture({ native: true });
  let result;
  f.voice.say("T.", { enabled: true, source: "native:auto" }).then((value) => {
    result = value;
  });
  await f.advance(5000);
  assert.equal(result, "failed");
  assert.equal(f.synth.active, null);
  assert.ok(f.synth.cancels >= 2);
  assert.equal(f.timers.size, 0);
});
test("long/slow narration gets its own duration allowance", async () => {
  const f = fixture({ native: true });
  const done = f.voice.say("A long lesson. ".repeat(25), {
    enabled: true,
    source: "native:auto",
    slow: true,
  });
  await f.advance(15000);
  assert.ok(f.voice.active);
  f.synth.active.onend();
  assert.equal(await done, "ended");
  assert.equal(f.timers.size, 0);
});
test("playing media uses its duration, then ends exactly once; Stop ignores late callbacks", async () => {
  const f = fixture();
  const done = f.voice.say("cat", included);
  f.media.onplaying();
  await f.advance(20000);
  assert.ok(f.voice.active);
  const lateEnd = f.media.onended;
  f.media.ended = true;
  lateEnd();
  assert.equal(await done, "ended");
  assert.equal(f.timers.size, 0);
  assert.equal(f.media.onended, null);
  lateEnd();
  assert.equal(f.voice.active, false);
  const next = f.voice.say("cat", included);
  const canceled = f.media.onended;
  f.voice.stop();
  assert.equal(await next, "canceled");
  f.media.ended = true;
  canceled();
  assert.equal(f.voice.active, false);
  assert.equal(f.timers.size, 0);
});
