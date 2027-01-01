/* The few things that are not in the 3D world: the way home, at most one or two big round buttons, and on the home screen a small one that a grown-up has to hold (hold: milliseconds, tell: what a short touch shows). Pictures only; a grown-up's screen reader gets the names. */
const ICONS = {
  home: "M4 11.500l8-7 8 7M6.500 9.800V20h11V9.800", next: "M9 5l7 7-7 7", again: "M19 12a7 7 0 1 1-2.200-5.100M17.500 3v4.200h-4.200", check: "M5 12.500l4.500 4.500L19 7.500", place: "M3 19l6-10 4 6 2.500-3.500L21 19zM17 5.500a1.800 1.800 0 1 0 .01 0",
  ear: "M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.500 4.500 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11", change: "M4 8h12l-3-3M20 16H8l3 3", bars: "M5.500 19v-7M12 19V5M18.500 19v-10", star: "M12 3l2.800 5.900 6.400.8-4.700 4.500 1.200 6.400L12 17.500l-5.700 3.100 1.200-6.400L2.800 9.700l6.400-.8z",
};
export class Ui {
  constructor(root, stage) { this.root = root; this.stage = stage; this.all = new Set(); }
  button({ icon, label, on, place = "right", quiet = false, hold = 0, tell = "" }) {
    const b = document.createElement("button"), s = this.stage;
    b.type = "button"; b.className = `round ${place}${quiet ? " quiet" : ""}`; b.setAttribute("aria-label", label);
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[icon] || icon}" /></svg>`;
    if (!hold) b.addEventListener("click", () => on());
    else {
      let t = 0; b.classList.add("hold"); b.dataset.tell = tell; b.style.setProperty("--hold", hold + "ms");
      b.addEventListener("pointerdown", () => { b.classList.add("down"); t = setTimeout(() => { t = 0; on(); }, hold); });
      for (const e of ["pointerup", "pointerleave", "pointercancel"]) b.addEventListener(e, () => { b.classList.remove("down"); if (!t) return; clearTimeout(t); t = 0; b.classList.add("tell"); setTimeout(() => b.classList.remove("tell"), 2400); });
      b.addEventListener("contextmenu", (e) => e.preventDefault()); b.addEventListener("click", (e) => { if (!e.detail) on(); }); // From a keyboard there is nothing to hold.
    }
    this.root.append(b);
    /* His stars, on the way home: there they hang. One more, and the number jumps. */
    let won = null;
    const count = (n) => {
      if (!n) return;
      const more = !!won; won ||= b.appendChild(Object.assign(document.createElement("b"), { className: "won" }));
      won.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS.star}" /></svg>${n}`; b.setAttribute("aria-label", `${label}, ${n} ${n === 1 ? "star" : "stars"}`);
      if (it.stars !== undefined && !s.calm) won.animate?.([{ scale: more ? 1 : 0 }, { scale: 1.9 }, { scale: 0.9 }, { scale: 1.12 }, { scale: 1 }], { duration: 900, easing: "ease-out" });
    };
    const it = { el: b, remove: () => { this.all.delete(it); b.classList.add("gone"); setTimeout(() => b.remove(), 260); }, count, nudge: () => { if (!s.calm) b.animate?.([{ scale: 1 }, { scale: 1.14 }, { scale: 0.97 }, { scale: 1 }], { duration: 620, easing: "ease-out" }); } };
    this.all.add(it);
    return it;
  }
  /** A row of round pictures to choose from, all in sight: at the bottom on an upright phone, at the top right sideways. list: [{ id, picture, label, on }], now: the id of the one that is there. */
  faces(list, now) {
    const row = document.createElement("div"); row.className = "faces"; row.setAttribute("role", "group");
    for (const { id, picture, label, on } of list) { const b = document.createElement("button"); b.type = "button"; b.className = "face"; b.setAttribute("aria-label", label); b.setAttribute("aria-pressed", String(id === now)); b.innerHTML = `<img src="${picture}" width="256" height="256" alt="" draggable="false" />`; b.addEventListener("click", () => { if (!this.stage.calm) b.animate?.([{ scale: 1 }, { scale: 0.86 }, { scale: 1.12 }, { scale: 1 }], { duration: 420, easing: "ease-out" }); on(id); }); row.append(b); }
    this.root.append(row); const it = this.keep(row);
    return Object.assign(it, { buttons: [...row.children], show: (yes) => row.classList.toggle("away", !yes), mark: (id) => list.forEach((x, i) => row.children[i].setAttribute("aria-pressed", String(x.id === id))) });
  }
  repeat(on) {
    const b = this.button({ icon: "ear", label: "Hear the question again", place: "left bottom replay", quiet: true, on });
    b.el.hidden = true;
    return b;
  }
  activities({ subjects, goals, choose, play }) {
    const root = document.createElement("div"), buttons = new Map();
    root.className = "activities";
    root.innerHTML = `<nav class="subjects" aria-label="What to learn"></nav>
      <div class="game-choice">
        <button type="button" aria-label="Previous game"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
        <button type="button" class="play-game"><span><strong></strong><small></small></span><i><svg viewBox="0 0 24 24"><path d="M7 4L20 12 7 20Z"/></svg></i></button>
        <button type="button" aria-label="Next game"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>
      </div>`;
    const [prev, start, next] = root.querySelectorAll("button"), nav = root.querySelector("nav");
    let current, group, last;
    const turn = (step) => { const list = subjects[group]; choose(list[(list.indexOf(current) + step + list.length) % list.length]); };
    prev.onclick = () => turn(-1); next.onclick = () => turn(1); start.onclick = () => play(current);
    const marks = ["Aa", "123", '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></svg>', '<svg viewBox="0 0 24 24"><path d="M5 8l2-4h10l2 4 2 3v6H3v-6ZM5 9h14M6 17v3m12-3v3M7 13h1m8 0h1"/></svg>'];
    Object.entries(subjects).forEach(([name, list], i) => {
      const b = document.createElement("button"); b.type = "button";
      b.innerHTML = `<b aria-hidden="true">${marks[i]}</b>${name}`; b.onclick = () => choose(list[0]);
      buttons.set(name, b); nav.append(b);
    });
    this.root.append(root); this.keep(root);
    return (id, name) => {
      if (id === current) return;
      current = id; group = Object.keys(subjects).find((key) => subjects[key].includes(id));
      for (const [k, b] of buttons) b.setAttribute("aria-pressed", String(group === k));
      start.querySelector("strong").textContent = name;
      start.querySelector("small").textContent = goals[id];
      start.setAttribute("aria-label", "Play " + name + ". " + goals[id]);
      last?.cancel();
      if (!this.stage.calm) last = start.firstElementChild.animate([{transform:"translateY(4px)",opacity:0.6}, {transform:"none",opacity:1}], {duration:230,easing:"ease-out"});
    };
  }
  /** Every way from here, for a keyboard and a screen reader; seen while one of them has the focus. list: [{ label, on, focus }] */
  ways(list) {
    const nav = document.createElement("nav"); nav.className = "ways"; nav.setAttribute("aria-label", "Places");
    for (const { label, on, focus } of list) { const b = document.createElement("button"); b.type = "button"; b.textContent = label; b.addEventListener("click", () => on()); if (focus) b.addEventListener("focus", () => focus()); nav.append(b); }
    this.root.prepend(nav); return this.keep(nav);
  }
  title(text) { const h = document.createElement("h1"); h.textContent = text; this.root.prepend(h); return this.keep(h); }
  keep(el) { const it = { el, remove: () => { this.all.delete(it); el.remove(); } }; this.all.add(it); return it; }
  clear() { for (const it of [...this.all]) it.remove(); }
}
