/* Shared navigation stays independent of every game's renderer and saved state. */
(function () {
  "use strict";
  // Pages for grown-ups open only behind the sum on the progress page (report.js). Without storage there is no lock to ask.
  // It closes again as soon as one of his own pages shows, also after the Back button.
  const forGrownUps = /^(report|survival|record)/.test(document.body.dataset.adventurePage);
  addEventListener("pageshow", () => {
    try { if (!forGrownUps && location.hash !== "#space") sessionStorage.removeItem("learn-grownup"); } catch (_) {}
  });
  let unlocked = true;
  try { unlocked = sessionStorage.getItem("learn-grownup") === "1"; } catch (_) {}
  if (!unlocked && forGrownUps && document.body.dataset.adventurePage !== "report") return location.replace("report.html");
  const triggers = [...document.querySelectorAll("[data-adventure-trigger]")];
  if (!triggers.length) return;
  const pages = [
    ["run", "run.html", "🏁", "Races", "#ffe9cf"],
    ["garage", "garage.html", "🤖", "Garage", "#dcecff"],
    ["spell", "spell.html", "🪄", "Spell", "#ede6ff"],
    ["read", "read.html", "📖", "Read", "#ffe3ee"],
    ["numbers", "numbers.html", "🌉", "Math", "#e1f3e9"],
    ["ramps", "ramps.html", "🔬", "Rolling Lab", "#e8ebdc"],
    ["body", "body.html", "🧠", "Body", "#e4effb"],
    ["solar", "solar.html", "🪐", "Planets", "#fff0d8"],
    ["earth", "earth.html", "🌍", "Earth", "#def3ef"],
  ];
  const dialog = document.createElement("dialog");
  if (typeof dialog.showModal !== "function") return;
  dialog.id = "adventureDialog";
  dialog.setAttribute("aria-labelledby", "adventureTitle");
  dialog.innerHTML = `
    <div class="adventure-menu-heading">
      <h2 id="adventureTitle">Adventures</h2>
      <a id="adventureHome" href="index.html" data-adventure-destination="home"><span aria-hidden="true">⌂</span> Home</a>
      <button id="adventureClose" type="button" aria-label="Close adventures">×</button>
    </div>
    <nav class="adventure-grid" aria-label="Choose an adventure">
      ${pages
        .map(
          ([key, href, icon, title, color]) => `
        <a class="adventure-card" href="${href}" data-adventure-destination="${key}" style="--adventure-color:${color}">
          <span class="adventure-picture" aria-hidden="true">${icon}</span>
          <strong>${title}</strong><span class="adventure-here" aria-hidden="true">✓</span>
        </a>`,
        )
        .join("")}
    </nav>
    <details class="adventure-more">
      <summary>More games and stories</summary>
      <nav class="adventure-extra" aria-label="More pages">
        <a href="words.html#trace" data-adventure-destination="words">✍️ Letter tracing</a>
        <a href="math.html" data-adventure-destination="math">🍎 Counting blocks</a>
        <a href="story-robot.html" data-adventure-destination="story-robot">📖 Stories</a>
        <a href="report.html" data-adventure-destination="report">⭐ Progress</a>
      </nav>
    </details>`;
  document.body.append(dialog);
  const more = dialog.querySelector(".adventure-more");
  let opener;
  let restoreFocus = true;
  let scrollPosition = 0;
  function currentPage() {
    const file =
      location.pathname
        .split("/")
        .pop()
        .replace(/\.html$/, "") || "index";
    if (file === "index") return location.hash === "#space" ? "space" : "home";
    return file === "earth-live-deep" ? "earth" : file;
  }
  function hush() {
    window.WordRocketVoice?.stop();
    window.SpaceSpeech?.stop();
    try {
      window.speechSynthesis?.cancel();
    } catch (_) {}
  }
  function close(restore = true) {
    restoreFocus = restore;
    dialog.close();
    finishClose();
  }
  function finishClose() {
    if (
      dialog.open ||
      !document.documentElement.classList.contains("adventure-menu-open")
    )
      return;
    hush();
    document.documentElement.classList.remove("adventure-menu-open");
    triggers.forEach((button) => button.setAttribute("aria-expanded", "false"));
    window.scrollTo({ top: scrollPosition, behavior: "instant" });
    if (
      restoreFocus &&
      opener?.isConnected &&
      !opener.closest("[inert], [hidden]")
    )
      opener.focus({ preventScroll: true });
  }
  function open(trigger) {
    if (dialog.open) return;
    opener = trigger;
    restoreFocus = true;
    const current = currentPage();
    dialog.querySelectorAll("[data-adventure-destination]").forEach((link) => {
      if (link.dataset.adventureDestination === current)
        link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    more.open = !["home", "space", ...pages.map(([key]) => key)].includes(current);
    hush();
    window.dispatchEvent(new Event("adventurenavigationopen"));
    scrollPosition = window.scrollY;
    document.documentElement.classList.add("adventure-menu-open");
    dialog.showModal();
    dialog.scrollTop = 0;
    triggers.forEach((button) => button.setAttribute("aria-expanded", "true"));
    document.getElementById("adventureClose").focus({ preventScroll: true });
  }
  // The HTML anchors still lead Home if this script cannot load.
  triggers.forEach((trigger, index) => {
    if (trigger.tagName === "A") {
      const button = document.createElement("button");
      [...trigger.attributes].forEach(({ name, value }) => {
        if (name !== "href") button.setAttribute(name, value);
      });
      button.type = "button";
      button.append(...trigger.childNodes);
      trigger.replaceWith(button);
      trigger = triggers[index] = button;
    }
    trigger.setAttribute("aria-haspopup", "dialog");
    trigger.setAttribute("aria-controls", "adventureDialog");
    trigger.setAttribute("aria-expanded", "false");
    trigger.addEventListener(
      "click",
      (event) => {
        event.preventDefault();
        event.stopImmediatePropagation();
        open(trigger);
      },
      { capture: true },
    );
  });
  document
    .getElementById("adventureClose")
    .addEventListener("click", () => close());
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (
      event.clientX < bounds.left ||
      event.clientX > bounds.right ||
      event.clientY < bounds.top ||
      event.clientY > bounds.bottom
    )
      close();
  });
  dialog.addEventListener("cancel", hush);
  dialog.addEventListener("close", finishClose);
  dialog.querySelectorAll("a").forEach((link) =>
    link.addEventListener("click", (event) => {
      if (
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey ||
        event.button
      )
        return;
      const destination = link.dataset.adventureDestination;
      hush();
      if (destination === currentPage()) {
        event.preventDefault();
        close();
        if (link.hash) location.hash = link.hash; // Another part of the same page.
      } else if (destination === "home" && window.HomeHub?.home) {
        event.preventDefault();
        close(false);
        window.HomeHub.home();
      } else {
        restoreFocus = false;
        window.SPACE?.stop?.();
      }
    }),
  );
  window.addEventListener("pagehide", () => {
    if (dialog.open) close(false);
    hush();
  });
  window.AdventureNavigation = { open };
})();
