(function () {
  "use strict";
  const api = window.SPACE;
  const panel = document.getElementById("panel"),
    explore = document.getElementById("exploreDialog");
  if (!api) return;
  function closeSheet(dialog) {
    window.SpaceSpeech.stop();
    dialog.close();
  }
  for (const dialog of [panel, explore]) {
    dialog
      .querySelector("[data-close-dialog]")
      .addEventListener("click", () => closeSheet(dialog));
    dialog.addEventListener("cancel", () => window.SpaceSpeech.stop());
    dialog.addEventListener("click", (e) => {
      const r = dialog.getBoundingClientRect();
      if (
        e.target === dialog &&
        (e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom)
      )
        closeSheet(dialog);
    });
  }
  const advanced = document.createElement("details");
  advanced.className = "advanced";
  advanced.innerHTML = "<summary>Adjust motion, light & scale</summary>";
  if (api.kind === "solar") {
    panel.querySelectorAll(".grown").forEach((el) => advanced.appendChild(el));
    panel.querySelector(".dialog-body").appendChild(advanced);
    document.getElementById("b-song").textContent = "🎵 Planet chant";
    document.getElementById("b-real").textContent = "Proportional years";
    document.getElementById("b-help").addEventListener("click", () => {
      panel.close();
      const help = document.getElementById("onboard");
      if (!help.open) help.showModal();
    });
    document
      .getElementById("onboard")
      .addEventListener("close", () =>
        document.getElementById("onboard").classList.remove("show"),
      );
  } else {
    const motion = panel.querySelector(".sec");
    advanced.appendChild(motion);
    panel.querySelector(".dialog-body").appendChild(advanced);
  }
  for (const range of panel.querySelectorAll("input[type=range]")) {
    const label = range.closest(".row").querySelector("label");
    label.htmlFor = range.id;
  }
  document.getElementById("b-kid").textContent = "Big labels";
  document.getElementById("b-voice").textContent = "🔊 Voice on selection";
  const content = document.getElementById("exploreContent");
  function worldButton(item) {
    const b = document.createElement("button");
    b.className =
      "world-choice" + (api.kind === "earth" ? " place-choice" : "");
    b.dataset.world = item.id;
    const visual = document.createElement("span");
    visual.className =
      "mini-world " + item.id.toLowerCase().replace(/\s+/g, "-");
    visual.setAttribute("aria-hidden", "true");
    if (item.color) visual.style.setProperty("--world-color", item.color);
    if (item.emoji) visual.textContent = item.emoji;
    const copy = document.createElement("span");
    copy.className = "world-copy";
    const title = document.createElement("strong");
    title.textContent = item.name;
    const type = document.createElement("small");
    type.textContent = item.visited ? "✓ Visited" : item.type;
    copy.append(title, type);
    b.append(visual, copy);
    b.addEventListener("click", () => {
      explore.close();
      api.select(item.id);
      refresh();
    });
    return b;
  }
  function grid(items) {
    const g = document.createElement("div");
    g.className = "world-grid";
    items.forEach((item) => g.appendChild(worldButton(item)));
    return g;
  }
  function renderExplorer() {
    content.replaceChildren();
    if (api.kind === "earth") {
      const stats = document.createElement("div");
      stats.className = "earth-stats";
      stats.innerHTML =
        "<div><strong>71%</strong><small>Surface covered by ocean</small></div><div><strong>24 h</strong><small>About one day</small></div><div><strong>23.4°</strong><small>Earth’s axial tilt</small></div>";
      content.appendChild(stats);
      const h = document.createElement("h3");
      h.className = "explore-section-title";
      h.textContent = "Seven continents";
      content.appendChild(h);
      const state = api.state();
      content.appendChild(
        grid(
          api.items.map((item) => ({
            ...item,
            visited: !!state.visited[item.id],
          })),
        ),
      );
      const w = document.createElement("h3");
      w.className = "explore-section-title";
      w.textContent = "Mountains, forests & wonders";
      content.append(w, grid(api.landmarks));
    } else {
      const note = document.createElement("p");
      note.className = "explorer-note";
      note.textContent = "Eight planets, our star, and the dwarf planet Pluto.";
      content.append(note, grid(api.items));
    }
    const source = document.createElement("a");
    source.className = "source-link";
    source.href =
      "https://science.nasa.gov/" +
      (api.kind === "solar" ? "solar-system/" : "earth/facts/");
    source.target = "_blank";
    source.rel = "noopener";
    source.textContent = "Learn more with NASA ↗";
    content.appendChild(source);
  }
  document.getElementById("dock-explore").addEventListener("click", () => {
    window.SpaceSpeech.stop();
    renderExplorer();
    explore.showModal();
  });
  document.getElementById("dock-tour").addEventListener("click", () => {
    document.getElementById("b-tour").click();
    refresh();
  });
  document.getElementById("dock-play").addEventListener("click", () => {
    if (api.kind === "solar") {
      if (api.state().activity === "find")
        document.getElementById("b-quizstop").click();
      else {
        api.home();
        document.getElementById("b-quiz").click();
      }
    } else api.light();
    refresh();
  });
  document
    .getElementById("zoom-in")
    .addEventListener("click", () => api.zoom(0.82));
  document
    .getElementById("zoom-out")
    .addEventListener("click", () => api.zoom(1.22));
  document.getElementById("scene-home").addEventListener("click", () => {
    api.home();
    refresh();
  });
  document.getElementById("scene-pause").addEventListener("click", () => {
    api.pause();
    refresh();
  });
  document.getElementById("activity-stop").addEventListener("click", () => {
    api.stop();
    refresh();
  });
  document.getElementById("activity-pause").addEventListener("click", () => {
    api.pause();
    refresh();
  });
  panel.addEventListener("click", (e) => {
    if (
      e.target.closest(
        "#focusGrid button,#views button,#b-tour,#b-quiz,#b-colors,#b-size,#b-song,#b-count,#b-compare,#b-reset",
      )
    ) {
      panel.close();
      refresh();
    }
  });
  function refresh() {
    const state = api.state(),
      isTour = state.activity === "tour";
    const tour = document.getElementById("dock-tour");
    tour.setAttribute("aria-pressed", isTour);
    tour.innerHTML =
      '<span aria-hidden="true">' +
      (isTour ? "■" : "🚀") +
      "</span>" +
      (isTour ? "Stop tour" : "Tour");
    const play = document.getElementById("dock-play");
    play.setAttribute(
      "aria-pressed",
      api.kind === "solar" ? state.activity === "find" : state.night,
    );
    const pause = document.getElementById("scene-pause");
    pause.textContent = state.paused ? "▶" : "Ⅱ";
    pause.setAttribute(
      "aria-label",
      state.paused ? "Resume motion" : "Pause motion",
    );
    pause.setAttribute("aria-pressed", state.paused);
    const activityPause = document.getElementById("activity-pause");
    activityPause.textContent = state.paused ? "▶" : "Ⅱ";
    activityPause.setAttribute(
      "aria-label",
      state.paused ? "Resume activity" : "Pause activity",
    );
    activityPause.setAttribute("aria-pressed", state.paused);
    const status = document.getElementById("activity-status");
    status.hidden = !state.activity || state.activity === "find";
    status.querySelector("span").textContent =
      state.activity === "tour"
        ? "Tour · " + state.progress
        : state.activity === "count"
          ? "Count the planets · " + state.progress
          : state.activity === "song"
            ? "Planet chant · " + state.progress
            : "";
    document.body.classList.toggle("activity-active", !!state.activity);
  }
  let updatePending = false;
  window.addEventListener("spacechange", () => {
    if (updatePending) return;
    updatePending = true;
    queueMicrotask(() => {
      updatePending = false;
      refresh();
    });
  });
  function updateListen() {
    document.querySelectorAll("[data-listen]").forEach((b) => {
      b.textContent = !window.SpaceSpeech.supported
        ? "Voice unavailable"
        : window.SpaceSpeech.active
          ? "■ Stop voice"
          : api.kind === "solar"
            ? "🔊 Hear this world"
            : "🔊 Hear this place";
      b.setAttribute("aria-pressed", window.SpaceSpeech.active);
      b.setAttribute("aria-label", b.textContent.replace(/^[🔊■]\s*/u, ""));
    });
  }
  window.addEventListener("spaceaudiochange", updateListen);
  // Labels are scene projections; make them proper keyboard targets too.
  function accessibleLabels() {
    document
      .querySelectorAll(".plabel,.clabel,.wlabel,.glabel,.citylabel")
      .forEach((el) => {
        if (
          el.style.pointerEvents === "none" &&
          el.textContent.includes("COMET")
        )
          return;
        el.setAttribute("role", "button");
        el.tabIndex =
          el.style.display === "none" || el.style.opacity === "0" ? -1 : 0;
        el.setAttribute("aria-label", "Explore " + el.textContent.trim());
      });
  }
  accessibleLabels();
  document.addEventListener(
    "keydown",
    (e) => {
      if (
        e.target.matches("[role=button]") &&
        (e.key === "Enter" || e.key === " ")
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
        e.target.click();
      }
    },
    { capture: true },
  );
  window.addEventListener("pagehide", () => api.stop());
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (panel.open) panel.close();
      if (explore.open) explore.close();
    }
  });
  document.addEventListener("pointerdown", (e) => {
    document.querySelectorAll(".adventure-menu[open]").forEach((menu) => {
      if (!menu.contains(e.target)) menu.open = false;
    });
  });
  refresh();
})();
