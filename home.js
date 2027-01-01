/* Native adventure links and progress work independently of the space renderer. */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  function read(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch (_) {
      return fallback;
    }
  }
  function count(value) {
    const n = Number(value);
    return Number.isFinite(n)
      ? Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, Math.floor(n)))
      : 0;
  }
  const parts = [
    "brain",
    "lungs",
    "heart",
    "stomach",
    "intestines",
    "liver",
    "bones",
    "muscles",
    "kidneys",
    "bladder",
    "pancreas",
    "spleen",
    "eyes",
  ];
  function refreshProgress() {
    const stars = count(read("kid-stars", 0));
    $("wstars").textContent = stars.toLocaleString("en-US");
    $("starWallet").setAttribute(
      "aria-label",
      `${stars} earned ${stars === 1 ? "star" : "stars"}. Open progress report`,
    );
    const done = read("aury-words", {});
    const words =
      done && typeof done === "object" && !Array.isArray(done)
        ? Object.keys(done).filter(
            (key) => /^[A-Z]{2,12}$/.test(key) && done[key] === true,
          ).length
        : 0;
    $("hubWords").textContent = words
      ? `${words} ${words === 1 ? "word" : "words"} spelled`
      : "Make words come alive";
    // One button for a child who can not read: the app picks the games. See learn-flow.js.
    const flow = window.LearnLogic && window.LearnFlow;
    if (flow) {
      const { at, over } = flow.state(),
        next = over ? null : flow.next();
      $("todayLink").href = next ? flow.href(next) : "read.html";
      $("todayLink").querySelector("img").src =
        `learn-art/${next ? flow.GAMES[next.k][1] : "book"}.webp`;
      $("todayTitle").textContent = over
        ? "All done today!"
        : at
          ? "Keep going!"
          : "Let’s play!";
      $("todayNote").textContent = over
        ? "Time for a story. More tomorrow!"
        : `${at ? "Next" : "First"}: ${flow.GAMES[next.k][2]}`;
    }
    const points = count(read("learn-run", {})?.points);
    $("hubRun").textContent = points
      ? `${points.toLocaleString("en-US")} points`
      : "Drive, jump and count";
    // Who drives for him, his level, and how far it is to the next one: the steps of learn-run.js.
    const from = (n) => 30 * (n - 1) * n,
      toy = read("learn-run", {})?.toy;
    let level = 1;
    while (from(level + 1) <= points) level++;
    const mine = $("hubToy");
    mine.hidden = !points;
    mine.querySelector("img").src =
      `models/previews/toy-${/^[a-z]+$/.test(toy || "") ? toy : "max"}.jpg`;
    mine.querySelector("b").textContent = level;
    mine.style.setProperty(
      "--part",
      `${(100 * (points - from(level))) / (from(level + 1) - from(level))}%`,
    );
    const ends = Object.values(read("learn-read", {})?.ends || {}).flat().length;
    $("hubRead").textContent = ends
      ? `${ends} story ${ends === 1 ? "ending" : "endings"} found`
      : "Words, a book and stories";
    const mathProgress = read("aury-math", {});
    const puzzles =
      mathProgress &&
      typeof mathProgress === "object" &&
      !Array.isArray(mathProgress)
        ? Object.values(mathProgress).filter((value) => value === true).length
        : 0;
    const mathBest = count(read("aury-mathbest", 0));
    $("hubMath").textContent = puzzles
      ? `${puzzles} ${puzzles === 1 ? "puzzle" : "puzzles"} solved`
      : mathBest
        ? `Best: ${mathBest} ${mathBest === 1 ? "round" : "rounds"}`
        : "Feed, throw, ride and build";
    const explored = read("body-explorer", {})?.explored;
    const discovered = parts.filter(
      (id) => Array.isArray(explored) && explored.includes(id),
    ).length;
    $("hubBody").textContent = discovered
      ? `${discovered} of ${parts.length} parts explored`
      : "See what’s inside";
    const quiz = count(read("nebula-stars-best", 0));
    $("hubSolar").textContent = quiz
      ? `Best quiz: ${quiz} ${quiz === 1 ? "star" : "stars"}`
      : "Meet the planets";
    const visited = read("earth-visited", {});
    const continents = ["NA", "SA", "EU", "AF", "AS", "AU", "AN"].filter(
      (id) => visited?.[id] === 1,
    ).length;
    $("hubEarth").textContent = continents
      ? `${continents} of 7 continents visited`
      : "Travel our world";
  }
  const hub = (window.HomeHub = {
    playing: false,
    motionPaused:
      motion.matches || read("aury-home-motion-paused", false) === true,
    setGraphics(status) {
      document.body.dataset.graphics = status;
      const ready = status === "ready";
      $("panelToggle").disabled = !ready;
      $("spaceActions")
        .querySelectorAll("button")
        .forEach((button) => {
          button.disabled = !ready;
        });
      if (!ready) {
        const focusedSettings = $("panel").contains(document.activeElement);
        $("panel").classList.add("hidden");
        $("panel").inert = true;
        $("panelToggle").setAttribute("aria-expanded", "false");
        if (focusedSettings && hub.playing)
          $("returnHome").focus({ preventScroll: true });
      }
      $("sceneStatus").textContent = ready
        ? "Drag to turn · Tap the glowing core"
        : status === "unavailable"
          ? "Tap Adventures to choose another activity."
          : "Opening the space view…";
    },
  });
  function syncMotion() {
    [$("homeMotion"), $("spaceMotion"), $("b-pause")].forEach((button) => {
      button.setAttribute("aria-pressed", String(hub.motionPaused));
      button
        .querySelector("use")
        ?.setAttribute("href", hub.motionPaused ? "#i-play" : "#i-pause");
      button
        .querySelector(".motion-label")
        ?.replaceChildren(hub.motionPaused ? "Resume motion" : "Pause motion");
      if (button.id === "b-pause")
        button.textContent = hub.motionPaused
          ? "Resume motion"
          : "Pause motion";
    });
    document.body.classList.toggle("motion-paused", hub.motionPaused);
    document.body.classList.toggle("motion-held", hub.motionPaused && !motion.matches); // Stopped by hand: then the button to go on is in sight.
    window.dispatchEvent(new Event("homestatechange"));
  }
  [$("homeMotion"), $("spaceMotion"), $("b-pause")].forEach((button) => {
    button.addEventListener("click", () => {
      hub.motionPaused = !hub.motionPaused;
      try {
        localStorage.setItem(
          "aury-home-motion-paused",
          JSON.stringify(hub.motionPaused),
        );
      } catch (_) {}
      syncMotion();
    });
  });
  motion.addEventListener("change", () => {
    if (motion.matches) {
      hub.motionPaused = true;
      syncMotion();
    }
  });
  function setPlay(playing, moveFocus = true) {
    // Back among his own things: the sum is asked again.
    try { if (!playing) sessionStorage.removeItem("learn-grownup"); } catch (_) {}
    hub.playing = playing;
    window.SpaceSpeech?.stop();
    stopGuide();
    document.body.classList.toggle("space-playing", playing);
    document.body.classList.remove("ui-hidden");
    $("launcher").inert = playing;
    $("scene-container").inert = !playing;
    $("scene-container").setAttribute("aria-hidden", String(!playing));
    $("spacePlay").hidden = !playing;
    $("panel").classList.add("hidden");
    $("panel").inert = true;
    $("panelToggle").setAttribute("aria-expanded", "false");
    window.dispatchEvent(new Event("homestatechange"));
    if (moveFocus)
      (playing ? $("returnHome") : $("grownups")).focus({ preventScroll: true });
  }
  // The space view, with its sliders and effects, is for grown-ups: the way in is on their page, behind the sum.
  function wanted() {
    if (location.hash !== "#space") return false;
    try {
      if (sessionStorage.getItem("learn-grownup") !== "1") {
        history.replaceState(null, "", location.pathname + location.search);
        return false;
      }
    } catch (_) {}
    return true;
  }
  function goHome() {
    history.replaceState(null, "", location.pathname + location.search);
    setPlay(false);
  }
  hub.home = goHome;
  $("returnHome").addEventListener("click", goHome);
  window.addEventListener("hashchange", () => {
    const playing = wanted();
    if (playing !== hub.playing) setPlay(playing);
  });
  window.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (document.querySelector("dialog[open]")) return;
    if (!$("panel").classList.contains("hidden")) return;
    if (hub.playing) goHome();
  });
  document.addEventListener("click", (event) => {
    if (event.target.closest("a[href]")) {
      window.SpaceSpeech?.stop();
      stopGuide();
    }
  });
  // The storyteller from the learning games; the space playground keeps its own voice.
  const guide = window.Audio ? new Audio() : null;
  function stopGuide() {
    if (!guide || guide.paused) return;
    guide.pause();
    guide.currentTime = 0;
  }
  $("hearChoices").addEventListener("click", () => {
    if (!guide) return;
    if (!guide.paused) return stopGuide();
    guide.src ||= "audio/learn/home.mp3";
    guide.play().catch(syncAudio);
  });
  ["play", "pause", "ended"].forEach((event) =>
    guide?.addEventListener(event, syncAudio),
  );
  // A recording that did not load is dropped, so the next press tries again.
  guide?.addEventListener("error", () => {
    guide.pause();
    guide.removeAttribute("src");
  });
  ["blur", "pagehide", "adventurenavigationopen"].forEach((event) =>
    window.addEventListener(event, stopGuide),
  );
  $("spaceFireworks").addEventListener("click", () => $("b-boom").click());
  $("spaceCore").addEventListener("click", () => $("b-shock").click());
  function syncAudio() {
    const active = !!guide && !guide.paused;
    $("hearChoices").setAttribute("aria-pressed", String(active));
    $("hearChoices")
      .querySelector("use")
      .setAttribute("href", active ? "#i-stop" : "#i-sound");
    $("hearChoices").querySelector("span").textContent = active
      ? "Stop audio"
      : "Hear choices";
    $("hearChoices").disabled = !guide;
  }
  window.addEventListener("storage", refreshProgress);
  window.addEventListener("pageshow", refreshProgress);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopGuide();
    else refreshProgress();
  });
  refreshProgress();
  syncAudio();
  syncMotion();
  hub.setGraphics("loading");
  setPlay(wanted(), false);
})();
