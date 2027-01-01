/* Prediction, observation and one-variable trials. No scores or automatic speech. */
(function () {
  "use strict";
  const P = window.RollingPhysics,
    $ = (id) => document.getElementById(id);
  if (!P) {
    $("instruction").textContent =
      "The experiment could not load. Reload this page to try again.";
    $("roll").disabled = true;
    return;
  }
  const narration = {
    height:
      "Both balls are the same. Only the ramp heights change. Which ball reaches the line first? Make a prediction, then roll both balls.",
    surface:
      "Both ramps start at the same height. One can be wood and one can be felt. Which ball reaches the line first? Make a prediction, then roll both balls.",
    heightBlue:
      "Blue reached the line first. Blue started higher. Gravity pulled both balls down their ramps.",
    heightOrange:
      "Orange reached the line first. Orange started higher. Gravity pulled both balls down their ramps.",
    heightTogether:
      "Both balls reached the line together. The ramps had the same height and the same surface.",
    surfaceBlue:
      "Blue reached the line first. The soft felt took more energy from Orange’s ball as it rolled.",
    surfaceOrange:
      "Orange reached the line first. The soft felt took more energy from Blue’s ball as it rolled.",
    surfaceTogether:
      "Both balls reached the line together. The ramps had the same height and the same surface.",
  };
  const settingsKey = "rolling-lab-settings",
    trialsKey = "rolling-lab-trials";
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  function read(key) {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch (_) {
      return null;
    }
  }
  const saved = read(settingsKey);
  const settings = {
    voice: ["ramps-warm", "ramps-bright"].includes(saved?.voice)
      ? saved.voice
      : "ramps-warm",
    slow: saved?.slow === true,
    step: typeof saved?.step === "boolean" ? saved.step : motion.matches,
  };
  let mode = "height",
    choices = { height: [1, 0], surface: ["wood", "felt"] },
    prediction = null;
  let phase = "ready",
    time = 0,
    experiment = P.experiment(mode, choices[mode]),
    observed = false;
  let raf = 0,
    generation = 0,
    scene,
    above = false,
    retrying = false,
    canSave = true;
  let setups = { height: 0, surface: 0 };
  const presets = {
    height: [
      [1, 0],
      [0, 1],
      [0, 0],
      [1, 1],
    ],
    surface: [
      ["wood", "felt"],
      ["felt", "wood"],
      ["wood", "wood"],
      ["felt", "felt"],
    ],
  };
  const validChoices = (topic, values) =>
    Array.isArray(values) &&
    values.length === 2 &&
    values.every((value) =>
      topic === "height"
        ? [0, 1].includes(value)
        : ["wood", "felt"].includes(value),
    );
  let trials = read(trialsKey);
  trials = Array.isArray(trials)
    ? trials
        .filter(
          (trial) =>
            trial &&
            ["height", "surface"].includes(trial.mode) &&
            validChoices(trial.mode, trial.choices) &&
            ["blue", "orange", "together"].includes(trial.prediction) &&
            P.experiment(trial.mode, trial.choices).winner === trial.winner,
        )
        .slice(-8)
    : [];
  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {
      canSave = false;
    }
    $("saveNote").textContent = canSave
      ? "Experiments stay on this device."
      : "Experiments are kept for this visit.";
  }
  function hush() {
    window.WordRocketVoice?.stop();
  }
  function cancelFrame() {
    generation++;
    cancelAnimationFrame(raf);
    raf = 0;
  }
  function title(value) {
    return value === "together"
      ? "Together"
      : value === "blue"
        ? "Blue"
        : "Orange";
  }
  function settingName(topic, value) {
    return topic === "height" ? (value ? "high" : "low") : value;
  }
  function renderNotebook() {
    $("trialCount").textContent = trials.length;
    $("trials").replaceChildren(
      ...trials
        .slice()
        .reverse()
        .map((trial) => {
          const item = document.createElement("li"),
            heading = document.createElement("b"),
            details = document.createElement("span");
          heading.textContent =
            trial.mode === "height" ? "Ramp height" : "Ramp surface";
          details.textContent =
            "Blue: " +
            settingName(trial.mode, trial.choices[0]) +
            ". Orange: " +
            settingName(trial.mode, trial.choices[1]) +
            ". Predicted " +
            title(trial.prediction) +
            ". Observed " +
            title(trial.winner) +
            ".";
          item.append(heading, details);
          return item;
        }),
    );
  }
  function resultKey() {
    return mode + title(experiment.winner);
  }
  function observe() {
    if (observed || time < experiment.arrival) return;
    observed = true;
    const text = narration[resultKey()],
      split = text.indexOf(". ");
    $("resultTitle").textContent = text.slice(0, split + 1);
    $("resultText").textContent = text.slice(split + 2);
    $("predictionNote").textContent =
      "Your prediction: " + title(prediction) + ".";
    $("result").hidden = false;
    trials.push({
      mode,
      choices: [...choices[mode]],
      prediction,
      winner: experiment.winner,
    });
    trials = trials.slice(-8);
    write(trialsKey, trials);
    renderNotebook();
  }
  function drawPicture() {
    document.querySelectorAll("[data-picture-lane]").forEach((lane, index) => {
      const track = experiment.tracks[index],
        point = P.sample(track, time),
        base = index ? 429 : 203;
      const mapX = (x) => 65 + (x + P.run) * 124;
      const mapY = (y) => base - y * 135;
      lane
        .querySelector(".picture-base")
        .setAttribute(
          "d",
          "M" +
            mapX(-P.run) +
            " " +
            mapY(track.height) +
            "L" +
            mapX(0) +
            " " +
            base +
            "H" +
            mapX(3.3) +
            "v12H" +
            mapX(-P.run) +
            "Z",
        );
      const top = lane.querySelector(".picture-top");
      top.setAttribute(
        "d",
        "M" +
          mapX(-P.run) +
          " " +
          mapY(track.height) +
          "L" +
          mapX(0) +
          " " +
          base,
      );
      top.setAttribute(
        "stroke",
        track.surface === "felt" ? "url(#feltTexture)" : "#f3dfbb",
      );
      top.style.stroke =
        track.surface === "felt" ? "url(#feltTexture)" : "#f3dfbb";
      lane
        .querySelector(".picture-line")
        .setAttribute("d", "M" + mapX(P.line) + " " + (base - 35) + "v47");
      const ball = lane.querySelector("circle");
      ball.setAttribute("cx", mapX(point.x));
      ball.setAttribute("cy", mapY(point.y));
    });
    $("stage").setAttribute(
      "aria-label",
      "Blue ramp: " +
        settingName(mode, choices[mode][0]) +
        ". Orange ramp: " +
        settingName(mode, choices[mode][1]) +
        ". " +
        (observed
          ? $("resultTitle").textContent
          : "Both balls release together."),
    );
  }
  function paint() {
    drawPicture();
    scene?.paint(time);
  }
  function buttons() {
    document.querySelectorAll("[data-predict]").forEach((button) => {
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.predict === prediction),
      );
      button.disabled = phase !== "ready";
    });
    $("roll").disabled =
      phase === "ready" ? !prediction : phase === "rolling" && !settings.step;
    $("rollLabel").textContent =
      phase === "done"
        ? "Try another prediction"
        : phase === "ready"
          ? "Roll both balls"
          : settings.step
            ? "Next moment"
            : phase === "rolling"
              ? "Rolling…"
              : "Resume rolling";
    $("pause").hidden = phase !== "rolling" || settings.step;
    $("instruction").textContent =
      phase === "ready"
        ? prediction
          ? "Prediction: " + title(prediction) + ". Roll to test it."
          : "Choose Blue, Orange, or Together."
        : phase === "done"
          ? "Change a ramp below, or try another prediction."
          : phase === "paused"
            ? "Paused. Continue when you’re ready."
            : settings.step
              ? "Move forward one moment at a time."
              : "Watch both balls cross the line.";
  }
  function reset() {
    cancelFrame();
    hush();
    phase = "ready";
    time = 0;
    prediction = null;
    observed = false;
    experiment = P.experiment(mode, choices[mode]);
    $("result").hidden = true;
    scene?.configure(experiment);
    paint();
    buttons();
  }
  function configure() {
    const focused = document.activeElement;
    const keepFocus = focused?.matches(".setting-choices button")
      ? { lane: focused.dataset.lane, setting: focused.dataset.setting }
      : null;
    document
      .querySelectorAll("[data-mode]")
      .forEach((button) =>
        button.setAttribute(
          "aria-pressed",
          String(button.dataset.mode === mode),
        ),
      );
    $("changeTitle").textContent =
      mode === "height" ? "Change the heights" : "Change the surfaces";
    $("comparison").textContent =
      mode === "height"
        ? "Both tracks are wood. Both balls are the same."
        : "Both ramps have the same height. Both balls are the same.";
    $("guideConcept").textContent =
      mode === "height"
        ? "Keep the surface the same and change the starting height. Ask: “What changed?”"
        : "Keep the height the same and change the surface. Ask: “What changed?”";
    ["blue", "orange"].forEach((color, index) => {
      $(color + "Choices").replaceChildren(
        ...(mode === "height" ? [0, 1] : ["wood", "felt"]).map((value) => {
          const button = document.createElement("button");
          button.dataset.setting = value;
          button.dataset.lane = index;
          button.setAttribute(
            "aria-label",
            color + " ramp: " + settingName(mode, value),
          );
          button.setAttribute(
            "aria-pressed",
            String(value === choices[mode][index]),
          );
          if (mode === "height")
            button.innerHTML =
              '<svg viewBox="0 0 30 22" aria-hidden="true"><path d="M3 19h24M5 17l19-' +
              (value ? "13" : "5") +
              "v" +
              (value ? "13" : "5") +
              'Z"/></svg>';
          const name = document.createElement("span");
          name.textContent =
            mode === "height"
              ? value
                ? "High"
                : "Low"
              : value === "wood"
                ? "Wood"
                : "Felt";
          button.append(name);
          button.addEventListener("click", () => {
            if (choices[mode][index] === value) return;
            choices[mode][index] = value;
            configure();
            reset();
          });
          return button;
        }),
      );
    });
    if (keepFocus)
      document
        .querySelector(
          '[data-lane="' +
            keepFocus.lane +
            '"][data-setting="' +
            keepFocus.setting +
            '"]',
        )
        ?.focus({ preventScroll: true });
  }
  function advance(nextTime) {
    time = Math.min(nextTime, experiment.duration);
    observe();
    if (time >= experiment.duration) {
      phase = "done";
      cancelFrame();
    }
    paint();
    buttons();
  }
  function animate() {
    cancelFrame();
    const token = generation,
      start = performance.now() - time * 1000;
    function frame(now) {
      if (token !== generation || phase !== "rolling" || document.hidden)
        return;
      advance((now - start) / 1000);
      if (phase === "rolling") raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
  }
  function pause() {
    hush();
    if (phase !== "rolling") return;
    cancelFrame();
    phase = "paused";
    buttons();
  }
  $("roll").addEventListener("click", () => {
    if (phase === "done") {
      reset();
      return;
    }
    if (phase === "ready" && !prediction) return;
    hush();
    phase = "rolling";
    if (settings.step) {
      advance(time + 0.35);
    } else animate();
    buttons();
  });
  $("pause").addEventListener("click", pause);
  $("reset").addEventListener("click", reset);
  document.querySelectorAll("[data-predict]").forEach((button) =>
    button.addEventListener("click", () => {
      if (phase !== "ready") return;
      hush();
      prediction = button.dataset.predict;
      buttons();
    }),
  );
  document.querySelectorAll("[data-mode]").forEach((button) =>
    button.addEventListener("click", () => {
      if (mode === button.dataset.mode) return;
      mode = button.dataset.mode;
      configure();
      reset();
    }),
  );
  $("newSetup").addEventListener("click", () => {
    const current = presets[mode].findIndex((values) =>
      values.every((value, index) => value === choices[mode][index]),
    );
    setups[mode] = (current + 1) % presets[mode].length;
    choices[mode] = [...presets[mode][setups[mode]]];
    configure();
    reset();
  });
  $("turnView").addEventListener("click", () => {
    above = !above;
    scene?.view(above);
    $("turnView").setAttribute(
      "aria-label",
      above ? "See the ramps from the side" : "See the ramps from above",
    );
    $("turnView").setAttribute("aria-pressed", String(above));
  });
  function audioUI() {
    const player = window.WordRocketVoice;
    $("hearLabel").textContent = player?.active ? "Stop" : "Hear";
    $("hear").setAttribute(
      "aria-label",
      player?.active
        ? "Stop audio"
        : observed
          ? "Hear what happened"
          : "Hear the question",
    );
    $("hear").disabled = !player?.supported;
    $("audioNotice").textContent = player?.message || "";
    $("audioNotice").hidden = !player?.message;
  }
  $("hear").addEventListener("click", () => {
    const player = window.WordRocketVoice;
    if (player?.active) player.stop();
    else
      player?.say(narration[observed ? resultKey() : mode], {
        enabled: true,
        source: settings.voice,
        slow: settings.slow,
      });
  });
  window.addEventListener("wordvoicechange", audioUI);
  window.addEventListener("wordvoiceschange", audioUI);
  $("voice").value = settings.voice;
  $("slowVoice").checked = settings.slow;
  $("stepMode").checked = settings.step;
  $("voice").addEventListener("change", (event) => {
    hush();
    settings.voice = event.target.value;
    write(settingsKey, settings);
  });
  $("slowVoice").addEventListener("change", (event) => {
    hush();
    settings.slow = event.target.checked;
    write(settingsKey, settings);
  });
  function setStep(step) {
    pause();
    settings.step = step;
    $("stepMode").checked = step;
    write(settingsKey, settings);
    buttons();
  }
  $("stepMode").addEventListener("change", (event) =>
    setStep(event.target.checked),
  );
  motion.addEventListener("change", (event) => {
    if (event.matches) setStep(true);
  });
  document.querySelector(".grown-ups").addEventListener("toggle", pause);
  window.addEventListener("blur", pause);
  window.addEventListener("pagehide", pause);
  window.addEventListener("adventurenavigationopen", pause);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
    else paint();
  });
  function graphics(status) {
    document.body.dataset.graphics = status;
    $("graphicsNotice").hidden = status === "ready";
    if (status !== "ready") pause();
    $("turnView").disabled = status !== "ready";
  }
  function createScene() {
    scene?.destroy();
    scene = undefined;
    try {
      scene = new window.RollingScene($("scene"), graphics);
      scene.configure(experiment);
      scene.view(above);
      paint();
    } catch (_) {
      graphics("unavailable");
    }
  }
  function script(src) {
    return new Promise((resolve, reject) => {
      const item = document.createElement("script"),
        timer = setTimeout(() => {
          item.remove();
          reject(new Error("Loading timed out"));
        }, 10000);
      item.src = src;
      item.onload = () => {
        clearTimeout(timer);
        resolve();
      };
      item.onerror = () => {
        clearTimeout(timer);
        item.remove();
        reject(new Error("Loading failed"));
      };
      document.head.append(item);
    });
  }
  $("retryGraphics").addEventListener("click", async () => {
    if (retrying) return;
    retrying = true;
    $("retryGraphics").disabled = true;
    pause();
    try {
      if (!window.THREE) await script("vendor/three-r128.min.js");
      if (!window.RollingScene) await script("ramps-scene.js");
      createScene();
    } catch (_) {
      graphics("unavailable");
    } finally {
      retrying = false;
      $("retryGraphics").disabled = false;
    }
  });
  window.RollingLab = {
    get state() {
      return {
        mode,
        choices: [...choices[mode]],
        prediction,
        phase,
        time,
        observed,
        step: settings.step,
        experiment,
        graphics: document.body.dataset.graphics,
      };
    },
    get scene() {
      return scene;
    },
  };
  configure();
  reset();
  renderNotebook();
  audioUI();
  createScene();
})();
