/* Included by next-release on every game page. Only the grown-ups see the controls.
   A complete update takes effect on the next visit. Never reload a game. */
(() => {
  const at = (id) => document.getElementById(id);
  const panel = at("offline"), manage = at("manage"), check = at("update"), note = at("offlined");
  const current = new URL(document.baseURI).pathname.split("/")[2];
  const sw = navigator.serviceWorker;
  // The earlier games have a grown-ups' dialog of their own.
  if (!panel && window.Learn) window.Offline = {
    panel: () => Learn.el("section", { class: "offline" }, Learn.el("a", { class: "tool", href: "/grownups#offline" }, "Install & updates"))
  };
  let prompt, installed = navigator.standalone || matchMedia("(display-mode: standalone)").matches;
  function installation() {
    at("install").hidden = !prompt || installed;
    const hint = at("install-help");
    hint.hidden = installed || !!prompt;
    const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    hint.textContent = apple ? "In Safari, tap Share, then Add to Home Screen. Turn on Open as Web App and tap Add. Open Aury online once from its icon."
      : /Macintosh/.test(navigator.userAgent) && /Version\/.+Safari/.test(navigator.userAgent) ? "In Safari, choose File, then Add to Dock. Open Aury online once from the Dock."
      : "To install, look for Install app or Add to Home screen in your browser’s menu.";
  }
  if (panel) {
    const show = (open) => {
      manage.setAttribute("aria-expanded", String(open));
      panel.hidden = !open;
      if (open) panel.scrollIntoView({ block: "nearest" });
    };
    manage.hidden = false;
    manage.onclick = () => show(panel.hidden);
    if (location.hash === "#offline") show(true);
    if (!isSecureContext || !sw || !("caches" in window)) {
      note.textContent = !isSecureContext ? "You can play online here. Open the HTTPS version to install Aury and save games offline." : "This browser can’t save games offline. Try Safari or Chrome in a regular window.";
      return;
    }
    installation();
    addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); prompt = e; installation(); });
    addEventListener("appinstalled", () => { installed = true; installation(); });
    at("install").onclick = async () => {
      const offer = prompt;
      prompt = null;
      try { await offer.prompt(); await offer.userChoice; } catch { /* The browser menu still works. */ }
      installation();
    };
  }
  if (!isSecureContext || !sw || !("caches" in window)) return;

  let busy = false, checked = 0, problem = "", manual = false;
  function status(state, version, progress = 0) {
    if (!panel) return;
    const newer = state === "ready" && version !== current;
    const fallback = version && version !== current && sw.controller ? " The previous games are still available." : "";
    at("play-update").hidden = !newer;
    at("saving").hidden = state !== "saving";
    at("saving").value = progress;
    check.hidden = newer || !navigator.onLine;
    check.disabled = ["checking", "saving"].includes(state);
    check.textContent = ["failed", "full"].includes(state) ? "Try again" : "Check for updates";
    note.textContent = {
      checking: "Games save here automatically while you play online.",
      saving: `Saving games for offline play (${progress}%). Keep Aury open.`,
      full: "Free some space on this device and try again to finish saving." + fallback,
      failed: (navigator.onLine ? "The download stopped. Check your connection and try again." : "Reconnect to finish saving the games.") + fallback,
      ready: newer ? "The update is ready to play offline." : "Ready to play offline." + (problem || (manual ? " You’re up to date." : ""))
    }[state];
  }
  if (panel) {
    check.onclick = () => refresh(true);
    sw.addEventListener("message", ({ data }) => {
      if (data?.type === "aury") status(data.state, data.version, data.progress);
    });
  }
  async function refresh(pressed = false) {
    if (busy) return;
    busy = true;
    checked = Date.now();
    manual = pressed;
    problem = "";
    status("checking");
    try {
      const existing = await sw.getRegistration("/");
      const reg = existing || await sw.register("/sw.js", { updateViaCache: "none" });
      if (!existing) navigator.storage?.persist?.().catch(() => {});
      if (existing && !reg.installing && !reg.waiting) {
        if (!navigator.onLine) problem = " Reconnect to check for updates.";
        else try { await reg.update(); } catch { problem = " Couldn’t check for updates. Try again online."; }
      }
      if (!panel) return;
      const incoming = reg.installing || reg.waiting;
      if (incoming) {
        status("saving");
        incoming.addEventListener("statechange", () => {
          if (incoming.state === "redundant" && check.disabled) status("failed");
        });
      } else if (reg.active) reg.active.postMessage("check files");
      else status("failed");
    } catch { status("failed"); }
    finally { busy = false; }
  }
  addEventListener("online", () => refresh());
  addEventListener("offline", () => { if (panel) { check.hidden = true; if (!check.disabled) refresh(); } });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && Date.now() - checked > 60000) refresh();
  });
  // Leave the first frame to the game, including its non-3D fallback.
  if (panel) refresh();
  else addEventListener("load", () => setTimeout(refresh, 1200), { once: true });
})();
