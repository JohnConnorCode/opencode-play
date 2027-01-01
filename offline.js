/* Works without internet. sw.js keeps every page and picture he has used; "Save everything" keeps the rest. */
(function () {
  "use strict";
  const able = "serviceWorker" in navigator && "caches" in window && (location.protocol === "https:" || new URLSearchParams(location.search).has("offline"));
  // A new release comes in while he is on the start page (sw.js), and shows from the next page on. What is on the screen never changes under his finger: no reload, ever.
  if (able) navigator.serviceWorker.register("/sw.js").then((reg) => {
    if (!/^\/(index(\.html)?)?$/.test(location.pathname)) return;
    const letIn = () => reg.waiting?.postMessage("a quiet moment"); // It arrived while he was in a game.
    document.readyState === "complete" ? letIn() : addEventListener("load", letIn);
  }).catch(() => {}); // Without it the games simply need internet.
  // Every sound and picture of Spell, Read and Math.
  function files() {
    const v = window.LearnVoice, words = window.LearnWords.list.map((x) => x.w);
    const voice = [...new Set([...Object.values(v.clips), ...Object.values(v.slow)])].map((id) => `/audio/learn/voice/${id}.mp3`);
    const fx = "baby bee bell bird birds bus cat clap clock cow crickets crow dog door fire fireworks frog helicopter hen pig plane police rain rooster saw sheep splash thunder train truck waves wind".split(" ").map((n) => `/audio/learn/fx/${n}.mp3`);
    return [...words.map((w) => `/learn-art/${w}.webp`), ...fx, ...voice];
  }
  async function missing() {
    const box = await caches.open("aury-media"), have = new Set((await box.keys()).map((r) => new URL(r.url).pathname));
    return files().filter((f) => !have.has(f));
  }
  async function save(progress) {
    const box = await caches.open("aury-media"), all = files().length, todo = await missing();
    let left = todo.length, failed = "";
    navigator.storage?.persist?.().catch(() => {}); // Ask the tablet not to throw it away.
    await Promise.all(Array.from({ length: 6 }, async () => {
      for (let f; (f = todo.pop()); ) {
        try {
          const r = await fetch(f);
          if (r.ok) await box.put(f, r);
          else if (r.status !== 404) failed ||= "net";
        } catch (e) {
          if (e.name === "QuotaExceededError") return void (failed = "full");
          failed ||= "net";
        }
        progress(1 - --left / all);
      }
    }));
    return failed;
  }
  // The box in the grown-up settings and the report.
  function panel() {
    if (!able) return null;
    const { el } = window.Learn, note = el("small", { role: "status" }, "Checking..."), bar = el("i", { style: "width:0" });
    const go = el("button", { class: "tool", type: "button", hidden: true, onclick: async () => {
      go.disabled = true;
      note.textContent = "Saving. Keep this page open.";
      const failed = await save((part) => (bar.style.width = part * 100 + "%"));
      go.disabled = false;
      if (!failed) return check();
      note.textContent = failed === "full" ? "This device is full. Free some space and press again." : "Some files did not arrive. Check the internet and press again.";
    } }, "Save everything");
    const check = async () => {
      // The pages themselves are saved once it is ready.
      const ready = await Promise.race([navigator.serviceWorker.ready, new Promise((done) => setTimeout(done, 20000))]);
      if (!ready) return void (note.textContent = "Not saved yet. Check the internet and free space, then open this page again.");
      const left = (await missing()).length;
      go.hidden = !left;
      bar.style.width = (1 - left / files().length) * 100 + "%";
      note.textContent = left ? "Saves Spell, Read and Math on this device (about 32 MB)." : "Ready. Spell, Read and Math work with no internet.";
    };
    check().catch(() => (note.textContent = "This browser can not save files here."));
    return el("section", { class: "offline" }, el("div", {}, el("strong", {}, "Play without internet"), note, el("span", { class: "meter" }, bar)), go);
  }
  window.Offline = { able, files, missing, save, panel };
})();
