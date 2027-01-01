(function () {
  "use strict";
  const WORDS = [
    { w: "CAT", e: "🐱" },
    { w: "DOG", e: "🐶" },
    { w: "SUN", e: "☀️" },
    { w: "PIG", e: "🐷" },
    { w: "BUS", e: "🚌" },
    { w: "EGG", e: "🥚" },
    { w: "BEE", e: "🐝" },
    { w: "COW", e: "🐄" },
    { w: "HAT", e: "🎩" },
    { w: "BOX", e: "📦" },
    { w: "FOX", e: "🦊" },
    { w: "HEN", e: "🐔" },
    { w: "CUP", e: "🥛" },
    { w: "FISH", e: "🐟" },
    { w: "FROG", e: "🐸" },
    { w: "BIRD", e: "🐦" },
    { w: "BALL", e: "⚽" },
    { w: "STAR", e: "⭐" },
    { w: "MOON", e: "🌙" },
    { w: "CAKE", e: "🍰" },
    { w: "BAT", e: "🦇" },
    { w: "RAT", e: "🐀" },
    { w: "LOG", e: "🪵" },
    { w: "PEN", e: "🖊️" },
    { w: "TREE", e: "🌳" },
    { w: "RUN", e: "🏃" },
    { w: "LEG", e: "🦵" },
  ];
  const LETTERWORDS = {
    A: ["Apple", "🍎"],
    B: ["Ball", "⚽"],
    C: ["Cat", "🐱"],
    D: ["Dog", "🐶"],
    E: ["Egg", "🥚"],
    F: ["Fish", "🐟"],
    G: ["Grapes", "🍇"],
    H: ["Hat", "🎩"],
    I: ["Ice cream", "🍦"],
    J: ["Juice", "🧃"],
    K: ["Kite", "🪁"],
    L: ["Lion", "🦁"],
    M: ["Moon", "🌙"],
    N: ["Nose", "👃"],
    O: ["Orange", "🍊"],
    P: ["Pig", "🐷"],
    Q: ["Queen", "👑"],
    R: ["Rocket", "🚀"],
    S: ["Sun", "☀️"],
    T: ["Tree", "🌳"],
    U: ["Umbrella", "☂️"],
    V: ["Van", "🚐"],
    W: ["Whale", "🐳"],
    X: ["Xylophone", "🎼"],
    Y: ["Yo-yo", "🪀"],
    Z: ["Zebra", "🦓"],
  };
  const SENTENCES = [
    { t: "I SEE THE CAT", e: "🐱" },
    { t: "I SEE THE DOG", e: "🐶" },
    { t: "MY DOG CAN RUN", e: "🐶" },
    { t: "A BEE AND A BIRD", e: "🐝" },
    { t: "I SEE THE MOON", e: "🌙" },
    { t: "THE PIG CAN RUN", e: "🐷" },
    { t: "I SEE THE CAT AND THE DOG", e: "🐱🐶", lvl: 2 },
    { t: "THE BIRD CAN SEE THE SUN", e: "🐦☀️", lvl: 2 },
    { t: "MY CAT AND MY DOG CAN RUN", e: "🐱🐶", lvl: 2 },
    { t: "I LIKE THE SUN AND THE MOON", e: "☀️🌙", lvl: 2 },
    { t: "THE FROG AND THE FISH CAN SWIM", e: "🐸🐟", lvl: 2 },
    { t: "WE CAN SEE A BIG STAR", e: "⭐", lvl: 2 },
  ];
  const SIGHT = [
    "THE",
    "AND",
    "A",
    "I",
    "SEE",
    "MY",
    "CAN",
    "LIKE",
    "GO",
    "UP",
    "ME",
    "WE",
  ];
  const CREW = [
    ["Chick", "🐣"],
    ["Turtle", "🐢"],
    ["Bunny", "🐰"],
    ["Fox", "🦊"],
    ["Panda", "🐼"],
    ["Owl", "🦉"],
    ["Octo", "🐙"],
    ["Unicorn", "🦄"],
    ["Dragon", "🐲"],
    ["Rocket", "🚀"],
    ["UFO", "🛸"],
    ["Rainbow", "🌈"],
  ];
  const $ = (id) => document.getElementById(id);
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const readObject = (key) => {
    try {
      const value = JSON.parse(localStorage.getItem(key) || "{}");
      return value && typeof value === "object" && !Array.isArray(value)
        ? value
        : {};
    } catch (_) {
      return {};
    }
  };
  const readProgress = (key) =>
    Object.fromEntries(
      Object.entries(readObject(key)).filter(([, value]) => value === true),
    );
  const count = (value) => {
    const number =
      typeof value === "number" || typeof value === "string"
        ? Number(value)
        : 0;
    return Number.isSafeInteger(number) && number >= 0 ? number : 0;
  };
  function storedStars() {
    try {
      return count(localStorage.getItem("kid-stars"));
    } catch (_) {
      return 0;
    }
  }
  const storedName = (() => {
    try {
      return localStorage.getItem("words-name");
    } catch (_) {
      return "";
    }
  })();
  let pilot = /^[A-Z]{2,8}$/.test((storedName || "").toUpperCase())
    ? storedName.toUpperCase()
    : "AURY";
  if (!WORDS.some((word) => word.w === pilot))
    WORDS.push({ w: pilot, e: "🚀" });
  const doneWords = readProgress("aury-words"),
    doneSentences = readProgress("aury-sents"),
    // "trace:A": true means done once. letters says when each one comes back.
    mastery = {
      ...readProgress("word-rocket-mastery"),
      letters: WordTrace.memory(readObject("word-rocket-mastery")),
    };
  const today = () => window.LearnLogic?.today() ?? 0;
  let stars = storedStars();
  const savedSettings = readObject("word-rocket-settings");
  const settings = {
    voiceEnabled: true,
    slowVoice: false,
    lowercase: false,
    extraLetters: false,
    colorVowels: false,
  };
  for (const key in settings)
    if (typeof savedSettings[key] === "boolean")
      settings[key] = savedSettings[key];
  let voiceSource =
    typeof savedSettings.voiceSource === "string" &&
    (savedSettings.voiceSource.startsWith("native:") ||
      ["rocket-warm", "rocket-bright"].includes(savedSettings.voiceSource))
      ? savedSettings.voiceSource
      : "rocket-warm";
  let readingPace = ["auto", "starter", "longer"].includes(
    savedSettings.readingPace,
  )
    ? savedSettings.readingPace
    : "auto";
  let tracing = savedSettings.tracing === true; // Open on tracing again next time.
  function saveSettings() {
    save("word-rocket-settings", {
      ...settings,
      voiceSource,
      readingPace,
      tracing,
    });
  }
  const state = {
    mode: "spell",
    wordIndex: 0,
    next: 0,
    complete: false,
    wrong: 0,
    target: null,
    choices: [],
    sequence: [],
    traceLetter: "", // Empty: choose the next one.
    seen: [], // Letters shown today, in order.
    day: 0,
    slips: 0,
    helped: false,
    drawnForHim: false,
    began: 0,
    stroke: 0,
    completedInk: [],
    attempt: null,
    pointer: null,
    demo: null,
    demoFrame: 0,
    readIndex: 0,
    readLevel: 0,
    sightIndex: 0,
    soundIndex: 0,
    round: 0,
    drag: null,
    flight: [],
  };
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const visualAnimations = new Set();
  let selectedCrew = readObject("word-rocket-crew").name || "";
  function animate(element, frames, options, remove = false) {
    if (motion.matches || !element || !element.animate) {
      if (remove && element) element.remove();
      return;
    }
    const animation = element.animate(frames, options);
    visualAnimations.add(animation);
    animation.finished
      .catch(() => {})
      .finally(() => {
        visualAnimations.delete(animation);
        if (remove) element.remove();
      });
  }
  function clearVisuals() {
    visualAnimations.forEach((animation) => animation.cancel());
    visualAnimations.clear();
    document
      .querySelectorAll(".flying-letter, .reward-spark, .drag-letter")
      .forEach((element) => element.remove());
    window.WordRocketScene?.stop();
  }
  function animatePlacement(
    button,
    index,
    source = button.getBoundingClientRect(),
  ) {
    const slot = $("slots").children[index];
    if (!slot) return;
    animate(
      slot,
      [
        { transform: "translateY(3px) scale(.96)" },
        { transform: "translateY(0) scale(1)" },
      ],
      { duration: 240, easing: "cubic-bezier(.2,0,0,1)" },
    );
    if (motion.matches) return;
    const destination = slot.getBoundingClientRect(),
      ghost = document.createElement("span");
    ghost.className = "flying-letter";
    ghost.textContent = button.textContent;
    ghost.setAttribute("aria-hidden", "true");
    Object.assign(ghost.style, {
      left: `${source.left}px`,
      top: `${source.top}px`,
      width: `${source.width}px`,
      height: `${source.height}px`,
    });
    document.body.append(ghost);
    animate(
      ghost,
      [
        { transform: "translate(0,0) scale(1)", opacity: 1 },
        {
          transform: `translate(${destination.left - source.left}px,${destination.top - source.top}px) scale(.7)`,
          opacity: 0,
        },
      ],
      { duration: 360, easing: "cubic-bezier(.2,.75,.25,1)" },
      true,
    );
  }
  function celebrate(reward) {
    window.WordRocketScene?.react("celebrate");
    animate(
      $("completionBadge"),
      [
        { transform: "translateY(8px)", opacity: 0 },
        { transform: "translateY(0)", opacity: 1 },
      ],
      { duration: 350, easing: "cubic-bezier(.2,0,0,1)" },
    );
    if (!reward) return;
    animate(
      document.querySelector(".star-chip"),
      [
        { transform: "scale(1)" },
        { transform: "scale(1.08)", offset: 0.4 },
        { transform: "scale(1)" },
      ],
      { duration: 430 },
    );
    if (motion.matches) return;
    const center = $("completionBadge").getBoundingClientRect();
    for (let i = 0; i < 8; i++) {
      const spark = document.createElement("span");
      spark.className = "reward-spark";
      spark.textContent = i % 2 ? "✦" : "★";
      spark.setAttribute("aria-hidden", "true");
      spark.style.left = `${center.left + center.width / 2}px`;
      spark.style.top = `${center.top + center.height / 2}px`;
      document.body.append(spark);
      const angle = (Math.PI * 2 * i) / 8;
      animate(
        spark,
        [
          { transform: "translate(-50%,-50%) scale(.5)", opacity: 1 },
          {
            transform: `translate(calc(-50% + ${Math.cos(angle) * 85}px),calc(-50% + ${Math.sin(angle) * 65}px)) rotate(${i * 35}deg) scale(1)`,
            opacity: 0,
          },
        ],
        { duration: 700, easing: "cubic-bezier(.1,.5,.3,1)" },
        true,
      );
    }
  }
  const modes = {
    spell: ["Let's spell!", "Listen. Then spell it.", "SPELL A WORD"],
    trace: [
      "Let's trace!",
      "Go from the number to the star.",
      "CAPITAL LETTERS",
    ],
    letters: ["Meet the letters", "Tap a letter to hear its name.", "A TO Z"],
    sounds: [
      "Listen closely",
      "Which letter starts the word you hear?",
      "FIRST SOUNDS",
    ],
    rhyme: [
      "Find a rhyme",
      "Which words end the same way?",
      "WORD PAIRS",
    ],
    missing: [
      "What's missing?",
      "Find the first letter.",
      "FIRST LETTER",
    ],
    sight: [
      "Look and listen",
      "Hear the word, then find it below.",
      "SIGHT WORDS",
    ],
    read: [
      "Let's read!",
      "Tap each word from left to right.",
      "BUILD A SENTENCE",
    ],
  };
  function save(key, value) {
    try {
      localStorage.setItem(
        key,
        typeof value === "string" ? value : JSON.stringify(value),
      );
    } catch (_) {
      $("saveStatus").textContent = "Progress stays for this visit";
    }
  }
  function log(fields) {
    const activity = readObject("aury-activity"),
      date = new Date();
    const day = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    const entry =
      activity[day] &&
      typeof activity[day] === "object" &&
      !Array.isArray(activity[day])
        ? activity[day]
        : {};
    for (const key in fields) entry[key] = count(entry[key]) + fields[key];
    activity[day] = entry;
    save("aury-activity", activity);
  }
  function syncProgress() {
    // Merge before awarding: other games and tabs share this wallet.
    // Keep this visit's discoveries when browser storage rejects writes.
    stars = Math.max(stars, storedStars());
    Object.assign(doneWords, readProgress("aury-words"));
    Object.assign(doneSentences, readProgress("aury-sents"));
    const { letters: _, ...marks } = readProgress("word-rocket-mastery");
    Object.assign(mastery, marks);
    const letters = WordTrace.memory(readObject("word-rocket-mastery"));
    for (const [letter, known] of Object.entries(letters))
      if (known.n >= (mastery.letters[letter]?.n || 0))
        mastery.letters[letter] = known;
  }
  function readingLevel() {
    if (readingPace !== "auto") return readingPace === "starter" ? 1 : 2;
    return SENTENCES.filter(
      (sentence) => !sentence.lvl && doneSentences[sentence.t] === true,
    ).length >= 4
      ? 2
      : 1;
  }
  function wordDiscovered(word) {
    return doneWords[word.w] === true || mastery[`spell:${word.w}`] === true;
  }
  function nextWordIndex() {
    for (let offset = 1; offset < WORDS.length; offset++) {
      const index = (state.wordIndex + offset) % WORDS.length;
      if (!wordDiscovered(WORDS[index])) return index;
    }
    return (state.wordIndex + 1) % WORDS.length;
  }
  function saveSpellingResume() {
    const word =
      WORDS[
        wordDiscovered(WORDS[state.wordIndex])
          ? nextWordIndex()
          : state.wordIndex
      ];
    save("aury-nextup", { w: word.w, e: word.e });
  }
  function refreshProgress() {
    $("stars").textContent = stars;
    const count = WORDS.filter((word) => doneWords[word.w] === true).length;
    $("progressText").textContent =
      `${count} ${count === 1 ? "word" : "words"} discovered`;
    if (!$("settingsDialog").open) $("nameInput").value = pilot;
    const friend = CREW.find(
      (crew, index) => crew[0] === selectedCrew && (index + 1) * 10 <= stars,
    );
    window.WordRocketScene?.setCrew(friend?.[1]);
  }
  function feedback(text, kind = "") {
    $("feedback").className = "feedback" + (kind ? " " + kind : "");
    $("feedbackText").textContent = text;
    $("feedbackIcon").textContent =
      kind === "success" ? "✓" : kind === "guidance" ? "↶" : "✦";
  }
  function updateFlight() {
    const progress = $("flightProgress"),
      count = state.flight.length;
    progress.hidden = state.mode !== "spell";
    if (state.mode !== "spell") return;
    progress.setAttribute("aria-valuenow", count);
    progress.setAttribute("aria-valuetext", `${count} of 3 words completed`);
    [...progress.children].forEach((star, index) => {
      star.classList.toggle("done", index < count);
      star.classList.toggle("current", index === count);
    });
    $("exerciseCount").textContent = `${count} / 3 words`;
  }

  // A correct spelling owns its final letter, word, and next round. Every exit
  // cancels that sequence, just as it cancels a requested clue.
  const voice = window.WordRocketVoice;
  let completionRun = 0,
    completionTimer = 0;
  function updateAudioUI(playing = false) {
    const labels = {
      letters: "Hear the letter",
      sounds: "Hear the clue",
      sight: "Hear the clue",
      read: "Hear the sentence",
    };
    $("hearLabel").textContent = playing
      ? "Stop audio"
      : labels[state.mode] || "Hear the word";
    $("hear").classList.toggle("speaking", playing);
    if (playing) $("hear").setAttribute("aria-busy", "true");
    else $("hear").removeAttribute("aria-busy");
  }
  function stopAudio() {
    completionRun++;
    clearTimeout(completionTimer);
    completionTimer = 0;
    voice?.stop();
    updateAudioUI();
  }
  function audioNote(text) {
    $("audioNote").textContent = text;
    $("audioNote").hidden = !text;
  }
  function speak(text, rate = 0.85, letter = "") {
    if (!voice) {
      stopAudio();
      audioNote(
        "Voice could not load. Written clues and all activities still work.",
      );
      return Promise.resolve("failed");
    }
    return voice.say(text, {
      enabled: settings.voiceEnabled,
      source: voiceSource,
      rate,
      slow: settings.slowVoice,
      letter,
    });
  }
  function renderVoiceSettings() {
    const picker = $("voiceSelect");
    const previous = voiceSource;
    picker.replaceChildren();
    const bundled = document.createElement("optgroup");
    bundled.label = "Included voices";
    for (const pack of voice?.packs || [])
      bundled.append(new Option(pack.label, pack.id));
    if (bundled.children.length) picker.append(bundled);
    const device = document.createElement("optgroup");
    device.label = "Browser & device voices";
    const automatic = new Option("Best available device voice", "native:auto");
    automatic.disabled = !voice?.voices.length;
    device.append(automatic);
    for (const v of voice?.voices || [])
      device.append(
        new Option(
          `${v.name} · ${v.lang} · ${v.localService ? "device" : "online"}`,
          voice.voiceKey(v),
        ),
      );
    picker.append(device);
    if (![...picker.options].some((option) => option.value === previous))
      picker.append(new Option("Saved device voice is unavailable", previous));
    picker.value = previous;
    const count = voice?.voices.length || 0;
    $("voiceStatus").textContent = count
      ? `${count} English device ${count === 1 ? "voice is" : "voices are"} available.`
      : "This browser reports no English device voices. Rocket voices still play without a speech pack.";
    $("previewVoice").disabled = !settings.voiceEnabled || !voice;
  }
  window.addEventListener("wordvoicechange", () => {
    updateAudioUI(voice?.active);
    $("previewVoice").textContent =
      voice?.active && $("settingsDialog").open ? "Stop" : "Preview";
    audioNote(voice?.message || "");
    if ($("settingsDialog").open && voice?.message)
      $("voiceStatus").textContent = voice.message;
  });
  window.addEventListener("wordvoiceschange", renderVoiceSettings);
  $("voiceSelect").addEventListener("change", () => {
    stopAudio();
    voiceSource = $("voiceSelect").value;
    saveSettings();
    renderVoiceSettings();
  });
  $("previewVoice").addEventListener("click", () => {
    if (voice?.active) {
      stopAudio();
      return;
    }
    voice?.say("C, A, T. Cat.", {
      enabled: settings.voiceEnabled,
      source: voiceSource,
      slow: settings.slowVoice,
      preview: true,
    });
  });
  $("settingsDialog").addEventListener("close", stopAudio);
  function shuffle(items) {
    const a = [...items];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const display = (text) => (settings.lowercase ? text.toLowerCase() : text);
  const palette = [
    ["#eeebfb", "#5140b0", "#d9d3f5"],
    ["#e5f3fb", "#286084", "#c7e0ef"],
    ["#fff0d9", "#805519", "#edd6b2"],
    ["#e8f5ed", "#28734f", "#c9e3d3"],
    ["#fbe8ed", "#97435f", "#efccd7"],
  ];
  function renderChoices() {
    const choices = $("choices"),
      wordChoices = ["rhyme", "sight", "read"].includes(state.mode);
    choices.replaceChildren();
    choices.className =
      "choices" + (state.mode === "letters" ? " alphabet" : "");
    choices.classList.toggle("read-choices", state.mode === "read");
    if (state.mode === "read")
      choices.style.setProperty(
        "--reading-columns",
        Math.min(state.choices.length, 5),
      );
    if (["spell", "sounds", "missing"].includes(state.mode)) {
      choices.classList.add("letter-choices");
      choices.classList.toggle("many-choices", state.choices.length > 4);
      const columns = Math.min(state.choices.length, 5);
      choices.style.setProperty("--choice-columns", columns);
      choices.style.setProperty(
        "--choices-max",
        `${columns * 78 + (columns - 1) * 12}px`,
      );
    }
    choices.setAttribute(
      "aria-label",
      wordChoices ? "Word choices" : "Letter choices",
    );
    state.choices.forEach((choice, index) => {
      const button = document.createElement("button");
      button.className =
        "tile" + (wordChoices || choice.length > 1 ? " word-tile" : "");
      button.textContent = display(choice);
      button.dataset.value = choice;
      if (state.mode === "letters")
        button.setAttribute("aria-pressed", String(choice === state.target));
      button.setAttribute(
        "aria-label",
        !wordChoices && choice.length === 1 ? `Letter ${choice}` : choice,
      );
      let colors = palette[index % palette.length];
      if (settings.colorVowels && choice.length === 1)
        colors = "AEIOU".includes(choice) ? palette[4] : palette[1];
      button.style.setProperty("--tile-bg", colors[0]);
      button.style.setProperty("--tile-ink", colors[1]);
      button.style.setProperty("--tile-shadow", colors[2]);
      button.addEventListener("click", (event) => {
        if (button.dataset.dragClick && event.detail > 0) {
          delete button.dataset.dragClick;
          return;
        }
        choose(choice, button);
      });
      choices.append(button);
    });
  }
  function renderSlots() {
    const slots = $("slots");
    slots.className = "slots";
    const mode = state.mode;
    let units = [],
      filled = state.next,
      preview = false;
    if (mode === "spell") units = state.target.w.split("");
    else if (mode === "missing") {
      units = state.target.w.split("");
      filled = state.complete ? units.length : 0;
    } else if (mode === "read") units = state.target.t.split(" ");
    else if (mode === "rhyme") {
      units = state.target.w.split("");
      filled = units.length;
      preview = true;
    } else if (mode === "sight" && state.complete) {
      units = state.target.split("");
      filled = units.length;
    } else if (mode === "sounds" && state.complete) {
      units = [state.target.letter];
      filled = 1;
    } else if (mode === "letters") {
      units = [state.target || "A"];
      filled = 1;
      preview = true;
      $("letterCaption").textContent =
        `${display(state.target)} is for ${LETTERWORDS[state.target][0]} ${LETTERWORDS[state.target][1]}`;
    }
    if (units.length > 6 && mode !== "read") slots.classList.add("long-word");
    if (mode === "read")
      slots.style.setProperty("--sentence-columns", Math.min(units.length, 5));
    while (slots.children.length > units.length)
      slots.lastElementChild.remove();
    units.forEach((unit, index) => {
      const slot = slots.children[index] || document.createElement("span");
      slot.dataset.index = index;
      const isFilled = index < filled || (mode === "missing" && index > 0);
      slot.className =
        "slot" +
        (mode === "read" ? " word" : "") +
        (isFilled ? " filled" : index === filled ? " current" : "") +
        (preview ? " preview" : "");
      slot.textContent = display(isFilled || mode === "read" ? unit : "");
      slot.setAttribute(
        "aria-label",
        isFilled
          ? unit
          : mode === "read"
            ? unit + (index === filled ? ", next word" : "")
            : `Letter ${index + 1}, empty`,
      );
      if (!slot.parentElement) slots.append(slot);
    });
  }
  function traceSequence() {
    return [...new Set((pilot + alphabet).split(""))];
  }
  function cancelDemo() {
    cancelAnimationFrame(state.travel?.frame);
    state.travel = null;
    cancelAnimationFrame(state.demoFrame);
    state.demoFrame = 0;
    state.demo = null;
    $("showStroke").textContent = "▶ Show me";
  }
  function cancelPointer() {
    const pointer = state.pointer;
    state.pointer = null;
    state.attempt = null;
    if (pointer !== null) {
      try {
        if ($("traceCanvas").hasPointerCapture(pointer))
          $("traceCanvas").releasePointerCapture(pointer);
      } catch (_) {}
    }
  }
  // Today's session sends him here for its hard letters, then on to math.
  const session = (() => {
    const t = readObject("learn-trip"), logic = window.LearnLogic;
    if (!logic || !new URLSearchParams(location.search).has("trip")) return null;
    const letters = (Array.isArray(t.letters) ? t.letters : []).filter((l) =>
      Object.hasOwn(WordTrace.paths, l),
    );
    return letters.length ? letters : null;
  })();
  function leaveSession() {
    const t = readObject("learn-trip"),
      at = window.LearnLogic.legs(t).indexOf("words");
    if (t.step === at) save("learn-trip", { ...t, step: at + 1 });
    location.href = "numbers.html?trip";
  }
  // ---------- a child alone traces whole words, said by the word and never by a letter's name ----------
  // words.html?all keeps the whole alphabet, letter by letter, and the other games, for a grown-up.
  const byWords = !/[?&](all|word)\b/.test(location.search);
  const traceWords = () => [pilot, ...WORDS.map((word) => word.w).filter((w) => w !== pilot)];
  if (byWords) document.head.append(Object.assign(document.createElement("script"), { src: "learn-path.js" })); // Its voice says "follow me" and the word, also his name.
  const inWord = () => !!state.word && state.word[state.at] === state.target;
  const traceWord = () => (inWord() ? state.word : LETTERWORDS[state.target][0]).toLowerCase();
  function sayTrace(before = []) {
    if (!settings.voiceEnabled) return;
    stopAudio();
    if (window.LearnPath?.tell) window.LearnPath.tell([...before, traceWord()]);
    else speak(traceWord());
  }
  // A letter that was hard comes back first; else the next letter of his word, else the next word.
  function nextLetter() {
    if (state.word && state.at < state.word.length) return state.word[state.at];
    const hard = Object.keys(mastery.letters).find((l) => mastery.letters[l].hard && mastery.letters[l].due <= state.day && !state.seen.includes(l));
    state.word = "";
    if (hard) return hard;
    const list = traceWords();
    state.word = list.find((w) => !mastery[`tracedword:${w}`] && w !== state.last) || list[(list.indexOf(state.last) + 1) % list.length];
    state.last = state.word;
    state.at = 0;
    return state.word[0];
  }
  // Nothing for a while: he hears the word again and the hand draws the line once more. Three times.
  let quiet = 0, quietRuns = 0;
  function waitForHim(ms = 9000) {
    clearTimeout(quiet);
    if (!byWords) return;
    quiet = setTimeout(() => {
      if (state.mode !== "trace" || state.complete || quietRuns >= 3) return;
      if (document.hidden || state.pointer !== null || document.querySelector("dialog[open]")) return waitForHim();
      quietRuns++;
      sayTrace(["follow", "me"]);
      playStroke(false, true);
      waitForHim();
    }, ms);
  }
  // A line that went wrong: first he hears "try again", the second time the hand draws it.
  function stumble() {
    if (!byWords) return;
    state.wrong++;
    if (state.wrong % 2) sayTrace(["try", "again"]);
    else playStroke(false, true);
  }
  // The letter he had, or the next one by the rules in words-tracing.js.
  function chooseTrace(replay) {
    if (state.day !== today()) {
      state.day = today();
      state.seen = [];
    }
    if (replay) state.traceLetter = state.target;
    else if (!state.traceLetter)
      state.traceLetter = session?.shift() || (byWords ? nextLetter() : WordTrace.next(
        traceSequence(),
        mastery,
        state.day,
        state.seen,
      ));
    if (state.seen.at(-1) !== state.traceLetter)
      state.seen.push(state.traceLetter);
    return state.traceLetter;
  }
  // He slipped and left the letter: bring it back tomorrow.
  function keepSlips(least = 1) {
    if (state.mode !== "trace" || state.complete || state.slips < least) return;
    rememberTrace(state.target, true);
    state.slips = 0;
    state.helped = true; // Finishing it later today does not make it easy.
    save("word-rocket-mastery", mastery);
  }
  function rememberTrace(letter, helped) {
    mastery.letters[letter] = WordTrace.recall(
      mastery.letters[letter],
      state.slips,
      helped,
      today(),
    );
  }
  function beginRound(mode = state.mode, replay = false) {
    syncProgress();
    refreshProgress();
    stopAudio();
    cancelDemo();
    cancelPointer();
    cancelDrag();
    clearVisuals();
    keepSlips();
    state.round++;
    state.began = performance.now();
    state.mode = mode;
    // The address must not reopen tracing once he has left it.
    if (mode !== "trace" && location.hash === "#trace")
      history.replaceState(
        history.state,
        "",
        location.pathname + location.search,
      );
    if (tracing !== (mode === "trace")) {
      tracing = mode === "trace";
      saveSettings();
    }
    document.body.dataset.mode = mode;
    $("practiceCard").classList.remove("round-complete");
    $("completionBadge").hidden = true;
    $("replayRound").hidden = true;
    $("crewUnlock").hidden = true;
    $("flightComplete").hidden = true;
    $("practiceCard").classList.remove("flight-finished");
    state.next = 0;
    state.complete = false;
    state.wrong = 0;
    state.stroke = 0;
    state.reach = 0;
    $("prize")?.remove();
    state.slips = 0;
    state.helped = false;
    state.drawnForHim = false;
    state.completedInk = [];
    document.querySelectorAll(".activities [data-mode]").forEach((button) => {
      const selected = button.dataset.mode === mode;
      button.classList.toggle("selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
    $("openActivities").classList.toggle(
      "selected",
      !["spell", "trace"].includes(mode),
    );
    $("openActivities").setAttribute(
      "aria-label",
      !["spell", "trace"].includes(mode)
        ? `${modes[mode][0]}. More learning activities`
        : "More learning activities",
    );
    $("lessonTitle").textContent = modes[mode][0];
    $("instruction").textContent = modes[mode][1];
    $("exerciseTag").textContent = modes[mode][2];
    $("practiceCard").classList.toggle("trace-active", mode === "trace");
    document
      .querySelector(".lesson")
      .classList.toggle("trace-active", mode === "trace");
    $("wordExercise").hidden = mode === "trace";
    $("traceExercise").hidden = mode !== "trace";
    if (mode === "trace") $("feedback").before($("completionBadge"));
    else $("answerBank").append($("completionBadge"));
    $("chooseWord").hidden = !["spell", "trace"].includes(mode);
    $("chooseWord").textContent =
      mode === "trace" ? "▦ Pick a letter" : "▦ Pick a word";
    $("hint").hidden = mode === "letters" || mode === "trace";
    $("next").hidden = mode === "letters";
    $("next").disabled = false;
    $("next").innerHTML =
      (mode === "trace" ? "Skip letter" : "Try another") +
      ' <span aria-hidden="true">→</span>';
    $("letterCaption").textContent = "";
    updateAudioUI();
    $("hear").hidden = false;
    $("exerciseCount").textContent = "";
    feedback("You can take your time.");
    updateFlight();
    if (mode === "spell") {
      state.target = WORDS[state.wordIndex];
      state.sequence = state.target.w.split("");
      $("exerciseTag").textContent = `${state.sequence.length} LETTERS`;
      state.choices = shuffle([
        ...state.sequence,
        ...(settings.extraLetters
          ? shuffle(
              alphabet
                .split("")
                .filter((letter) => !state.sequence.includes(letter)),
            ).slice(0, 2)
          : []),
      ]);
      feedback("Tap a letter or drag it.");
      updateFlight();
      saveSpellingResume();
    } else if (mode === "trace") {
      state.target = chooseTrace(replay);
      $("traceLetter").textContent = state.target;
      $("traceLetter").setAttribute("aria-label", `Hear letter ${state.target}`);
      $("traceExample").textContent =
        `${state.target} is for ${LETTERWORDS[state.target][0]} ${LETTERWORDS[state.target][1]}`;
      if (byWords && inWord()) // His word, with the letter he draws now standing out. (Names and words are A to Z only.)
        $("traceExample").innerHTML = [...state.word].map((c, i) => (i === state.at ? `<u style="font-size:1.6em">${c}</u>` : c)).join("") + " " + (WORDS.find((word) => word.w === state.word)?.e || "");
      else if (byWords) $("traceExample").textContent = `${LETTERWORDS[state.target][0]} ${LETTERWORDS[state.target][1]}`;
      updateTrace();
      drawTrace();
      if (byWords) {
        quietRuns = 0;
        if (!state.drawnOnce) { // The first letter he meets: the hand draws it once, then it is his turn.
          state.drawnOnce = true;
          playStroke(false, true);
        }
        waitForHim();
      }
      document.documentElement.dataset.ready = "letters";
      return;
    } else if (mode === "letters") {
      state.target = "A";
      state.choices = alphabet.split("");
    } else if (mode === "sounds") {
      const order = "SATIPNCKEHRMDGOULFBJZWVYQX";
      const letter = order[state.soundIndex % order.length];
      const example =
        { I: ["Insect", "🐛"], X: ["Box", "📦"] }[letter] ||
        LETTERWORDS[letter];
      state.target = {
        w: example[0].split(" ")[0].toUpperCase(),
        e: example[1],
        letter,
        ending: letter === "X",
      };
      // A spoken example gives a real sound, rather than synthesized "buh" or "sss".
      state.choices = shuffle([
        letter,
        ...shuffle(
          alphabet
            .split("")
            .filter(
              (l) =>
                l !== letter &&
                !(["C", "K"].includes(letter) && ["C", "K"].includes(l)),
            ),
        ).slice(0, 3),
      ]);
      feedback("Tap 🔊 and listen.");
      if (state.target.ending) {
        $("instruction").textContent =
          "Which letter ends the word you hear?";
        $("exerciseTag").textContent = "ENDING SOUNDS";
      }
    } else if (mode === "rhyme") {
      const families = [
        ["CAT", "HAT", "BAT", "RAT"],
        ["DOG", "LOG"],
        ["SUN", "RUN"],
        ["BOX", "FOX"],
        ["HEN", "PEN"],
        ["BEE", "TREE"],
      ];
      if (!replay) {
        const family = shuffle(families)[0],
          pair = shuffle(family);
        state.target = WORDS.find((word) => word.w === pair[0]);
        state.answer = pair[1];
      }
      state.choices = shuffle([
        state.answer,
        ...shuffle(
          WORDS.filter(
            (word) =>
              !families.some(
                (f) => f.includes(state.target.w) && f.includes(word.w),
              ) && word.w !== pilot,
          ),
        )
          .slice(0, 2)
          .map((word) => word.w),
      ]);
      feedback(`What rhymes with ${display(state.target.w)}?`);
    } else if (mode === "missing") {
      if (!replay)
        state.target = shuffle(
          WORDS.filter((word) => word.w.length === 3 && word.w !== pilot),
        )[0];
      state.choices = shuffle([
        state.target.w[0],
        ...shuffle(
          alphabet.split("").filter((letter) => letter !== state.target.w[0]),
        ).slice(0, 2),
      ]);
    } else if (mode === "sight") {
      state.target = SIGHT[state.sightIndex % SIGHT.length];
      state.choices = shuffle([
        state.target,
        ...shuffle(SIGHT.filter((word) => word !== state.target)).slice(0, 2),
      ]);
      feedback("Tap 🔊 and listen.");
    } else if (mode === "read") {
      const level = replay ? state.target.lvl || 1 : readingLevel();
      if (state.readLevel !== level) state.readIndex = 0;
      state.readLevel = level;
      const deck = SENTENCES.filter(
        (sentence) => (sentence.lvl || 1) === level,
      );
      if (!replay) state.target = deck[state.readIndex % deck.length];
      state.sequence = state.target.t.split(" ");
      state.choices = [...state.sequence];
      $("exerciseTag").textContent = `LEVEL ${level}`;
      $("exerciseCount").textContent =
        `${deck.indexOf(state.target) + 1} / ${deck.length}`;
    }
    $("clue").textContent =
      state.target.e ||
      (mode === "letters"
        ? LETTERWORDS[state.target][1]
        : mode === "sight"
          ? "👀"
          : "👂");
    $("clue").classList.toggle(
      "paired-clue",
      mode === "read" && state.target.e.length > 2,
    );
    window.WordRocketScene?.setPicture?.($("clue").textContent);
    $("clue").setAttribute(
      "aria-label",
      state.target.w
        ? state.target.w.toLowerCase()
        : mode === "letters"
          ? LETTERWORDS[state.target][0]
          : state.target.t?.toLowerCase() || "Listen to the clue",
    );
    $("clueButton").setAttribute(
      "aria-label",
      mode === "letters"
        ? `Hear letter ${state.target}`
        : `Hear ${state.target.w || state.target.t || state.target}`,
    );
    renderSlots();
    renderChoices();
    if (!settings.voiceEnabled || !voice?.supported) {
      if (mode === "sounds")
        feedback(
          `Find the ${state.target.ending ? "last" : "first"} letter in ${display(state.target.w)}.`,
        );
      if (mode === "sight") feedback(`Find ${display(state.target)}.`);
    }
  }
  function complete(text, reward, fields = {}) {
    if (state.complete) return;
    syncProgress();
    const task =
      state.mode === "rhyme"
        ? [state.target.w, state.answer].sort().join(":")
        : state.mode === "sounds"
          ? state.target.letter
          : state.target.w || state.target.t || state.target;
    const key = `${state.mode}:${task}`;
    const practiced =
      mastery[key] === true ||
      (state.mode === "spell" && doneWords[task] === true) ||
      (state.mode === "read" && doneSentences[task] === true);
    // A letter that came back on its day earns its star again.
    const due =
      state.mode === "trace" &&
      window.LearnLogic &&
      (mastery.letters[task]?.due || 0) <= today();
    if (practiced && !due) reward = 0;
    if (state.mode === "trace") {
      rememberTrace(task, state.helped);
      state.traceLetter = "";
    }
    mastery[key] = true;
    save("word-rocket-mastery", mastery);
    if (state.mode === "spell") {
      doneWords[task] = true;
      save("aury-words", doneWords);
      saveSpellingResume();
    } else if (state.mode === "read") {
      doneSentences[task] = true;
      save("aury-sents", doneSentences);
      save("aury-readlvl", String(readingLevel()));
    }
    state.complete = true;
    if (state.mode === "trace") window.Learn?.diary?.("letters", state.helped || state.drawnForHim ? 1 : 0); // For the father's page.
    stopAudio();
    cancelDemo();
    if (
      state.mode === "spell" &&
      state.flight.length < 3 &&
      !state.flight.includes(state.target.w)
    )
      state.flight.push(state.target.w);
    updateFlight();
    // Save and award once before narration. Replay never awards again.
    const crewBefore = Math.min(CREW.length, Math.floor(stars / 10));
    stars += reward;
    save("kid-stars", String(stars));
    log({ stars: reward, ...fields });
    refreshProgress();
    feedback(text, "success");
    $("practiceCard").classList.add("round-complete");
    $("rewardStars").textContent = reward
      ? `+${reward} ${reward === 1 ? "star" : "stars"}`
      : "Practice complete";
    $("rewardSymbol").textContent = reward ? "★" : "✓";
    $("completionBadge").classList.toggle("practice-complete", !reward);
    $("completionBadge").hidden = false;
    $("replayRound").hidden = false;
    const flightFinished = state.mode === "spell" && state.flight.length === 3;
    $("flightComplete").hidden = !flightFinished;
    $("practiceCard").classList.toggle("flight-finished", flightFinished);
    const crewAfter = Math.min(CREW.length, Math.floor(stars / 10));
    if (crewAfter > crewBefore) {
      $("crewUnlock").textContent =
        `${CREW[crewAfter - 1][1]} ${CREW[crewAfter - 1][0]} joined your crew!`;
      $("crewUnlock").hidden = false;
    }
    $("next").innerHTML =
      (flightFinished
        ? "New flight"
        : state.mode === "trace"
          ? session && !session.length
            ? "Do the math"
            : "Next letter"
          : state.mode === "spell"
            ? "Next word"
            : "Next") + ' <span aria-hidden="true">→</span>';
    $("hint").hidden = true;
    if (state.mode !== "trace") {
      if (!["spell", "read"].includes(state.mode)) renderSlots();
      $("choices")
        .querySelectorAll("button")
        .forEach((button) => {
          button.disabled = true;
        });
    }
    celebrate(reward);
    $("next").focus({ preventScroll: true });
    if (byWords && state.mode === "trace") { // He need not find the next button.
      const round = state.round;
      setTimeout(() => state.round === round && state.complete && !document.hidden && !document.querySelector("dialog[open]") && nextRound(true), byWords ? 6000 : 2600);
    }
  }
  function expected() {
    if (["spell", "read"].includes(state.mode))
      return state.sequence[state.next];
    if (state.mode === "sounds") return state.target.letter;
    if (state.mode === "missing") return state.target.w[0];
    if (state.mode === "rhyme") return state.answer;
    return state.target;
  }
  async function finishSpelling(letter) {
    const run = completionRun,
      round = state.round,
      word = state.target.w;
    const current = () =>
      run === completionRun &&
      round === state.round &&
      state.complete &&
      !document.hidden &&
      !document.querySelector("dialog[open]");
    const lastLetter = await speak(`${letter}.`, 0.85, letter);
    if (lastLetter === "canceled" || !current()) return;
    const completedWord = await speak(word.toLowerCase() + ".", 0.8);
    if (completedWord === "canceled" || !current()) return;
    completionTimer = setTimeout(
      () => {
        completionTimer = 0;
        if (current()) nextRound(true);
      },
      settings.voiceEnabled && voice?.supported ? 900 : 1600,
    );
  }
  function choose(value, button, source) {
    if (state.complete || button.disabled) return;
    if (state.mode === "letters") {
      state.target = value;
      [...$("choices").children].forEach((tile) =>
        tile.setAttribute("aria-pressed", String(tile === button)),
      );
      renderSlots();
      $("clue").textContent = LETTERWORDS[value][1];
      $("clue").setAttribute("aria-label", LETTERWORDS[value][0]);
      window.WordRocketScene?.setPicture?.(LETTERWORDS[value][1]);
      $("clueButton").setAttribute("aria-label", `Hear letter ${value}`);
      window.WordRocketScene?.react();
      sayLetter();
      return;
    }
    const need = expected(),
      ok = value === need;
    log({ taps: 1, correct: ok ? 1 : 0 });
    if (!ok) {
      state.wrong++;
      stopAudio();
      feedback(
        state.mode === "rhyme"
          ? `${display(value)} ends another way. Try again.`
          : `Try again. Look for ${display(need)}.`,
        "guidance",
      );
      if (state.wrong >= 2) showHint(false);
      animate(
        button,
        [
          { transform: "translateX(0)" },
          { transform: "translateX(-3px)" },
          { transform: "translateX(3px)" },
          { transform: "translateX(0)" },
        ],
        { duration: 220 },
      );
      return;
    }
    state.wrong = 0;
    $("choices")
      .querySelectorAll(".hinted")
      .forEach((tile) => tile.classList.remove("hinted"));
    if (["spell", "read"].includes(state.mode)) {
      const index = state.next;
      button.disabled = true;
      state.next++;
      renderSlots();
      animatePlacement(button, index, source);
      window.WordRocketScene?.react();
      if (state.next < state.sequence.length) {
        feedback(
          state.mode === "spell"
            ? `${state.next} ${state.next === 1 ? "letter" : "letters"} found. Keep going!`
            : "Now the next word.",
        );
        speak(
          state.mode === "spell" ? `${value}.` : value.toLowerCase(),
          0.85,
          state.mode === "spell" ? value : "",
        );
        const available = [...$("choices").querySelectorAll("button")].find(
          (tile) => !tile.disabled,
        );
        if (available) available.focus({ preventScroll: true });
        return;
      }
    }
    if (state.mode === "spell") {
      complete(`You spelled ${display(state.target.w)}!`, 2, { words: 1 });
      finishSpelling(value);
    } else if (state.mode === "read") {
      complete("You read a sentence!", 2);
    } else if (state.mode === "rhyme")
      complete(`${display(state.target.w)} and ${display(value)} rhyme!`, 1);
    else if (state.mode === "missing") {
      state.next = state.target.w.length;
      complete(`You made ${display(state.target.w)}!`, 1);
    } else if (state.mode === "sounds")
      complete(
        `${display(value)} ${state.target.ending ? "ends" : "starts"} ${state.target.w.toLowerCase()}!`,
        1,
      );
    else complete(`You found ${display(value)}!`, 1);
  }
  function showHint(withSpeech = true) {
    if (state.complete) return;
    const need = expected();
    const button = [...$("choices").querySelectorAll("button")].find(
      (tile) => !tile.disabled && tile.dataset.value === need,
    );
    if (button) button.classList.add("hinted");
    const text =
      state.mode === "rhyme"
        ? `${state.target.w.toLowerCase()} and ${need.toLowerCase()} have the same ending.`
        : `Look for ${display(need)}.`;
    feedback(text);
    if (withSpeech) {
      if (["spell", "sounds", "missing"].includes(state.mode))
        speak(`${need}.`, 0.85, need);
      else speak(state.mode === "rhyme" ? text : `Find ${need}.`);
    }
  }
  $("hint").addEventListener("click", () => showHint());
  $("clueButton").addEventListener("click", () => {
    window.WordRocketScene?.react("picture");
    hearExercise();
  });
  $("rocketBuddy").addEventListener("click", () => {
    window.WordRocketScene?.react();
    if (!$("rocketBuddy").classList.contains("scene-ready"))
      animate(
        $("rocketBuddy"),
        [
          { transform: "rotate(0)" },
          { transform: "rotate(-8deg)", offset: 0.35 },
          { transform: "rotate(0)" },
        ],
        { duration: 480, easing: "cubic-bezier(.2,0,0,1)" },
      );
    if (!state.complete && ["spell", "read", "letters"].includes(state.mode))
      feedback("High five! Rocco's ready when you are.");
  });
  for (const [e, yes] of [["keydown", true], ["pointerdown", false]]) addEventListener(e, () => document.documentElement.classList.toggle("keys", yes), true);
  // The pressed button is gone or means something new now, so keyboard focus moves on.
  const focusStart = () =>
    $(state.mode === "trace" ? "traceCanvas" : "hear").focus({
      preventScroll: true,
    });
  $("replayRound").addEventListener("click", () => {
    beginRound(state.mode, true);
    focusStart();
  });
  $("traceLetter").addEventListener("click", hearExercise);
  const sayLetter = () =>
    state.mode === "trace"
      ? sayTrace() // Never the letter's name.
      : speak(`${state.target} is for ${LETTERWORDS[state.target][0]}.`);
  function hearExercise() {
    stopAudio();
    if (!settings.voiceEnabled) {
      audioNote("Voice is off. A grown-up can turn it on in Settings.");
      return;
    }
    if (["letters", "trace"].includes(state.mode)) sayLetter();
    else if (state.mode === "sounds") {
      const word = state.target.w.toLowerCase();
      if (!state.complete)
        feedback(
          `Which letter ${state.target.ending ? "ends" : "starts"} ${word}?`,
        );
      speak(
        `${word}. Which letter ${state.target.ending ? "ends" : "starts"} ${word}?`,
      );
    } else if (state.mode === "sight") {
      if (!state.complete) feedback(`Find ${display(state.target)}.`);
      speak(`Find the word ${state.target.toLowerCase()}.`);
    } else if (state.mode === "rhyme")
      speak(`What rhymes with ${state.target.w.toLowerCase()}?`);
    else if (state.mode === "read")
      speak(state.target.t.toLowerCase() + ".", 0.8);
    else speak(state.target.w.toLowerCase() + ".", 0.8);
  }
  $("hear").addEventListener("click", () =>
    voice?.active ? stopAudio() : hearExercise(),
  );
  function nextRound(announce = false) {
    syncProgress();
    if (state.mode === "spell" && state.flight.length === 3) state.flight = [];
    if (state.mode === "spell") state.wordIndex = nextWordIndex();
    if (state.mode === "trace") {
      keepSlips();
      if (inWord()) state.at++;
      state.traceLetter = "";
      if (session && !session.length) return leaveSession();
    }
    if (state.mode === "read") state.readIndex++;
    if (state.mode === "sight") state.sightIndex++;
    if (state.mode === "sounds") state.soundIndex++;
    beginRound();
    if (announce === true) byWords && state.mode === "trace" ? sayTrace(["follow", "me"]) : hearExercise();
    focusStart();
  }
  $("next").addEventListener("click", (event) => {
    // A double tap is one tap. It must not skip a letter he never saw.
    const early =
      state.mode === "trace" && performance.now() - state.began < 400;
    if (event.detail < 2 && !early) nextRound(byWords);
  });

  // Taps and drags share choose(), so they have identical rules and rewards.
  function cancelDrag() {
    const drag = state.drag;
    state.drag = null;
    if (!drag) return;
    if (drag.ghost) drag.button.dataset.dragClick = "1";
    drag.ghost?.remove();
    drag.button.classList.remove("dragging");
    $("slots")
      .querySelectorAll(".drop-ready")
      .forEach((slot) => slot.classList.remove("drop-ready"));
    try {
      if (drag.button.hasPointerCapture(drag.pointer))
        drag.button.releasePointerCapture(drag.pointer);
    } catch (_) {}
  }
  function dropTarget(x, y) {
    const slot = $("slots").querySelector(".current");
    if (!slot) return null;
    const rect = slot.getBoundingClientRect();
    return x >= rect.left - 10 &&
      x <= rect.right + 10 &&
      y >= rect.top - 10 &&
      y <= rect.bottom + 10
      ? slot
      : null;
  }
  $("choices").addEventListener("pointerdown", (event) => {
    const button = event.target.closest(".tile");
    if (!button) return;
    if (state.mode !== "spell" || state.complete || button.disabled || event.button !== 0) return;
    // Ignore the browser click after a palm, a second touch or a long hold. Keyboard clicks still work.
    button.dataset.dragClick = "1";
    if (event.pointerType === "touch" && Math.max(event.width, event.height) > 110) return;
    if (state.drag) {
      if (state.drag.ghost || event.timeStamp - state.drag.since < 400) return;
      cancelDrag(); // A resting thumb yields to the finger taking a letter.
    }
    const held = button.getBoundingClientRect();
    state.drag = {
      button,
      // Where on the letter he holds it, so that it does not jump.
      dx: held.left + held.width / 2 - event.clientX,
      dy: held.top + held.height / 2 - event.clientY,
      pointer: event.pointerId,
      since: event.timeStamp,
      x: event.clientX,
      y: event.clientY,
      round: state.round,
      ghost: null,
    };
    try {
      button.setPointerCapture(event.pointerId);
    } catch (_) {}
  });
  $("choices").addEventListener("pointermove", (event) => {
    const drag = state.drag;
    if (!drag || drag.pointer !== event.pointerId) return;
    if (
      !drag.ghost &&
      Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 8
    )
      return;
    event.preventDefault();
    if (!drag.ghost) {
      stopAudio();
      const rect = drag.button.getBoundingClientRect(),
        ghost = drag.button.cloneNode(true);
      ghost.className = "tile drag-letter";
      ghost.disabled = false;
      ghost.removeAttribute("aria-label");
      ghost.setAttribute("aria-hidden", "true");
      ghost.tabIndex = -1;
      ghost.style.width = `${rect.width}px`;
      ghost.style.height = `${rect.height}px`;
      document.body.append(ghost);
      drag.ghost = ghost;
      drag.button.classList.add("dragging");
    }
    drag.ghost.style.left = `${event.clientX + drag.dx}px`;
    drag.ghost.style.top = `${event.clientY + drag.dy}px`;
    const slot = dropTarget(event.clientX, event.clientY);
    $("slots")
      .querySelectorAll(".current")
      .forEach((current) =>
        current.classList.toggle("drop-ready", current === slot),
      );
  });
  $("choices").addEventListener("pointerup", (event) => {
    const drag = state.drag;
    if (!drag || drag.pointer !== event.pointerId) return;
    if (!drag.ghost) {
      cancelDrag();
      if (event.timeStamp - drag.since <= 1000 && drag.round === state.round) {
        if (event.pointerType === "touch") choose(drag.button.dataset.value, drag.button);
        else delete drag.button.dataset.dragClick;
      }
      return;
    }
    event.preventDefault();
    const source = drag.ghost.getBoundingClientRect(),
      accepted = dropTarget(event.clientX, event.clientY) || dropTarget(event.clientX + drag.dx, event.clientY + drag.dy); // The finger or the letter is in the box.
    cancelDrag();
    if (drag.round !== state.round) return;
    if (accepted) choose(drag.button.dataset.value, drag.button, source);
    else feedback("Drop it in the bright box.");
  });
  const cancelDraggedPointer = (event) => {
    if (state.drag?.pointer !== event.pointerId) return;
    cancelDrag();
  };
  $("choices").addEventListener("pointercancel", cancelDraggedPointer);
  $("choices").addEventListener("lostpointercapture", cancelDraggedPointer);

  // Tracing keeps completed strokes. An invalid gesture never adds progress or ink.
  const traceCanvas = $("traceCanvas"),
    traceContext = traceCanvas.getContext("2d");
  function tracePaths() {
    return WordTrace.paths[state.target];
  }
  function updateTrace() {
    const paths = tracePaths(),
      completed = state.stroke;
    $("strokeCount").textContent = state.complete
      ? "All done!"
      : `Stroke ${completed + 1} of ${paths.length}`;
    $("strokeInstruction").textContent = state.complete
      ? "All done!"
      : `Start at ${completed + 1}. Follow the arrow to the star.`;
    traceCanvas.setAttribute(
      "aria-label",
      state.complete
        ? `Letter ${state.target}, done`
        : `Letter ${state.target}, stroke ${completed + 1} of ${paths.length}. Draw it with a finger, or press Enter to see it drawn.`,
    );
    $("exerciseCount").textContent =
      `${alphabet.split("").filter((l) => mastery[`trace:${l}`] === true).length} of 26 done`;
    $("traceProgress").setAttribute("aria-valuemax", paths.length);
    $("traceProgress").setAttribute("aria-valuenow", completed);
    $("traceProgress").firstElementChild.style.width =
      `${(completed / paths.length) * 100}%`;
    $("retryStroke").disabled = state.complete;
    $("showStroke").disabled = state.complete;
    if (!state.complete)
      feedback(`Start at ${completed + 1}. Go to the star.`);
  }
  function drawPath(points, color, width, dashed = false) {
    if (!points || !points.length) return;
    traceContext.beginPath();
    traceContext.strokeStyle = color;
    traceContext.lineWidth = width;
    traceContext.lineCap = "round";
    traceContext.lineJoin = "round";
    traceContext.setLineDash(dashed ? [1.3, 2] : []);
    points.forEach((p, i) =>
      i ? traceContext.lineTo(...p) : traceContext.moveTo(...p),
    );
    traceContext.stroke();
    traceContext.setLineDash([]);
  }
  // ---------- his page: one big letter, a fat bright line, a rocket at its tip ----------
  const VIEW = 88, EDGE = 6, INK = ["#ff5a3c", "#ff9d00", "#16a862", "#2f86ff"];
  let dot = null, guide = null, kid = null; // kid: the finger that is down now.
  const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function drawKid() {
    const x = traceContext, paths = tracePaths(), k = traceCanvas.width / VIEW, color = INK[state.stroke % INK.length];
    x.setTransform(k, 0, 0, k, -EDGE * k, -EDGE * k);
    x.clearRect(EDGE, EDGE, VIEW, VIEW);
    paths.forEach((p) => drawPath(p, "#2b4a86", 18));
    paths.forEach((p) => drawPath(p, "#fff", 15));
    state.completedInk.forEach((p, i) => drawPath(p, INK[i % INK.length], 11));
    const path = !state.complete && paths[state.stroke];
    if (dot) dot.hidden = !path || !!state.demo || state.pointer !== null;
    if (dot) guide.hidden = dot.hidden || !!state.travel;
    if (!path) return;
    drawPath(path, "#ffe680", 11);
    drawPath(path.slice(state.reach), "#2b4a86", 1.6, true);
    const painted = state.demo || (state.reach ? path.slice(0, state.reach + 1) : null);
    if (painted) {
      drawPath(painted, color, 11);
      const tip = painted.at(-1), before = painted[Math.max(0, painted.length - 6)];
      x.save();
      x.translate(...tip);
      x.rotate(Math.atan2(tip[1] - before[1], tip[0] - before[0]) + Math.PI / 4); // The rocket in the picture already points up and right.
      x.font = "13px system-ui";
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.fillText("\u{1F680}", 0, 0);
      x.restore();
    }
    if (dot) for (const el of [dot, guide]) {
      el.style.left = ((path[state.reach][0] - EDGE) / VIEW) * 100 + "%";
      el.style.top = ((path[state.reach][1] - EDGE) / VIEW) * 100 + "%";
    }
  }
  const kidPoint = (e, r) => [EDGE + ((e.clientX - r.left) / r.width) * VIEW, EDGE + ((e.clientY - r.top) / r.height) * VIEW];
  // Sixty points beside the line is still on it.
  function kidMove(event) {
    const path = tracePaths()[state.stroke], r = traceCanvas.getBoundingClientRect(), tol = (60 / r.width) * VIEW;
    if (Math.hypot(event.clientX - kid.x, event.clientY - kid.y) > 12) kid.moved = true;
    const samples = event.getCoalescedEvents?.() || [];
    for (const sample of samples.length ? samples : [event]) {
      const to = kidPoint(sample, r), from = kid.last, steps = Math.max(1, Math.ceil(apart(from, to) / 2));
      for (let i = 1; i <= steps; i++) {
        const p = [from[0] + ((to[0] - from[0]) * i) / steps, from[1] + ((to[1] - from[1]) * i) / steps];
        kid.near ||= apart(path[state.reach], p) <= tol;
        if (!kid.near) continue;
        // Only a little way ahead of where he is, so that a scribble does not jump to the end.
        let best = state.reach, least = Infinity;
        for (let j = state.reach; j <= Math.min(path.length - 1, state.reach + 14); j++) {
          const d = apart(path[j], p);
          if (d <= least) { least = d; best = j; }
        }
        if (least <= tol) state.reach = best;
      }
      kid.last = to;
    }
    if (kid.moved && state.reach >= path.length - 4) {
      cancelPointer();
      acceptStroke(path);
    }
    drawTrace();
  }
  function kidDown(event, was) { // was: where the dot was still travelling to.
    const path = tracePaths()[state.stroke], r = traceCanvas.getBoundingClientRect(), p = kidPoint(event, r);
    kid = { was, x: event.clientX, y: event.clientY, moved: false, near: apart(path[state.reach], p) <= (60 / r.width) * VIEW, last: p };
    state.pointer = event.pointerId;
    try {
      traceCanvas.setPointerCapture(event.pointerId);
    } catch (_) {}
    drawTrace();
  }
  // The dot goes along the line by itself, at a pace his eyes can follow, and it counts as his own drag does.
  function travel(to) {
    const path = tracePaths()[state.stroke];
    let at = state.reach, then = performance.now();
    const go = (now) => {
      at = Math.min(to, at + (Math.max(0, now - then) / 1000) * 40);
      then = now;
      state.reach = Math.floor(at);
      if (state.reach >= path.length - 4) {
        cancelDemo();
        return acceptStroke(path), drawTrace();
      }
      if (at < to) state.travel.frame = requestAnimationFrame(go);
      else state.travel = null;
      drawTrace();
    };
    state.travel = { to, frame: requestAnimationFrame(go) };
  }
  // One tap does what a drag does: on the dot, to the end of the line; on the road ahead, as far as there.
  function kidUp(event) {
    const { moved, near, was } = kid;
    cancelPointer();
    const path = tracePaths()[state.stroke], r = traceCanvas.getBoundingClientRect(), p = kidPoint(event, r), tol = (60 / r.width) * VIEW;
    let to = 0;
    if (!moved) {
      if (apart(path[state.reach], p) <= 9) to = path.length - 1;
      else {
        let least = tol;
        for (let j = state.reach + 1; j < path.length; j++) {
          const d = apart(path[j], p);
          if (d <= least) { least = d; to = j; }
        }
        if (to >= path.length - 6) to = path.length - 1;
      }
    }
    to = Math.max(to, was || 0);
    if (to > state.reach) travel(to);
    else if (!near) sayTrace(["try", "again"]); // A touch never starts the showing again.
    drawTrace();
  }
  function fitBoard() {
    if (!byWords) return;
    const w = Math.min(1024, Math.round(traceCanvas.clientWidth * (window.devicePixelRatio || 1)));
    if (w > 0 && traceCanvas.width !== w) traceCanvas.width = traceCanvas.height = w;
    drawTrace();
  }
  // The thing with that letter, and stars.
  function prize() {
    const box = document.createElement("div");
    box.id = "prize";
    box.setAttribute("aria-hidden", "true");
    box.innerHTML = `<b>${LETTERWORDS[state.target][1]}</b><span><i>\u2B50</i><i>\u2B50</i><i>\u2B50</i></span>`;
    document.body.append(box);
    animate(traceCanvas, [{ transform: "none" }, { transform: "translateY(-9%) scale(1.06)", offset: 0.3 }, { transform: "scale(1.04, .94)", offset: 0.55 }, { transform: "translateY(-3%)", offset: 0.75 }, { transform: "none" }], { duration: 900, easing: "ease-out" });
  }
  function drawTrace() {
    if (state.mode !== "trace") return;
    if (byWords) return drawKid();
    const x = traceContext,
      paths = tracePaths();
    x.setTransform(
      traceCanvas.width / 100,
      0,
      0,
      traceCanvas.height / 100,
      0,
      0,
    );
    x.clearRect(0, 0, 100, 100);
    x.fillStyle = "#fcfbf8";
    x.fillRect(0, 0, 100, 100);
    [18, 50, 82].forEach((y) =>
      drawPath(
        [
          [7, y],
          [93, y],
        ],
        "#e7e3dc",
        0.3,
        true,
      ),
    );
    paths.forEach((path) => drawPath(path, "#e8e5df", 7));
    state.completedInk.forEach((path) => drawPath(path, "#38946a", 3.6));
    if (state.complete) return;
    const path = paths[state.stroke];
    drawPath(path, "#e5ddfa", 8);
    drawPath(path, "#9381ce", 0.7, true);
    if (state.attempt && state.attempt.valid)
      drawPath(state.attempt.ink, "#6653cf", 3.6);
    if (state.demo) {
      drawPath(state.demo, "#6653cf", 3.6);
      const tip = state.demo.at(-1); // The hand that draws it.
      x.font = "14px system-ui";
      x.textAlign = "center";
      x.fillText("\u{1F446}", tip[0] + 2, tip[1] + 12);
    }
    const start = path[0],
      end = path.at(-1),
      next = path[Math.min(12, path.length - 1)];
    const angle = Math.atan2(next[1] - start[1], next[0] - start[0]);
    x.save();
    x.translate(start[0], start[1]);
    x.rotate(angle);
    x.beginPath();
    x.moveTo(10, 0);
    x.lineTo(6.5, -2);
    x.moveTo(10, 0);
    x.lineTo(6.5, 2);
    x.strokeStyle = "#6653cf";
    x.lineWidth = 0.9;
    x.stroke();
    x.restore();
    x.fillStyle = "#fff";
    x.beginPath();
    x.arc(...end, 3.8, 0, Math.PI * 2);
    x.fill();
    x.font = "6px system-ui";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillStyle = "#b38028";
    x.fillText("★", end[0], end[1] + 0.25);
    // Closed loops need distinct start/end markers, so the end star sits beside the dot.
    if (Math.hypot(start[0] - end[0], start[1] - end[1]) < 9)
      x.fillText("★", end[0] + 9, end[1]);
    x.fillStyle = "#6653cf";
    x.beginPath();
    x.arc(...start, 4.5, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = "#fff";
    x.font = "bold 4.7px system-ui";
    x.fillText(String(state.stroke + 1), start[0], start[1] + 0.1);
  }
  function tracePoint(event) {
    const rect = traceCanvas.getBoundingClientRect();
    return [
      ((event.clientX - rect.left) / rect.width) * 100,
      ((event.clientY - rect.top) / rect.height) * 100,
    ];
  }
  let held = null; // Where and when the finger of state.pointer came down, and whether it has moved.
  traceCanvas.addEventListener("pointermove", (event) => {
    if (held && state.pointer === event.pointerId) held.moved ||= Math.hypot(event.clientX - held.x, event.clientY - held.y) >= 9;
  });
  traceCanvas.addEventListener("pointerdown", (event) => {
    const rests = state.pointer !== null && held && !held.moved && event.timeStamp - held.since >= 300;
    if (
      state.mode !== "trace" ||
      state.complete ||
      (state.pointer !== null && !rests) ||
      (event.pointerType === "touch" && Math.max(event.width, event.height) > 110) ||
      event.button !== 0
    )
      return; // Not only the primary pointer: a thumb may be holding the tablet.
    event.preventDefault();
    if (rests) cancelPointer(); // A thumb that only lies there: this finger takes over.
    held = { x: event.clientX, y: event.clientY, since: event.timeStamp, moved: false };
    stopAudio();
    const was = state.travel?.to;
    cancelDemo();
    if (byWords) return kidDown(event, was);
    state.attempt = WordTrace.begin(
      tracePaths()[state.stroke],
      tracePoint(event),
    );
    if (!state.attempt) {
      feedback(`Start at the purple ${state.stroke + 1}.`, "guidance");
      drawTrace();
      stumble();
      return;
    }
    state.pointer = event.pointerId;
    try {
      traceCanvas.setPointerCapture(event.pointerId);
    } catch (_) {} // The finger has already left.
    feedback("Go all the way to the star.");
    drawTrace();
  });
  traceCanvas.addEventListener("pointermove", (event) => {
    if (byWords) return state.pointer === event.pointerId ? (event.preventDefault(), kidMove(event)) : undefined;
    if (
      state.pointer !== event.pointerId ||
      !state.attempt ||
      !state.attempt.valid
    )
      return;
    event.preventDefault();
    const samples =
      typeof event.getCoalescedEvents === "function"
        ? event.getCoalescedEvents()
        : [];
    for (const sample of samples.length ? samples : [event]) {
      if (!WordTrace.move(state.attempt, tracePoint(sample))) {
        feedback("Oops! Lift up and try again.", "guidance");
        break;
      }
    }
    drawTrace();
  });
  function acceptStroke(ink) {
    state.completedInk.push(ink);
    state.stroke++;
    state.reach = 0;
    if (state.stroke < tracePaths().length) {
      updateTrace();
      feedback(`Nice! Now start at ${state.stroke + 1}.`, "success");
      return;
    }
    if (byWords && inWord() && state.at === state.word.length - 1) mastery[`tracedword:${state.word}`] = true;
    // Only letters he drew himself count as traced in the report.
    if (state.drawnForHim) complete(`That is ${state.target}!`, 1);
    else complete(`You traced ${state.target}!`, 1, { traces: 1 });
    updateTrace();
    sayLetter();
    if (byWords) prize();
  }
  traceCanvas.addEventListener("pointerup", (event) => {
    if (state.pointer !== event.pointerId) return;
    if (byWords) return kidUp(event);
    const attempt = state.attempt;
    if (attempt && attempt.valid) WordTrace.move(attempt, tracePoint(event));
    const accepted = WordTrace.finish(attempt);
    cancelPointer();
    if (accepted) acceptStroke(attempt.ink);
    else {
      // A tap on the number is not a try.
      if (attempt && (!attempt.valid || attempt.travel > 5)) {
        state.slips++;
        stumble();
      }
      feedback(`Try again. Start at ${state.stroke + 1}.`, "guidance");
    }
    drawTrace();
  });
  const abortStroke = (event) => {
    if (state.pointer !== event.pointerId) return;
    cancelPointer();
    feedback(`Start at ${state.stroke + 1} again.`);
    drawTrace();
  };
  traceCanvas.addEventListener("pointercancel", abortStroke);
  traceCanvas.addEventListener("lostpointercapture", abortStroke);
  $("retryStroke").addEventListener("click", () => {
    cancelPointer();
    cancelDemo();
    feedback(`Start at ${state.stroke + 1} again.`);
    drawTrace();
  });
  // keep: the drawn stroke stays, so a keyboard or a switch can finish a letter too.
  // free: the showing nobody asked for. It says nothing about what he can do.
  function playStroke(keep, free) {
    cancelPointer();
    cancelDemo();
    if (!free) state.helped = true;
    const path = tracePaths()[state.stroke];
    const done = () => {
      cancelDemo();
      if (keep) {
        state.drawnForHim = true;
        acceptStroke(path);
      } else feedback(`Your turn. Start at ${state.stroke + 1}.`);
      drawTrace();
    };
    if (motion.matches) {
      if (keep) return done();
      state.demo = path;
      $("showStroke").textContent = "■ Hide";
      feedback("Go from the number to the star.");
      drawTrace();
      return;
    }
    const start = performance.now();
    $("showStroke").textContent = "■ Stop";
    feedback(keep ? "Watch it go." : "Watch. Then you try.");
    const from = byWords ? state.reach : 0; // On his page it goes on from where he is.
    const frame = (now) => {
      const progress = Math.min(1, (now - start) / 1700);
      state.demo = path.slice(
        0,
        Math.max(1, from + Math.floor(progress * (path.length - from))),
      );
      drawTrace();
      if (progress < 1) state.demoFrame = requestAnimationFrame(frame);
      else done();
    };
    state.demoFrame = requestAnimationFrame(frame);
  }
  $("showStroke").addEventListener("click", () => {
    if (state.complete) return;
    if (!state.demo && !state.demoFrame) return playStroke(false);
    cancelDemo();
    drawTrace();
  });
  traceCanvas.addEventListener("keydown", (event) => {
    if (!["Enter", " "].includes(event.key)) return;
    event.preventDefault();
    if (!event.repeat && !state.complete && !state.demoFrame) playStroke(true);
  });
  // Screen readers and switch apps send a click with no finger behind it.
  traceCanvas.addEventListener("click", (event) => {
    if (event.detail === 0 && !state.complete && !state.demoFrame)
      playStroke(true);
  });

  function stopInteractions() {
    stopAudio();
    cancelDemo();
    cancelPointer();
    cancelDrag();
    clearVisuals();
    drawTrace();
  }
  window.addEventListener("adventurenavigationopen", stopInteractions);
  function openDialog(dialog) {
    stopInteractions();
    dialog.showModal();
  }
  document.querySelectorAll("[data-close]").forEach((button) =>
    button.addEventListener("click", () => {
      stopAudio();
      button.closest("dialog").close();
    }),
  );
  document.querySelectorAll("dialog").forEach((dialog) =>
    dialog.addEventListener("click", (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      ) {
        stopAudio();
        dialog.close();
      }
    }),
  );
  document
    .querySelectorAll("dialog")
    .forEach((dialog) => dialog.addEventListener("cancel", stopAudio));
  document.querySelectorAll("[data-mode]").forEach((button) =>
    button.addEventListener("click", () => {
      if (button.closest("dialog")) button.closest("dialog").close();
      if (state.mode !== button.dataset.mode) beginRound(button.dataset.mode);
      else stopAudio();
    }),
  );
  $("openActivities").addEventListener("click", () =>
    openDialog($("activityDialog")),
  );
  $("openSettings").addEventListener("click", () => {
    $("nameInput").value = pilot;
    voice?.refresh();
    renderVoiceSettings();
    openDialog($("settingsDialog"));
  });
  function renderCrew() {
    const unlocked = Math.min(CREW.length, Math.floor(stars / 10)),
      next = CREW[unlocked];
    $("crewNextPicture").textContent = next?.[1] || "🌈";
    $("crewNextName").textContent = next
      ? `${next[0]} is next!`
      : "The whole crew is here!";
    $("crewNextProgress").textContent = next
      ? `${(unlocked + 1) * 10 - stars} more ${(unlocked + 1) * 10 - stars === 1 ? "star" : "stars"}`
      : "Pick a friend for your next adventure.";
    $("crewProgress").setAttribute("aria-valuenow", next ? stars % 10 : 10);
    $("crewProgress").firstElementChild.style.width =
      `${next ? (stars % 10) * 10 : 100}%`;
    const grid = $("crewGrid");
    grid.replaceChildren();
    CREW.forEach(([name, emoji], index) => {
      const button = document.createElement("button"),
        picture = document.createElement("span"),
        label = document.createElement("strong"),
        note = document.createElement("small");
      picture.textContent = index < unlocked ? emoji : "🥚";
      picture.setAttribute("aria-hidden", "true");
      label.textContent = name;
      note.textContent =
        index < unlocked
          ? selectedCrew === name
            ? "Coming along!"
            : "Choose me"
          : `${(index + 1) * 10} stars`;
      button.disabled = index >= unlocked;
      button.setAttribute(
        "aria-label",
        index < unlocked
          ? `Bring ${name} along`
          : `${name}, unlocks at ${(index + 1) * 10} stars`,
      );
      button.setAttribute("aria-pressed", String(name === selectedCrew));
      button.append(picture, label, note);
      button.addEventListener("click", () => {
        selectedCrew = name;
        save("word-rocket-crew", { name });
        refreshProgress();
        $("crewDialog").close();
        window.WordRocketScene?.react();
      });
      grid.append(button);
    });
  }
  $("openCrew").addEventListener("click", () => {
    syncProgress();
    refreshProgress();
    renderCrew();
    openDialog($("crewDialog"));
  });
  $("chooseWord").addEventListener("click", () => {
    syncProgress();
    refreshProgress();
    const tracing = state.mode === "trace",
      grid = $("wordGrid");
    grid.replaceChildren();
    $("wordDialogTitle").textContent = tracing
      ? "Pick a letter"
      : "Pick a word";
    $("wordDialogTitle").nextElementSibling.textContent = tracing
      ? "Tap a letter to trace."
      : "Tap a picture to spell.";
    const options = tracing ? alphabet.split("") : WORDS;
    options.forEach((option, index) => {
      const button = document.createElement("button");
      const picture = document.createElement("span");
      picture.className = "word-picture";
      picture.setAttribute("aria-hidden", "true");
      picture.textContent = tracing ? option : option.e;
      const label = document.createElement("span");
      label.className = "word-label";
      label.textContent = tracing ? LETTERWORDS[option][1] : display(option.w);
      button.append(picture, label);
      button.setAttribute(
        "aria-label",
        tracing
          ? `Trace ${option}`
          : `Spell ${option.w}${doneWords[option.w] === true ? ", completed" : ""}`,
      );
      const done = tracing
        ? mastery[`trace:${option}`] === true
        : doneWords[option.w] === true;
      if (done) {
        if (tracing) button.setAttribute("aria-description", "done");
        const check = document.createElement("span");
        check.className = "word-done";
        check.textContent = "✓";
        check.setAttribute("aria-hidden", "true");
        button.append(check);
      }
      button.addEventListener("click", () => {
        $("wordDialog").close();
        if (tracing) state.traceLetter = option;
        else state.wordIndex = index;
        if (tracing && byWords) state.word = "";
        beginRound();
        if (tracing && byWords) sayTrace(["follow", "me"]);
      });
      grid.append(button);
    });
    if (tracing && byWords) {
      for (const word of traceWords()) {
        const button = document.createElement("button");
        button.className = "whole";
        button.innerHTML = `<span class="word-picture" aria-hidden="true">${WORDS.find((w) => w.w === word)?.e || ""}</span><span class="word-label">${display(word)}</span>`;
        button.setAttribute("aria-label", `Trace the word ${word}`);
        button.addEventListener("click", () => {
          $("wordDialog").close();
          state.word = state.last = word;
          state.at = 0;
          state.traceLetter = "";
          beginRound();
          sayTrace(["follow", "me"]);
        });
        grid.append(button);
      }
      const gear = document.createElement("button");
      gear.className = "gear";
      gear.textContent = "\u2699";
      gear.setAttribute("aria-label", "For grown-ups: settings");
      gear.addEventListener("click", () => {
        $("wordDialog").close();
        $("openSettings").click();
      });
      grid.append(gear);
    }
    openDialog($("wordDialog"));
  });
  Object.keys(settings).forEach((key) => {
    $(key).checked = settings[key];
    $(key).addEventListener("change", () => {
      settings[key] = $(key).checked;
      saveSettings();
      stopAudio();
      renderVoiceSettings();
      cancelDrag();
      clearVisuals();
      // Appearance and voice changes preserve the current task and completed strokes.
      if (state.mode !== "trace") {
        const disabled = [...$("choices").children].map(
          (button) => button.disabled,
        );
        if (
          key === "extraLetters" &&
          state.mode === "spell" &&
          !state.complete
        ) {
          const used = [...$("choices").children]
            .filter((button) => button.disabled)
            .map((button) => button.dataset.value);
          const available = state.target.w.split("");
          for (const letter of used)
            available.splice(available.indexOf(letter), 1);
          const extras = settings.extraLetters
            ? shuffle(
                alphabet
                  .split("")
                  .filter((letter) => !state.target.w.includes(letter)),
              ).slice(0, 2)
            : [];
          state.choices = shuffle([...available, ...extras]);
          renderChoices();
        } else {
          renderChoices();
          [...$("choices").children].forEach((button, i) => {
            button.disabled = disabled[i];
          });
        }
        renderSlots();
        if (
          key === "voiceEnabled" &&
          !settings.voiceEnabled &&
          !state.complete
        ) {
          if (state.mode === "sounds")
            feedback(
              `Find the ${state.target.ending ? "last" : "first"} letter in ${display(state.target.w)}.`,
            );
          if (state.mode === "sight")
            feedback(`Find ${display(state.target)}.`);
        }
      }
    });
  });
  $("readingPace").value = readingPace;
  $("readingPace").addEventListener("change", () => {
    readingPace = $("readingPace").value;
    saveSettings();
    stopAudio();
    if (state.mode === "read" && readingLevel() !== state.readLevel)
      beginRound("read");
  });
  $("nameForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const name = $("nameInput").value.trim().toUpperCase();
    if (!/^[A-Z]{2,8}$/.test(name)) {
      $("nameStatus").textContent =
        "Use 2–8 letters, without spaces or numbers.";
      return;
    }
    pilot = name;
    save("words-name", name);
    WORDS.splice(27);
    if (!WORDS.some((word) => word.w === name))
      WORDS.push({ w: name, e: "🚀" });
    state.wordIndex = WORDS.findIndex((word) => word.w === name);
    refreshProgress();
    $("settingsDialog").close();
    if (byWords) state.word = state.traceLetter = ""; // His page stays a page for tracing; the new name comes first.
    beginRound(byWords ? "trace" : "spell");
  });
  // Back from another game, the browser's back button, or a night on the shelf.
  function comeBack() {
    syncProgress();
    refreshProgress();
    if (state.mode !== "trace") return;
    const untouched = !state.stroke && !state.slips && !state.complete;
    if (state.day !== today() && untouched) {
      state.traceLetter = "";
      beginRound();
    } else drawTrace();
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      keepSlips(2);
      stopInteractions();
    } else comeBack();
  });
  window.addEventListener("pageshow", (event) => event.persisted && comeBack());
  window.addEventListener("storage", (event) => {
    if (
      event.key === null ||
      ["kid-stars", "aury-words", "aury-sents", "word-rocket-mastery"].includes(
        event.key,
      )
    ) {
      syncProgress();
      refreshProgress();
      if ($("crewDialog").open) renderCrew();
    }
  });
  window.addEventListener("focus", () => {
    syncProgress();
    refreshProgress();
  });
  window.addEventListener("pagehide", () => {
    keepSlips(2);
    stopInteractions();
  });
  window.addEventListener("hashchange", () => {
    if (location.hash === "#trace" && state.mode !== "trace")
      beginRound("trace");
  });
  window.addEventListener("blur", stopInteractions);
  document.addEventListener("keydown", (event) => {
    // A switch or key held down is one press, not many.
    if (
      event.repeat &&
      ["Enter", " "].includes(event.key) &&
      event.target.closest?.("button")
    )
      event.preventDefault();
    if (event.key === "Escape") {
      stopInteractions();
      return;
    }
    if (
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.repeat ||
      document.querySelector("dialog[open]") ||
      /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)
    )
      return;
    if (state.mode === "trace" || state.complete || !/^[a-z]$/i.test(event.key))
      return;
    const button = [...$("choices").children].find(
      (tile) =>
        !tile.disabled && tile.dataset.value === event.key.toUpperCase(),
    );
    if (button) {
      event.preventDefault();
      button.click();
    }
  });
  const entryURL = new URL(location.href);
  const requested = (entryURL.searchParams.get("word") || "").toUpperCase();
  const requestedIndex = WORDS.findIndex((word) => word.w === requested);
  const savedWord = readObject("aury-nextup").w;
  const savedIndex = WORDS.findIndex((word) => word.w === savedWord);
  if (requestedIndex >= 0) state.wordIndex = requestedIndex;
  else {
    if (savedIndex >= 0) state.wordIndex = savedIndex;
    if (wordDiscovered(WORDS[state.wordIndex]))
      state.wordIndex = nextWordIndex();
  }
  // A picture link chooses the entry word; later refreshes resume current progress.
  if (entryURL.searchParams.has("word")) {
    entryURL.searchParams.delete("word");
    history.replaceState(history.state, "", entryURL);
  }
  refreshProgress();
  motion.addEventListener("change", () => {
    cancelDrag();
    clearVisuals();
  });
  // For a child it opens on tracing. words.html?all opens as it did: tracing with #trace or where he left it.
  const openTracing =
    requestedIndex < 0 && (byWords || session || location.hash === "#trace" || tracing);
  // From the app only tracing opens: the older word games here say or show the word before he has tried.
  document.body.classList.toggle("only-trace", byWords || location.hash === "#trace");
  if (byWords) {
    document.body.classList.add("child");
    // Nothing scrolls, zooms or goes back while he draws; the list of words still scrolls.
    window.Pull?.quiet();
    const board = traceCanvas.parentElement;
    dot = Object.assign(document.createElement("i"), { className: "start-dot" });
    guide = Object.assign(document.createElement("i"), { className: "start-hand", textContent: "\u{1F446}" });
    board.append(dot, guide);
    const round = (id, label, path, on) => {
      const b = Object.assign(document.createElement("button"), { id, type: "button", className: "kid-round" });
      b.setAttribute("aria-label", label);
      b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
      b.addEventListener("click", on);
      document.body.append(b);
    };
    round("earKid", "Hear it again", "M4 9.5v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.500 4.500 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11", () => {
      sayTrace(state.complete ? [] : ["follow", "me"]);
      if (!state.complete) playStroke(false, true);
    });
    round("gridKid", "Choose a letter", "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z", () => $("chooseWord").click());
    addEventListener("resize", fitBoard);
  }
  beginRound(openTracing ? "trace" : "spell");
  fitBoard();
  if (byWords) { // A page stays silent until it is touched: then he hears what to do. Each touch starts the wait anew.
    let heard = false;
    addEventListener("pointerdown", () => clearTimeout(quiet));
    addEventListener("pointerup", () => {
      if (state.mode !== "trace" || state.complete) return;
      quietRuns = 0;
      if (!heard) sayTrace(["follow", "me"]);
      heard = true;
      waitForHim();
    });
  }
  renderVoiceSettings();
  if (!voice?.supported)
    audioNote(
      "Voice is unavailable in this browser. Written clues and all activities still work.",
    );
})();
