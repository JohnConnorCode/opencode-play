/* One cancellable voice across guides and activities. No speech on page load. */
(function () {
  let generation = 0,
    active = null;
  function stop() {
    generation++;
    active = null;
    try {
      window.speechSynthesis?.cancel();
    } catch (_) {}
    window.dispatchEvent(new Event("spaceaudiochange"));
  }
  function say(text, enabled = true) {
    stop();
    if (
      !enabled ||
      document.hidden ||
      !window.speechSynthesis ||
      !window.SpeechSynthesisUtterance
    )
      return;
    const token = generation,
      u = new SpeechSynthesisUtterance(text);
    let voices = [];
    try {
      voices = window.speechSynthesis.getVoices?.() || [];
    } catch (_) {}
    u.voice =
      voices.find((v) => v.name === "Samantha" && /^en/i.test(v.lang)) ||
      voices.find((v) => /^en[-_]US/i.test(v.lang)) ||
      voices.find((v) => /^en/i.test(v.lang)) ||
      null;
    u.lang = "en-US";
    u.rate = 0.92;
    u.pitch = 1;
    active = u;
    u.onend = u.onerror = () => {
      if (token !== generation) return;
      active = null;
      window.dispatchEvent(new Event("spaceaudiochange"));
    };
    try {
      window.speechSynthesis.speak(u);
    } catch (_) {
      active = null;
    }
    window.dispatchEvent(new Event("spaceaudiochange"));
  }
  window.SpaceSpeech = {
    say,
    stop,
    get supported() {
      return !!(window.speechSynthesis && window.SpeechSynthesisUtterance);
    },
    get active() {
      return !!active;
    },
  };
  window.addEventListener("pagehide", stop);
  window.addEventListener("blur", stop);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  });
})();
