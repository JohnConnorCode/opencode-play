/* Body lessons reuse Word Rocket's single, cancellable media and speech player. */
(function () {
  "use strict";
  const player = window.WordRocketVoice;
  if (!player) return;
  const key = "body-voice-settings";
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(key));
  } catch (_) {}
  const valid = (value) =>
    value === "native:auto" || player.packs.some((pack) => pack.id === value);
  let voice = valid(saved?.voice) ? saved.voice : "body-warm";
  let slow = saved?.slow === true;
  function notify() {
    window.dispatchEvent(new Event("spaceaudiochange"));
  }
  function configure(next) {
    player.stop();
    if (valid(next.voice)) voice = next.voice;
    if (typeof next.slow === "boolean") slow = next.slow;
    try {
      localStorage.setItem(key, JSON.stringify({ voice, slow }));
    } catch (_) {}
    notify();
  }
  window.SpaceSpeech = {
    say(text, enabled = true) {
      const source =
        voice === "native:auto" && !player.voices.length ? "body-warm" : voice;
      player.say(text, { enabled, source, slow });
    },
    stop: player.stop,
    configure,
    get voice() {
      return voice;
    },
    get slow() {
      return slow;
    },
    get voices() {
      return player.voices;
    },
    get supported() {
      return player.supported;
    },
    get active() {
      return player.active;
    },
    get message() {
      return player.message;
    },
  };
  window.addEventListener("wordvoicechange", notify);
  window.addEventListener("wordvoiceschange", notify);
})();
