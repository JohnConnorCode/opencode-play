/* Bundled clips and device speech share one cancellable playback owner. */
(function () {
  "use strict";
  const synth = window.speechSynthesis;
  const pack = window.WordRocketVoicePack;
  // Safari grants playback permission per element. Reuse the tapped player for
  // the final letter and word, rather than creating a blocked second player.
  const player = window.Audio ? new Audio() : null;
  let generation = 0,
    active = null,
    voices = [],
    message = "",
    source = "";
  const normalize = (text) =>
    text
      .toLowerCase()
      .replace(/[.,!?]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  const voiceKey = (voice) =>
    "native:" + (voice.voiceURI || `${voice.name}|${voice.lang}`);
  const nativeSupported = !!(synth && window.SpeechSynthesisUtterance);
  function notify() {
    window.dispatchEvent(new Event("wordvoicechange"));
  }
  function refresh() {
    try {
      voices = (synth?.getVoices?.() || []).filter((v) =>
        /^en(?:[-_]|$)/i.test(v.lang),
      );
    } catch (_) {
      voices = [];
    }
    // Avoid novelty voices; prefer higher quality voices and the device's own default.
    const score = (v) =>
      (/enhanced|premium|natural|Ava|Aria|Jenny|Google US English/i.test(v.name)
        ? 50
        : 0) +
      (/Samantha/i.test(v.name) ? 30 : 0) +
      (/^en[-_]US$/i.test(v.lang) ? 10 : 0) +
      (v.default ? 5 : 0) +
      (v.localService ? 3 : 0) -
      (/Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Good News|Jester|Organ|Trinoids|Whisper|Zarvox/i.test(
        v.name,
      )
        ? 100
        : 0);
    voices.sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name));
    window.dispatchEvent(new Event("wordvoiceschange"));
  }
  function stop() {
    generation++;
    message = "";
    source = "";
    const previous = active;
    active = null;
    clearTimeout(previous?.timer);
    previous?.resolve("canceled");
    if (previous?.media) {
      previous.media.onended =
        previous.media.onerror =
        previous.media.onplaying =
          null;
      previous.media.pause();
      previous.media.removeAttribute("src");
      previous.media.load();
    }
    try {
      synth?.cancel();
    } catch (_) {}
    notify();
  }
  function say(text, options = {}) {
    stop();
    if (
      !options.enabled ||
      document.hidden ||
      (document.querySelector("dialog[open]") && !options.preview)
    )
      return Promise.resolve("disabled");
    const id = generation;
    let resolve,
      settled = false;
    const finished = new Promise((done) => (resolve = done));
    message = "";
    source = "";
    const finish = (result = "ended") => {
      if (id !== generation || settled) return;
      settled = true;
      const previous = active;
      active = null;
      clearTimeout(previous?.timer);
      if (previous?.media) {
        previous.media.onended =
          previous.media.onerror =
          previous.media.onplaying =
            null;
        if (result !== "ended") {
          previous.media.pause();
          previous.media.removeAttribute("src");
          previous.media.load();
        }
      }
      if (result === "failed" && previous?.utterance) {
        try {
          synth.cancel();
        } catch (_) {}
      }
      resolve(result);
      notify();
    };
    const fail = (note) => {
      if (id === generation) {
        message = note;
        finish("failed");
      }
    };
    const useNative = (fallback = false) => {
      if (id !== generation || document.hidden) return;
      refresh();
      if (!nativeSupported || !voices.length) {
        fail(
          fallback
            ? "No sound just now. Tap 🔊 to try again, or read the word."
            : options.source?.startsWith("rocket-") && pack
              ? "Custom names need an English device voice. You can still spell the name."
              : "This device has no English voice. Pick a Rocket voice in Settings.",
        );
        return;
      }
      try {
        const u = new SpeechSynthesisUtterance(text);
        const requested = voices.find((v) => voiceKey(v) === options.source);
        u.voice = requested || voices[0];
        u.lang = u.voice.lang;
        u.rate = (options.rate || 0.85) * (options.slow ? 0.8 : 1);
        u.pitch = u.volume = 1;
        u.onend = () => finish();
        u.onerror = (event) => {
          if (id !== generation) return;
          if (["canceled", "interrupted"].includes(event.error))
            finish("canceled");
          else
            fail(
              "This voice did not play. Pick a Rocket voice in Settings.",
            );
        };
        active = { utterance: u, resolve };
        const words = text.trim().split(/\s+/).length;
        const allowance = Math.min(
          60000,
          Math.max(4500, (words * 750) / u.rate + 2000),
        );
        active.timer = setTimeout(() => {
          if (id !== generation) return;
          fail("The voice stopped. Tap 🔊 to try again.");
        }, allowance);
        source = u.voice.name;
        if (fallback)
          message =
            "The recording did not load. Using this device's voice.";
        else if (options.source?.startsWith("rocket-"))
          message = pack
            ? "Names use this device's voice."
            : "The Rocket voices did not load. Using this device's voice.";
        else if (options.source !== "native:auto" && !requested)
          message = `Your saved voice is not on this device. Using ${u.voice.name}.`;
        notify();
        if (synth.paused) synth.resume();
        synth.speak(u);
      } catch (_) {
        fail(
          "This voice did not play. Pick a Rocket voice in Settings.",
        );
      }
    };
    const selected = pack?.packs.find((p) => p.id === options.source);
    const key = options.letter
      ? "@letter:" + options.letter.toUpperCase()
      : normalize(text);
    const clip = selected && pack.clips[key];
    if (!clip) {
      useNative(!!selected && !!pack?.base);
      return finished;
    }
    try {
      const media = player;
      media.src = `${pack.base || "audio/words"}/${selected.id}/${clip}.mp3`;
      const entry = { media, resolve };
      active = entry;
      source = selected.label;
      media.preload = "none";
      media.playbackRate =
        ((options.rate || 0.85) / 0.85) * (options.slow ? 0.8 : 1);
      media.preservesPitch = true;
      media.onended = () => {
        if (active === entry && media.ended) finish();
      };
      const fallback = () => {
        if (id !== generation || active !== entry) return;
        clearTimeout(entry.timer);
        media.onended = media.onerror = media.onplaying = null;
        media.pause();
        media.removeAttribute("src");
        media.load();
        active = null;
        useNative(true);
      };
      media.onerror = fallback;
      // A failed or stalled request must not hold a completed word forever.
      entry.timer = setTimeout(fallback, 4000);
      media.onplaying = () => {
        if (id !== generation || active !== entry) return;
        clearTimeout(entry.timer);
        const duration = Number.isFinite(media.duration)
          ? media.duration / media.playbackRate
          : 8;
        entry.timer = setTimeout(
          fallback,
          Math.max(5000, (duration + 3) * 1000),
        );
      };
      notify();
      media.play()?.catch((error) => {
        if (id !== generation || active !== entry) return;
        if (error.name === "NotAllowedError")
          fail("The sound was blocked. Tap 🔊 again.");
        else fallback();
      });
    } catch (_) {
      useNative(true);
    }
    return finished;
  }
  window.WordRocketVoice = {
    say,
    stop,
    refresh,
    voiceKey,
    get packs() {
      return pack?.packs || [];
    },
    get voices() {
      return [...voices];
    },
    get supported() {
      return !!(pack && window.Audio) || (nativeSupported && voices.length > 0);
    },
    get active() {
      return !!active;
    },
    get message() {
      return message;
    },
    get source() {
      return source;
    },
  };
  synth?.addEventListener?.("voiceschanged", refresh);
  window.addEventListener("focus", refresh);
  window.addEventListener("blur", stop);
  window.addEventListener("pagehide", stop);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  });
  refresh();
})();
