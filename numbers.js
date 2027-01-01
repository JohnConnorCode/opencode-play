/* Math: the world answers, not a buzzer. A bridge fits or it does not, a frog lands where
   it lands, and nobody eats until the plates are fair. */
(function () {
  "use strict";
  const { $, el, get, put, picture, sfx, say, saySeq, hush, shout, shake } = window.Learn;
  const L = window.LearnLogic, Memory = window.NumberMemory, Lines = window.LearnLines, name = L.numberWord;
  const RODS = ["", "#f1dcae", "#ff5a3c", "#8fd14f", "#a56bff", "#ffc93c", "#1fa866", "#43566b", "#a6693c", "#3d8bfd", "#ff8a2b"];
  const rodColor = (n) => RODS[n > 10 ? 10 : n];
  const RIDES = ["truck", "dinosaur", "robot", "car", "rocket", "dragon"];
  const GUESTS = ["dinosaur", "dragon", "robot", "monkey", "panda", "tiger"];
  const FOOD = ["cookie", "donut", "strawberry", "apple", "cherry"];
  const MODES = {
    bridge: { title: "Bridges", art: "bridge", world: "canyon", levels: L.BRIDGE_LEVELS, note: "Fit the gap", c: "#ffc93c", d: "#cf9210", make: L.bridge },
    jump: { title: "Truck jumps", art: "truck", world: "jungle", levels: L.JUMP_LEVELS, note: "Where will it land?", c: "#7fdc8f", d: "#36974d", make: L.jump },
    share: { title: "Fair feast", art: "cookie", world: "feast", levels: L.SHARE_LEVELS, note: "Same for everyone", c: "#ff9db3", d: "#d65a78", make: L.share },
  };
  let mode = "menu", run = 0, set = null, q = null, words = [], quiet = 0, rounds = 0, hello = null, showing = null, lastPuzzle = "";
  // What a touched game is called, out of words that were recorded.
  const NAMES = { pop: ["balloon", "pop"], feed: ["feed", "the", "dragon"], ride: ["bus"], snow: ["snow", "ball"], same: ["same"], tower: ["tall", "tower"], bridge: ["bridges"], jump: ["truck", "jump"], share: ["cookie"] };

  const stage = window.LearnStage.create($("stage"), {
    world: "canyon", sound: sfx, onplace: window.Learn.ambience, drag: false, paint, paintOver, paint3, paintOver3,
    river: () => (q && mode === "jump" ? 1.05 : 0),
    ondown: (p, it) => touch({ ...p, it }),
    spots: () => reachable(),
    ontap: (it) => window.Learn.meet(it),
  });
  stage.quiet = true;
  // The four action games live in number-play.js. A voice that was cut off by leaving never goes on.
  const play = window.NumberPlay.games({
    fit: () => fit(), again: () => saySeq(words),
    stage, el, $, sfx, shake, name, speak, slip, stuck, teach, won, glide, wait: (ms) => wait(ms),
    say: (text) => {
      const id = run;
      return new Promise((done) => {
        const go = (end) => id === run && done(end);
        (typeof text === "number" ? tell(text) : say(text)).then(go);
        setTimeout(go, 6000, "failed"); // A download that hangs does not stop the game.
      });
    },
    sum: (...parts) => sum(...parts), cell: (...a) => cell(...a), prompt: (text) => prompt(text), star: (w) => star(w), label: (...a) => label(...a),
  });
  const GAMES = { ...play.all, ...MODES };
  const bar = window.Learn.shell({
    page: "numbers",
    skills: Object.entries(GAMES).map(([k, m]) => [k, m.title, m.levels]),
    back: () => (mode === "menu" ? false : (menu(), true)),
  });
  const fit = window.Learn.fit(stage, bar, [$("tray"), $("party")]);
  const wait = (ms) => new Promise((done) => {
    const id = run;
    setTimeout(() => id === run && done(), ms); // A left game never resumes.
  });
  // Move a value over time, drawn by the stage loop.
  const moves = new Set();
  function glide(object, key, to, ms, ease = (t) => t) {
    return new Promise((done) => moves.add({ object, key, from: object[key], to, ms, t: 0, ease, done, id: run }));
  }
  const easeOut = (t) => 1 - (1 - t) ** 3;
  function step(dt) {
    for (const m of moves) {
      if (m.id !== run) {
        moves.delete(m);
        continue;
      }
      m.t = Math.min(1, m.t + (dt * 1000) / m.ms);
      m.object[m.key] = m.from + (m.to - m.from) * m.ease(m.t);
      if (m.t === 1) {
        moves.delete(m);
        m.done();
      }
    }
  }
  function show(id, next) {
    run++;
    unhand();
    quiet = rounds = 0;
    window.Learn.unguide();
    moves.clear();
    hush();
    mode = next;
    stage.tour = id !== "tray";
    document.querySelector(".fact")?.remove();
    for (const k of ["menu", "tray", "party"]) $(k).hidden = k !== id;
    document.documentElement.dataset.ready = id === "menu" ? "menu" : "math";
    fit();
  }
  const tell = (n) => (n > 100 ? saySeq(L.said(n)) : say(name(n))); // Past a hundred it takes two or three recordings.
  function speak(...parts) {
    words = parts.flatMap((p) => (typeof p === "number" ? L.said(p) : p));
    const id = run, mine = q, turn = {}, all = hello ? [...hello, ...words] : words;
    hello = null;
    quiet = -12; // While he listens the waiting does not count.
    if (mine) Object.assign(mine, { voice: turn, hold: 12 }); // While he listens the waiting does not count.
    return saySeq(all).then((end) => {
      if (end !== "canceled") quiet = Math.max(quiet, 0); // Cut off by a new sentence: that one is still being heard.
      if (mine?.voice === turn) mine.hold = mine.idle = 0;
      unheard = id === run && end === "failed" && !touched;
      return end;
    });
  }
  // A page opened by a link stays silent until it is touched. That first touch only brings the words he missed.
  let unheard = false, touched = false;
  for (const e of ["pointerup", "keyup"]) addEventListener(e, () => {
    touched = true;
    if (unheard) speak(...words);
    unheard = false;
  });
  $("hear").onclick = () => saySeq(words);

  // ---------- a hand that never stands in his way: the first time it shows the way, after a quiet while it shows where to touch ----------
  const HAND = '<svg viewBox="0 0 60 84" width="60" height="84"><path d="M19 8a8 8 0 0 1 16 0v26l12 3c6 2 9 6 8 12l-3 18c-1 8-6 13-14 13H26c-6 0-10-3-13-8L4 55c-3-6 4-11 9-6l6 6z" fill="#fff" stroke="#17324d" stroke-width="5" stroke-linejoin="round"/></svg>';
  function unhand() {
    showing?.remove();
    showing = null;
  }
  // steps: [{ at: () => a node or { x, y }, say: [words], tap }]. Said only the first time. Any touch ends it: it is his.
  async function demo(steps, first) {
    unhand();
    const hand = el("i", {}), sheet = (showing = el("div", { class: "pointing", "aria-hidden": "true" }, hand)), mine = run;
    const live = () => showing === sheet && mine === run;
    const rest = (ms) => new Promise((done) => setTimeout(done, ms));
    const told = (list) => Promise.all([rest(600), Promise.race([saySeq(list), rest(4000)])]);
    hand.innerHTML = HAND;
    document.body.append(sheet);
    if (first) await told(["look"]);
    for (const { at, say: list, tap, look } of steps) {
      if (!live()) return;
      let p = at();
      if (look && p) { // Only named: a ring, and the hand stays out of it.
        hand.classList.remove("on");
        window.LearnPath?.ring?.(at, sheet);
        tap?.();
        await (first && list ? told(list) : rest(500));
        continue;
      }
      if (p?.getBoundingClientRect) {
        const r = p.getBoundingClientRect(), [a, b] = p.classList?.contains("hero") ? [0.82, 0.3] : [0.5, 0.5]; // On the big first card it stands beside the picture and the name.
        p = { x: r.left + r.width * a, y: r.top + r.height * b };
      }
      if (!p) continue;
      hand.style.translate = `${p.x}px ${p.y}px`;
      hand.classList.add("on");
      await rest(800);
      if (!live()) return;
      hand.firstChild.animate?.([{ transform: "none" }, { transform: "scale(.78)" }, { transform: "none" }], 380);
      tap?.();
      await (first && list ? told(list) : rest(500));
    }
    if (first && live()) await told(["your", "turn"]);
    if (live()) unhand(), (quiet = 0);
  }
  for (const e of ["pointerdown", "keydown"]) addEventListener(e, () => {
    quiet = rounds = 0;
    unhand();
    if (q) q.acted = true;
  }, true);
  // One way to do it, shown once for each game.
  function how() {
    const buttons = [...$("rods").children], on = (b, ...list) => ({ at: () => b, say: list });
    const toy = (it, ...list) => ({ at: () => spot(it), say: list, tap: () => (it.sqv = 5) });
    const numbers = () => buttons.map((b) => ({ ...on(b, ...L.said(parseInt(b.textContent, 10))), look: true })); // Each number is heard before he picks one.
    return {
      pop: () => [toy(q.air.find((b) => b.n === q.calls[q.at]), "tap", "the", "balloon")],
      feed: () => { const food = q.pile.find((f) => q.orders.some((o) => o[0] === f.w)); return [toy(food, "tap", "the", food.w), on(buttons[0], "then", "tap", "the", "dragon")]; },
      ride: () => [toy(q.crew[0], "tap", q.crew[0].w), { at: () => spot(q.bus), say: ["on", "the", "bus"] }],
      snow: () => [toy(q.ball, "tap", "the", "ball")],
      same: () => (q.choices.length ? numbers() : [toy(q.light.toys[0], "tap", "here")]),
      tower: () => (q.choices.length ? numbers() : [toy(q.box, "tap", "the", "box")]),
      bridge: () => (q.kind === "groups" ? numbers() : [on(buttons.find((b) => Number(b.getAttribute("aria-label").match(/\d+/)[0]) === (q.steps ? 1 : q.need[0])), "tap", "here")]),
      jump: () => (q.steps ? [{ at: () => padAt(0), say: ["tap", "the", "truck"] }] : q.ask === "hops" ? numbers() : [{ at: () => padAt(q.pads.indexOf(q.end)), say: ["tap", "here"] }]),
      share: () => (q.kind === "deal" ? [toy(q.guests[0], "tap", "here"), ...(q.steps ? [] : [on(buttons[0], "then", "eat")])] : numbers()),
    }[mode]();
  }
  // Later the hand goes over what can be touched, three at a time, and gives no answer away.
  function around() {
    const toys = (reachable() || []).map((b) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 }));
    const open = $("rods").style.visibility === "hidden" || (mode === "share" && q.kind === "deal" && q.pile) ? []
      : [...$("rods").children].filter((b) => !b.disabled && !b.classList.contains("plain") && !q.placed?.some((r) => r.button === b));
    const all = [...toys, ...open];
    return Array.from({ length: Math.min(3, all.length) }, (_, i) => ({ at: () => all[(rounds - 1 + i) % all.length], look: all.length > 1 }));
  }
  // The game that suits him next: the one he has not had for longest. Counting comes first.
  const TURNS = ["feed", "pop", "tower", "same", "ride", "snow", "jump", "bridge", "share"];
  const mine = () => window.LearnFlow.turn(TURNS.filter((k) => GAMES[k]));
  // Every picture: the quiet seconds, then voice and hand.
  function idle(dt) {
    if (showing || document.hidden || document.querySelector("dialog[open]")) return;
    if (mode === "menu" ? $("menu").inert : mode !== "party" && (!q || q.busy)) return;
    const first = !unheard && q && !q.acted && !q.miss && !get("learn-hand", []).includes(mode);
    // A phone may keep the sound until he touches something: then the hand comes without words, until he does.
    const right = mode !== "menu" && mode !== "party" && GAMES[mode]?.right?.(); // One thing is right to touch: the hand says so, and soon.
    const after = unheard ? 1.5 : first ? 0.4 : mode === "menu" && !rounds ? 0.6 : right && !rounds && !q.shown ? 0.5 : right && rounds < 4 ? 5 : rounds < 4 ? 8 + rounds : 30;
    if ((quiet += dt) < after) return;
    quiet = 0;
    if (first) {
      put("learn-hand", [...get("learn-hand", []), mode]);
      q.shown = true;
      return void demo(how(), true);
    }
    rounds++;
    if (mode === "menu") {
      const next = mine(), card = $("cards").children[Object.keys(GAMES).indexOf(next)]; // His next game, first and biggest.
      speak(...NAMES[next]);
      demo([{ at: () => card }]);
    } else if (mode === "party") {
      const again = $("party").querySelector(".big");
      if (!again) return;
      speak("play", "again");
      demo([{ at: () => again }]);
    } else {
      speak(...words);
      demo(right || around());
    }
  }

  function menu() {
    window.LearnFlow.stop();
    show("menu", "menu");
    q = null;
    stage.clear();
    stage.setWorld("farm");
    ["train", "frog", "pig", "cookie", "elephant"].forEach((w, i) => stage.add(w, { x: 0.1 + i * 0.2, y: 1.5 + i * 0.6 }));
    $("trip").replaceChildren(); // The daily adventure rests: its missions were read aloud before he tried.
    const headline = $("menu").querySelector("h1");
    if (headline) headline.hidden = true; // Written and never said.
    $("cards").replaceChildren(...Object.entries(GAMES).map(([k, m]) =>
      el("button", { class: "card", type: "button", style: `--c:${m.c};--d:${m.d}`, onclick: () => { sfx("magic"); start(k); } },
        picture(m.art), m.title)));
    window.LearnFlow.lay?.($("menu"), $("cards").children[Object.keys(GAMES).indexOf(mine())]);
    $("menu").scrollTop = 0;
  }
  const { standing } = window.Learn, fresh = (kind) => L.helped(kind, standing(kind)); // In the gentle first step no old sums come between.
  function start(kind) {
    const from = mode;
    show("tray", kind);
    window.LearnFlow.had(kind);
    hello = from === "menu" ? NAMES[kind] : null; // He hears which game he touched, then what to do.
    set = { kind, at: -1, of: GAMES[kind].small || fresh(kind) || window.LearnFlow.on ? 3 : 5, due: fresh(kind) ? [] : Memory.due(get("learn-sums", {}), kind, L.today()) };
    next();
  }
  // The adventure: three games, others each day, starring the friends he spelled. Sums he missed before come first.
  function startTrip() {
    const trip = window.Learn.trip.get(), sums = get("learn-sums", {});
    const back = Object.keys(GAMES).filter((kind) => !fresh(kind)).flatMap((kind) => Memory.due(sums, kind, L.today(), 1).map((puzzle) => ({ kind, puzzle }))).slice(0, 2);
    const others = window.NumberPlay.today(L.today()).filter((kind) => !back.some((p) => p.kind === kind)).map((kind) => ({ kind }));
    const plan = [...back, ...others].slice(0, 3);
    show("tray", plan[0].kind);
    set = { kind: plan[0].kind, plan, at: -1, of: plan.length, trip };
    next();
  }
  const star = (fallback) => (set.trip ? set.trip.pals[Math.floor(Math.random() * set.trip.pals.length)] : fallback);
  function next(retry, same) {
    run++;
    unhand();
    quiet = rounds = 0;
    moves.clear();
    if (!retry) set.at++, (set.lost = 0);
    if (set.at >= set.of) return party();
    if (set.plan) mode = set.kind = set.plan[set.at].kind;
    const m = GAMES[set.kind];
    // The same number does not come twice in one set because it is due.
    set.had ||= new Set();
    const dueSum = () => { const i = set.due.findIndex((p) => !holds(set.kind, p).some((id) => set.had.has(id))); return i < 0 ? null : set.due.splice(i, 1)[0]; };
    // The second and fourth puzzles are sums he found hard before, when any are due.
    const make = () => (fresh(set.kind) ? L.steps(set.kind) : m.make(window.Learn.level(set.kind, m.levels))), other = () => Memory.other(set.kind, make, lastPuzzle);
    const puzzle = same || (!retry && (set.plan ? set.plan[set.at].puzzle : set.at % 2 && !fresh(set.kind) && dueSum())) || (fresh(set.kind) ? other() : window.LearnBack.bring(["pop", "feed", "tower"].includes(set.kind) ? "n" : "-", other, (p) => holds(set.kind, p), (id) => !set.had.has(id)));
    lastPuzzle = Memory.key(set.kind, puzzle);
    holds(set.kind, puzzle).forEach((id) => set.had.add(id));
    q = { ...puzzle, puzzle, miss: 0, busy: false, waited: !!same }; // The same one again, now that he saw the answer.
    $("pips").setAttribute("aria-label", `Puzzle ${set.at + 1} of ${set.of}`);
    $("pips").replaceChildren(...Array.from({ length: set.of }, (_, i) => el("i", { class: i < set.at ? "on" : i === set.at ? "now" : "" })));
    stage.clear();
    stage.setWorld(m.world, set.kind === "share" || !!m.start);
    $("rods").replaceChildren();
    $("rods").style.visibility = "";
    $("rods").classList.toggle("steps", !!q.steps);
    $("tray").classList.toggle("bare", set.kind === "pop"); // He taps the balloons themselves: no panel, the whole width is sky.
    if (m.start) m.start(q);
    else ({ bridge: setBridge, jump: setJump, share: setShare })[set.kind]();
    fit();
  }
  const keep = (clean) => put("learn-sums", Memory.learn(get("learn-sums", {}), set.kind, q.puzzle, clean, L.today()));
  // Kept at the first slip, so leaving halfway does not lose it.
  function slip() {
    if (!q.miss++) keep(false);
  }
  // The numbers a puzzle is about, for learn-back.js.
  const holds = (kind, p) => ({ pop: () => p.calls, feed: () => (p.orders || [["", p.want]]).map((o) => o[1]), tower: () => [p.tall] }[kind]?.() || []).map((n) => "n" + n);
  // Every second wrong try he is shown how. Like the other waiting here it never goes on after he leaves.
  function stuck() { return q.miss > 0 && q.miss % 2 === 0; } // Declared like the rest: number-play.js is handed it before this line runs.
  function teach(steps, ids = []) {
    const id = run;
    window.LearnBack.saw(set.kind, ids, true); // It comes back tomorrow.
    Object.assign(q, { guided: true, busy: true });
    return new Promise((done) => window.Learn.guide(steps).then((end) => {
      if (!end || id !== run) return;
      q.busy = false;
      q.idle = 0;
      done();
    }));
  }
  const spot = (it) => { const o = stage.place(it); return { x: o.x, y: o.y - o.s * 0.45 }; };
  // The button with this number: that is the one.
  const press = (n) => {
    const b = [...$("rods").children].find((x) => parseInt(x.getAttribute("aria-label") || x.textContent, 10) === n);
    return { at: () => b, say: L.said(n), tap: () => b?.classList.add("hint") };
  };
  async function won(sum) {
    q.busy = true;
    const clean = !q.miss, shown = clean && q.waited; // Shown the right block: that says nothing about what he knows.
    sfx("win");
    stage.joy("confetti", 50, 1.7);
    stage.cheer();
    shout("★★"); // However he got there: help costs him nothing.
    const done = get("aury-math", {});
    done[`${set.kind}:${sum}`] = true;
    put("aury-math", done);
    window.LearnFlow.yay();
    window.Learn.award(2, { sums: 1 });
    if (!shown) window.Learn.grade(set.kind, clean, L.top(set.kind, standing(set.kind), GAMES[set.kind].levels), q.guided);
    if (clean && !shown) window.LearnBack.saw(set.kind, holds(set.kind, q), false);
    if (clean && !shown && !q.steps) keep(true); // A first step must not stand in for a sum he missed.
    await wait(2300);
    next();
  }
  function party() {
    const kind = set.kind, trip = set.trip, first = trip && window.Learn.trip.finish("numbers");
    show("party", "party");
    q = null;
    stage.clear();
    stage.setWorld("farm");
    (trip ? trip.words : RIDES.slice(0, 6)).forEach((w, i) => stage.add(w, { x: 0.1 + i * 0.16, y: 2 + i }));
    stage.fireworks(8);
    sfx("cheer");
    say(trip ? Lines.finale : window.Learn.praise());
    window.Learn.award(first ? 10 : 3);
    if (window.LearnFlow.after($("party"))) return fit();
    if (trip) {
      // Everyone from the adventure moves into the world he keeps.
      const home = get("aury-world", {});
      put("aury-world", { world: home.world || "farm", words: [...(Array.isArray(home.words) ? home.words : []), ...trip.words].slice(-20) });
      return $("party").replaceChildren(el("h2", {}, "All done for today!"),
        el("div", { class: "names" }, ...[[trip.back.length + trip.words.length, "word"], [trip.missions.length, "mission"], [trip.letters.length, "letter"], [set.of, "sum"], [first ? 10 : 3, "star"]]
          .filter(([n]) => n).map(([n, what]) => el("span", {}, `${n} ${what}${n === 1 ? "" : "s"}`))),
        el("div", { class: "row" },
        el("a", { class: "big", href: "spell.html?world" }, picture("wand"), "See your world"),
        el("a", { class: "big plain", href: "index.html" }, "Home"))), fit();
    }
    $("party").replaceChildren();
    window.LearnFlow.onward($("party"), "numbers", () => start(mine()));
    fit();
  }
  const cell = (text, cls = "") => el("b", { class: cls }, String(text));
  const sum = (...parts) => $("sum").replaceChildren(...parts);
  // He can not read it and the voice says it its own way: written only when the voice is off.
  const prompt = (text) => (($("prompt").textContent = text), $("prompt").classList.toggle("sr", window.Learn.settings.voice));
  const choices = (list, pick) => $("rods").replaceChildren(...list.map((n) => el("button", { class: "big blue num", type: "button", onclick: (e) => !q.busy && pick(n, e.currentTarget) }, n)));

  // ---------- bridges ----------
  const mark = (n) => (n > 3000 ? 1000 : n > 300 ? 100 : n > 30 ? 10 : 1); // How far apart the lines on a block and its gap are.
  const gap = () => ({ a: stage.W * 0.2, b: stage.W * 0.8, y: stage.horizon + (stage.floor - stage.horizon) * 0.3 });
  const total = () => q.given + q.placed.reduce((n, r) => n + r.n, 0);
  function setBridge() {
    q.given ||= 0;
    q.placed = [];
    q.ride = { x: 0, w: star(RIDES[Math.floor(Math.random() * RIDES.length)]) };
    q.car = stage.add(q.ride.w, { still: true });
    q.car.face = -1;
    q.car.noShadow = true;
    if (q.kind === "groups") {
      prompt(`Use only ${q.size} blocks. How many do we need?`);
      choices(q.choices, tryGroups);
      speak(Lines.groups);
    } else {
      prompt(q.steps ? "Fill the gap. Count the blocks." : q.given ? "Which block finishes the bridge?" : "Pick blocks that fit the gap.");
      const unit = q.steps ? Math.min(52, (innerWidth * 0.84) / q.target - 34) : Math.min(15, (innerWidth * (innerWidth < 700 || innerHeight < 520 ? 0.24 : 0.5)) / Math.max(...q.rods));
      $("rods").replaceChildren(...q.rods.map((n) => {
        const b = el("button", { class: "rod", type: "button", "aria-label": `Block of ${n}`, onclick: () => lay(n, b) }, el("i", { style: `--rod:${rodColor(n)};--u:${unit * mark(n)}px;width:${n * unit}px` }), q.steps ? "" : n);
        return b;
      }));
      speak(q.given ? Lines.fixed : Lines.bridge);
    }
    bridgeSum();
  }
  function bridgeSum() {
    if (q.steps) return sum(cell(total()), "→", cell(q.target, "goal"));
    if (q.kind === "groups") return sum(cell("?", "ask"), "×", cell(q.size), "=", cell(q.target, "goal"));
    const parts = [...(q.given ? [q.given] : []), ...q.placed.map((r) => r.n)];
    sum(...parts.flatMap((n, i) => (i ? ["+", cell(n)] : [cell(n)])), ...(total() < q.target ? [parts.length ? "+" : "", cell("?", "ask")] : []), "=", cell(q.target, "goal"));
  }
  async function lay(n, button) {
    if (q.busy) return;
    q.idle = q.waits = 0;
    const old = q.placed.find((r) => r.button === button);
    if (old && q.steps) return; // A second tap on the same block is only a hasty finger.
    if (old) {
      // Tap a used block to take it back.
      q.placed = q.placed.filter((r) => r !== old);
      button.style.opacity = "";
      sfx("whoosh");
      return bridgeSum();
    }
    const rod = { n, button, up: 3.4, tilt: 0, drop: 0 };
    q.placed.push(rod);
    button.style.opacity = 0.35;
    [...$("rods").children].forEach((b) => b.classList.remove("hint"));
    q.busy = true;
    sfx("note", Math.min(11, q.steps ? total() - 1 : n)); // One step higher for each block.
    await glide(rod, "up", 0, 330, (t) => t * t);
    sfx("land");
    const now = total();
    bridgeSum();
    if (now === q.target) return cross();
    if (now > q.target) {
      slip();
      prompt(`Too long by ${now - q.target}.`);
      say(Lines.long);
      await wait(700);
      glide(rod, "tilt", 0.9, 600);
      await glide(rod, "drop", 1, 700, (t) => t * t);
      splash();
      q.placed = q.placed.filter((r) => r !== rod);
      button.style.opacity = "";
      bridgeSum();
      if (stuck()) {
        pointBlock();
        const b = $("rods").querySelector(".hint");
        if (b) await teach([{ at: () => b, say: L.said(parseInt(b.getAttribute("aria-label").match(/\d+/)[0], 10)) }]);
      }
    } else {
      prompt(q.steps ? "Keep going. One more." : "Keep going. How much is left?");
      tell(q.steps ? now : n);
    }
    q.busy = false;
  }
  // At level 1 all he can take waves when he waits, never only the right one, and then he hears again what to do.
  function nudge(dt) {
    if (!q || q.busy || window.Learn.level(mode, 6) > 1) return;
    if ((q.hold -= dt) > 0) return;
    q.idle = (q.idle || 0) + dt;
    if (q.idle < (q.steps ? 5 : 10)) return; // Where he has to think, he gets time for it.
    q.idle = 0;
    q.waits = (q.waits || 0) + 1;
    const shown = POINT[mode]();
    if (shown === false) return; // A harder sum came back here: he works that out himself.
  }
  const POINT = { bridge: () => (q.steps ? pointBlock() : q.kind === "groups" ? false : loose().forEach((b) => b.classList.add("hint"))), jump: pointPad, share: pointFriend };
  const loose = () => [...$("rods").children].filter((b) => !q.placed.some((r) => r.button === b));
  function pointBlock() {
    if (q.kind === "groups") return false;
    const left = q.target - total(), open = loose(), size = (b) => Number(b.getAttribute("aria-label").match(/\d+/));
    // The one that ends it, or a laid one that has to come out again, or the next of the pair.
    const need = [...q.need], extra = q.placed.filter((r) => (need.includes(r.n) ? (need.splice(need.indexOf(r.n), 1), false) : true))[0];
    const fits = open.find((b) => size(b) === left) || extra?.button || open.find((b) => size(b) < left && need.includes(size(b)));
    fits?.classList.add("hint");
  }
  function splash() {
    const g = gap();
    sfx("splash");
    stage.burst((g.a + g.b) / 2, stage.view ? stage.view.project(0, -1.5, 0).y : stage.floor - 20, "drop", 26, 1.2);
  }
  async function tryGroups(n, button) {
    q.busy = true;
    for (let i = 0; i < n; i++) {
      const rod = { n: q.size, up: 3.4, tilt: 0, drop: 0 };
      q.placed.push(rod);
      await glide(rod, "up", 0, 240, (t) => t * t);
      sfx("note", i);
    }
    sum(cell(n), "×", cell(q.size), "=", cell(n * q.size, n === q.answer ? "goal" : "ask"));
    if (n === q.answer) return cross();
    slip();
    shake(button);
    say(n < q.answer ? Lines.short : Lines.long);
    prompt(n < q.answer ? `That is ${n * q.size}. We need ${q.target}.` : `That is ${n * q.size}. Only ${q.target} fit.`);
    await wait(1500);
    await Promise.all(q.placed.map((r) => (glide(r, "tilt", 0.7, 600), glide(r, "drop", 1, 700, (t) => t * t))));
    splash();
    q.placed = [];
    bridgeSum();
    if (stuck()) await teach([press(q.answer)]);
    q.busy = false;
  }
  async function cross() {
    q.busy = true;
    prompt("It fits!");
    const parts = [...(q.given ? [q.given] : []), ...q.placed.map((r) => r.n)];
    speak(...(q.steps ? [q.target] : [...(q.kind === "groups" ? [q.answer, Lines.times, q.size] : parts.flatMap((n, i) => (i ? [Lines.plus, n] : [n]))), Lines.equals, q.target]));
    window.Learn.cry(q.ride.w, 0.2);
    await wait(500);
    stage.focus(q.car, 2.3); // Ride along.
    await glide(q.ride, "x", 1, 2100, (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2));
    won(q.kind === "groups" ? `${q.answer}x${q.size}` : parts.join("+"));
  }
  function block(c, x, y, w, h, n, units) {
    c.fillStyle = "rgba(20,10,30,.25)";
    c.beginPath();
    c.roundRect(x + 1, y + 5, w - 2, h, 8);
    c.fill();
    c.fillStyle = rodColor(n);
    c.beginPath();
    c.roundRect(x + 1, y, w - 2, h, 8);
    c.fill();
    c.fillStyle = "rgba(255,255,255,.35)";
    c.fillRect(x + 6, y + 4, w - 12, h * 0.17);
    c.fillStyle = "rgba(0,0,0,.16)";
    const by = mark(units);
    for (let i = by; i < n; i += by) c.fillRect(x + (w * i) / n - 1, y + 2, 2, h - 4);
    label(c, n, x + w / 2, y + h / 2 + 2, Math.min(h * 0.72, w * 0.8), n === 1 || n === 5 || n === 3 ? "#17324d" : "#fff");
  }
  function label(c, text, x, y, size, color, edge) {
    c.font = `900 ${size}px Grandstander, sans-serif`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = size * 0.24;
      c.lineJoin = "round";
      c.strokeText(text, x, y);
    }
    c.fillStyle = color;
    c.fillText(text, x, y);
  }
  function paintBridge(c) {
    const { a, b, y } = gap(), H = stage.H, U = stage.U, unit = (b - a) / q.target, h = Math.min(U * 0.42, (stage.floor - y) * 0.36);
    let g = c.createLinearGradient(0, y, 0, stage.floor);
    g.addColorStop(0, "#a8523a");
    g.addColorStop(1, "#5a2740");
    c.fillStyle = g;
    c.fillRect(a, y, b - a, H - y);
    const river = stage.floor - (stage.floor - y) * 0.3;
    g = c.createLinearGradient(0, river, 0, stage.floor);
    g.addColorStop(0, "#45c8ef");
    g.addColorStop(1, "#1b7fc0");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(a, H);
    for (let i = 0; i <= 30; i++) c.lineTo(a + ((b - a) * i) / 30, river + Math.sin(i * 0.9 + stage.time * 2.4) * 4);
    c.lineTo(b, H);
    c.fill();
    for (const [x, w] of [[-10, a + 10], [b, stage.W - b + 10]]) {
      c.fillStyle = "#d9824f";
      c.fillRect(x, y + 14, w, H);
      c.fillStyle = "rgba(90,35,40,.2)";
      for (let i = 0; i < 4; i++) c.fillRect(x, y + 34 + i * U * 0.4, w, U * 0.12);
      c.fillStyle = "#6bbf4f";
      c.beginPath();
      c.roundRect(x, y - 2, w, 20, 8);
      c.fill();
    }
    // The gap is a ruler: he can count it.
    c.strokeStyle = "rgba(255,255,255,.8)";
    c.lineWidth = 2.5;
    c.setLineDash([7, 6]);
    c.strokeRect(a, y, b - a, h);
    c.setLineDash([]);
    const by = mark(q.target);
    c.fillStyle = "rgba(255,255,255,.7)";
    for (let i = by; i < q.target; i += by) c.fillRect(a + i * unit - 1, y, 2, h * (i % 5 ? 0.3 : 0.55));
    let at = 0;
    if (q.given) {
      block(c, a, y, q.given * unit, h, q.given, q.target);
      at = q.given;
    }
    for (const r of q.placed) {
      c.save();
      const x = a + at * unit, w = r.n * unit;
      c.translate(x + w / 2, y - r.up * U + r.drop * (stage.floor - y));
      c.rotate(r.tilt);
      block(c, -w / 2, 0, w, h, r.n, q.target);
      c.restore();
      at += r.n;
    }
    label(c, q.target, (a + b) / 2, y - U * 0.42 - (q.ride.x > 0 ? U * 0.9 : 0), U * 0.62, "#ffc93c", "#17324d");
    const car = q.car, s = Math.min(U * 1.35, a * 0.95);
    car.px = a - s * 0.62 + q.ride.x * (stage.W - a + s * 1.4);
    car.py = y + 3 - (q.ride.x > 0 && q.ride.x < 1 ? Math.abs(Math.sin(stage.time * 20)) * 3 : 0);
    car.ps = s;
  }

  // ---------- frog jumps ----------
  function setJump() {
    q.frog = { i: q.pads.indexOf(q.start), up: 0, land: 0 };
    q.trail = [];
    q.pick = null;
    q.item = stage.add("truck", { still: true });
    q.item.noShadow = true;
    if (q.steps) {
      q.star = Object.assign(stage.add("star", { still: true }), { noShadow: true });
      prompt("Tap the truck. Jump to the star.");
      sum(cell(0), "→", cell(q.hops, "goal"));
      return void speak("jump", "to", "the", "star");
    }
    const way = q.back ? "back" : "forward";
    if (q.ask === "hops") {
      prompt("Watch the truck. How many jumps?");
      sum(cell(q.start), "→", cell(q.end), cell("?", "ask"));
      choices(q.choices, async (n, button) => {
        if (n === q.hops) {
          q.busy = true;
          speak(q.start, q.back ? Lines.minus : Lines.plus, q.hops, Lines.equals, q.end);
          sum(cell(q.start), q.back ? "−" : "+", cell(q.hops), "=", cell(q.end, "goal"));
          return won(`${q.start}${q.back ? "-" : "+"}${q.hops}`);
        }
        slip();
        shake(button);
        sfx("tap");
        q.trail = [];
        q.frog.i = q.pads.indexOf(q.start);
        q.busy = true;
        await hop();
        if (stuck()) await teach([press(q.hops)]);
        q.busy = false;
      });
      q.busy = true;
      speak(Lines.howmany);
      wait(1100).then(hop).then(() => (q.busy = false));
      return;
    }
    const many = q.step > 1;
    prompt(many ? `Start at ${q.start}. Jump ${way} ${q.hops} times, ${q.step} each time.` : `Start at ${q.start}. Jump ${way} ${q.hops}. Tap where the truck lands.`);
    sum(cell(q.start), q.back ? "−" : "+", ...(many ? [cell(q.hops), "×", cell(q.step)] : [cell(q.hops)]), "=", cell("?", "ask"));
    speak(Lines.start, q.start, q.back ? Lines.back : Lines.forward, ...(many ? (q.hops === 1 ? [q.step] : [q.hops, Lines.jumps, q.step]) : [q.hops]), "where", "will", "the", "truck", "land");
    if (innerWidth < 560) {
      const at = q.pads.indexOf(q.end), from = Math.max(0, Math.min(q.pads.length - 3, at - Math.floor(Math.random() * 3)));
      choices(q.pads.slice(from, from + 3), (n) => pickPad(q.pads.indexOf(n)));
    }
  }
  async function hop() {
    for (let i = 0; i < q.hops; i++) {
      await leap(i);
      await wait(q.ask === "hops" ? 120 : 360);
    }
  }
  async function leap(i) {
    const from = q.frog.i, to = from + (q.back ? -1 : 1);
    q.trail.push([from, to]);
    sfx("note", i * 2);
    q.frog.up = 0.001;
    glide(q.frog, "up", 1, 430);
    await glide(q.frog, "i", to, 430);
    q.frog.up = 0;
    q.item.sqv = 5;
    if (q.ask !== "hops") tell(q.pads[q.frog.i]);
  }
  // The first jumps: each tap is one jump, and he hears how many it were.
  async function tapFrog() {
    q.busy = true;
    q.idle = q.waits = 0;
    await leap(q.frog.i);
    sum(cell(q.frog.i), "→", cell(q.hops, "goal"));
    if (q.frog.i < q.hops) return void (q.busy = false);
    stage.vanish(q.star);
    q.star = null;
    await wait(650); // First the number, then the cheer.
    won(`0+${q.hops}`);
  }
  function pointPad() {
    if (q.steps) q.item.sqv = 7;
    else if (q.ask === "land") q.wave = true;
    else return false;
  }
  const lit = (i) => q.pick === i || (q.wave && Math.sin(stage.time * 7 - i) > 0.6);
  // Fewer pads stand wider apart.
  const pitch = (all, most) => (q.pads.length === 9 ? all / 9.1 : Math.min(most, all / (q.pads.length + 0.1)));
  const middle = () => (q.pads.length - 1) / 2;
  const padAt = (i) => {
    if (stage.view) {
      const p = stage.view.project(padX(i), 0.05, padZ(i));
      return { x: p.x, y: p.y, r: padR() * p.k };
    }
    const w = pitch(stage.W * 0.99, stage.U * 1.4), y = stage.horizon + (stage.floor - stage.horizon) * 0.5;
    return { x: stage.W / 2 + (i - middle()) * w, y: y + (Math.round(i) % 2 ? 1 : -1) * w * 0.1, r: Math.min(w * 0.47, stage.U * 0.62) };
  };
  // The pad as it is drawn, and 10 points around it. Beside the pads is only water.
  const onPad = (p, i) => { const at = padAt(i); return Math.abs(at.x - p.x) <= at.r + 10 && Math.abs(at.y - p.y) <= at.r * 0.74 + 10; };
  const padUnder = (p) => q.pads.map((_, i) => i).filter((i) => onPad(p, i)).sort((a, b) => Math.abs(padAt(a).x - p.x) - Math.abs(padAt(b).x - p.x))[0];
  async function pickPad(best) {
    q.busy = true;
    q.pick = best;
    sfx("pop");
    const right = q.pads[best] === q.end;
    await wait(350);
    await hop();
    sum(cell(q.start), q.back ? "−" : "+", cell(q.hops * q.step), "=", cell(q.end, "goal"));
    if (right) return won(`${q.start}${q.back ? "-" : "+"}${q.hops * q.step}`);
    sfx("tap");
    prompt(`You picked ${q.pads[best]}. The truck landed on ${q.end}.`);
    slip();
    // The frog has shown him where it lands. The second time he gets the same one again at every level.
    const helped = (set.lost = (set.lost || 0) + 1) % 2 === 0, easy = window.Learn.level("jump", 6) === 1;
    window.Learn.grade("jump", false, MODES.jump.levels, helped);
    await wait(2600);
    next(true, (easy || helped) && q.puzzle); // At first the same one again: now he knows where it lands.
  }
  function paintJump(c) {
    const p0 = padAt(4), r = p0.r;
    const g = c.createLinearGradient(0, p0.y - r * 2, 0, p0.y + r * 2);
    g.addColorStop(0, "#1f97d8");
    g.addColorStop(1, "#58d6e4");
    c.fillStyle = "rgba(255,255,255,.6)";
    c.fillRect(0, p0.y - r * 1.75 - 5, stage.W, r * 3.5 + 10);
    c.fillStyle = g;
    c.fillRect(0, p0.y - r * 1.75, stage.W, r * 3.5);
    c.strokeStyle = "rgba(255,255,255,.4)";
    c.lineWidth = 3;
    for (let i = 0; i < 10; i++) {
      const x = ((i * 0.137 + stage.time * 0.01) % 1) * stage.W, y = p0.y + Math.sin(i * 7) * r * 1.4;
      c.beginPath();
      c.moveTo(x - 16, y);
      c.quadraticCurveTo(x, y - 5, x + 16, y);
      c.stroke();
    }
    q.pads.forEach((n, i) => {
      const p = padAt(i), bob = Math.sin(stage.time * 1.8 + i) * 2;
      c.fillStyle = "rgba(0,50,60,.28)";
      c.beginPath();
      c.ellipse(p.x, p.y + 6 + bob, r, r * 0.74, 0, 0, 7);
      c.fill();
      c.fillStyle = lit(i) ? "#ffc93c" : n === q.start ? "#b9f08a" : "#4fb851";
      c.beginPath();
      c.moveTo(p.x, p.y + bob);
      c.ellipse(p.x, p.y + bob, r, r * 0.74, 0, -1.15, 4.75);
      c.fill();
      label(c, n, p.x, p.y + r * 0.12 + bob, r * (n > 999 ? 0.48 : n > 99 ? 0.62 : 0.78), "#fff", "#17503a");
    });
    q.trail.forEach(([a, b], i) => {
      const p = padAt(a), o = padAt(b), y = Math.min(p.y, o.y) - r;
      c.strokeStyle = "#fff";
      c.lineWidth = 5;
      c.lineCap = "round";
      c.setLineDash([2, 11]);
      c.beginPath();
      c.moveTo(p.x, y);
      c.quadraticCurveTo((p.x + o.x) / 2, y - r * 2.7, o.x, y);
      c.stroke();
      c.setLineDash([]);
      label(c, q.ask === "hops" ? "" : (q.back ? "−" : "+") + q.step * 1, (p.x + o.x) / 2, y - r * 1.75, r * 0.55, "#ffc93c", "#17324d");
    });
    const f = q.frog, p = padAt(f.i), s = r * 1.5;
    Object.assign(q.item, { px: p.x, py: p.y - r * 0.5 - Math.sin(Math.PI * f.up) * r * 2.4, ps: s });
    if (q.star) Object.assign(q.star, { px: padAt(q.hops).x, py: padAt(q.hops).y - r * 0.7 + Math.sin(stage.time * 3) * 3, ps: r * 1.2 });
  }

  // ---------- fair feast ----------
  function setShare() {
    const friends = [...new Set([...(set.trip?.pals || []), ...L.shuffle(GUESTS)])];
    q.food = q.unit ? "box" : FOOD[Math.floor(Math.random() * FOOD.length)];
    stage.load(q.food);
    q.has = Array(q.groups).fill(q.kind === "total" ? q.each : 0);
    q.pile = q.kind === "total" ? 0 : q.total;
    q.flying = [];
    q.guests = friends.slice(0, q.groups).map((w, i) => Object.assign(stage.add(w, { still: true, scale: Math.min(1.7, stage.W / q.groups / (stage.U * 1.5)), y: 2 + i * 0.5, x: (i + 0.5) / q.groups * 0.86 + 0.07, z: 0.2 }), { seat: i }));
    if (q.steps) {
      prompt("One for each friend. Tap a friend.");
      speak("one", "for", "each", "friend");
      dealSum();
    } else if (q.kind === "deal") {
      prompt("Tap a friend to give one. Make it fair.");
      $("rods").replaceChildren(
        el("button", { class: "big", type: "button", "aria-label": "Eat!", onclick: check }, picture(q.food), "✓"),
        el("button", { class: "big plain", type: "button", "aria-label": "Start over", onclick: () => !q.busy && back() }, "↺"));
      speak(Lines.share);
      dealSum();
    } else if (q.kind === "each") {
      const u = q.unit || 1;
      prompt(`${q.total * u} to share. How many will each one get?`);
      sum(cell(q.total * u), "÷", cell(q.groups), "=", cell("?", "ask"));
      speak(...(q.unit ? [q.total * u, Lines.divided, q.groups] : []), Lines.each);
      choices(q.choices, async (n, button) => {
        q.busy = true;
        for (let r = 0; r < n / u; r++) for (let i = 0; i < q.groups; i++) if (q.pile) { give(i); await wait(90); }
        await wait(600);
        if (n === q.each * u) return feast(`${q.total * u}/${q.groups}`, [q.total * u, Lines.divided, q.groups, Lines.equals, q.each * u]);
        slip();
        shake(button);
        sfx("tap");
        prompt(q.pile ? `${q.pile} left over. Each can have more.` : "They ran out. That is not fair.");
        say(q.pile ? Lines.short : Lines.uneven);
        await wait(2200);
        back();
        if (stuck()) await teach([press(q.each * u)]);
        q.busy = false;
      });
    } else {
      const u = q.unit || 1;
      prompt(`${q.groups} friends, ${q.each * u} each. How many altogether?`);
      sum(cell(q.groups), "×", cell(q.each * u), "=", cell("?", "ask"));
      speak(...(q.unit ? [q.groups, Lines.times, q.each * u] : []), Lines.total);
      choices(q.choices, (n, button) => {
        if (n === q.total * u) {
          q.busy = true;
          return feast(`${q.groups}x${q.each * u}`, [q.groups, Lines.times, q.each * u, Lines.equals, q.total * u]);
        }
        if (window.Learn.hasty(button)) return;
        slip();
        shake(button);
        sfx("tap");
        // Plate by plate, all of them together.
        if (stuck()) return void teach([...q.guests.map((g, i) => ({ look: true, at: () => spot(g), say: L.said((i + 1) * q.each * (q.unit || 1)), tap: () => wave(i) })), press(q.total * (q.unit || 1))]);
        prompt(n < q.total * u ? "More than that. Count each plate." : "Fewer than that. Count each plate.");
        say(Lines.total);
      });
    }
  }
  function dealSum() {
    const pile = cell(q.pile);
    pile.append(el("span", { hidden: true }, " left"));
    $("rods").firstChild?.classList.remove("hint");
    sum(el("span", { class: "order" }, picture(q.food), pile), ...q.has.map((n) => cell(n, "goal")));
  }
  function give(i) {
    if (!q.pile) return;
    q.pile--;
    const f = { seat: i, t: 0 };
    q.flying.push(f);
    sfx("note", q.has[i] + q.flying.length);
    glide(f, "t", 1, 330, easeOut).then(() => {
      if (!q.flying.includes(f)) return; // Start over took it back in the air.
      q.flying = q.flying.filter((x) => x !== f);
      q.has[i]++;
      if (q.guests[i]) q.guests[i].sqv = 3;
      if (q.kind === "deal") dealSum();
    });
  }
  // What each friend has, with what is still in the air.
  const gets = () => q.has.map((n, i) => n + q.flying.filter((f) => f.seat === i).length);
  const wave = (i) => q.guests[i] && (q.guests[i].vy = 2.6);
  // The first feasts: one for you, one for me. Who has more already lets the other go first.
  async function oneEach(i) {
    const all = gets(), other = all.indexOf(Math.min(...all));
    if (all[i] > all[other]) return void (sfx("tap"), wave(other));
    give(i);
    say(name(all[i] + 1));
    if (q.pile) return;
    q.busy = true;
    await wait(900);
    feast(`${q.total}/${q.groups}`, [q.each, "for", "each", "friend"]);
  }
  function pointFriend() {
    if (q.kind !== "deal") return false;
    const all = gets(), fair = all.every((n) => n === all[0]);
    if (!q.pile && fair) {
      $("rods").firstChild?.classList.add("hint");
      return "button"; // He has shared it right; only the button is hard to read.
    }
    wave(all.indexOf(q.pile ? Math.min(...all) : Math.max(...all)));
  }
  function back() {
    q.has = q.has.map(() => 0);
    q.flying = [];
    q.pile = q.total;
    sfx("whoosh");
    if (q.kind === "deal") dealSum();
  }
  async function check(e) {
    if (q.busy || q.flying.length) return;
    if (!q.pile && q.has.every((n) => n === q.each)) {
      q.busy = true;
      return feast(`${q.total}/${q.groups}`, [q.total, Lines.divided, q.groups, Lines.equals, q.each]);
    }
    if (window.Learn.hasty(e.currentTarget)) return;
    slip();
    shake(e.currentTarget);
    sfx("tap");
    if (stuck()) return void teach(fairWay()).then(() => speak(Lines.share));
    prompt(q.pile ? `There are ${q.pile} left to give.` : "Some have more. Tap a plate to take one back.");
    say(q.pile ? Lines.share : Lines.uneven);
    if (window.Learn.level("share", 5) === 1) pointFriend();
  }
  // Who gets the next one, until the pile is gone; or who has too many.
  function fairWay() {
    const has = [...gets()], steps = [];
    if (!q.pile) return [{ at: () => plate(has.indexOf(Math.max(...has))), say: ["too", "many"] }];
    for (let left = Math.min(q.pile, 6); left; left--) {
      const i = has.indexOf(Math.min(...has)), n = ++has[i];
      steps.push({ at: () => spot(q.guests[i]), say: [name(n)], tap: () => wave(i) });
    }
    return steps;
  }
  async function feast(sumKey, spoken) {
    const u = q.unit || 1;
    sum(cell(q.kind === "total" ? q.groups : q.total * u), q.kind === "total" ? "×" : "÷", cell(q.kind === "total" ? q.each * u : q.groups), "=", cell((q.kind === "total" ? q.total : q.each) * u, "goal"));
    prompt("Everyone gets the same!");
    speak(...spoken);
    await wait(1100);
    while (q.has.some(Boolean)) {
      q.has = q.has.map((n) => Math.max(0, n - 1));
      sfx("munch");
      q.guests.forEach((g) => {
        g.vy = 2.6;
        stage.burst(g.box.x + g.box.w / 2, g.box.y + g.box.h * 0.7, "crumb", 5, 0.4);
      });
      await wait(260);
    }
    won(sumKey);
  }
  const plate = (i) => {
    if (!stage.view) return flatPlate(i);
    const p = stage.view.project(seatX(i), 0.1, plateZ());
    return { x: p.x, y: p.y, r: plateR() * p.k };
  };
  const flatPlate = (i) => ({ x: ((i + 0.5) / q.groups * 0.86 + 0.07) * stage.W, y: stage.groundY(0.6), r: Math.min((stage.W * 0.84) / q.groups * 0.45, stage.U * 0.95) });
  const spots = (n, r) => {
    const per = n <= 4 ? 2 : 3, s = Math.min(r * 0.62, (r * 1.75) / per);
    return Array.from({ length: n }, (_, k) => ({ x: ((k % per) - (Math.min(per, n) - 1) / 2) * s, y: (Math.floor(k / per) - (Math.ceil(n / per) - 1) / 2) * s * 0.74 - r * 0.12, s }));
  };
  function paintShare(c) {
    for (let i = 0; i < q.groups; i++) {
      const p = plate(i);
      for (const [color, k, dy] of [["rgba(90,30,30,.25)", 1.02, 7], ["#ffffff", 1, 0], ["#dfeaf4", 0.78, 0]]) {
        c.fillStyle = color;
        c.beginPath();
        c.ellipse(p.x, p.y + dy, p.r * k, p.r * k * 0.52, 0, 0, 7);
        c.fill();
      }
    }
  }
  function paintOver(c) {
    if (q && play.all[mode]) return play.over(mode, c);
    if (!q || mode !== "share" || !q.has) return;
    const im = stage.load(q.food);
    if (!im.ok) return;
    const put = (x, y, s) => c.drawImage(im, x - s / 2, y - (s * im.height) / im.width / 2, s, (s * im.height) / im.width);
    q.has.forEach((n, i) => {
      const p = plate(i);
      spots(n, p.r).forEach((o) => put(p.x + o.x, p.y + o.y, o.s * 1.04));
    });
    const s = Math.min(stage.U * 0.46, (stage.W * 0.86) / 11), top = { x: stage.W / 2, y: stage.horizon * 0.42 + 40 };
    const at = (k) => ({ x: top.x + ((k % 10) - (Math.min(10, q.total) - 1) / 2) * s, y: top.y + Math.floor(k / 10) * s });
    if (q.pile) {
      const rows = Math.ceil(q.total / 10), w = Math.min(10, q.total) * s + 26;
      c.fillStyle = "rgba(255,249,234,.9)";
      c.beginPath();
      c.roundRect(top.x - w / 2, top.y - s * 0.75, w, rows * s + s * 0.5, 20);
      c.fill();
    }
    for (let k = 0; k < q.pile; k++) put(at(k).x, at(k).y, s * 0.94);
    if (q.unit) {
      for (let k = 0; k < q.pile; k++) label(c, q.unit, at(k).x, at(k).y, s * 0.38, "#fff", "#17324d");
      q.has.forEach((n, i) => { const p = plate(i); spots(n, p.r).forEach((o) => label(c, q.unit, p.x + o.x, p.y + o.y, o.s * 0.4, "#fff", "#17324d")); });
    }
    for (const f of q.flying) {
      const a = at(q.pile), b = plate(f.seat);
      put(a.x + (b.x - a.x) * f.t, a.y + (b.y - a.y) * f.t - Math.sin(Math.PI * f.t) * 60, s);
    }
  }

  function paint(c, _, dt) {
    step(dt);
    idle(dt);
    if (!q) return;
    if (POINT[mode]) nudge(dt);
    if (mode === "bridge") paintBridge(c);
    if (mode === "jump") paintJump(c);
    if (mode === "share") paintShare(c);
    if (play.all[mode]) {
      play.tick(mode, dt);
      play.all[mode].flat?.(c);
    }
  }
  // ---------- the same three games, solid ----------
  const cap = (n, x, y, z, size, color = "#fff", edge = "#17324d") => ({ n, x, y, z, size, color, edge });
  let caps = [];
  const three = window.THREE;
  const paintOf = (v, color, more) => new three.MeshStandardMaterial({ color: v.col(color), roughness: 0.38, ...more });
  function solid(v, shape, material, x = 0, y = 0, z = 0) {
    const m = new three.Mesh(shape, material);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
  const DEEP = 0.95, THICK = 0.36;
  // A brick with one stud for every unit, so its length can be counted.
  function brick(v, n, unit) {
    const g = new three.Group(), w = n * unit, skin = paintOf(v, rodColor(n));
    g.add(solid(v, new three.BoxGeometry(w - 0.03, THICK, DEEP), skin, 0, -THICK / 2));
    const by = mark(q.target), many = Math.max(1, Math.round(n / by)), r = Math.min(0.15, (w / many) * 0.32);
    const studs = new three.InstancedMesh(new three.CylinderGeometry(r, r, 0.08, 18), skin, many * 2), m4 = new three.Matrix4();
    for (let i = 0; i < many; i++) for (const s of [0, 1]) studs.setMatrixAt(i * 2 + s, m4.makeTranslation(-w / 2 + ((i + 0.5) * w) / many, 0.04, s ? 0.24 : -0.24));
    studs.castShadow = true;
    studs.frustumCulled = false;
    g.add(studs);
    return g;
  }
  function bridge3(v) {
    const half = v.S * 0.3, unit = (half * 2) / q.target;
    if (!q.built) {
      q.built = true;
      for (const s of [-1, 1]) v.props.add(solid(v, new three.BoxGeometry(0.34, 2.5, DEEP + 0.5), paintOf(v, "#d98a5b"), s * (half + 0.17), -1.27, 0));
      // The empty gap is a ruler: he can count it.
      const by = mark(q.target);
      const glass = paintOf(v, "#ffffff", { transparent: true, opacity: 0.2, depthWrite: false });
      const ghost = solid(v, new three.BoxGeometry(half * 2, THICK, DEEP), glass, 0, -THICK / 2);
      ghost.castShadow = ghost.receiveShadow = false;
      v.props.add(ghost);
      const line = paintOf(v, "#ffffff", { emissive: new three.Color(0.5, 0.5, 0.5) });
      for (let i = 0; i <= q.target; i += by) v.props.add(solid(v, new three.BoxGeometry(0.028, i % 5 ? THICK * 0.6 : THICK * 1.05, 0.03), line, -half + i * unit, -THICK / 2, DEEP / 2));
      if (q.given) q.fixed = { n: q.given, up: 0, tilt: 0, drop: 0 };
    }
    let at = 0;
    const rods = [...(q.fixed ? [q.fixed] : []), ...q.placed];
    for (const r of rods) {
      if (!r.mesh) v.props.add((r.mesh = brick(v, r.n, unit)));
      const x = -half + (at + r.n / 2) * unit;
      r.mesh.position.set(x, r.up * 0.8 - r.drop * r.drop * 2.6, r.drop * 0.5);
      r.mesh.rotation.set(r.drop * 1.2, 0, -r.tilt);
      if (r.drop < 0.3) caps.push(cap(r.n, x, r.mesh.position.y - THICK * 0.5, DEEP / 2, Math.min(0.42, r.n * unit * 0.85), "#fff"));
      at += r.n;
    }
    for (const r of q.laid || []) if (!rods.includes(r)) v.props.remove(r.mesh);
    q.laid = rods;
    caps.push(cap(q.target, 0, q.ride.x > 0 ? 1.9 : 0.62, 0, 0.66, "#ffc93c"));
    const car = q.car, run = v.S * 1.25 - (0.3 * v.S + 0.65);
    car.fixed3 = true;
    car.z = 0.5;
    car.x = 0.5 + (-half - 0.65 + q.ride.x * (run + half + 0.65 + 0.3 * v.S + 0.65)) / v.S;
    car.y = q.ride.x > 0 && q.ride.x < 1 ? 0.08 + Math.abs(Math.sin(stage.time * 20)) * 0.03 : 0;
    car.scale3 ||= (car.size = Math.min(1.35, v.S * 0.2));
  }
  const padX = (i) => (i - middle()) * pitch(stage.view.S, 1.5);
  // On a phone held upright the places stand in two rows, front and back: so each can be twice as big.
  const upright = () => innerWidth < innerHeight * 0.75;
  const padZ = (i) => (Math.round(i) % 2 ? 1 : -1) * (upright() ? 0.58 : 0.16);
  const padR = () => Math.min(0.62, pitch(stage.view.S, 1.5) * (upright() ? 0.94 : 0.48));
  const hump = (a, b, t) => new three.Vector3(padX(a + (b - a) * t), 0.35 + Math.sin(Math.PI * t) * 1.05, padZ(a) + (padZ(b) - padZ(a)) * t - 0.1);
  function jump3(v) {
    const r = padR();
    if (!q.built) {
      q.built = true;
      const wide = upright() ? 3.3 : 2.1, water = new three.Mesh(new three.PlaneGeometry(v.S * 3.4, wide), v.water("#1179b5", "#4fd3dc", 99));
      water.rotation.x = -Math.PI / 2;
      water.position.y = 0.03;
      v.props.add(water);
      for (const s of [-1, 1]) v.props.add(solid(v, new three.BoxGeometry(v.S * 3.4, 0.08, 0.16), paintOf(v, "#e9d49a"), 0, 0.02, s * (wide / 2 + 0.05)));
      q.leaves = q.pads.map((n, i) => {
        const leaf = solid(v, new three.CylinderGeometry(r, r * 0.86, 0.09, 40, 1, false, 0.22, Math.PI * 2 - 0.44), paintOf(v, "#4fb851"), padX(i), 0.08, padZ(i));
        leaf.rotation.y = Math.PI;
        v.props.add(leaf);
        return leaf;
      });
      q.dots = 0;
      // Little cars wait between the places: the truck jumps over them.
      q.parked = q.pads.slice(1).map(() => Object.assign(stage.add("car", { still: true }), { noShadow: true }));
    }
    q.parked.forEach((c, i) => Object.assign(c, { fixed3: true, size: r * (upright() ? 0.6 : 0.9), x: (padX(i) + padX(i + 1)) / 2 / v.S + 0.5, z: -0.14 / v.D + 0.5, y: 0.06 }));
    q.leaves.forEach((leaf, i) => {
      const n = q.pads[i];
      leaf.material.color.copy(v.col(lit(i) ? "#ffc93c" : n === q.start ? "#a5ec72" : "#3fa94b"));
      const under = Math.abs(q.frog.i - i) < 0.3 && !q.frog.up;
      leaf.position.y = 0.08 + Math.sin(stage.time * 1.8 + i) * 0.015 - (under ? 0.04 : 0);
      caps.push(cap(n, padX(i), 0.12, padZ(i) + r * 0.62, r * (n > 999 ? 0.55 : n > 99 ? 0.72 : 0.95), "#fff", "#17503a"));
    });
    if (q.trail.length < q.dots) {
      q.beads.forEach((b) => v.props.remove(b));
      q.dots = 0;
    }
    if (!q.dots) q.beads = [];
    for (; q.dots < q.trail.length; q.dots++) {
      const [a, b] = q.trail[q.dots];
      for (let k = 1; k < 10; k++) {
        const bead = solid(v, new three.SphereGeometry(0.045, 10, 8), paintOf(v, "#fff6d8", { emissive: v.col("#ffc93c") }));
        bead.position.copy(hump(a, b, k / 10));
        q.beads.push(bead);
        v.props.add(bead);
      }
    }
    if (q.ask !== "hops") q.trail.forEach(([a, b]) => {
      const p = hump(a, b, 0.5);
      caps.push(cap((q.back ? "−" : "+") + q.step, p.x, p.y + 0.22, p.z, 0.36, "#ffc93c"));
    });
    const f = q.frog, it = q.item, z = padZ(Math.floor(f.i)) + (padZ(Math.ceil(f.i)) - padZ(Math.floor(f.i))) * (f.i % 1);
    it.fixed3 = true;
    it.size = r * 1.75;
    it.face = q.back ? 1 : -1;
    it.x = padX(f.i) / v.S + 0.5;
    it.z = (z - r * 0.18) / v.D + 0.5;
    it.y = 0.1 + Math.sin(Math.PI * f.up) * 1.15;
    if (q.star) Object.assign(q.star, { fixed3: true, size: r * 1.3, x: padX(q.hops) / v.S + 0.5, z: (padZ(q.hops) - r * 0.18) / v.D + 0.5, y: 0.3 + Math.sin(stage.time * 3) * 0.06 });
  }
  const seatX = (i) => ((i + 0.5) / q.groups * 0.86 + 0.07 - 0.5) * stage.view.S;
  const plateZ = () => 0.12 * stage.view.D;
  const plateR = () => Math.min(((stage.view.S * 0.86) / q.groups) * 0.46, 0.95);
  function share3(v) {
    const r = plateR();
    if (!q.food3) {
      if (!stage.load(q.food).ok) return;
      q.food3 = v.swarm(q.food, 100);
      for (let i = 0; i < q.groups; i++) {
        const china = new three.LatheGeometry([[0, 0.03], [0.68, 0.03], [0.8, 0.07], [1, 0.13], [1, 0.16], [0.8, 0.1], [0.66, 0.06], [0, 0.06]].map(([x, y]) => new three.Vector2(x * r, y)), 48);
        v.props.add(solid(v, china, paintOf(v, ["#ffffff", "#fff3c9", "#dff3ff", "#ffe3ea", "#e6f9e0"][i % 5], { roughness: 0.18, side: three.DoubleSide }), seatX(i), 0, plateZ()));
      }
    }
    q.food3.count = 0;
    const put = q.food3.put;
    q.has.forEach((n, i) => spots(n, r).forEach((o) => put(seatX(i) + o.x, 0.08, plateZ() + o.y * 1.25 + o.s * 0.2, o.s * 0.95, Math.sin(stage.time + i) * 0.12, -0.5)));
    if (q.unit) q.has.forEach((n, i) => spots(n, r).forEach((o) => caps.push(cap(q.unit, seatX(i) + o.x, 0.3, plateZ() + o.y * 1.25 + o.s * 0.2, o.s * 0.5))));
    // The pile floats up front in rows of ten.
    const s = Math.min(stage.U * 0.5, (stage.W * 0.9) / 11), top = stage.horizon * 0.34 + 46, wide = Math.min(10, q.total);
    const spot = (k) => {
      const z = 0.4, x = stage.W / 2 + ((k % 10) - (wide - 1) / 2) * s, y = top + (Math.floor(k / 10) + 0.5) * s, p = v.at(x, y, z);
      return { p, size: (s * 0.9) / v.project(p.x, p.y, z).k };
    };
    for (let k = 0; k < q.pile; k++) {
      const { p, size } = spot(k);
      put(p.x, p.y + Math.sin(stage.time * 2 + k * 0.6) * 0.025, p.z, size, Math.sin(stage.time * 1.2 + k * 0.4) * 0.5);
      if (q.unit) caps.push(cap(q.unit, p.x, p.y, p.z + size * 0.5, size * 0.4));
    }
    for (const f of q.flying) {
      const { p, size } = spot(q.pile), t = f.t;
      put(p.x + (seatX(f.seat) - p.x) * t, p.y + (0.2 - p.y) * t + Math.sin(Math.PI * t) * 0.5, p.z + (plateZ() - p.z) * t, size, t * 6.28);
    }
  }
  function paint3(v, _, dt) {
    step(dt);
    idle(dt);
    caps = [];
    if (!q) return;
    if (POINT[mode]) nudge(dt);
    if (mode === "bridge") bridge3(v);
    if (mode === "jump") jump3(v);
    if (mode === "share") share3(v);
    if (play.all[mode]) {
      play.tick(mode, dt);
      play.all[mode].solid?.(v, three, (shape, color) => {
        const m = solid(v, shape, paintOf(v, color));
        v.props.add(m);
        return m;
      });
    }
  }
  function paintOver3(c) {
    if (q && play.all[mode]) play.over(mode, c);
    for (const t of caps) {
      const p = stage.view.project(t.x, t.y, t.z);
      label(c, t.n, p.x, p.y, t.size * p.k, t.color, t.edge);
    }
  }
  // What a keyboard can reach: lily pads by number, plates by guest, otherwise the toys.
  function reachable() {
    // The number goes with the press: while the view still moves, a place on the screen could be another pad.
    const box = (id, label, c, at) => ({ id, label, it: { nth: at }, x: c.x - c.r, y: c.y - c.r * 0.6, w: c.r * 2, h: c.r * 1.2 });
    if (!q || q.busy) return q ? [] : null;
    if (play.all[mode]) return play.all[mode].spots();
    if (mode === "jump" && q.steps) return [box("frog", "Truck", padAt(Math.round(q.frog.i)), Math.round(q.frog.i))];
    if (mode === "jump") return q.ask === "land" ? q.pads.map((n, i) => box("pad" + i, `Lily pad ${n}`, padAt(i), i)) : [];
    if (mode === "share") return q.kind === "deal" ? q.has.map((n, i) => box("plate" + i, `Plate ${i + 1}, ${n} on it`, plate(i), i)) : [];
    return null;
  }
  // Empty ground: the hand only shows what can be touched, never which one is right, and it counts for nothing. The stage adds its little spark.
  function miss() {
    if (!showing) (rounds = 1), demo(around());
    return false;
  }
  // The gap as it is drawn, and 10 points around it: the first bridges drop their next block there.
  function onGap(p) {
    let at;
    if (stage.view) at = [-1, 1].flatMap((s) => [stage.view.project(s * stage.view.S * 0.3, 0.08, -DEEP / 2), stage.view.project(s * stage.view.S * 0.3, -THICK, DEEP / 2)]);
    else {
      const g = gap();
      at = [{ x: g.a, y: g.y }, { x: g.b, y: g.y + Math.min(stage.U * 0.42, (stage.floor - g.y) * 0.36) }];
    }
    const x = at.map((o) => o.x), y = at.map((o) => o.y);
    return p.x >= Math.min(...x) - 10 && p.x <= Math.max(...x) + 10 && p.y >= Math.min(...y) - 10 && p.y <= Math.max(...y) + 10;
  }
  // The plate under his finger, with what lies on it.
  function plateUnder(p) {
    const far = (k) => Math.abs(plate(k).x - p.x);
    return q.has.map((_, k) => k).filter((k) => {
      const d = plate(k), top = Math.min(-d.r * 0.52, ...spots(q.has[k], d.r).map((o) => o.y - o.s / 2));
      return far(k) <= d.r + 10 && p.y >= d.y + top - 10 && p.y <= d.y + d.r * 0.52 + 10;
    }).sort((a, b) => far(a) - far(b))[0];
  }
  // Every target is the drawn thing and 10 points around it (the toys: learn-stage.js).
  function touch(p) {
    if (!q) return false;
    if (unheard) return true;
    // The first bridges: a tap on the gap drops the next block.
    if (q.steps && mode === "bridge") {
      if (q.busy) return true;
      if (!onGap(p)) return miss();
      const b = [...$("rods").children].find((x) => !q.placed.some((r) => r.button === x));
      if (b) lay(1, b);
      return true;
    }
    // Otherwise there is nothing to touch in the canyon, so a pull there turns the view.
    if (stage.view && mode === "bridge") return stage.hit?.(p.x, p.y) === q.car;
    if (q.busy) return true;
    q.idle = 0;
    if (play.all[mode]) {
      const game = play.all[mode];
      if (!(game.at ? game.at(p) : p.it)) return miss();
      game.touch(p);
    }
    if (mode === "jump" && q.steps) return p.it?.nth !== undefined || p.it === q.item || onPad(p, Math.round(q.frog.i)) || onBox(p, q.item.box) ? (tapFrog(), true) : miss();
    if (mode === "jump" && q.ask === "land") {
      const i = p.it?.nth ?? padUnder(p);
      if (i === undefined) return p.it ? true : miss();
      pickPad(i);
    }
    if (mode === "share" && q.kind === "deal") {
      const under = p.it?.nth ?? plateUnder(p), i = under ?? p.it?.seat;
      if (i === undefined) return miss();
      if (q.steps) return oneEach(i), true;
      if (under !== undefined && q.has[i] && !q.pile) {
        q.has[i]--;
        q.pile++;
        sfx("pop");
        dealSum();
      } else if (q.pile) give(i);
    }
    return true;
  }
  const onBox = (p, b) => !!b && p.x >= b.x - 10 && p.x <= b.x + b.w + 10 && p.y >= b.y - 10 && p.y <= b.y + b.h + 10;
  window.Pull?.quiet(); // The page keeps still under his hands; its lists still scroll.
  // Math opens in a game. "?menu" opens the menu, "?feed" and the like that game.
  const asked = new URLSearchParams(location.search), wanted = [...asked.keys()].find((k) => Object.hasOwn(GAMES, k));
  if (window.Learn.trip.asked) startTrip();
  else if (asked.has("menu")) menu();
  else if (asked.has("flow")) {
    menu();
    if (!window.LearnFlow.begin("numbers", Object.fromEntries(Object.keys(GAMES).map((k) => [k, () => start(k)])))) start(mine());
  } else start(wanted || mine());
})();
