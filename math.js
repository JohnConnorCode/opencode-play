/* One round owns its state, narration, and rewards. Next puzzle is explicit. */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id),
    buttons = [...document.querySelectorAll("[data-mode]")];
  let storageOK = true;
  function read(key, fallback) {
    let raw;
    try {
      raw = localStorage.getItem(key);
    } catch (_) {
      storageOK = false;
      return fallback;
    }
    if (raw === null) return fallback;
    try {
      return JSON.parse(raw);
    } catch (_) {
      return fallback;
    }
  }
  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {
      storageOK = false;
    }
    updateSaveNote();
  }
  function dictionary(value) {
    return value && typeof value === "object" && !Array.isArray(value)
      ? value
      : {};
  }
  function integer(value, max = 1000000) {
    return Number.isSafeInteger(value) && value >= 0 ? Math.min(max, value) : 0;
  }
  let stars = integer(read("kid-stars", 0)),
    best = integer(read("aury-mathbest", 0));
  let progress = dictionary(read("aury-math", {})),
    settings = dictionary(read("aury-math-settings", {}));
  const lessons = window.MathMeadowLessons,
    P = lessons.prompts;
  // A range a grown-up picked stays. Otherwise it grows with him, on the one scale all games go by (next/engine/grow.js).
  const BLOCKS = [1, 2, 3, 5, 6], // The step of each range: 5, 10, 20, 50, 100.
    grownLevel = () =>
      !window.Grow
        ? 5
        : window.Grow.has("blocks")
          ? window.Grow.level("blocks")
          : BLOCKS.filter((step) => step <= window.Grow.place("pop")).length;
  let picked =
    settings.version === 2 && lessons.ranges.includes(settings.limit)
      ? settings.limit
      : 0;
  let limit = picked || lessons.ranges[grownLevel() - 1],
    motion = settings.motion !== false,
    paint = integer(read("beepo-paint", 0), 3);
  let mode = limit > 10 ? "build" : "count",
    round = null,
    scene = null,
    misses = 0,
    completed = false,
    rounds = 0,
    lastKey = "",
    lastCount = 0,
    turn = 0,
    dealtAt = -Infinity;
  let narration = 0,
    narrating = false;
  const visit = new Set(),
    reduced = matchMedia("(prefers-reduced-motion: reduce)");
  $("range").value = String(picked);
  $("stars").textContent = stars;
  function updateSaveNote() {
    $("saveNote").textContent = storageOK
      ? "Progress is saved on this device."
      : "You can keep playing, but this browser is not saving progress.";
  }
  function settingsChanged() {
    write("aury-math-settings", { version: 2, motion, ...(picked ? { limit: picked } : {}) });
  }
  function activity(fields) {
    const log = dictionary(read("aury-activity", {})),
      date = new Date(),
      key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`,
      entry = dictionary(log[key]);
    for (const [field, value] of Object.entries(fields))
      entry[field] = integer(entry[field]) + value;
    log[key] = entry;
    write("aury-activity", log);
  }
  // A missed puzzle is kept at the first slip, so leaving halfway does not lose it.
  function remember(clean) {
    const missed = dictionary(read("math-sums", {}));
    if (clean && !missed[round.key]) return;
    write("math-sums", lessons.learn(missed, round.key, clean));
  }
  function stopVoice() {
    narration++;
    narrating = false;
    window.WordRocketVoice?.stop();
    audioUI();
  }
  function makeRound(previous = null) {
    if (previous)
      return {
        ...previous,
        built: 0,
        items: previous.items.map((i) => ({
          ...i,
          counted: false,
          removed: false,
          ordinal: 0,
        })),
      };
    const back = lessons.returning(
      dictionary(read("math-sums", {})),
      mode,
      limit,
      turn++,
      lastKey,
    );
    if (back) return back;
    let candidate;
    for (let attempt = 0; attempt < 30; attempt++) {
      candidate = lessons.makeRound(mode, limit);
      if (
        candidate.key !== lastKey &&
        (!progress[candidate.key] || attempt > 20)
      )
        break;
    }
    return candidate;
  }
  function newRound(replay = false) {
    stopVoice();
    window.Hand?.off();
    if (!replay && !picked) {
      const was = limit;
      limit = lessons.ranges[grownLevel() - 1];
      if (was <= 10 && limit > 10 && mode === "count") mode = "build"; // Once, as he grows past counting apples; if he picks it again it stays.
    }
    buttons.forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.mode === mode)),
    );
    const previous = replay ? round : null;
    round = makeRound(previous);
    if (!previous) round.level = picked ? 0 : grownLevel();
    lastKey = round.key;
    completed = false;
    misses = 0;
    lastCount = 0;
    document.body.dataset.complete = "false";
    document.body.dataset.attempt = "";
    $("again").hidden = true;
    $("next").innerHTML = 'New puzzle <span aria-hidden="true">→</span>';
    buildObjects();
    buildAnswers();
    update();
    try {
      scene?.setRound(round);
    } catch (_) {
      fallback();
    }
    if (live) ask();
  }
  // Named by the color on the screen: apples are red, blocks are yellow.
  const color = (group) => (group ? "Blue" : round.blocks ? "Yellow" : "Red");
  const plural = (n, one) => `${n} ${n === 1 ? one : one + "s"}`;
  function tensOnes(n) {
    const { tens, ones } = lessons.split(n);
    return `${plural(tens, "ten")} and ${plural(ones, "one")}`;
  }
  function objectText(item) {
    const group = round.grouped ? `${color(item.group)} group, ` : "";
    return item.removed
      ? `${group}apple ${item.index + 1}, taken away`
      : item.counted
        ? `${group}apple ${item.index + 1}, counted ${item.ordinal}`
        : `${group}apple ${item.index + 1}, ${mode === "sub" ? "take away" : "count"}`;
  }
  function buildObjects() {
    $("objects").replaceChildren();
    document.body.dataset.game = mode;
    if (mode === "build") $("feedback").before($("countMeter"));
    else document.querySelector(".stage-top").prepend($("countMeter"));
    document.body.dataset.blocks = String(round.blocks || mode === "build");
    $("resetView").hidden = !(round.blocks || mode === "build");
    if (round.blocks || mode === "build") {
      $("objects").setAttribute(
        "aria-label",
        mode === "build"
          ? "The number you built"
          : "Blocks in tens and ones",
      );
      renderQuantities();
      return;
    }
    $("objects").className = "objects";
    $("objects").classList.toggle("grouped", round.grouped);
    $("objects").setAttribute(
      "aria-label",
      mode === "sub" ? "Apples to take away" : "Apples to count",
    );
    round.items.forEach((item) => {
      const button = document.createElement("button");
      button.className = "object";
      button.dataset.id = item.id;
      button.dataset.group = item.group;
      button.style.setProperty(
        "--group-column",
        item.group * 2 + (item.index % 2) + 1,
      );
      button.style.setProperty("--group-row", Math.floor(item.index / 2) + 1);
      button.setAttribute("aria-pressed", "false");
      button.setAttribute("aria-label", objectText(item));
      button.innerHTML =
        '<span class="fruit" aria-hidden="true">🍎</span><span class="ordinal" aria-hidden="true"></span>';
      button.addEventListener("click", (event) =>
        tapObject(item.id, event.detail === 0),
      );
      $("objects").appendChild(button);
    });
  }
  function placeAnswers() {
    const inScene = round?.tiles && document.body.dataset.graphics === "ready";
    $("answers").classList.toggle("in-scene", inScene);
    if (inScene) $("stage").appendChild($("answers"));
    else $("stage").after($("answers"));
  }
  function buildAnswers() {
    $("answers").replaceChildren();
    $("builder").hidden = mode !== "build";
    $("answers").hidden = mode === "build";
    if (mode === "build") return;
    $("answers").classList.toggle("two", mode === "more");
    placeAnswers();
    round.choices.forEach((value) => {
      const button = document.createElement("button");
      button.dataset.value = value;
      button.setAttribute("aria-pressed", "false");
      if (mode === "more") {
        button.innerHTML = `<span class="dot" aria-hidden="true"></span>${color(value)} group`;
      } else {
        button.textContent = value;
        button.setAttribute("aria-label", `Choose ${value}`);
      }
      button.addEventListener("click", (event) => answer(value, event));
      $("answers").appendChild(button);
    });
  }
  function counted() {
    return round.items.filter((i) => i.counted).length;
  }
  // All are counted: how many that is, he says himself.
  const his = () => mode === "count" && !round.blocks && ready() && !completed;
  function ready() {
    if (round.blocks || mode === "build") return true;
    return mode === "count"
      ? counted() === round.items.length
      : mode === "sub"
        ? counted() === round.b
        : true;
  }
  function instruction() {
    if (completed) return resultText();
    if (mode === "build") return "A long block is ten. A small block is one.";
    if (mode === "seq") return `Add ${round.step} each time.`;
    if (mode === "find") return "Tap Hear. Then tap the number.";
    if (round.blocks)
      return mode === "more"
        ? "Look at the tens first. Then look at the ones."
        : mode === "add"
          ? "Count all the blocks in both groups."
          : mode === "sub"
            ? "The pale blocks are gone. Count the rest."
            : "Count the tens, then the ones.";
    if (mode === "count")
      return ready() ? "Tap the number you counted." : "Tap each apple once.";
    if (mode === "more") return "Count both groups. Tap the one with more.";
    if (mode === "add") return "Count all the apples. Tap the number.";
    return ready()
      ? "Count what is left. Tap the number."
      : `Tap ${plural(round.b, "apple")} to take away.`;
  }
  function resultText() {
    if (mode === "build")
      return `You built ${round.answer}: ${tensOnes(round.answer)}.`;
    if (mode === "more")
      return `${Math.max(round.a, round.b)} is more than ${Math.min(round.a, round.b)}.`;
    if (mode === "add") return `${round.a} + ${round.b} = ${round.answer}.`;
    if (mode === "sub") return `${round.a} − ${round.b} = ${round.answer}.`;
    if (mode === "count")
      return round.blocks
        ? `${tensOnes(round.answer)} make ${round.answer}.`
        : `${plural(round.answer, "apple")}!`;
    if (mode === "seq") return round.sequence.join(", ") + ".";
    return `You found ${round.answer}!`;
  }
  // What to try next, in words that fit the mistake.
  function retryText() {
    if (mode === "find") return "Not that one. Tap Hear and listen again.";
    if (mode === "build")
      return round.built < round.answer
        ? "Too small. Add some."
        : "Too big. Take some away.";
    if (mode === "seq") return `Not that one. Add ${round.step} each time.`;
    return round.blocks
      ? "Count the tens, then the ones."
      : "Count one more time. The apples will wait.";
  }
  function updateExpression() {
    const el = $("expression");
    el.replaceChildren();
    let parts = [];
    if (mode === "build") parts = [String(round.answer)];
    // He hears the number and looks for it. It is printed only without a voice, or once he has found it.
    if (mode === "find")
      parts = [
        completed || !window.WordRocketVoice?.supported
          ? String(round.answer)
          : "?",
      ];
    if (mode === "add" || mode === "sub")
      parts = [
        String(round.a),
        mode === "add" ? "+" : "−",
        String(round.b),
        "=",
        completed ? String(round.answer) : "?",
      ];
    if (mode === "seq")
      parts = round.sequence.map((n, index) =>
        index === round.gap && !completed ? "?" : String(n),
      );
    el.hidden = !parts.length || mode === "build";
    parts.forEach((part) => {
      const span = document.createElement("span");
      span.textContent = part;
      if (part === "?") span.className = "gap";
      el.appendChild(span);
    });
    el.setAttribute(
      "aria-label",
      mode === "build"
        ? `Build ${round.answer}`
        : mode === "find"
          ? `Find ${round.answer}`
          : mode === "seq"
            ? round.sequence
                .map((n, index) =>
                  index === round.gap && !completed ? "missing number" : n,
                )
                .join(", ")
            : parts.join(" "),
    );
  }
  function update() {
    const titles = {
      build: `Build ${round.answer}`,
      count: round.blocks
        ? "How many?"
        : ready()
          ? "How many apples?"
          : "Count the apples",
      more: "Which group has more?",
      find: "Find this number",
      add: round.blocks ? "Put them together" : "Add the apples",
      sub: ready() ? "How many are left?" : "Take some away",
      seq: round.step > 1 ? `Jump by ${round.step}` : "What number is missing?",
    };
    $("question").textContent = titles[mode];
    $("instruction").textContent = instruction();
    updateExpression();
    $("countMeter").hidden = round.tiles;
    $("countMeter").removeAttribute("aria-label");
    if (mode === "build") {
      const { tens, ones } = lessons.split(round.built);
      $("countMeter").setAttribute(
        "aria-label",
        `${round.built}. ${tensOnes(round.built)}.`,
      );
      $("countMeter").innerHTML =
        `<strong>${round.built}</strong>${document.body.dataset.attempt ? `<i class="attempt-icon" aria-hidden="true">${completed ? "✓" : "?"}</i>` : ""}<span><i class="rod-icon" aria-hidden="true"></i> ${tens} <i class="cube-icon" aria-hidden="true"></i> ${ones}</span>`;
      document.querySelectorAll("[data-change]").forEach((b) => {
        const next = round.built + Number(b.dataset.change);
        b.disabled = completed || next < 0 || next > limit;
      });
      $("checkBuild").disabled = completed || round.built === 0;
    } else if (round.blocks)
      $("countMeter").innerHTML =
        '<span><i class="rod-icon" aria-hidden="true"></i> = 10 <i class="cube-icon" aria-hidden="true"></i> = 1</span>';
    else
      $("countMeter").textContent =
        mode === "more"
          ? `${color(0)} ${round.items.filter((i) => i.group === 0 && i.counted).length} · Blue ${round.items.filter((i) => i.group === 1 && i.counted).length}`
          : mode === "sub"
            ? `${counted()} of ${round.b} taken`
            : `${his() ? "?" : counted()} counted`;

    document.querySelectorAll(".object").forEach((button) => {
      const item = round.items.find((i) => i.id === button.dataset.id);
      button.setAttribute("aria-pressed", String(item.counted));
      button.setAttribute("aria-label", objectText(item));
      button.querySelector(".ordinal").textContent =
        his() && item.ordinal === round.answer ? "?" : item.ordinal;
      button.classList.toggle("removed", item.removed);
      button.disabled =
        completed || item.removed || (mode === "sub" && ready());
    });
    document.querySelectorAll("#answers button").forEach((button) => {
      button.disabled = !ready();
      button.setAttribute("aria-disabled", String(completed));
      button.setAttribute(
        "aria-pressed",
        String(completed && Number(button.dataset.value) === round.answer),
      );
      button.classList.toggle(
        "hint",
        misses >= 2 &&
          ready() &&
          !completed &&
          Number(button.dataset.value) === round.answer,
      );
    });
    if (!completed) {
      $("feedback").textContent =
        mode === "sub" && !round.blocks && ready() && round.answer === 0
          ? "No apples left. Zero means none."
          : "";
    }
    $("rounds").textContent = `${rounds} solved`;
    $("stage").classList.toggle("grouped", round.grouped);
    $("stage").classList.toggle("numbers", round.tiles);
    $("stage").classList.toggle(
      "many",
      !round.blocks && round.grouped && Math.max(round.a, round.b) > 5,
    );
    updateSaveNote();
  }
  function tapObject(id, keyboard = false) {
    if (completed || round.tiles || round.blocks || mode === "build") return;
    const item = round.items.find((i) => i.id === id);
    if (!item || item.counted || (mode === "sub" && ready())) return;
    stopVoice();
    item.counted = true;
    item.ordinal =
      mode === "more"
        ? round.items.filter((i) => i.group === item.group && i.counted).length
        : ++lastCount;
    item.removed = mode === "sub";
    activity({ taps: 1, correct: 1 });
    update();
    scene?.update(round);
    // Each apple says its number; the last one is his to say.
    if (mode === "sub" && ready()) speak([P.sub]);
    else if (!(mode === "count" && ready())) speak([item.ordinal]);
    if (keyboard && (mode === "sub" || (mode === "count" && ready()))) {
      const next =
        mode === "sub" && !ready()
          ? $("objects").querySelector("button:not(:disabled)")
          : $("answers").querySelector("button:not(:disabled)");
      next?.focus();
    }
  }
  function answer(value, event) {
    if (
      completed ||
      !ready() ||
      (mode !== "build" && !round.choices.includes(value))
    )
      return;
    stopVoice();
    const correct = value === round.answer;
    activity({ taps: 1, correct: correct ? 1 : 0 });
    if (!correct) {
      if (!misses++) remember(false);
      document.body.dataset.attempt = "retry";
      update();
      $("feedback").textContent = retryText();
      if (mode === "build") speak([P.retry]);
      else ask();
      if (misses > 1) point();
      return;
    }
    completed = true;
    document.body.dataset.complete = "true";
    document.body.dataset.attempt = "correct";
    progress = { ...progress, ...dictionary(read("aury-math", {})) };
    stars = Math.max(stars, integer(read("kid-stars", stars)));
    best = Math.max(best, integer(read("aury-mathbest", best)));
    const fresh = progress[round.key] !== true;
    if (fresh) {
      progress[round.key] = true;
      stars = Math.min(1000000, stars + 1);
      write("aury-math", progress);
      write("kid-stars", stars);
      activity({ stars: 1 });
    }
    if (!misses) remember(true);
    if (!visit.has(round.key)) {
      visit.add(round.key);
      activity({ sums: 1 }); // The name the report counts.
      rounds++;
      if (rounds > best) {
        best = rounds;
        write("aury-mathbest", best);
      }
    }
    $("stars").textContent = stars;
    update();
    $("feedback").textContent = fresh
      ? "You did it! One new star."
      : round.back && !misses
        ? "You did it! This one was hard before."
        : "You did it!";
    $("again").hidden = false;
    $("next").innerHTML = 'Next puzzle <span aria-hidden="true">→</span>';
    scene?.wave();
    if (event?.detail === 0) $("next").focus(); // The button just pressed is finished.
    if (round.level && !round.told) {
      round.told = true;
      if (window.Grow?.has("blocks")) window.Grow.saw("blocks", round.level, misses ? "missed" : "alone");
    }
    if (mode === "build") speak([P.built, round.answer]);
    else ask();
  }
  function setMode(next) {
    if (next === mode) return;
    mode = next;
    newRound();
  }
  function deal(event, replay = false) {
    // A fast second tap must not skip a puzzle nobody has seen.
    if (!completed && event.timeStamp - dealtAt < 400) return;
    dealtAt = event.timeStamp;
    newRound(replay);
    // Keyboard and switch: go straight to the new puzzle.
    if (event.detail === 0)
      document
        .querySelector(
          "#builder:not([hidden]) button:not(:disabled), #objects button:not(:disabled), #answers button:not(:disabled)",
        )
        ?.focus();
  }
  function quantities() {
    if (mode === "build") return [{ value: round.built, group: 0 }];
    if (round.tiles) return [];
    if (mode === "sub" && round.blocks)
      return [
        { value: round.answer, group: 0 },
        { value: round.b, group: 1, ghost: true },
      ];
    return round.grouped
      ? [
          { value: round.a, group: 0 },
          { value: round.b, group: 1 },
        ]
      : [{ value: round.answer, group: 0 }];
  }
  function renderQuantities() {
    $("objects").replaceChildren();
    $("objects").className = "objects block-preview";
    for (const q of quantities()) {
      const { tens, ones } = lessons.split(q.value),
        card = document.createElement("div");
      card.className = "quantity-preview" + (q.ghost ? " taken" : "");
      card.dataset.group = q.group;
      card.style.setProperty("--rod-columns", tens > 5 ? 2 : 1);
      card.setAttribute(
        "aria-label",
        `${q.ghost ? "Taken away: " : ""}${q.value}, ${tensOnes(q.value)}`,
      );
      card.innerHTML = `<div class="preview-rods">${Array.from({ length: tens }, () => '<span class="preview-rod" aria-hidden="true">' + "<i></i>".repeat(10) + "</span>").join("")}</div><div class="preview-ones">${'<i class="cube-icon" aria-hidden="true"></i>'.repeat(ones)}</div>`;
      if (!q.value) card.innerHTML = '<span class="empty-quantity">0</span>';
      $("objects").appendChild(card);
    }
  }
  function changeBuild(change) {
    if (mode !== "build" || completed) return;
    const before = round.built,
      after = before + change;
    if (after < 0 || after > limit) return;
    stopVoice();
    round.built = after;
    document.body.dataset.attempt = "";
    activity({ taps: 1 });
    renderQuantities();
    update();
    scene?.setRound(round);
    if (change === 1 && before % 10 === 9) {
      $("feedback").textContent = P.ten;
      speak([P.ten, after]);
    } else if (change === -1 && before % 10 === 0) {
      $("feedback").textContent = P.undo;
      speak([P.undo, after]);
    } else speak([after]);
  }
  async function speak(parts) {
    stopVoice();
    const run = narration,
      voice = window.WordRocketVoice;
    if (!voice?.supported) return;
    narrating = true;
    audioUI();
    for (const part of parts) {
      if (run !== narration || document.hidden) return;
      const result = await voice.say(String(part), {
        enabled: true,
        source: "meadow-warm",
        rate: 0.85,
      });
      if (run !== narration) return;
      if (result === "canceled" || result === "disabled") break;
      if (result === "ended") heard = true;
    }
    narrating = false;
    audioUI();
  }
  function hear() {
    if (narrating || window.WordRocketVoice?.active) return stopVoice();
    ask();
  }
  // The sentence for what is on the screen.
  function ask() {
    if (completed)
      return speak(
        mode === "add" || mode === "sub"
          ? [
              round.a,
              mode === "add" ? P.plus : P.take,
              round.b,
              P.equals,
              round.answer,
            ]
          : mode === "more"
            ? [P.correct, Math.max(round.a, round.b)]
            : [P.correct, round.answer],
      );
    const prompt = mode === "count" && !round.blocks ? P.apples : P[mode];
    if (mode === "build" || mode === "find") return speak([prompt, round.answer]);
    else if (mode === "add") return speak([round.a, P.plus, round.b, P.add]);
    else if (mode === "sub") return speak([P.start, round.a, P.take, round.b, P.sub]);
    else if (mode === "seq")
      return speak([
        P.jump,
        round.step || 1,
        ...round.sequence.map((n, i) => (i === round.gap ? P.seq : n)),
      ]);
    else return speak([prompt]);
  }
  function audioUI() {
    const supported = !!window.WordRocketVoice?.supported,
      active = narrating || !!window.WordRocketVoice?.active;
    $("hear").disabled = !supported;
    $("hear").setAttribute("aria-pressed", String(active));
    $("hear").setAttribute(
      "aria-label",
      supported
        ? active
          ? "Stop speaking"
          : completed
            ? "Hear the answer"
            : "Hear the question"
        : "Spoken help is unavailable in this browser",
    );
    $("hearLabel").textContent = active ? "Stop" : "Hear";
    document.body.dataset.voice = String(supported); // With a voice nothing needs to be read (math.css).
  }
  // ---------- a child alone: a hand the first time, and voice and hand again after a quiet ----------
  let live = false,
    heard = false,
    helps = 0,
    idle = 0,
    away = 0;
  // Where to touch. Among answers the hand goes from one to the next and gives none away.
  function targets() {
    if (completed) return [$("next")];
    if (mode === "build") {
      const left = round.answer - round.built,
        change = left >= 10 ? 10 : left > 0 ? 1 : left <= -10 ? -10 : left < 0 ? -1 : 0;
      return [change ? document.querySelector(`[data-change="${change}"]`) : $("checkBuild")];
    }
    if (!ready()) return [$("objects").querySelector("button:not(:disabled)")];
    return [...$("answers").children];
  }
  function point() {
    const list = targets().filter(Boolean),
      from = performance.now();
    if (!list.length || !window.Hand) return;
    window.Hand.on(() => {
      const r = list[Math.floor((performance.now() - from) / 1400) % list.length].getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    });
    clearTimeout(away);
    away = setTimeout(window.Hand.off, Math.max(3000, list.length * 1400));
  }
  function wait(ms) {
    clearTimeout(idle);
    idle = setTimeout(help, ms);
  }
  function help() {
    if (document.hidden || $("grownups").open || narrating) return wait(3000);
    // Counted apples: "touch each apple" would be wrong by now, so only the hand.
    if (heard && !(mode === "count" && !round.blocks && ready() && !completed)) ask();
    if (heard) point();
    wait(++helps < 4 ? 10000 : 30000);
  }
  // A page may not speak before it is touched: the first touch brings the sentence.
  async function begin() {
    await ask();
    const shown = read("learn-hand", []);
    if (!heard || !Array.isArray(shown) || shown.includes("blocks")) return;
    write("learn-hand", [...shown, "blocks"]);
    point();
  }
  document.addEventListener("pointerdown", () => {
    window.Hand?.off();
    helps = 0;
    wait(9000);
  });
  document.addEventListener("pointerup", () => {
    if (!heard && !narrating) begin();
  });
  function motionUI() {
    const enabled = motion && !reduced.matches;
    document.body.classList.toggle("no-motion", !enabled);
    $("motion").setAttribute("aria-pressed", String(enabled));
    $("motion").textContent = reduced.matches
      ? "Motion: reduced by your device"
      : `Gentle motion: ${motion ? "on" : "off"}`;
    $("motion").disabled = reduced.matches;
    scene?.setMotion(enabled);
  }
  function fallback() {
    document.body.dataset.graphics = "fallback";
    placeAnswers();
    $("graphicsNotice").hidden = false;
    $("retryGraphics").textContent =
      window.THREE && window.MathMeadowScene ? "Try again" : "Reload";
    $("graphicsMessage").textContent = "No 3D right now. You can still play.";
    stopVoice();
  }
  function initScene() {
    stopVoice();
    scene?.dispose();
    scene = null;
    try {
      scene = window.MathMeadowScene.create($("scene"), {
        onTap: (id) =>
          id?.startsWith("answer:")
            ? answer(Number(id.slice(7)))
            : tapObject(id),
        onLayout: (points) => {
          points.forEach((point) => {
            const button = point.id.startsWith("answer:")
              ? [...$("answers").children].find(
                  (b) => b.dataset.value === point.id.slice(7),
                )
              : [...$("objects").children].find(
                  (b) => b.dataset.id === point.id,
                );
            if (button) {
              button.style.left = point.x + "px";
              button.style.top = point.y + "px";
            }
          });
        },
        onStatus: (status) => {
          document.body.dataset.graphics = status;
          placeAnswers();
          $("graphicsNotice").hidden = status === "ready";
          if (status === "fallback") fallback();
        },
      });
      scene.setMotion(motion && !reduced.matches);
      scene.paint(paint);
      scene.setRound(round);
    } catch (_) {
      scene?.dispose();
      scene = null;
      fallback();
    }
  }
  buttons.forEach((button) =>
    button.addEventListener("click", () => setMode(button.dataset.mode)),
  );
  $("next").addEventListener("click", (event) => deal(event));
  $("again").addEventListener("click", (event) => deal(event, true));
  $("hear").addEventListener("click", hear);
  $("wave").addEventListener("click", () => {
    stopVoice();
    scene?.wave();
  });
  $("retryGraphics").addEventListener("click", () => {
    if (window.THREE && window.MathMeadowScene) initScene();
    else location.reload();
  });
  $("range").addEventListener("change", () => {
    picked = lessons.ranges.includes(Number($("range").value))
      ? Number($("range").value)
      : 0;
    limit = picked || lessons.ranges[grownLevel() - 1];
    if (limit > 10 && mode === "count") mode = "build";
    settingsChanged();
    newRound();
  });
  $("motion").addEventListener("click", () => {
    stopVoice();
    motion = !motion;
    settingsChanged();
    motionUI();
  });
  ["Coral", "Ocean", "Grape", "Sunny"].forEach((name, index) => {
    const button = document.createElement("button");
    button.textContent = name;
    button.setAttribute("aria-label", `Paint Beepo ${name.toLowerCase()}`);
    button.setAttribute("aria-pressed", String(index === paint));
    button.addEventListener("click", () => {
      stopVoice();
      paint = index;
      write("beepo-paint", paint);
      [...$("paints").children].forEach((b, i) =>
        b.setAttribute("aria-pressed", String(i === paint)),
      );
      scene?.paint(paint);
    });
    $("paints").appendChild(button);
  });
  document
    .querySelectorAll("[data-change]")
    .forEach((b) =>
      b.addEventListener("click", (event) => {
        changeBuild(Number(b.dataset.change));
        // At the end of the range this button turns off; keep the keyboard on a live one.
        if (event.detail === 0 && b.disabled)
          [
            round.built < limit && b.nextElementSibling,
            $("checkBuild"),
            $("builder").querySelector("button:not(:disabled)"),
          ]
            .find((next) => next && !next.disabled)
            ?.focus();
      }),
    );
  $("checkBuild").addEventListener("click", (event) =>
    answer(round.built, event),
  );
  // Holding Enter must not answer, move on and answer again by itself.
  document.addEventListener("keydown", (event) => {
    if (event.repeat && event.key === "Enter" && event.target.closest?.("button"))
      event.preventDefault();
  });
  $("resetView").addEventListener("click", () => scene?.resetView());
  window.addEventListener("wordvoicechange", audioUI);
  window.addEventListener("wordvoiceschange", audioUI);
  window.addEventListener("adventurenavigationopen", stopVoice);
  window.addEventListener("blur", stopVoice);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopVoice();
  });
  window.addEventListener("pagehide", stopVoice);
  // The browser's back button can thaw an old page with old progress in it.
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) location.reload();
  });
  reduced.addEventListener("change", motionUI);
  $("grownups").addEventListener("toggle", stopVoice);
  window.addEventListener("storage", (event) => {
    if (event.key === "kid-stars") {
      stars = integer(read("kid-stars", stars));
      $("stars").textContent = stars;
    }
    if (event.key === "aury-math")
      progress = dictionary(read("aury-math", progress));
  });
  newRound();
  initScene();
  audioUI();
  motionUI();
  live = true;
  begin();
  wait(12000);
  window.MathMeadow = {
    get state() {
      return {
        mode,
        limit,
        completed,
        rounds,
        stars,
        graphics: document.body.dataset.graphics,
        round: JSON.parse(JSON.stringify(round)),
        motion: motion && !reduced.matches,
        scene: scene?.stats || null,
      };
    },
  };
})();
