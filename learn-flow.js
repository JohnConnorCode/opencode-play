/* He does not choose from a menu he can not read: the app picks what comes next. Four short games, then it is done for today.
   Mostly what he can do, once something a little new, never two of a kind in a row, and the last one goes well.
   After a hard game comes an easy one, and what a hand had to show him (learn-back.js) comes back early. Everything stays on this device. The rules are tested in tests/learn-flow.cjs. */
(function (root) {
  "use strict";
  const OF = 4;
  // Easiest first: something new is always the first one here that he has not played. Page, picture, name.
  const GAMES = {
    feed: ["numbers", "dragon", "Feed the dragon"], lesson: ["read", "dog", "Pip, Bolt and the dinosaur", "lesson"], build: ["spell", "wand", "Spell with Pip", "lesson"], racen: ["numbers", "trophy", "Number races", "run"], pop: ["numbers", "balloon", "Balloon pop"], gift: ["read", "gift", "What is in it?", "lesson"], racer: ["read", "trophy", "Word races", "run"], road: ["spell", "car", "Letter road"], races: ["spell", "trophy", "Spelling races", "run"],
    ride: ["numbers", "bus", "All aboard"], drive: ["read", "truck", "Drive and read", "lesson"], catch: ["spell", "train", "Letter catch"], snow: ["numbers", "penguin", "Snowballs"], book: ["read", "book", "My first book", "book"], same: ["numbers", "bear", "Seesaw"],
    rhyme: ["read", "cat", "Rhyme time"], todo: ["read", "bone", "Missions", "book"], tower: ["numbers", "giraffe", "Tall tower"], start: ["read", "ball", "Same start"], beats: ["read", "drum", "Word drum"], letter: ["read", "parrot", "Find the letter"],
    bridge: ["numbers", "bridge", "Bridges"], jump: ["numbers", "truck", "Truck jumps"], share: ["numbers", "cookie", "Fair feast"], switch: ["spell", "hat", "Switch"],
  };
  const KEYS = Object.keys(GAMES), page = (k) => GAMES[k][0], file = (k) => GAMES[k][3] || page(k); // The lesson counts as reading and has a page of its own.
  const tries = (marks, k) => Number(marks?.[k]?.[0]) || 0, share = (marks, k) => (Number(marks?.[k]?.[1]) || 0) / Math.max(1, tries(marks, k));
  // marks: { game: [tries, right first time] }. seen: { game: the day he last played it }. done: today's games, { k, tries, right, fresh }.
  // back: the games that have something waiting from another day. out: games that can not be played yet.
  function pick(marks, seen, done, r = Math.random, back = [], out = []) {
    back = back.filter((k) => Object.hasOwn(GAMES, k) && !out.includes(k)); // Something may wait in a game that is no longer there.
    const last = done.at(-1), met = new Set(done.map((d) => page(d.k)));
    // The sort is stable: what he never played keeps its order, easiest first.
    let left = [...KEYS].sort((a, b) => (Number(seen?.[a]) || 0) - (Number(seen?.[b]) || 0)).filter((k) => !out.includes(k) && !done.some((d) => d.k === k) && (!last || page(k) !== page(last.k)));
    if (met.size < 3 && left.some((k) => !met.has(page(k)))) left = left.filter((k) => !met.has(page(k))); // Spelling, reading and math all have their turn.
    // What waits is in a game that is still hard for him: that comes second, so the first one is on another page.
    const sure = (k) => tries(marks, k) > 2 && share(marks, k) >= 0.6, heavy = back.filter((k) => tries(marks, k) > 0 && !sure(k));
    if (!last && heavy.length && !back.some(sure)) left = left.filter((k) => page(k) !== page(heavy[0]));
    const can = left.filter(sure), fresh = left.filter((k) => tries(marks, k) < 3), hard = left.filter((k) => !can.includes(k) && !fresh.includes(k));
    const easy = () => {
      const old = can.map((k) => [Number(seen?.[k]) || 0, r(), k]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 3); // What he has not had for longest.
      return old.length ? old[Math.floor(r() * old.length)][2] : fresh[0] || hard[0];
    };
    const stumbled = last && last.tries > 0 && last.right / last.tries < 0.5;
    const stretch = done.length > 0 && done.length < OF - 1 && !stumbled && !done.some((d) => d.fresh);
    // Something new, or, when there is nothing new, what is still hard: once a day.
    const known = back.find((k) => can.includes(k)), again = heavy.find((k) => left.includes(k));
    // Old things never crowd out the new: when nothing new has come yet, the third game is kept for it.
    if (known && !(stretch && done.length === OF - 2 && (fresh.length || hard.length))) return { k: known, fresh: false };
    if (again && stretch) return { k: again, fresh: true }; // Hard for him: that is enough new for today.
    const k = stretch ? fresh[0] || hard[0] || easy() : easy();
    return { k, fresh: !can.includes(k) };
  }
  // What was stored may be old or broken.
  function sound(s, day) {
    const ok = s && s.day === day && Array.isArray(s.done);
    return { day, done: ok ? s.done.filter((d) => d && Object.hasOwn(GAMES, d.k)).slice(0, OF) : [], now: ok && s.now && Object.hasOwn(GAMES, s.now.k) && !s.done.some((d) => d.k === s.now.k) ? s.now : null };
  }
  const rules = { OF, GAMES, pick, sound };
  if (typeof module === "object") return void (module.exports = rules);

  // ---------- on the pages ----------
  const get = (key, or) => { if (root.Learn) return root.Learn.get(key, or); try { return JSON.parse(localStorage.getItem(key)) ?? or; } catch (_) { return or; } };
  const put = (key, v) => { if (root.Learn) return root.Learn.put(key, v); try { localStorage.setItem(key, JSON.stringify(v)); } catch (_) {} };
  const today = () => root.LearnLogic.today(), asked = new URLSearchParams(location.search), marks = () => get("learn-marks", {}) || {};
  // "Find the letter" needs real letter sounds, so it waits until a person has recorded three that he has met: on this device (own-sounds.js keeps the list) or built in.
  // Letter catch waits for three words he can spell, and Switch until he spells well.
  const out = () => {
    const kept = get("learn-own", []), store = get("learn-path", {}) || {}, { able, CATCH, ready, voiced, recorded } = root.LearnPath;
    return [voiced(store, kept).length < 3 && "letter", able(CATCH, store, [...(Array.isArray(kept) ? kept : []), ...recorded()]).length < 3 && "catch", !ready(store.build) && "switch"].filter(Boolean);
  };
  const seen = () => {
    const last = {};
    for (const [day, games] of Object.entries(get("learn-week", {}) || {})) for (const k in games) last[k] = Math.max(last[k] || 0, Number(day) || 0);
    return last;
  };
  // Without storage the address remembers what he played, so that it still changes and still ends.
  const kept = () => { try { return !!localStorage.getItem("learn-flow"); } catch (_) { return false; } };
  function load() {
    const s = kept() ? get("learn-flow", null) : { day: today(), done: (asked.get("did") || "").split(",").filter(Boolean).map((k) => ({ k })) };
    return sound(s, asked.has("flow") && s?.day === today() - 1 ? s.day : today()); // In the middle of it at midnight: it goes on.
  }
  function next() {
    const s = load();
    if (s.done.length >= OF) return null;
    if (!s.now || out().includes(s.now.k)) put("learn-flow", (s.now = pick(marks(), seen(), s.done, Math.random, root.LearnBack?.games(), out()), s));
    return s.now;
  }
  const link = (k, s) => `${file(k)}.html?flow=${k}&did=${s.done.map((d) => d.k)}`, href = (n) => link(n.k, load());
  let key = "", before = [0, 0], timer = 0;
  // Leaving to a menu ends it: from there on he plays what he likes.
  function stop() {
    key = "";
    clearTimeout(timer);
    document.querySelector(".door")?.remove();
    document.getElementById("menu").inert = false;
  }
  // One big picture, one thing to do. With the sound awake it opens by itself; a tablet that keeps a new page silent waits for his touch.
  function begin(here, starters) {
    const k = asked.get("flow");
    if (!k || !Object.hasOwn(GAMES, k) || page(k) !== here || !starters[k]) return false;
    const { el, picture } = root.Learn, s = load();
    put("learn-flow", { ...s, now: s.now?.k === k ? s.now : { k, fresh: false } });
    const open = () => {
      if (!door.isConnected) return;
      stop();
      key = k;
      before = [tries(marks(), k), Number(marks()[k]?.[1]) || 0];
      starters[k]();
    };
    const door = el("button", { class: "door", type: "button", "aria-label": `Play ${GAMES[k][2]}`, onclick: open }, picture(GAMES[k][1]));
    document.body.append(door);
    document.getElementById("menu").inert = true; // Behind the door.
    door.focus({ preventScroll: true });
    const look = () => {
      timer = setTimeout(() => (root.Learn.awake() && !document.hidden && !document.querySelector("dialog[open]") ? open() : look()), 1600);
    };
    look();
    return true;
  }
  // What a page without learn-core.js tells about a game: for the progress page, and for what comes next.
  function note(k, tried, right) {
    const all = marks(), week = get("learn-week", {}) || {}, add = (m) => [(+m?.[0] || 0) + tried, (+m?.[1] || 0) + right];
    all[k] = add(all[k]);
    (week[today()] ||= {})[k] = add(week[today()][k]);
    put("learn-marks", all);
    put("learn-week", week);
  }
  // Writes down that a game is over and picks the next one; null when the day is done.
  function finish(k, tried, right) {
    const s = load(), week = get("learn-week", {}) || {}, again = s.done.some((d) => d.k === k); // Again, by the back button: that counts once.
    if (!again) s.done.push({ k, tries: tried, right, fresh: !!s.now?.fresh });
    (week[today()] ||= {})[k] ||= [0, 0]; // Played with help all the way is played too: tomorrow another one is new.
    put("learn-week", week);
    const to = s.done.length < OF ? pick(marks(), seen(), s.done, Math.random, root.LearnBack?.games(), out()) : null;
    put("learn-flow", { ...s, now: to });
    return { s, to, again, href: to && link(to.k, s) };
  }
  // A way on is a picture, never only written words: it says what it is when the hand comes to it, and then it goes.
  function way(art, word, go, cls, label) {
    const { el, picture, say } = root.Learn;
    return el("button", { class: `big way ${cls || ""}`, type: "button", "aria-label": label || word, onpointerenter: (e) => e.pointerType === "mouse" && say(word), onclick: () => (root.LearnPath?.named ? root.LearnPath.named(say, word, go) : go()) }, picture(art));
  }
  // A game is over: its party becomes the way to the next one, or the end.
  function after(host) {
    if (!key) return false;
    const { el, picture, saySeq, award } = root.Learn, k = key, m = marks();
    stop();
    const { s, to, again } = finish(k, tries(m, k) - before[0], (Number(m[k]?.[1]) || 0) - before[1]), n = Math.min(OF, s.done.length);
    const row = el("div", { class: "flow", role: "img", "aria-label": `${n} of ${OF} games played` }, ...Array.from({ length: OF }, (_, i) => el("i", { class: i < n ? "on" : "" }, s.done[i] ? picture(GAMES[s.done[i].k][1]) : "")));
    if (!to) {
      if (!again) award(5);
      host.replaceChildren(el("h2", {}, "All done for today!"), row, el("div", { class: "row" }, el("a", { class: "big way next", href: "index.html", "aria-label": "Home" }, picture("house"))));
      soon(() => saySeq(["all", "finished"]), 2200);
      return true;
    }
    const go = () => (location.href = link(to.k, s));
    host.replaceChildren(el("h2", { class: "sr" }, "What comes next?"), row, el("div", { class: "row" }, way(GAMES[to.k][1], "next", go, "sunny next", GAMES[to.k][2])));
    soon(() => {
      saySeq(["next"]);
      soon(go, 1800);
    }, 2400);
    return true;
  }
  // Nothing moves on while nobody looks, or while a grown-up has the settings open.
  function soon(fn, ms) {
    clearTimeout(timer);
    timer = setTimeout(() => (document.hidden || document.querySelector("dialog[open]") ? soon(fn, 1000) : fn()), ms);
  }
  // ---------- outside the day's four: on and on by itself ----------
  // Which of these he has not had for longest; among those he never had, the first in the list.
  function turn(keys) {
    const at = get("learn-turns", {}) || {}, days = seen(), last = (k) => Number(at[k]) || days[k] || 0;
    return [...keys].sort((a, b) => last(a) - last(b))[0];
  }
  const had = (k) => put("learn-turns", { ...get("learn-turns", {}), [k]: Date.now() });
  // Something he loves comes to see what he did, another one each time, and never longer than two seconds.
  const FRIENDS = [
    ["truck", "engine", ["translate(-60vw, 20vh)", "translate(-20vw, 2vh) rotate(-14deg)", "translate(5vw, 20vh)", "translate(30vw, 6vh) rotate(10deg)", "translate(80vw, 20vh)"]],
    ["dinosaur", "roar", ["translate(0, 80vh)", "translate(0, 12vh) scale(1.1)", "translate(0, 16vh) rotate(-9deg) scale(1.3)", "translate(0, 12vh) rotate(9deg) scale(1.3)", "translate(0, 90vh)"]],
    ["rocket", "whoosh", ["translate(-10vw, 80vh)", "translate(-4vw, 45vh) scale(1.1)", "translate(0, 20vh) scale(1.2)", "translate(6vw, -10vh)", "translate(16vw, -70vh) scale(.7)"]],
    ["dragon", "roar", ["translate(80vw, -5vh)", "translate(30vw, 10vh) rotate(-8deg)", "translate(0, -2vh) rotate(8deg) scale(1.2)", "translate(-30vw, 10vh) rotate(-8deg)", "translate(-85vw, -10vh)"]],
    ["robot", "robot", ["translate(0, 14vh) scale(0)", "translate(0, 10vh) scale(1.3) rotate(360deg)", "translate(0, -4vh) scale(1.1) rotate(344deg)", "translate(0, 12vh) scale(1.2) rotate(376deg)", "translate(0, 14vh) scale(0) rotate(720deg)"]],
  ];
  let friend = Math.floor(Math.random() * FRIENDS.length);
  const tame = () => root.Cheer?.wild() === false; // 7: only what belongs to what he did (next/engine/grow.js).
  // beside: small and low at the side of the scene, so that a word he built stays readable.
  const HOP = ["scale(0)", "scale(1.15) rotate(-10deg)", "translate(0, -24px) rotate(10deg)", "rotate(-8deg)", "scale(0)"];
  function yay(beside) {
    if (tame()) return; // He comes from nowhere and has nothing to do with what was done.
    const { el, sfx } = root.Learn, [art, sound, path] = FRIENDS[friend++ % FRIENDS.length];
    sfx(sound);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const img = el("img", { class: beside ? "yay beside" : "yay", src: `learn-art/${art}.webp`, alt: "" });
    document.body.append(img);
    img.animate?.((beside ? HOP : path).map((transform) => ({ transform })), { duration: 1700, easing: "ease-in-out", fill: "both" });
    setTimeout(() => img.remove(), 1750);
  }
  // A set is over: stars fly to the count, then one big arrow, always in the same place. Four games in a row on a page, and it leads to the next one.
  const PAGES = ["numbers", "read", "spell"], ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4l9 8-9 8" /></svg>';
  function onward(host, here, again) {
    const { el, picture, say, sfx } = root.Learn;
    let row = null;
    try { row = JSON.parse(sessionStorage.getItem("learn-row")); } catch (_) {}
    const n = (row?.page === here ? row.n : 0) + 1, away = n >= 4 && PAGES[(PAGES.indexOf(here) + 1) % PAGES.length];
    try { sessionStorage.setItem("learn-row", JSON.stringify(away ? { page: away, n: 0 } : { page: here, n })); } catch (_) {}
    let wait = 0, shown = 0, gone = false;
    const stop = () => { clearTimeout(wait); root.removeEventListener("pointerdown", touched, true); };
    const go = () => {
      if (gone) return;
      gone = true;
      stop();
      root.LearnPath?.away?.();
      if (away) location.href = `${away}.html`;
      else again();
    };
    const arrow = el("button", { class: "go-on", type: "button", "aria-label": "Next", onclick: () => { sfx("magic"); go(); } });
    arrow.innerHTML = ARROW;
    host.append(arrow);
    const later = (ms) => { clearTimeout(wait); wait = setTimeout(tick, ms); };
    // Voice and hand twice; twelve quiet seconds after that it goes on by itself.
    const tick = () => {
      if (!arrow.isConnected || host.hidden) return stop();
      if (document.hidden || document.querySelector("dialog[open]")) return later(1000);
      if (shown === 2) return go();
      say("next");
      root.LearnPath?.point?.([arrow]);
      later(++shown < 2 ? 8000 : 12000);
    };
    const touched = () => { shown = 0; later(8000); };
    root.addEventListener("pointerdown", touched, true);
    later(2400); // First the cheer.
    const to = document.getElementById("starCount")?.getBoundingClientRect();
    const calm = tame(); // Then three stars, one after the other, and no swarm.
    if (to) for (let i = 0; i < (calm ? 3 : 6); i++) {
      const star = picture("star");
      star.className = "fly-star";
      document.body.append(star);
      star.animate?.([{ transform: `translate(${innerWidth * (calm ? 0.36 + i * 0.1 : 0.2 + i * 0.12)}px, ${innerHeight * 0.55}px) scale(1.6)` }, { transform: `translate(${to.left}px, ${to.top}px) scale(.7)` }], { duration: 800, delay: i * (calm ? 240 : 90), easing: "cubic-bezier(.5, 0, .7, 1)", fill: "both" });
      setTimeout(() => star.remove(), 900 + i * (calm ? 240 : 90));
    }
  }
  // A menu: his next game first, over the full width and clearly bigger; then two small and one wide, turn about.
  function lay(menu, first) {
    const doors = [...(menu.querySelectorAll?.(".card, .big") || [])].filter((d) => !d.hidden);
    if (!doors.length) return;
    const rest = doors.filter((d) => d !== first);
    for (const d of doors) d.classList.remove("hero", "wide"), (d.style.order = "");
    if (first) first.classList.add("hero"), (first.style.order = "-1");
    rest.forEach((d, i) => (i % 3 === 2 || (i % 3 === 0 && i === rest.length - 1)) && d.classList.add("wide"));
  }
  root.LearnFlow = { lay, turn, had, yay, onward, ...rules, way, out, next, href, begin, note, finish, after, stop, get on() { return !!key; }, state: () => { const s = load(); return { at: s.done.length, over: s.done.length >= OF }; } };
})(this);
