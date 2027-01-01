/* Two games with whole lines. The missions (book.html?do) follow the same order as the book, but instead of choosing a picture he does what the line says.
   The first book: five pages, each with one line of words he can sound out. For every page, in this order:
   1 print: only the line on paper; the picture is behind the page. 2 his try: his finger goes from word to word, silently, and he chooses the picture the line tells of.
   3 help, when he asks, waits or misses: each word he touches gives its sounds, one after another.
   4 only now the page turns, the picture is alive, and the voice reads the line.
   Lines: data/reading-words.js. Pictures and the mission stage: lesson-story.js. Played in tests/lesson.browser.cjs. */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id), Path = window.LearnPath, Words = window.ReadingWords, Scene = window.LessonScene, Base = window.LessonBase, T = window.THREE;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, asked = new URLSearchParams(location.search);
  const AHEAD = asked.get("step") === "2", mine = Base.memory(), { today } = mine, diary = AHEAD ? null : window.LearnLogic.diary(window), store = AHEAD ? {} : mine.store, keep = AHEAD ? () => {} : mine.keep; // For a grown-up who looks ahead (book.html?step=2) nothing is kept.
  const DO = asked.has("do") || asked.get("flow") === "todo", GAME = DO ? "todo" : "book", can = (n) => window.OwnSounds.names().includes(n) || ![...Path.STAND_IN, ...Path.LATER].includes(n);
  // Tock, Tim and Dot join in when he is ready for them (lines, learn-path.js).
  const more = AHEAD ? Words.NEXT : DO ? [] : Path.lines(Words.NEXT, store, can), LINES = DO ? Words.TODO : AHEAD ? more : [...Words.BOOK, ...more];
  const { hush, voice, holds, knock, tok, chime } = Base.sound([...new Set([...Path.STEPS[0].letters, ...LINES.flatMap((l) => Words.parts(l).flatMap(Path.sounds)).map(Path.heard)]), ...LINES]);
  // What a card shows, for who can not see it: never the words of the line.
  const SAYS = { pip: "The pup", pin: "Something small with a sharp end", pan: "with a long handle under it", tin: "inside a round can", tap: "beside dripping water", ant: "Something with six legs", tock: "The robot", tim: "The truck", dot: "The dinosaur", mat: "eyes closed, on something with stripes", cap: "with something new on the head", pit: "down in a hole" };
  const says = (line) => `${SAYS[Words.who(line)]}, ${SAYS[Words.where(line)]}`;
  const MARK = '<path d="M3 5.500C6 4 9 4 11.200 6v14C9 18.200 6 18.200 3 19.500zM21 5.500C18 4 15 4 12.800 6v14c2.200-1.800 5.200-1.800 8.200-.5z"/>';

  // ---------- the picture ----------
  const studio = Base.studio($("scene"));
  if (!studio) { $("sorry").hidden = false; $("page").hidden = true; return; }
  const { renderer, scene } = studio, camera = new T.PerspectiveCamera(26, 1, 1, 80), room = Scene.room(), story = Scene.story(more.length > 0), yard = DO ? Scene.yard() : null, behind = Scene.parlor(), goal = new T.Vector3(0, 1.12, 0);
  room.desk.visible = false;
  room.seat.children[0].material.color.set("#b98a6d");
  behind.group.position.y = -0.3;
  story.group.position.y = 0.07;
  scene.add(room.group, behind.group, story.group);
  if (DO) {
    document.body.classList.add("do");
    yard.group.position.y = 0.07;
    room.seat.scale.set(1.45, 1, 1.45);
    scene.add(yard.group);
  }
  studio.shine();
  const photos = {};
  function photograph() {
    const c = new T.PerspectiveCamera(24, 1, 1, 40);
    renderer.setPixelRatio(1);
    renderer.setSize(384, 384, false);
    behind.group.visible = false;
    c.position.set(0, 3.3, 7.4);
    c.lookAt(0, 0.98, 0);
    if (yard) yard.group.visible = false;
    for (const line of ["cover", ...(DO ? [] : [...LINES, ...(more.length ? Words.NEXT : [])])]) {
      line === "cover" ? story.set(more.length ? "dot" : "pip", "") : story.set(Words.who(line), Words.where(line)); // On the cover someone alone: no line is given away.
      for (let i = 0; i < 46; i++) story.step(1 / 60, true);
      renderer.render(scene, c);
      photos[line] = $("scene").toDataURL("image/jpeg", 0.9);
    }
    behind.group.visible = true;
  }
  let ratio = Math.min(2, window.devicePixelRatio || 1), W = 1, H = 1, each = 1; // each: how many points one step in the picture is.
  function fit() {
    W = innerWidth;
    H = innerHeight;
    // On the end page of the missions the lines stand where they do in the book.
    const act = DO && now.phase !== "end", flat = H <= 520 && W > H, strip = !act ? 0 : flat ? H * 0.2 : W < 700 ? Math.min(H * 0.24, W * 0.42) : Math.min(H * 0.19, 150), tray = flat ? 18 : Math.min(H * 0.29, W * 0.28 + 40, 270), y0 = act ? (flat ? 62 : 86) + strip : flat ? 30 : 84, y1 = act ? H - 30 : flat ? H - 96 : H - tray, unit = Math.min(W / (act ? 4.5 : 4.3), (y1 - y0) / (act ? 3.85 : 3.1)), up = act ? 0.42 : 0.26;
    goal.set(0, act ? 0.72 : 1.12, act ? 0.3 : 0);
    document.body.style.setProperty("--strip", `${strip}px`);
    document.body.style.setProperty("--tray", `${tray}px`);
    document.body.style.setProperty("--h", `${H}px`); // What is really seen: on a phone the bar of the browser takes a part of 100vh.
    renderer.setPixelRatio(ratio);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    const far = H / (2 * Math.tan((camera.fov * Math.PI) / 360) * unit);
    camera.position.set(0, goal.y + Math.sin(up) * far, goal.z + Math.cos(up) * far);
    camera.lookAt(goal);
    scene.fog.near = far + 7;
    scene.fog.far = far + 26;
    camera.far = far + 40;
    camera.setViewOffset(W, H, 0, H / 2 - (y0 + y1) / 2, W, H);
    camera.updateMatrixWorld();
    each = unit;
  }

  // ---------- one page ----------
  let carried = null, now = { phase: "cover", words: [] }, pages = [], at = -1, right = 0, idle = 0, busy = false, shown = 0, timers = [];
  const after = (ms, fn) => { const id = setTimeout(() => { timers = timers.filter((t) => t !== id); fn(); }, ms); timers.push(id); };
  const fingers = new Map(); // Each by itself: a thumb that rests on the glass must not stop the one that reads.
  const quiet = () => {
    timers.forEach(clearTimeout);
    timers = [];
    busy = false;
    now.words.forEach((b) => { b.classList.remove("now"); b.querySelectorAll(".lit").forEach((x) => x.classList.remove("lit")); });
  };
  const open = () => now.phase === "try" || now.phase === "help", done = [];
  // One piece for each sound: ck stays together.
  const print = (line) => line.split(" ").map((w) => { let k = 0; return Path.sounds(w.toLowerCase().replace(".", "")).map((s) => `<b class="${Path.VOWELS.includes(s) ? "v" : ""}">${w.slice(k, (k += s.length))}</b>`).join("") + (w.endsWith(".") ? "<i>.</i>" : ""); });

  function begin(line) {
    quiet();
    hush();
    now = { line, words: [], phase: "print", helped: false, slips: 0, n: 0, list: Words.pictures(line), gone: [] };
    document.body.classList.remove("open");
    $("cover").hidden = true;
    const p = $("page");
    p.style.transition = "none"; // A new page: it does not turn back, it comes in.
    p.classList.remove("turned", "fresh");
    void p.offsetWidth;
    p.style.transition = "";
    p.classList.add("fresh");
    $("line").replaceChildren(...print(line).map((html, i) => {
      const b = document.createElement("button");
      Object.assign(b, { type: "button", innerHTML: html });
      b.setAttribute("aria-label", `Word ${i + 1}: ${[...Words.parts(line)[i]].join(" ")}`);
      b.style.animationDelay = `${calm ? 0 : 0.35 + i * 0.09}s`;
      b.onclick = (e) => { if (e.detail === 0) now.phase === "alive" ? again() : reach(i, true); }; // Only the keyboard; a finger is followed below.
      return b;
    }));
    now.words = [...$("line").children];
    now.words[DO ? Words.parts(line).indexOf(Words.who(line)) : Words.parts(line).findIndex((w) => ["sat", "got", "nap"].includes(w))].after(Object.assign(document.createElement("span"), { className: "turn" })); // Two short rows, parted where one breathes.
    $("cards").hidden = $("next").hidden = true;
    $("hear").hidden = false;
    idle = 0;
    if (DO) {
      carried = null;
      document.body.classList.add("strip");
      const other = ["pan", "tin", "tap"].filter((w) => w !== Words.where(line)), two = [Words.where(line), other[Math.floor(Math.random() * 2)]];
      yard.set(Math.random() < 0.5 ? two : two.reverse());
      // For a keyboard: every way to do it is a button.
      $("reach").replaceChildren(...Object.keys(yard.at).flatMap((k) => yard.slots.map((w) => { const b = document.createElement("button"); b.type = "button"; b.textContent = `${SAYS[k]}, ${SAYS[w]}`; b.onclick = () => put(k, w); return b; })));
    } else after(calm ? 0 : 560, () => story.set("", "")); // The last picture goes when the new page lies on it.
    knock(240, 0.16, 0.12, 0, "triangle");
    after(calm ? 100 : 900, () => { now.phase = "try"; point(); });
  }
  // The dot under the word to read next.
  const point = () => now.words.forEach((b, i) => { b.classList.toggle("next", open() && i === now.n); b.classList.toggle("read", i < now.n); });
  const hop = (b) => { b.classList.add("hop"); setTimeout(() => b.classList.remove("hop"), 190); };
  // The sounds of one word, from s: each letter lights while it sounds. Returns when it is over.
  function sounds(i, s = 0.02, pace = 0.42) {
    const bs = now.words[i].querySelectorAll("b");
    Path.sounds(Words.parts(now.line)[i]).forEach((l, k) => {
      const long = holds(l) ? pace : 0.14, d = voice(Path.heard(l), s, long) || long;
      after(s * 1000, () => bs[k].classList.add("lit"));
      after((s + d) * 1000 + 60, () => bs[k].classList.remove("lit"));
      s += d - (holds(l) ? 0.05 : 0);
    });
    return s;
  }
  // His finger is on a word. Only the next one counts: that is how a line is read. first: he put it down here.
  function reach(i, first) {
    if (!open() || busy) return;
    idle = 0;
    away();
    if (i > now.n) return void (first && hop(now.words[now.n]));
    if (i < now.n) { if (first && now.phase === "help") { hush(); busy = true; after(sounds(i) * 1000, () => (busy = false)); } return; }
    now.n++;
    point();
    hop(now.words[i]);
    let wait = 0;
    if (now.phase === "help") {
      hush();
      busy = true;
      wait = sounds(i) + 0.1;
      after(wait * 1000, () => { busy = false; fingers.forEach((f) => under(f.x, f.y)); }); // He may have gone on already.
    } else knock(330 + i * 30, 0.07, 0.14, 0, "triangle");
    if (now.n < now.words.length) return;
    now.phase = "ask";
    point();
    after(wait * 1000 + 550, ask);
  }
  function under(x, y, first) {
    // First the word he is really on; only beside all of them the nearest above his finger.
    const on = (pad, low) => now.words.findIndex((b) => { const r = b.getBoundingClientRect(); return x > r.left - pad && x < r.right + pad && y > r.top - pad && y < r.bottom + low; }), sure = on(0, 0), i = sure < 0 ? on(10, 36) : sure;
    if (i >= 0) reach(i, first);
  }
  function ask() {
    busy = false;
    idle = 0;
    Path.tell?.(DO ? ["your", "turn"] : ["tap", "a", "picture"]);
    if (DO) return; // Now he does it.
    $("cards").replaceChildren(...now.list.filter((l) => !now.gone.includes(l)).map((l) => {
      const b = document.createElement("button"), i = new Image();
      Object.assign(b, { type: "button", className: "card", onclick: () => choose(l, b) });
      b.setAttribute("aria-label", says(l));
      i.src = photos[l];
      i.alt = "";
      b.append(i);
      return b;
    }));
    $("cards").hidden = false;
    after(6000, () => now.phase === "ask" && Path.point?.([...$("cards").children]));
  }
  function choose(line, card) {
    if (now.phase !== "ask" || performance.now() - shown < 350) return;
    shown = performance.now();
    hush();
    if (line === now.line) return alive();
    // No buzzer: the picture goes, and we look at the line again.
    now.slips++;
    now.gone.push(line);
    card.classList.add("away");
    knock(210, 0.12, 0.16);
    now.phase = "wait";
    after(650, now.slips > 1 ? show : help);
  }
  // The missions: he put one of them somewhere. Right or not, he sees it; if not, it goes back by itself.
  function put(k, w) {
    if (!acts() || (yard.only && (k !== yard.only[0] || w !== yard.only[1]))) return void (yard.held = null, yard.home(k));
    hush();
    const good = k === Words.who(now.line) && w === Words.where(now.line);
    idle = 0;
    if (good) { yard.only = null; yard.land(k, w); return alive(); }
    yard.held = null;
    yard.home(k);
    quiet();
    hush();
    now.slips++;
    knock(210, 0.12, 0.16);
    now.phase = "wait";
    after(650, now.slips > 1 ? show : help);
  }
  const acts = () => DO && ["try", "help", "ask"].includes(now.phase); // He need not go over the words when he can read it already.
  // Help: back to the first word, and now each word gives its sounds.
  function help() {
    if (!["try", "ask", "wait"].includes(now.phase)) return;
    quiet();
    hush();
    Object.assign(now, { helped: true, phase: "help", n: 0 });
    $("cards").hidden = true;
    idle = 0;
    point();
    knock(300, 0.1, 0.18);
    after(500, () => now.phase === "help" && now.n === 0 && hand());
  }
  // Still not: the sounds of the whole line, and one picture is left. He still finishes it himself.
  function show() {
    quiet();
    Object.assign(now, { helped: true, phase: "show", gone: now.list.filter((l) => l !== now.line) });
    $("cards").hidden = true;
    let s = 0.1;
    now.words.forEach((_, i) => (s = sounds(i, s, 0.26) + 0.22));
    after(s * 1000 + 300, () => { now.phase = "ask"; ask(); if (DO) { yard.only = [Words.who(now.line), Words.where(now.line)]; after(700, hand); } else $("cards").firstChild.classList.add("only"); });
  }
  // The voice reads the line; the word it says stands out.
  function read(s) {
    const long = voice(now.line, s) || 2.4, size = Words.parts(now.line).map((w) => w.length + 1.2), all = size.reduce((a, b) => a + b);
    let t = s;
    now.words.forEach((b, i) => { const d = (size[i] / all) * long; after(t * 1000, () => b.classList.add("now")); after((t + d) * 1000, () => b.classList.remove("now")); t += d; });
    busy = true;
    after((s + long) * 1000, () => (busy = false)); // Not again before it is over.
  }
  function alive() {
    quiet();
    const alone = !now.helped && !now.slips;
    diary?.("read", alone ? 0 : now.helped ? 1 : 2);
    now.phase = "alive";
    point();
    $("cards").hidden = $("hear").hidden = true;
    $("page").classList.remove("fresh");
    if (!DO) {
      story.set(Words.who(now.line), Words.where(now.line), true);
      story.t = calm ? 0 : -0.75; // First the page has to be out of the way.
      $("page").classList.add("turned");
      document.body.classList.add("open");
      [0, 0.08, 0.17].forEach((s, i) => knock(900 - i * 160, 0.09, 0.07, s, "triangle")); // Paper.
    }
    if (alone) after(700, chime);
    read(calm ? 0.6 : 1.7);
    right += alone;
    (store.lines ||= {})[now.line] = +alone;
    if (alone) window.LearnKnow.saw(Object.fromEntries(now.line.toLowerCase().match(/[a-z]{2,}/g).map((w) => ["r:" + w, [1, 1, ""]]))); // Which word was hard, a missed line does not tell.
    keep();
    marks(alone);
    after(calm ? 2600 : 4300, () => ($("next").hidden = false));
    after(10000, () => { Path.tell?.(["next"]); Path.point?.([$("next")]); });
  }
  // He touches the line or the picture: it happens again.
  function again() {
    if (now.phase !== "alive" || $("next").hidden || busy) return;
    hush();
    DO ? yard.land(Words.who(now.line), Words.where(now.line)) : story.set(Words.who(now.line), Words.where(now.line), true);
    read(0.7);
  }
  function marks(alone) {
    if (alone !== undefined) done.push(alone);
    $("paws").setAttribute("aria-label", `${done.length} of ${pages.length} pages`);
    $("paws").innerHTML = pages.map((_, i) => `<svg viewBox="0 0 24 24" class="${i < done.length ? (done[i] ? "done alone" : "done") : ""} ${i === done.length - 1 && alone !== undefined ? "new" : ""}">${MARK}</svg>`).join("");
  }
  function next() {
    $("next").hidden = true;
    if (++at < pages.length) return begin(pages[at]);
    // The end: his lines, in print. He reads one and sees it. The voice comes after.
    quiet();
    hush();
    now.phase = "end";
    document.body.classList.add("done");
    if (DO) { yard.group.visible = false; story.group.visible = true; story.set("pip", ""); room.seat.scale.set(1, 1, 1); fit(); $("reach").replaceChildren(); }
    store[GAME] = Path.record(store[GAME], today(), right, pages.length);
    keep();
    if (!AHEAD) window.LearnFlow.note(GAME, pages.length, right);
    const trip = !AHEAD && asked.get("flow") === GAME ? window.LearnFlow.finish(GAME, pages.length, right) : null;
    setTimeout(() => {
      $("next").classList.add("on");
      $("next").setAttribute("aria-label", trip && !trip.to ? "Home" : trip ? "Next game" : "Once more");
      $("next").hidden = false;
      Path.invite?.(() => now.phase === "end", () => [$("next")], () => Path.tell?.(["next"]), 9000);
      $("next").onclick = () => (location.href = trip ? trip.href || "/" : DO ? "book.html?do" : AHEAD ? "book.html?step=2" : "book.html");
    }, 6000);
    $("cards").setAttribute("aria-label", "The lines you read");
    $("cards").replaceChildren(...pages.map((l) => {
      const b = document.createElement("button");
      Object.assign(b, { type: "button", className: "word", innerHTML: print(l).join(" ") });
      b.onclick = () => {
        quiet();
        hush();
        $("cards").querySelectorAll(".on").forEach((n) => n.classList.remove("on"));
        b.classList.add("on");
        story.set(Words.who(l), Words.where(l), true);
        after(900, () => voice(l));
      };
      return b;
    }));
    $("cards").classList.add("end");
    $("cards").hidden = false;
  }

  // ---------- the hand that shows him, and his finger ----------
  const away = () => ($("hand").style.opacity = 0);
  function hand() {
    const carry = DO && now.phase === "ask" && yard.only; // The one that is left, to the one place that is left.
    if (!open() && !carry) return;
    const n = $("hand"), at = (x, y, z) => { const p = seen(x, y, z); return [p.x - 24, p.y]; }, mid = (b) => { const r = b.getBoundingClientRect(); return [r.left + r.width / 2 - 24, r.bottom - 6]; }, a = carry ? at(yard.at[carry[0]].x, 0.3, yard.at[carry[0]].z) : mid(now.words[now.n]), b = carry ? at(yard.spot(carry[1]).x, 0.3, yard.spot(carry[1]).z) : now.words[now.n + 1] ? mid(now.words[now.n + 1]) : a;
    n.style.opacity = 1;
    n.animate([{ transform: `translate(${a[0]}px, ${a[1] + 20}px)` }, { transform: `translate(${a[0]}px, ${a[1]}px) scale(.92)`, offset: 0.35 }, { transform: `translate(${b[0]}px, ${b[1]}px) scale(.92)`, offset: 0.8 }, { transform: `translate(${b[0]}px, ${b[1] + 20}px)` }], { duration: 1500, easing: "ease-in-out" }).onfinish = () => (n.style.opacity = 0);
  }
  function down(e) {
    if (now.phase === "alive") return again();
    if (carried && e.isPrimary) { yard.held = null; yard.home(carried.k); carried = null; } // Its end was never heard.
    if (acts() && !carried && e.currentTarget.id === "scene") {
      let best = 0.85;
      for (const k in yard.at) { const p = seen(yard.at[k].x, 0.5, yard.at[k].z), d = Math.hypot(e.clientX - p.x, e.clientY - p.y) / Math.max(each, 70); if (d < best && (!yard.only || yard.only[0] === k)) { best = d; carried = { k, id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 }; } }
      if (carried) return tok();
    }
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    under(e.clientX, e.clientY, true);
  }
  function move(e) {
    if (e.pointerId === carried?.id) return carry(e);
    const f = fingers.get(e.pointerId);
    if (!f) return;
    const { x, y } = f;
    Object.assign(f, { x: e.clientX, y: e.clientY });
    if (Math.hypot(e.clientX - x, e.clientY - y) > 2) idle = 0; // A thumb that only rests does not count.
    for (let k = 1; k <= 8; k++) under(x + ((e.clientX - x) * k) / 8, y + ((e.clientY - y) * k) / 8); // A quick finger must not jump over a small word.
  }
  const spot = new T.Vector3(), ray = new T.Raycaster(), front = new T.Plane(new T.Vector3(0, 0, 1), -1.3), hit = new T.Vector3();
  const seen = (x, y, z) => { spot.set(x, y + 0.07, z).project(camera); return { x: (spot.x * 0.5 + 0.5) * W, y: (0.5 - spot.y * 0.5) * H }; };
  function carry(e) {
    carried.far = Math.max(carried.far, Math.hypot(e.clientX - carried.x, e.clientY - carried.y));
    if (carried.far < 8) return; // A tap is no way to carry.
    idle = 0;
    away();
    ray.setFromCamera({ x: (e.clientX / W) * 2 - 1, y: 1 - (e.clientY / H) * 2 }, camera);
    if (ray.ray.intersectPlane(front, hit)) yard.carry(carried.k, Math.max(-2.2, Math.min(2.2, hit.x)), Math.min(2.6, hit.y));
  }
  const up = (e) => {
    fingers.delete(e.pointerId);
    if (e.pointerId !== carried?.id) return;
    const { k, far } = carried;
    carried = null;
    yard.held = null;
    if (!acts() || e.type !== "pointerup" || far < 0.35 * Math.max(each, 60)) return yard.home(k);
    // Over or near a place: that is where he puts it. Anywhere else it walks back, and nothing is wrong.
    const near = yard.slots.filter((w) => !yard.only || yard.only[1] === w).map((w) => { const p = seen(yard.spot(w).x, 0.55, yard.spot(w).z); return [Math.hypot((e.clientX - p.x) / 1.1, e.clientY - p.y) / Math.max(each, 60), w]; }).sort((a, b) => a[0] - b[0])[0];
    near[0] < 1.05 ? put(k, near[1]) : yard.home(k);
  };
  for (const id of ["scene", "page", "line"]) $(id).addEventListener("pointerdown", down);
  // A finger set down on a button would be its own: the line follows it over all words.
  $("line").addEventListener("pointerdown", (e) => e.target.hasPointerCapture?.(e.pointerId) && e.target.releasePointerCapture(e.pointerId));
  addEventListener("pointermove", move);
  for (const n of ["pointerup", "pointercancel"]) addEventListener(n, up);
  $("hear").onclick = () => {
    idle = 0;
    if (now.phase === "try" || (now.phase === "ask" && !now.slips)) return help();
    if (now.phase === "help") return hand();
    if (now.phase === "ask" && (DO || !$("cards").hidden) && !busy) { busy = true; let s = 0.05; now.words.forEach((_, i) => (s = sounds(i, s, 0.26) + 0.2)); after(s * 1000, () => (busy = false)); } // Its sounds once more, never the line itself.
  };
  $("next").onclick = next;
  $("cover").onclick = () => {
    if (now.phase !== "cover") return;
    now.phase = "opening";
    tok();
    if (DO) { story.group.visible = false; yard.group.visible = true; }
    $("page").classList.add("turned");
    pages = Words.pages(store.lines, Math.random, LINES);
    marks();
    after(calm ? 200 : 1050, next);
  };

  // ---------- every frame ----------
  let before = performance.now(), slow = 0, frames = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (t - before) / 1000), real = Math.min(100, t - before);
    before = t;
    if (document.hidden || studio.lost) return;
    if (++frames > 60) { slow = slow * 0.95 + real * 0.05; if (slow > 26 && ratio > 1) { ratio = Math.max(1, ratio * 0.75); frames = slow = 0; fit(); } }
    if (open() && !busy) {
      idle += dt;
      if (now.phase === "try") {
        if (idle > (at ? 5 : 1) && !now.showed) { now.showed = true; hand(); Path.tell?.(["follow", "me"]); }
        if (idle > 16) help();
      } else if (idle > 6) { idle = 0; hand(); }
    } else if (now.phase === "ask" && (DO || !$("cards").hidden) && !busy && (idle += dt) > 14) {
      idle = 0;
      if (DO && yard.only) hand();
      else now.slips || now.helped ? now.words.forEach((b, i) => setTimeout(() => hop(b), i * 120)) : help();
    }
    // Behind the page nothing has to be drawn.
    const live = now.phase === "alive" || now.phase === "end" || now.phase === "opening" || now.phase === "print" || DO;
    if (!live && frames > 3) return;
    (DO && yard.group.visible ? yard : story).step(dt, calm);
    behind.step(dt, now.phase === "alive" && (DO || story.t > 0.5));
    renderer.render(scene, camera);
    document.documentElement.dataset.ready ||= "book"; // The first picture stands.
  }
  const thud = (where) => (knock(where === "tap" ? 120 : 190, 0.16, 0.4), !["tap", "mat", "pit"].includes(where) && knock(760, 0.35, 0.1, 0.02));
  story.onland = () => thud(story.where);
  if (DO) { yard.onland = thud; yard.set([]); for (let i = 0; i < 60; i++) yard.step(1 / 60, true); } // Everyone in his place, and no place there yet.
  Path.invite?.(() => now.phase === "cover", () => [$("cover")], () => Path.tell?.(["open", "the", "book"]), 1200);
  photograph();
  const face = new Image();
  face.alt = "";
  face.src = photos.cover;
  $("cover").append(face);
  story.set("", "");
  fit();
  addEventListener("resize", () => { fingers.clear(); if (carried) { yard.home(carried.k); carried = null; } frames = 0; fit(); });
  $("scene").addEventListener("webglcontextrestored", () => (frames = 0)); // Drawn once more, also behind the page.
  window.book = { get state() { return { phase: now.phase, line: now.line, n: now.n, helped: now.helped, slips: now.slips, at, where: DO ? yard.inside : story.where, who: story.who, busy }; }, feet: () => seen(0, -0.1, yard.at.ant.z + 0.35).y, at: (k) => { const a = yard.at[k] || { ...yard.spot(k) }; return seen(a.x, 0.5, a.z); }, renderer };
  requestAnimationFrame(frame);
})();
