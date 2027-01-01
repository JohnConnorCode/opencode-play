/* The page of the races (run.html): the start line, the map, the questions by voice, the windows over the walls, points and levels, and what comes next.
   What is asked: learn-run.js. The road and the boards: run-world.js. The drive and the camera: run-drive.js. The toys: toy-*.js.
   It opens at the start line of the race that is next for him (learn-run.js: follows): a robot stands there, the hand taps him, one touch, he folds into the truck and drives.
   A wrong wall is never a loss: the toy bounces off, that wall goes, the board shows him how, and he tries again. */
(function () {
  "use strict";
  const { $, el, get, put, say, sfx, hush, award, grade, preload, praise } = window.Learn, R = window.LearnRun, Know = window.LearnKnow, Path = window.LearnPath, S = window.LessonScene, Hand = window.Hand, { T, mix, clamp, soft } = S;
  const noise = (name, vol, rate) => window.Noise?.play(name, vol, rate), cheer = (much) => track?.cheer?.(much);
  const asked = new URLSearchParams(location.search), ALL = asked.has("all"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, GAME = { numbers: "racen", words: "racer", spell: "races" };
  const flow = Object.values(GAME).includes(asked.get("flow")) ? asked.get("flow") : "", rest = (ms) => new Promise((done) => setTimeout(done, ms));
  const stage = window.BigStage($("scene"), step);
  if (!stage) return void ($("sorry").hidden = false);
  const { camera } = stage;
  // One drag steers the truck (next/engine/pull.js), from wherever his finger lies. A tap still means what it touches.
  const pull = window.Pull.on($("scene"), { off: () => (mode !== "run" && mode !== "ready") || !!document.querySelector("dialog"),
    tap: (e) => { if (Hand.lay > Hand.RESTS) return; if (mode === "ready") start(run.road, run.i); else tap(e); },
    start: () => { if (mode === "ready") start(run.road, run.i); Hand.off(); clearTimeout(idle); }, stop: () => ride && asking(ride.i) && wait(ride.i, 0) });
  const per = () => clamp(Math.min(innerWidth, innerHeight) / 9, 36, 70); // So many points of finger are one unit of road.
  const point = (where, drag = false) => (document.body.classList.toggle("drag", drag), Hand.on(where));
  let store = R.along(R.clean(get("learn-run", {}))); // His place on each road goes along with the scale that all games share.
  const lessons = () => ({ ...get("learn-path", {}), today: today() }), can = (l) => window.OwnSounds.names().includes(l), today = () => window.LearnLogic.today();
  const onward = (road) => R.onward(road, store, lessons(), can), Worlds = window.LearnWorlds, Facts = window.LearnFacts, worldOf = (key) => Worlds.find((w) => w.key === key), PLACE = (road, i) => worldOf(i)?.place || S.road.NAMES[(Math.floor(i / 2) + { numbers: 0, words: 1, spell: 2, mix: today() }[road]) % S.road.NAMES.length];
  // Today's race ("mix"): what he missed and what is due comes back, from all three roads. Nothing while too little waits.
  // Sums far below his place do not come back.
  const waiting = () => { const from = R.place("numbers", store) - 12, all = Object.entries(Know.get()).filter(([id]) => id[0] !== "n" || R.ROADS.numbers.findIndex(([k]) => k === id.slice(2)) >= from); return R.today(Object.fromEntries(all), lessons(), can, today()); };
  // What he drives next: the roads in turn, or the one he picked on the map. What has waited long enough comes in between, never as the first of a day.
  let picked = "";
  const next = () => ((store = R.along(store)), Object.values(store.runs).some((v) => v[2] === today()) && waiting() ? ["mix", 0] : picked ? [picked, onward(picked) ?? 0] : R.follows(store, lessons(), can));

  // ---------- pictures on walls and boards ----------
  const loader = new T.TextureLoader(), shots = new Map();
  function pic(name) {
    const g = new T.Group();
    if (R.THINGS.includes(name)) { const t = S.thing(name); t.scale.setScalar(0.62); t.position.z = 0.25; g.add(t); return g; }
    if (!shots.has(name)) { const t = loader.load(`learn-art/${name}.webp`); t.encoding = T.sRGBEncoding; t.anisotropy = 4; shots.set(name, t); }
    const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: shots.get(name), transparent: true, toneMapped: false }));
    g.add(m);
    return g;
  }

  // ---------- the voice: whoever speaks last is heard ----------
  const OWN = ["pin", "tin", "mat", "mop", "pot"]; // The storyteller has not said these; they are among the words of the lessons.
  let turn = 0;
  async function one(p) {
    if (p[0] === "!") return say(p, { file: `audio/learn/fx/${p.slice(1)}.mp3` }); // A real sound: who is that?
    if (p[0] !== "@") return say(p, OWN.includes(p) ? { file: `audio/path/${p}.mp3` } : {});
    const end = await say(p.slice(1), { letter: p.slice(1) });
    if (end !== "failed") return end;
    sfx("note", 2); // Nobody has recorded it yet: one note, the same for every letter, and never its name. The grown-ups' page says so.
    await rest(420);
    return end;
  }
  // parts: words, "@" and a letter for its sound. True when it was said to the end.
  async function tell(parts) {
    const mine = ++turn;
    for (const p of parts) { const end = await one(p); if (mine !== turn || end === "canceled") return false; }
    return mine === turn;
  }
  const quiet = () => (turn++, hush());

  // ---------- small movements on the boards ----------
  let moves = [];
  const move = (node, kind, wait = 0) => moves.push({ node, kind, t: -wait, y: node.position.y, x: node.position.x, k: node.scale.x });
  function animate(dt) {
    moves = moves.filter((m) => {
      m.t += dt / { hop: 0.42, leave: 0.9, wave: 0.5 }[m.kind];
      const f = clamp(m.t, 0, 1), up = Math.sin(Math.PI * f);
      if (m.kind === "leave") { m.node.position.set(m.x + f * f * 3, m.y + f * f * 2.2, m.node.position.z); m.node.scale.setScalar(m.k * Math.max(0.001, 1 - f)); m.node.visible = f < 1; }
      else { m.node.position.y = m.y + (m.kind === "hop" ? up * 0.22 : 0); m.node.scale.setScalar(m.k * (1 + up * (m.kind === "hop" ? 0.3 : 0.14))); }
      return m.t < 1;
    });
  }
  const hop = (nodes) => nodes.forEach((n) => moves.some((m) => m.node === n) || move(n, "hop"));

  // ---------- a run ----------
  const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500l2.900 6.200 6.800.8-5 4.700 1.300 6.700-6-3.300-6 3.300 1.300-6.700-5-4.700 6.800-.8z"/></svg>';
  let run = null, toy = null, track = null, ride = null, mode = "map";
  const toyName = () => (R.toys(R.level(store.points)).includes(store.toy) && S.toys[store.toy] ? store.toy : "max");
  function build(road, i, shape = 0) {
    const qs = road === "mix" ? waiting() : road === "world" ? R.world(worldOf(i), Know.get(), lessons(), can, today()) : R.make(road, i, { store: lessons(), can }), counted = (q) => ((q.road || road) === "numbers" && q.n <= 10 && !q.board.blocks ? q.n : 0);
    if (track) stage.free(track.group);
    S.road.forget(); // The signs were thrown away with the old road.
    moves = [];
    const boards = qs.map((q) => S.road.board(q.board, { pic, name: R.name, sounds: Path.sounds })), place = PLACE(road, i);
    track = S.road.track(qs.map((q, n) => ({ faces: q.faces.map((f) => S.road.faceOf({ ...f, parts: f.text && Path.sounds(f.text) }, pic)), board: boards[n].group, last: q.last, cars: counted(q) || 3 })), place);
    toy = S.toys[toyName()](store.paint[toyName()]);
    toy.onclick = (at) => noise("clunk", 0.2, 0.9 + at * 0.5);
    toy.onland = (m) => m && sfx(toy.proud === "roar" ? "roar" : "land");
    run = { road, i, qs, boards, good: 0, earned: 0, first: true, saw: {} };
    run.asks = qs.map((q) => ({ right: q.right, cars: counted(q), stays: loads(q) }));
    if (shape) toy.snap(1);
    ride = S.drive(track, toy, run.asks, { ask, near, stood: choose, right, wrong, again, jump, count, land, end, leap, smash, fold, bolt, salvo, skid });
    stage.show(track.group, track.place);
    ride.cut();
  }
  const flags = () => {
    const list = run.qs.map((q, i) => ({ i, q })).filter(({ q }) => q.last !== false); // One for a whole word.
    $("flags").replaceChildren(...list.map(({ i, q }) => el("i", { class: ride.i > i ? (q.first === false ? "done" : "alone") : i === list.find((x) => x.i >= ride.i)?.i ? "now" : "" })));
    $("flags").setAttribute("aria-label", `${list.filter(({ i }) => ride.i > i).length} of ${list.length}`);
  };
  const clear = () => { quiet(); Hand.off(); clearTimeout(idle); for (const id of ["map", "done", "begin", "more", "walls", "hear", "load"]) $(id).hidden = true; };
  async function start(road, i) {
    if (mode === "busy") return;
    mode = "busy";
    clear();
    way();
    if (run?.road !== road || run.i !== i || !run.first) { $("veil").classList.remove("off"); await rest(calm ? 0 : 340); build(road, i, 1); }
    run.first = false;
    ride.lift = 0;
    mode = "run";
    $("veil").classList.add("off");
    flags();
    for (const q of run.qs.slice(0, 2)) preload(voices(q));
    const mine = ride, here = () => ride === mine && mode === "run";
    if (toy.change(0)) { sfx("robot"); await rest(calm ? 400 : 2000); } // The robot folds into the truck.
    if (!here()) return;
    sfx(toy.go);
    noise("power", 0.5);
    await tell(["ready", "go"]);
    if (here()) ride.go();
  }

  // ---------- the start line ----------
  // A robot stands there. The voice says what to do, the hand shows it, and both do it again while he waits.
  function ready([road, i]) {
    clear();
    way();
    build(road, i, 1);
    ride.lift = 0;
    bank(store.points);
    flags();
    mode = "ready";
    $("begin").hidden = $("more").hidden = false;
    $("veil").classList.add("off");
    call();
  }
  const WHO = { Fizz: "dragon", Chomp: "dinosaur" }, eye = new T.Vector3(), seen = (x, y, z) => { eye.set(x, y, z).project(camera); return [((eye.x + 1) / 2) * innerWidth, ((1 - eye.y) / 2) * innerHeight]; };
  const him = () => { const p = ride.sit.position; return seen(p.x, p.y + 1.5, p.z); };
  async function call() {
    const mine = ride, here = () => ride === mine && mode === "ready";
    await rest(700);
    while (here()) { point(him); await tell(["tap", "the", WHO[toy.name] || "robot"]); await rest(6500); }
  }
  $("begin").onclick = () => mode === "ready" && start(run.road, run.i);
  $("more").onclick = () => map();

  // ---------- a number that he builds: he loads pieces on the board, and drives when he thinks it is so many ----------
  const loads = (q) => q.board.show === "load", sum = (q) => (q.load || []).reduce((a, b) => a + b, 0);
  // So much lies on the board now. Returns the pieces.
  function lie(i, n) {
    const u = run.boards[i].group.userData;
    if (u.pile) stage.free(u.pile);
    moves = [];
    return (u.pile = u.load(n))?.userData.items || [];
  }
  // One piece more, or the last one off again. How much it is now is said aloud, as when he counts; when it is enough he has to know.
  function add(worth) {
    const i = ride.i, q = run.qs[i], had = sum(q);
    if (mode !== "run" || ride.phase !== "ask" || (worth ? had + worth > Math.max(20, 10 * q.board.worths.at(-1) - 1) : !had)) return void sfx("tap");
    q.load = worth ? [...(q.load || []), worth] : q.load.slice(0, -1);
    const n = sum(q), items = lie(i, n), last = items.filter((o) => (o.userData.worth || 1) === worth).at(-1) || items.at(-1);
    if (worth && last) { hop([last]); last.userData.worth > worth ? sfx("magic") : sfx("note", items.length); } else sfx("whoosh"); // Ten of them have become one bigger piece.
    Hand.off();
    if (n) tell(R.name(n)); else quiet();
    wait(i, 0);
    $("load").querySelector(".go").classList.toggle("off", !n);
  }
  function loading(q) {
    const go = el("button", { class: `go${sum(q) ? "" : " off"}`, type: "button", "aria-label": "Drive", onclick: () => choose(0) }), undo = el("button", { class: "undo", type: "button", "aria-label": "Take the last one back", onclick: () => add(0) });
    go.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z" /></svg>';
    undo.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7L4 12l5 5M4 12h10a6 6 0 0 1 6 6" /></svg>';
    $("load").replaceChildren(undo, ...[...q.board.worths].reverse().map((w) => { const b = el("button", { class: `piece w${w} ${q.board.worths.length < 2 ? q.board.kind : ""}`, type: "button", "aria-label": `Add ${w}`, onclick: () => add(w) }, el("i"), el("b", {}, w.toLocaleString("en-US"))); b.worth = w; return b; }), go);
  }
  // The windows over the walls, in the order they stand.
  let idle = 0, touched = -1e9;
  const QUIET = 7000, LIT = 850; // So long he does nothing before the hand shows the way; so long each wall is lit.
  const voices = (q) => [...q.say, ...(q.then || []), ...q.yes, ...(loads(q) ? q.board.worths.flatMap((w) => [1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap((n) => R.name(n * w))) : [])].filter((p) => !"@!".includes(p[0]));
  function windows() {
    const q = run.qs[ride.i], dead = ride.dead[ride.i], left = q.faces.map((_, k) => k).filter((k) => !dead.has(k)), what = (f) => f.text || f.picture || f.thing || f.pair?.join(" on ") || `${f.group} things`;
    $("walls").replaceChildren(...left.map((k) => el("button", { type: "button", "aria-label": what(q.faces[k]), class: left.length === 1 && !loads(q) ? "only" : "", onclick: () => choose(k) })));
    [...$("walls").children].forEach((b, n) => (b.wall = left[n]));
    $("walls").hidden = $("hear").hidden = false;
    if (!($("load").hidden = !loads(q))) loading(q);
    fit();
  }
  function fit() { for (const b of $("walls").children) { const [x, y, w, h] = ride.button(b.wall, camera); Object.assign(b.style, { left: `${x * innerWidth}px`, top: `${y * innerHeight}px`, width: `${w * innerWidth}px`, height: `${h * innerHeight}px` }); } }
  function ask(i) {
    windows();
    question(i);
    for (const q of run.qs.slice(i + 1, i + 2)) preload(voices(q));
  }
  // again: how often he was asked this without touching anything.
  async function question(i, again = 0) {
    const q = run.qs[i], g = run.boards[i].group.userData, first = !ride.shown && !Object.keys(store.runs).length;
    clearTimeout(idle);
    (g.waves || []).forEach((w, n) => move(w, "wave", n * 0.25));
    if (g.leave && !g.left) { g.left = true; setTimeout(() => run?.boards[i]?.group.userData === g && (sfx("whoosh"), g.leave.forEach((n, k) => move(n, "leave", k * 0.16))), 1300); }
    const said = [...q.say, ...(q.then || [])];
    if (said.length) await tell(said); else await rest(300);
    if (!asking(i)) return;
    // Let him choose before modelling a move. A demonstrated answer is practice.
    if (first && !again && !pull.held && !ride.went) {
      await rest(2200);
      if (!asking(i)) return;
    }
    if (first && !again && (pull.held || ride.went)) ride.shown = true;
    else if (first && !again) {
      const moves = !loads(q) && !there(i);
      show(i);
      ride.shown = true;
      if (moves) await tell(["move", "the", toy.wheels ? "truck" : WHO[toy.name] || "robot"]);
      if (!asking(i)) return;
    }
    wait(i, again);
  }
  const asking = (i) => mode === "run" && ride.phase === "ask" && ride.i === i;
  // Where to touch: a wall that still stands, or the piece he needs next.
  const wall = (k) => { const [x, y, w, h] = ride.button(k, camera); return [(x + w / 2) * innerWidth, (y + h * 0.6) * innerHeight]; };
  function spot(i) {
    const q = run.qs[i], left = q.n - sum(q), b = loads(q) && (left > 0 ? [...$("load").children].filter((x) => x.worth && x.worth <= left).sort((a, c) => c.worth - a.worth)[0] : $("load").querySelector(left ? ".undo" : ".go"));
    if (!b) return wall(q.right);
    const r = b.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  }
  // The hand shows the very pull that puts the truck in front of the right wall, again and again, below the truck so that it covers nothing: who does just that is right. Where the truck stands there already, and where numbers are built, it taps what is right.
  const there = (i) => !loads(run.qs[i]) && Math.abs(ride.far(run.qs[i].right)) < 1;
  function show(i) {
    run.qs[i].shown = true;
    if (loads(run.qs[i]) || there(i)) return point(() => spot(i));
    const from = performance.now();
    point(() => {
      const [x, y] = him(), way = ride.far(run.qs[i].right) * per(), start = clamp(x, 24 + Math.max(0, -way), innerWidth - 24 - Math.max(0, way)), t = ((performance.now() - from) / 2600) % 1;
      return [start + way * soft(0.2, 0.65, t), Math.min(innerHeight - 90, y + 70)];
    }, true);
  }
  // He waits. It takes seven quiet seconds, as wherever he has to choose (next/engine/guide.js): he may think first. A ring goes over the walls, one of these, and then it is said again and the hand shows the right one; such a wall is not one he did by himself.
  // The hand only ever stands on what is right to touch: he follows it. After a wrong wall the ring comes at once, and then the hand.
  let round = 0;
  function wait(i, again) {
    clearTimeout(idle);
    const mine = ++round, q = run.qs[i], stand = q.faces.map((_, k) => k).filter((k) => !ride.dead[i].has(k)), wrong = ride.dead[i].size;
    const lit = wrong || again || stand.length < 2 ? 0 : stand.length * LIT, due = wrong ? 1500 : QUIET - lit;
    const go = (ms) => (idle = setTimeout(async () => {
      if (mine !== round || !asking(i)) return;
      const left = wrong ? 0 : touched + due - performance.now(); // Quiet counts from his last touch.
      if (document.hidden || pull.held || left > 0) return go(left > 0 ? left : due);
      if (wrong && !again && stand.length > 1) ring(i);
      else {
        const before = touched;
        if (lit) await ring(i);
        if (mine !== round || !asking(i)) return;
        if (pull.held || touched !== before) return go(due);
        show(i);
      }
      question(i, again + 1);
    }, ms));
    go(due);
  }
  // One wall after the other lights up.
  async function ring(i) {
    for (const b of [...$("walls").children]) { if (!asking(i) || !b.isConnected) return; b.classList.add("look"); await rest(LIT); b.classList.remove("look"); }
  }
  function choose(k) {
    const q = run.qs[ride.i];
    if (loads(q)) {
      if (!sum(q)) return void question(ride.i); // Nothing is there yet.
      run.asks[ride.i].right = sum(q) === q.n ? 0 : -1;
    }
    if (!ride.pick(k)) return;
    clearTimeout(idle);
    Hand.off();
    quiet();
    $("walls").hidden = $("hear").hidden = $("load").hidden = true;
    sfx(toy.wheels ? toy.go : toy.noise);
    noise("truck", 0.6, 1.15);
  }
  // His truck stands before a wall: it lights up, and what is on it is said. Never what he is to read or to find by hearing it: there it only lights up.
  function said(q, k) {
    const f = q.faces[k];
    if (["word", "print", "line"].includes(q.board.show) || q.say.some((s) => s[0] === "!" || s.length > 24)) return [];
    const n = /^[\d,]+$/.test(f.text || "") ? R.name(Number(f.text.replace(/,/g, ""))) : null;
    if (n) return n.every((p) => q.say.includes(p)) ? [] : n;
    const word = f.picture || f.thing;
    return word && window.LearnVoice?.clips[word.toLowerCase()] ? [word] : [];
  }
  function near(i, k) {
    sfx("note", k * 2 + 1);
    const words = said(run.qs[i], k);
    if (words.length) tell(words);
  }
  function right(i, k) {
    const q = run.qs[i], misses = loads(q) ? q.tries || 0 : ride.dead[i].size, first = !misses && !q.shown, points = R.prize(first);
    q.first = first;
    run.good += first ? 1 : 0;
    run.earned += points;
    grade(GAME[q.road || run.road], first, 1, misses > 1);
    for (const id of q.know || []) { const s = (run.saw[id] ||= [0, 0, run.road === "mix" ? "" : R.key(run.road, run.i)]); s[0] += +first; s[1]++; }
    sfx("boom");
    setTimeout(() => sfx(first ? "magic" : "win"), 160);
    plus(points);
    if (first) ride.bolts(); // Only a show: the points and stars are as they are.
    cheer(0.6);
    const on = track;
    setTimeout(() => track === on && mode === "run" && cheer(0.15), 2600);
    flags();
    tell(q.yes);
  }
  // The points jump out of the wall and into his bank.
  function plus(n) {
    const p = el("div", { class: "plus", "aria-hidden": "true" }, `+${n}`), b = $("bank").getBoundingClientRect(), x = innerWidth / 2, y = innerHeight * 0.52;
    document.body.append(p);
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    const go = p.animate([{ transform: "scale(.2)", opacity: 0 }, { transform: "scale(1.25)", opacity: 1, offset: 0.25 }, { transform: "scale(1)", offset: 0.5 }, { transform: `translate(${b.left + b.width / 2 - x}px, ${b.top + b.height / 2 - y}px) scale(.5)`, opacity: 0.9 }], { duration: calm ? 1 : 1100, easing: "ease-in-out" });
    go.onfinish = () => { p.remove(); bank(store.points + run.earned); $("bank").classList.remove("up"); void $("bank").offsetWidth; $("bank").classList.add("up"); };
  }
  function bank(points) {
    $("level").textContent = R.level(points);
    $("points").textContent = points.toLocaleString("en-US");
    $("bar").firstChild.style.transform = `scaleX(${R.part(points)})`;
    $("bank").setAttribute("aria-label", `Level ${R.level(points)}, ${points} points`);
  }
  function wrong(i) { sfx("boing"); run.qs[i].tries = (run.qs[i].tries || 0) + 1; }
  // That wall is gone. The board shows him how it goes; he may choose again at any time.
  async function again(i) {
    const q = run.qs[i], b = run.boards[i], here = () => ride.phase === "ask" && ride.i === i, row = track.rows[i];
    windows();
    const mine = () => here() && turn === held;
    let held = 0;
    const speak = async (parts, nodes) => { hop(nodes || []); const p = tell(parts); held = turn; await Promise.all([p, rest(parts.length ? 430 : 500)]); return mine(); };
    if (q.help === "load") {
      // So much lies there. The second time he sees for a moment how much it should be, place by place; then his own is back.
      if (!(await speak(R.name(sum(q)), lie(i, sum(q))))) return;
      if (q.tries % 2 === 0) {
        const all = lie(i, q.n);
        for (const w of new Set(all.map((o) => o.userData.worth || 0))) { const l = all.filter((o) => (o.userData.worth || 0) === w); if (!(await speak(R.name(w ? w * l.length : q.n), l))) return; }
        await rest(700);
        if (!mine()) return;
        lie(i, sum(q));
      }
      if (!(await speak(q.say))) return;
    } else if (q.help === "groups") {
      for (const [k, w] of row.walls.entries()) { if (w.fold) continue; const items = w.sign.children[0]?.userData.items || []; for (const [n, o] of items.entries()) if (!(await speak(R.name(n + 1), [o]))) return; await rest(350); if (!here()) return; void k; }
      if (q.board.show === "target") await speak(q.say);
    } else if (q.help === "sounds" && q.board.show !== "word") {
      if (!(await speak([q.key], b.steps[0]?.nodes))) return;
      for (const l of Path.sounds(q.key)) if (!(await speak(["@" + l]))) return;
    } else if (q.help === "sound") {
      if (!(await speak([q.board.word]))) return;
      if (!(await speak([q.yes[0]]))) return;
    } else if (q.help === "listen") {
      if (!(await speak([q.board.word], b.steps[0].nodes))) return;
      for (const [k, w] of row.walls.entries()) if (!w.fold && !(await speak([q.faces[k].picture], [w.sign]))) return;
    } else if (q.help === "again") { if (!(await speak([...q.say, ...(q.then || [])]))) return; }
    else {
      const u = b.group.userData;
      if (u.show) { u.icon.forEach((n) => (n.visible = false)); u.show.visible = true; }
      for (const s of R.counted(q, b.steps)) if (!(await speak(s.say, s.nodes))) return;
    }
    if (here()) wait(i, 0);
  }
  // ---------- the noise of the show ----------
  function leap(way) { if (way === "dive") return noise("jet", 0.7, 1.2); noise(way === "ram" ? "truck" : "servo", 0.7, way === "ram" ? 1.3 : 1.5); noise("whoosh", 0.6); }
  function smash(way) { noise("boom", 0.45); noise("crumble", 0.7); noise("shatter", 0.35); if (way === "butt") noise("roar", 0.6); else if (way === "ram") noise("thud", 0.8); }
  function fold() { noise("servo", 0.55, 1.25); setTimeout(() => noise("stomp", 0.6), 420); }
  function bolt(n) { noise("clink", 0.55, 2 ** (n / 12)); }
  function salvo(n) { noise("boom", 0.25, 1.6 + n * 0.15); noise("ting", 0.4, 1 + n * 0.2); }
  function skid() { noise("skid", 0.7); }
  function jump(n) { sfx("whoosh"); if (n) quiet(); }
  function count(n) { tell(R.name(n)); sfx("note", n); }
  function land() { sfx("land"); }
  async function end() {
    const { road, i, qs, good, earned, saw } = run, mix = road === "mix", had = Know.get(), has = Know.saw(saw), found = (worldOf(i)?.words || []).filter((w) => !R.found(had, w) && R.found(has, w));
    const was = store.points, out = R.finish(store, R.key(road, i), Math.floor((R.STOPS * good) / qs.length), earned, today(), mix || found.length > 0, lessons(), can), trip = flow && (mix || flow === GAME[road]) ? window.LearnFlow.finish(flow, qs.length, good) : null;
    store = out.store;
    put("learn-run", store);
    // New letters that went well are his from now on, in the lessons too.
    const fresh = [...new Set(qs.map((q) => q.meets).filter(Boolean))];
    if (fresh.length && out.stars > 1) { const l = get("learn-path", {}); put("learn-path", { ...l, met: R.learned(l, fresh), metDay: today() }); }
    R.tell(road, i, Math.floor((R.STOPS * good) / qs.length), store); // Every other game hears how it went.
    award(out.stars, { runs: 1 });
    mode = "end";
    toy.change(1);
    noise("servo", 0.6);
    noise("tada", 0.55);
    cheer(1);
    ride.party();
    sfx("cheer");
    sfx("win");
    await rest(calm ? 100 : 1500);
    if (mode !== "end") return;
    const star = (on, n) => { const s = el("span"); s.innerHTML = STAR; s.firstChild.style.animationDelay = `${n * 0.28}s`; if (on) s.firstChild.classList.add("on"); return s.firstChild; };
    const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>', on = el("button", { class: "go", type: "button", "aria-label": trip && !trip.to ? "Home" : "Next", onclick: () => { if (trip) location.href = trip.href || "/"; else if (road === "world") album(worldOf(i), found); else start(...next()); } }), back = el("button", { class: "pill less", type: "button", "aria-label": "All races", onclick: () => map() });
    on.innerHTML = trip && !trip.to ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11l8-7 8 7M6.500 9.500V20h11V9.500" /></svg>' : arrow;
    back.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h6v6H4zM14 5h6v6h-6zM4 15h6v5H4zM14 15h6v5h-6z" /></svg>';
    const won = el("div", { class: "won" }, "+0");
    $("done").replaceChildren(el("div", { class: "stars", role: "img", "aria-label": `${out.stars} of 3 stars` }, ...Array.from({ length: out.stars }, (_, n) => star(true, n))), won, el("div", { class: "ways" }, back, on));
    $("done").hidden = false;
    on.focus({ preventScroll: true });
    [...Array(out.stars)].forEach((_, n) => setTimeout(() => { if (mode !== "end") return; sfx("note", n * 2 + 3); noise("ting", 0.4, 1 + n * 0.19); }, 250 + n * 280));
    // The points run up.
    const from = performance.now(), up = () => { const f = clamp((performance.now() - from) / 1100, 0, 1), n = Math.round(out.points * f); won.textContent = `+${n}`; bank(was + n); if (f < 1 && mode === "end") requestAnimationFrame(up); };
    up();
    await tell([praise()]);
    if (out.up && mode === "end") await gift(R.level(store.points));
    // Then the hand shows him the way on.
    for (await rest(2500); on.isConnected && mode === "end"; await rest(9000)) { point(on); await tell(["lets", "go"]); }
  }
  // A new level: what it brings comes to the finish line.
  async function gift(n) {
    const g = R.GIFTS.find((x) => x.level === n);
    sfx("magic");
    ride.party(90);
    const who = g?.toy && S.toys[g.toy] ? g.toy : toyName(), old = toy;
    if (who !== g?.toy && !g?.paint) return tell(["wow", "look at that"]);
    await rest(500);
    if (mode !== "end") return;
    store.toy = who;
    if (who !== g.toy) store.paint = { ...store.paint, [who]: g.paint[0] };
    put("learn-run", store);
    const fresh = S.toys[who](store.paint[who]);
    ride.swap(fresh);
    stage.free(old.group);
    toy = fresh;
    stage.shine(toy.group);
    toy.snap(1);
    toy.do(who === g.toy && toy.tricks.bot.includes("egg") ? "egg" : toy.tricks.bot[0]);
    ride.party(90);
    return tell(who === g.toy ? ["wow", "look at that", "a", "new", "friend"] : ["wow", "look at that"]);
  }

  // ---------- the map ----------
  const ART = { numbers: ["1", "2", "3"], words: "cat", spell: ["a", "b", "c"] }, NAME = { numbers: "Numbers", words: "Words", spell: "Spelling" };
  function map() {
    clear();
    way();
    picked = "";
    mode = "busy";
    store = R.along(R.clean(get("learn-run", store)));
    const best = Object.keys(R.ROADS).find((r) => run?.road === r) || "numbers";
    $("flags").replaceChildren();
    build(best, onward(best) ?? 0);
    ride.lift = high();
    ride.cut();
    const cards = Object.keys(R.ROADS).map((road) => {
      const l = R.map(road, store, lessons(), can).filter((m) => m.there), at = onward(road), now = Math.max(0, l.findIndex((m) => m.i === at)), near = l.slice(clamp(now - 2, 0, Math.max(0, l.length - 5)), clamp(now - 2, 0, Math.max(0, l.length - 5)) + 5);
      const art = el("span", { class: "art" }, ...(road === "words" ? [el("img", { src: "learn-art/cat.webp", alt: "" })] : ART[road].map((c) => el("span", {}, c))));
      return el("button", { class: "road", type: "button", "aria-label": `${NAME[road]}: race ${now + 1} of ${l.length}, ${l[now]?.title}`, onclick: () => ((picked = road), start(road, at)) }, art, el("span", { class: "trail" }, ...near.map((m) => el("i", { class: m.i === at ? "now" : R.done(store, m.key) ? "done" : "" }))));
    });
    const all = Know.get(), many = Worlds.flatMap((w) => w.words).filter((w) => R.found(all, w)).length;
    cards.push(el("button", { class: "road", type: "button", "aria-label": `Worlds: ${many} things found`, onclick: worlds }, el("span", { class: "art" }, art("earth")), el("span", { class: "trail" }, el("b", {}, many))));
    const level = R.level(store.points), mine = R.toys(level), toys = R.GIFTS.filter((g) => g.toy && S.toys[g.toy]).map((g) => {
      const has = mine.includes(g.toy), b = el("button", { class: `toy${has ? "" : " shut"}`, type: "button", "aria-label": has ? g.toy : `Comes at level ${g.level}`, "aria-pressed": String(toyName() === g.toy), disabled: !has, onclick: () => { store.toy = g.toy; put("learn-run", store); const t = S.toys[g.toy](store.paint[g.toy]); stage.free(toy.group); ride.swap(t); toy = t; toy.onclick = () => sfx("robot"); stage.shine(toy.group); ride.puff(24); toy.do(toy.tricks.car[0]); sfx("pop"); for (const x of $("toys").children) x.setAttribute("aria-pressed", String(x === b)); } }, el("img", { src: `models/previews/toy-${g.toy}.jpg`, alt: "" }));
      if (!has) b.append(el("b", {}, g.level));
      return b;
    });
    const list = el("button", { class: "pill", type: "button", "aria-label": "Every race", onclick: every });
    list.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" /></svg>';
    const play = el("a", { class: "pill", href: "garage.html", "aria-label": "Garage: play with the toys" });
    play.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20V9l9-5 9 5v11M7 20v-8h10v8M7 16h10" /></svg>';
    const star = el("button", { class: "pill star", type: "button", "aria-label": "Today's race: what comes back", onclick: () => start("mix", 0) });
    star.innerHTML = STAR;
    $("map").className = "";
    $("map").replaceChildren(el("div", { id: "roads" }, ...cards), el("div", { class: "side" }, el("div", { id: "toys", role: "group", "aria-label": "Who drives?" }, ...toys), waiting() && star, play, list));
    $("map").hidden = false;
    bank(store.points);
    mode = "map";
    $("veil").classList.add("off");
  }
  // ---------- the worlds: he picks one, finds its things, and has them in its album ----------
  const art = (w) => el("img", { src: `learn-art/${w}.webp`, alt: "" }), icon = (b, d) => ((b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" /></svg>`), b);
  // The arrow beside the house: from an album to the worlds, from there to the races. The house is always there, and always the same.
  function way(label = "Back", to = null) { $("back").hidden = !to; $("back").onclick = to; $("back").setAttribute("aria-label", label); }
  // The whole screen: pictures, as many in a row as make them largest, and the way on.
  function full(things, label, to, go) {
    way(label, to);
    $("map").className = "full";
    $("map").replaceChildren(el("div", { class: "grid" }, ...things), el("div", { class: "ways" }, go));
    lay();
  }
  function lay() {
    const box = $("map").querySelector(".grid");
    if (!box) return;
    const n = box.children.length, { width, height } = box.getBoundingClientRect(), size = (c) => Math.min(190, width / c, height / Math.ceil(n / c));
    let c = 1;
    for (let k = 2; k <= n; k++) if (size(k) > size(c)) c = k;
    Object.assign(box.style, { gridTemplateColumns: `repeat(${c}, ${size(c)}px)`, gridAutoRows: `${size(c)}px` });
  }
  function worlds() {
    quiet();
    const all = Know.get();
    full(Worlds.map((w) => {
      const n = w.words.filter((x) => R.found(all, x)).length, b = el("button", { class: `world${n === w.words.length ? " all" : ""}`, type: "button", "aria-label": `${w.title}: ${n} of ${w.words.length} found`, onclick: () => (sfx("pop"), album(w)) }, art(w.cover));
      b.style.setProperty("--part", `${(100 * n) / w.words.length}%`);
      return b;
    }), "All races", map);
  }
  // What he has not found yet stands there as a shadow. found: what the race has just brought, it comes to life now.
  function album(w, found = []) {
    if (mode !== "map") map();
    quiet();
    const all = Know.get(), go = icon(el("button", { class: "go", type: "button", "aria-label": `Race: ${w.title}`, onclick: () => start("world", w.key) }), "M8 5l11 7-11 7z");
    let last = "";
    const things = w.words.map((x) => {
      const shut = () => b.classList.contains("shut"), b = el("button", { class: `thing${!R.found(all, x) || found.includes(x) ? " shut" : ""}${all["r:" + x]?.[0] ? " read" : ""}${all["s:" + x]?.[0] ? " spelled" : ""}`, type: "button", "aria-label": R.found(all, x) ? x : "Not found yet", onclick: () => {
        b.animate((shut() ? [0, -5, 5, 0] : [0, 0]).map((r, i) => ({ transform: `rotate(${r}deg) scale(${i === 1 && !shut() ? 1.2 : 1})` })), 260);
        if (shut()) return sfx("tap"); // Its name comes in the race.
        tell([last === x && Facts[x] ? Facts[x] : x]); // Touched twice, it tells something about itself.
        last = last === x ? "" : x;
      } }, art(x));
      return b;
    });
    full(things, "All worlds", worlds, go);
    (async () => {
      await rest(450);
      for (const [n, x] of found.entries()) {
        const b = things[w.words.indexOf(x)];
        if (!b.isConnected || mode !== "map") return;
        b.classList.remove("shut");
        b.classList.add("new");
        sfx("note", n * 2);
        await Promise.all([tell([x]), rest(500)]);
      }
      if (found.length && go.isConnected && mode === "map" && w.words.every((x) => R.found(all, x))) { sfx("cheer"); ride.party(90); tell([praise()]); } // All of them.
    })();
  }
  // Every run by its name, for grown-ups. Held for a moment, one of them is his place from now on, and the road up to it is open. With ?all in the address all of them are open.
  function every() {
    let opened = false;
    const d = el("dialog", { "aria-label": "Every race" }), close = () => { d.close(); d.remove(); if (opened) map(); };
    const button = (road, m) => {
      const free = m.open || (ALL && m.there), shut = m.there && !free, b = el("button", { type: "button", class: `${shut ? "shut" : ""}${m.i === onward(road) ? " here" : ""}`, disabled: !m.there, "aria-disabled": String(!free), title: m.there ? "" : "Not yet: it needs letters he has not met, or new letters are done for today", onclick: () => { if (held) return void (held = false); if (!free) return; opened = false; close(); picked = road; start(road, m.i); } }, el("b", {}, m.i + 1), el("span", {}, m.title), el("em", { "aria-label": `${m.stars} stars` }, "★".repeat(m.stars)));
      let held = false, timer = 0;
      if (m.there) b.addEventListener("pointerdown", () => { b.classList.add("held"); timer = setTimeout(() => { held = opened = true; store = { ...store, ahead: { ...store.ahead, [road]: Math.max(m.i, store.ahead?.[road] ?? 0) }, at: { ...store.at, [road]: m.i }, leap: { ...store.leap, [road]: 1 } }; put("learn-run", store); const G = window.Grow, kind = G.kindOf("road:" + road); G.put(kind, R.stepAt(road, m.i), G.view().find((v) => v.kind === kind).stay); sfx("magic"); fill(); }, 1500); });
      for (const e of ["pointerup", "pointerleave", "pointercancel"]) b.addEventListener(e, () => { clearTimeout(timer); b.classList.remove("held"); });
      return b;
    };
    const fill = () => d.replaceChildren(el("button", { class: "round shutit", type: "button", "aria-label": "Close", onclick: close }, "✕"), el("p", {}, "For grown-ups. Each road goes on where he is good enough by itself: the race with the gold ring is next. Is it too easy or too hard? Hold another one for two seconds, and he goes on from there, in the other games too."), ...Object.keys(R.ROADS).flatMap((road) => [el("h2", {}, NAME[road]), el("div", { class: "runs" }, ...R.map(road, store, lessons(), can).map((m) => button(road, m)))]));
    fill();
    d.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
    document.body.append(d);
    d.showModal();
  }

  // ---------- touch ----------
  // In the middle of spelling a word nothing is asked again by itself, but the ear always says the word.
  $("hear").onclick = () => { if (mode !== "run" || ride.phase !== "ask") return; const q = run.qs[ride.i]; q.board.show === "slots" && !q.say.length ? tell([q.board.word]) : question(ride.i); };
  const ray = new T.Raycaster();
  // From the start line onward Pull waits for a tap or a real drag. A resting thumb never starts the race.
  $("scene").addEventListener("pointerdown", (e) => {
    if (!ride) return;
    if (mode === "map" || mode === "end") tap(e, true);
  });
  // At his touch the hand is gone.
  addEventListener("pointerdown", () => { if (mode !== "run") return; touched = performance.now(); Hand.off(); }, true);
  // e: where, { x, y } of a tap, or the touch itself.
  function tap(e, raw) {
    if (!ride) return;
    const x = raw ? e.clientX : e.x, y = raw ? e.clientY : e.y;
    ray.setFromCamera({ x: (x / innerWidth) * 2 - 1, y: 1 - (y / innerHeight) * 2 }, camera);
    // On the finish line and on the map a touch on him changes his shape; anywhere, while he drives, he does a trick.
    if (["map", "end"].includes(mode) && ray.ray.distanceSqToPoint(ride.sit.position.clone().setY(ride.sit.position.y + 1.2)) < 3.4 && !toy.trick && (toy.m === 0 || toy.m === 1) && Math.random() < 0.5) return void (toy.change(), sfx("robot"));
    // Before the walls the whole road in front of one belongs to it, up to the board; only on the truck itself it is a trick.
    if (mode === "run" && ride.phase === "ask" && !loads(run.qs[ride.i]) && !$("walls").hidden) {
      const near = [...$("walls").children].map((b) => { const [l, t, w] = ride.button(b.wall, camera); return { b, top: t * innerHeight, off: Math.abs((l + w / 2) * innerWidth - x) }; }), him = ray.ray.distanceSqToPoint(ride.sit.position.clone().setY(ride.sit.position.y + 1)) < 1.25;
      if (!him && y > Math.min(...near.map((n) => n.top)) - 20) return void near.sort((a, c) => a.off - c.off)[0]?.b.click();
    }
    const done = ride.trick();
    if (done === "honk") noise("horn", 0.7); else if (done) sfx(toy.wheels ? "boing" : "whoosh");
  }

  // ---------- each picture ----------
  let flag = "";
  function step(dt) {
    if (!ride) return;
    // Once the first picture is drawn and a touch would do something, the page says so.
    const now = mode === "ready" ? "race" : mode === "map" ? "map" : flag;
    if (now !== flag && stage.frames) document.documentElement.dataset.ready = flag = now;
    window.Noise?.engine(mode === "run" ? Math.abs(ride.v) : null);
    const f = pull.step(dt);
    ride.step(dt, calm, mode === "run" ? { dx: f.dx, held: f.held, per: per() } : null);
    animate(dt);
    ride.camera(camera, stage.shape, dt, calm);
    const p = ride.sit.position;
    stage.light(p.x, p.z - (ride.phase === "ask" ? 5 : 3));
    if (!$("walls").hidden) fit();
    for (const b of $("walls").children) b.classList.toggle("near", b.wall === ride.front); // The wall his truck stands before.
  }
  const high = () => (innerHeight > innerWidth ? 1.5 : 1.0); // On the map he stands above the cards.
  stage.onsize = () => { if (mode === "map" && ride) ride.lift = high(); lay(); };
  const first = flow && waiting() ? "mix" : flow ? Object.keys(GAME).find((r) => GAME[r] === flow) : asked.get("road") in R.ROADS ? asked.get("road") : "", wish = Number(asked.get("run")) - 1, at = first === "mix" ? 0 : first ? (R.ROADS[first][wish] && R.needs(first, wish, lessons(), can) && (ALL || R.map(first, store, lessons(), can)[wish].open) ? wish : onward(first)) : null;
  if (worldOf(asked.get("world"))) { map(); album(worldOf(asked.get("world"))); } else if (asked.has("map")) map(); else { if (first && at !== null) picked = flow || first === "mix" ? "" : first; ready(first && at !== null ? [first, at] : next()); }
  window.runPage = { map, him: () => him(), get ride() { return ride; }, get toy() { return toy; }, get run() { return run; }, get mode() { return mode; }, get store() { return store; }, soft };
})();
