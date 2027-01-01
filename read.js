/* Read: understanding is something you do. Act out a sentence, name a creature, steer a story. */
(function () {
  "use strict";
  const { $, el, get, put, picture, sfx, say, hush, shout, shake, sentence } = window.Learn;
  const { list, by } = window.LearnWords;
  const { MISSIONS, STORIES, tokens } = window.LearnRead;
  const Logic = window.LearnLogic, { shuffle } = Logic, Lines = window.LearnLines;
  const saved = Object.assign({ done: {}, ends: {} }, get("learn-read", {}));
  let mode = "menu", run = 0, timer = 0, idle = 0, missed = false, job = null, line = null, invited = null;
  const Path = window.LearnPath, shown = get("learn-shown", {}); // Which games a hand has shown him once.

  const hands = {}; // The games he plays with his hands on the picture, by mode.
  const stage = window.LearnStage.create($("stage"), {
    world: "jungle", sound: sfx, onplace: window.Learn.ambience, mix: false,
    ontap: (it) => (mode === "do" ? touch(it) : mode === "match" ? owner(it) : mode === "book" && !$("tray").hidden ? turnPage(it) : window.Learn.meet(it)),
    ondrop: (it, target, from) => (mode === "book" ? turnPage(it) : mode === "do" && give(it, target, from)), // A sliding finger turns the page as well.
    // Act it out and the listening games read his fingers themselves, so the stage must not drag or turn. From a keyboard comes { press }.
    ondown: (p, it) => !!hands[mode] && (it?.press && hands[mode].press(it.press), true),
    spots: () => (hands[mode] ? hands[mode].spots() : null),
    paintOver: (c, _, dt) => hands[mode]?.frame(c, dt),
    paintOver3: (c, _, dt) => hands[mode]?.frame(c, dt),
  });
  stage.quiet = true;
  window.Pull?.quiet(); // The page keeps still under his hands; its lists still scroll.
  const bar = window.Learn.shell({
    page: "read",
    skills: [["rhyme", "Rhyme time", 4], ["start", "Same start", 4], ["beats", "Word drum", 4], ["letter", "Find the letter", 4], ["lines", "Read a line", 3]],
    back: () => (mode === "menu" ? false : (mode === "story" ? shelf() : menu(), true)),
  });
  const fit = window.Learn.fit(stage, bar, [$("tray"), $("party")]);
  const kit = { stage, el, $, say, sfx, cry: window.Learn.cry, ask: () => ask(), won: acted, guide: (...a) => teach(...a), bring: window.LearnBack.bring, guided: () => (job.guided = true), capitals: () => window.Learn.settings.capitals, sounds: window.OwnSounds.letters, letters: () => window.LearnPath.voiced(window.Learn.get("learn-path", {}), window.OwnSounds.letters()), calm: () => matchMedia("(prefers-reduced-motion: reduce)").matches };
  const play = (hands.act = window.ActPlay.game(kit)), ears = (hands.rhyme = hands.start = hands.beats = hands.letter = window.SoundPlay.game(kit)), seek = (hands.hide = window.HidePlay.game(kit));
  $("stage").addEventListener("pointerdown", (e) => hands[mode]?.down(e.pointerId, e.clientX, e.clientY));
  addEventListener("pointermove", (e) => play.move(e.pointerId, e.clientX, e.clientY));
  addEventListener("pointerup", (e) => play.lift(e.pointerId));
  addEventListener("pointercancel", (e) => play.cancel(e.pointerId));
  const later = (fn, ms) => {
    const id = run;
    clearTimeout(timer);
    timer = setTimeout(() => id === run && fn(), ms);
  };
  function show(name, next) {
    run++;
    window.Learn.unguide();
    clearTimeout(timer);
    clearTimeout(idle);
    invited?.();
    Path.away?.();
    missed = false;
    hush();
    play.stop();
    ears.stop();
    seek.stop();
    line?.stop();
    document.querySelector(".fact")?.remove();
    mode = next;
    $("text").classList.toggle("act", next === "act");
    stage.tour = name === "menu" || name === "party";
    for (const id of ["menu", "tray", "party"]) $(id).hidden = id !== name;
    document.documentElement.dataset.ready = name === "menu" ? "menu" : "read";
    document.body.classList.toggle("shelf", next === "shelf"); // The story shelf keeps the button back to the menu.
    fit();
  }
  function setText(text, long) {
    $("text").hidden = !text;
    $("text").classList.toggle("long", !!long);
    line = text ? sentence($("text"), text) : null;
  }
  $("text").addEventListener("wordhelp", () => job && (job.helped = true));
  $("hear").onclick = () => {
    if (job) job.helped = true;
    if (mode === "tell") remind(showNext); else if (job) helper?.();
    if (mode === "tell" || mode === "show") sayScene();
    else job.ask();
  };
  const { standing } = window.Learn;

  // ---------- he cannot read yet: say it, wait, say it again, show him ----------
  // At the easy levels it is said by itself. If he waits, it is said again and the right toys wave.
  function ask(again = 0) {
    clearTimeout(idle);
    const id = run, round = job.at, here = () => id === run && job.at === round && !job.over;
    if (job.showing) return; // The hand is showing him: nothing speaks over it.
    if (again) wave();
    missed = false;
    const repeat = job.told === round;
    job.ask().then((end) => {
      if (!here()) return;
      if (end === "ended") job.told = round; // A silent page has told him nothing yet.
      missed = end === "failed";
      if (end === "ended" && hands[mode] === ears && ears.state) repeat ? Path.point(answers()) : first();
    });
    if (job.easy && again < 2) idle = setTimeout(() => here() && ask(again + 1), 12000);
  }
  // ---------- the four listening games: the first time a hand shows the way, and when he waits it points at what he may touch ----------
  const toyAt = (t) => () => { const o = stage.place({ ...t.it, y: 0 }); return { x: o.x, y: o.y - o.s * 0.45 }; };
  const answers = () => ears.state.toys.map(toyAt);
  async function first() {
    const q = ears.state, game = mode, mine = job, id = run;
    if (shown[game] || q.over || q.miss || q.count) return;
    shown[game] = 1;
    put("learn-shown", shown);
    const hop = (t) => () => (t.up = 1), right = q.toys.find((t) => t.w === q.want);
    const steps = game === "beats" ? [{ look: true, at: toyAt(q.toy), say: [q.lead] }, ...Array.from({ length: q.n }, () => ({ at: toyAt(q.toys[0]), tap: () => { sfx("note"); q.toys[0].up = q.toy.up = 1; } }))]
      : [...(game === "letter" ? [] : [{ look: true, at: toyAt(q.toy), say: [q.lead], tap: hop(q.toy) }]), { at: toyAt(right), say: [q.want], tap: hop(right) }];
    mine.showing = true;
    await window.Learn.guide(steps);
    mine.showing = false;
    if (id === run) q.idle = 0;
  }
  // He waits: help(0), help(1), help(2) come twelve seconds apart until he does something.
  let helper = null; // What comes when he waits. The ear starts the wait anew, so help never talks over what he asked for.
  function remind(help, again = 0) {
    clearTimeout(idle);
    const id = run, round = job.at;
    helper = () => id === run && job.at === round && !job.over && !job.closing && remind(help, again);
    idle = setTimeout(() => {
      if (id !== run || job.at !== round || job.over || job.closing) return;
      help(Math.min(again, 2));
      remind(help, again + 1); // As long as he waits: soon, then now and then.
    }, again ? (again < 3 ? 12000 : 25000) : 8000);
  }
  // A page opened by a link stays silent until it is touched: then he hears what he missed.
  for (const e of ["pointerup", "keyup"]) addEventListener(e, () => missed && !job.over && mode !== "beats" && ask()); // On the drum each tap would start his count again.
  // The toys that would be right now hop and send hearts until he comes to them.
  function wave() {
    const [verb, ...names] = job.mission?.go || [], open = stage.items.filter((i) => !i.glow && !i.label);
    const right = mode === "match" ? open.filter((i) => i.w === job.want) : verb === "tap" ? open.filter((i) => i.name === names[job.step]) : open.filter((i) => names.includes(i.name));
    for (const it of right) {
      let beat = 0;
      it.act = (dt) => {
        if (mode === "match" && it.w !== job.want) return; // He has another name in his hand by now.
        if ((beat -= dt) > 0 || job.over || it.glow || it.label || it.y > 0.05 || !it.box) return;
        beat = 1.5;
        it.vy = 3; // Low enough to land without a thump.
        stage.burst(it.box.x + it.box.w / 2, it.box.y, "heart", 3);
      };
    }
  }
  const pulse = (node, times = 1) => node.animate?.([{ transform: "none" }, { transform: "scale(1.12)" }, { transform: "none" }], { duration: 700, iterations: times });
  const pips = (at, of) => {
    $("pips").hidden = !of;
    $("pips").setAttribute("aria-label", `${at + 1} of ${of}`);
    $("pips").replaceChildren(...Array.from({ length: of }, (_, i) => el("i", { class: i < at ? "on" : i === at ? "now" : "" })));
  };

  // ---------- menus ----------
  // On which reading step each game starts (1 hears words … 9 reads a story).
  const STEP = { rhyme: 1, start: 1, beats: 1, letter: 2, lesson: 3, gift: 3, drive: 3, match: 4, hide: 4, look: 6, act: 7, lines: 8, book: 8, todo: 8, do: 8.5, tell: 8.5, show: 8.5, stories: 9 };
  function menu() {
    window.LearnFlow.stop();
    show("menu", "menu");
    stage.clear();
    stage.setWorld("jungle");
    ["elephant", "monkey", "parrot", "tiger", "palm"].forEach((w, i) => stage.add(w, { x: 0.1 + i * 0.2, y: 1.5 + i * 0.6 }));
    $("title").textContent = "Read it. Do it.";
    $("trip").replaceChildren(); // The daily adventure rests: its missions were read aloud before he tried.
    // A touched picture says its name; the game then says what to do. A page is left only once the name is out.
    const card = (game, c, d, art, title, note, go) => el("button", { class: "card", type: "button", "data-game": game, style: `--c:${c};--d:${d}`, onclick: () => { sfx("magic"); go(art); } }, picture(art), title, el("small", {}, note));
    const to = (url) => (art) => Path.named(say, art, () => (location.href = url)), game = (kind) => (art) => { startSet(kind); say(art); };
    const ends = Object.values(saved.ends).reduce((n, e) => n + e.length, 0);
    // These are said by their picture first, so that the name does not talk over what to do.
    const inside = (go) => (art) => Path.named(say, art, () => mode === "menu" && go());
    const cards = [
      // Every game there is; below they are put in the order of the reading steps.
      card("match", "#d9efff", "#8dbbdc", "owl", "Whose name?", "Read it, find them", inside(() => startSet("match"))),
      card("hide", "#a9a5f5", "#5d57bd", "penguin", "Hide and seek", "Read where they are", inside(() => startSet("hide"))),
      card("look", "#7fdc8f", "#36974d", "cow", "Look and see", "One word is yours", inside(firstBook)),
      card("act", "#6fe0c4", "#1f9c82", "frog", "Act it out", "One word, one move", inside(() => startSet("act"))),
      card("lines", "#ffc93c", "#cf9210", "star", "Read a line", "Which picture is it?", inside(() => startSet("lines"))),
      card("do", "#ffb27a", "#cf6f2c", "key", "Do what it says", "Read it, then do it", inside(() => startSet("do"))),
      card("tell", "#e6a3f2", "#a44fb8", "monkey", "What happened?", "Say what they did", inside(() => startSet("tell"))),
      card("show", "#5cc8f2", "#1f83b5", "clown", "Make a show", "Change a word", inside(makeShow)),
      card("lesson", "#ffb27a", "#cf6f2c", "dog", "Pip, Bolt and the dinosaur", "Read it, and they do it", to("lesson.html")),
      card("gift", "#ffc93c", "#cf9210", "gift", "What is in it?", "Read it, then it opens", to("lesson.html?gift")),
      card("drive", "#ff9db3", "#d65a78", "truck", "Drive and read", "The truck or the digger does it", to("lesson.html?drive")),
      card("book", "#d9efff", "#8dbbdc", "book", "My first book", "Read it, then turn the page", to("book.html")),
      card("todo", "#ffc93c", "#cf9210", "bone", "Missions", "Read it, then do it", to("book.html?do")),
      card("rhyme", "#7fdc8f", "#36974d", "cat", "Rhyme time", "Cat and hat go together", game("rhyme")),
      card("start", "#ff9db3", "#d65a78", "ball", "Same start", "Listen: which one goes with it?", game("start")),
      card("beats", "#ffc93c", "#cf9210", "drum", "Word drum", "Tap the beats of a word", game("beats")),
      ...(window.LearnFlow.out().includes("letter") ? [] : [card("letter", "#6fe0c4", "#1f9c82", "parrot", "Find the letter", "The parrot says its sound", game("letter"))]),
      card("stories", "#a9a5f5", "#5d57bd", "dragon", "Stories", `${ends} endings found`, (art) => { shelf(); say(art); })];
    $("cards").replaceChildren(...cards.sort((a, b) => STEP[a.getAttribute("data-game")] - STEP[b.getAttribute("data-game")]));
    window.LearnFlow.lay?.($("menu"), suited());
    $("menu").scrollTop = 0;
    invite(() => mode === "menu" && !$("menu").hidden, () => [suited()]);
  }
  // The game that suits him next: of those at or a little under his reading step, the one he has not had for longest. All of them end with the arrow.
  const TURNS = ["rhyme", "match", "start", "hide", "beats", "letter", "act", "lines", "do", "tell"];
  function mine() {
    const his = window.Grow?.place("read") ?? 4, out = window.LearnFlow.out(), near = TURNS.filter((k) => !out.includes(k) && STEP[k] <= his && STEP[k] >= his - 3);
    return window.LearnFlow.turn(near.length ? near : ["rhyme", "start"]);
  }
  // The hand goes to what suits him next, else to what he has not played for longest.
  // Else: of those at or just under his reading step, what he has not played for longest, the higher one first.
  function suited() {
    const cards = [...$("cards").children], next = window.LearnFlow.next()?.k, week = get("learn-week", {}), his = window.Grow?.place("read") ?? 4;
    const game = (b) => b.getAttribute("data-game"), step = (b) => STEP[game(b)];
    const last = (b) => Math.max(0, ...Object.keys(week).filter((d) => week[d]?.[game(b)]).map(Number));
    const near = cards.filter((b) => step(b) <= his && step(b) >= his - 2);
    const card = cards.find((b) => game(b) === next) || (near.length ? near : cards).sort((a, b) => last(a) - last(b) || step(b) - step(a))[0];
    return card;
  }
  function invite(here, targets) {
    invited?.();
    invited = Path.invite?.(here, targets, () => window.Learn.saySeq(["tap", "a", "picture"]));
  }
  const endings = (s) => Object.keys(s.pages).filter((p) => !s.pages[p].go);
  function shelf() {
    show("menu", "shelf");
    $("title").textContent = "Pick a story";
    $("trip").replaceChildren();
    $("cards").replaceChildren(...Object.entries(STORIES).map(([id, s], i) => {
      const got = (saved.ends[id] || []).length, all = endings(s).length;
      const [c, d] = [["#ffc93c", "#cf9210"], ["#d9efff", "#8dbbdc"], ["#a9a5f5", "#5d57bd"], ["#e6a3f2", "#a44fb8"], ["#5cc8f2", "#1f83b5"]][i];
      return el("button", { class: "card", type: "button", style: `--c:${c};--d:${d}`, onclick: () => { sfx("magic"); page(id, "start"); } }, picture(s.cover), s.title, el("small", {}, `${got} of ${all} endings`));
    }));
    invite(() => mode === "shelf", () => [...$("cards").children].slice(0, 3));
  }

  // ---------- sets: missions, matching, what happened, act it out ----------
  const PLACES = ["farm", "jungle", "city", "feast", "magic", "snow"];
  function startSet(kind, trip) {
    show("tray", kind);
    window.LearnFlow.had(kind);
    const level = window.Learn.level(kind, 4);
    job = { kind, held: null, at: -1, of: hands[kind] || window.LearnFlow.on ? 3 : 5, places: shuffle(kind === "tell" ? PLACES.slice(0, 4) : PLACES) }; // Snow and dusk would muddle the weather he has to name.
    if (kind === "do") {
      const due = window.LearnBack.due("w"); // What he was shown another day goes first.
      const rank = (m) => Math.abs(m.l - level) * 3 + (saved.done[m.t] ? 4 : 0) - (asks(m).some((w) => due.includes(w)) ? 5 : 0) + Math.random();
      if (trip) Object.assign(job, { trip, of: trip.missions.length, missions: trip.missions.map((t) => MISSIONS.find((m) => m.t === t)) });
      else job.missions = MISSIONS.map((m) => [rank(m), m]).sort((a, b) => a[0] - b[0]).slice(0, job.of).map((p) => p[1]).sort((a, b) => a.l - b.l);
    }
    nextOne();
  }
  function nextOne() {
    window.Learn.unguide();
    job.at++;
    if (job.at >= job.of) return party(mode === "hide" ? "You found them all!" : hands[mode] && mode !== "act" ? "You heard them all!" : "You read them all!", () => startSet(job.kind));
    clearTimeout(idle);
    Object.assign(job, { miss: 0, guided: false, helped: false, step: 0, over: false, picked: null, held: null, want: "", shown: false, closing: false, easy: !hands[job.kind] && window.Learn.level(job.kind, 4) < (job.kind === "tell" ? 2 : 3) });
    pips(job.at, job.of);
    stage.clear();
    stage.setWorld(job.places[job.at], true);
    $("choices").replaceChildren();
    $("names").hidden = mode !== "match";
    $("hear").lastChild.textContent = mode === "match" || hands[mode] ? " Hear" : " Read to me";
    if (mode === "do") mission(job.missions[job.at]);
    else if (mode === "lines") linePage();
    else if (mode === "tell") tell();
    else if (mode === "act") actOut();
    else if (mode === "hide") hideAndSeek();
    else if (hands[mode]) listen();
    else match();
    fit();
  }
  function lineUp(names) {
    const room = Math.min(1.7, Math.max(1, (stage.W / names.length) / (stage.U * 1.35)));
    names.forEach((name, i) => {
      const word = name.replace(/^(big|small) /, "");
      stage.add(word, { still: true, name, x: (i + 0.5) / names.length * 0.88 + 0.06, z: (i % 2 ? 0.86 : 0.2) + Math.random() * 0.06, y: 2.5 + i * 0.8, scale: room * (name.startsWith("big ") ? 1.3 : name.startsWith("small ") ? 0.65 : 1) });
    });
  }
  function won() {
    if (job.over) return;
    job.over = true;
    clearTimeout(idle);
    if (job.kind === "do") {
      saved.done[job.mission.t] = 1;
      put("learn-read", saved);
    }
    const clean = !job.miss, alone = clean && (job.easy || !job.helped);
    stage.items.forEach((i) => ((i.glow = false), i.y < 0.1 && !i.hold && (i.vy = 4 + Math.random() * 2)));
    cheer(alone);
    if (!clean || !job.shown) window.Learn.grade(job.kind, clean, Logic.top(job.kind, standing(job.kind), 4), job.guided);
    if (clean && !job.shown && job.kind !== "tell") window.LearnBack.saw(job.kind, job.kind === "do" ? asks(job.mission) : job.words.map((w) => "w" + w), false);
    later(nextOne, 2300);
  }
  // Every second wrong try he is shown how: a hand does it slowly, then it is his turn. True when he is still here.
  async function teach(steps, ids = []) {
    window.LearnBack.saw(job.kind, ids, true); // It comes back tomorrow.
    const id = run, round = job.at;
    clearTimeout(idle);
    clearTimeout(timer); // Nothing else speaks while he is shown.
    job.guided = true;
    return (await window.Learn.guide(steps)) && id === run && round === job.at && !job.over;
  }
  const spot = (it) => it?.box && { x: it.box.x + it.box.w / 2, y: it.box.y + it.box.h / 2 };
  function cheer(alone) {
    sfx("win");
    stage.joy("confetti", 50, 1.7);
    stage.cheer();
    window.LearnFlow.yay();
    shout(alone || job.miss ? "★★" : "★"); // A slip or help costs nothing. One star is for a sentence he let the voice read.
    say(window.Learn.praise());
    window.Learn.award(alone || job.miss ? 2 : 1, { reads: 1 });
  }
  function wrong(it) {
    if (job.closing || window.Learn.hasty(it)) return;
    job.miss++;
    if (it) it.sqv = -5;
    if (job.miss > (!job.easy ? 2 : window.Learn.level(job.kind, 4) === 1 ? 0 : 1)) wave(); // However it goes, he finds it in the end.
    clearTimeout(idle);
    sfx("pop"); // Nothing scolds him: he hears what he touched, then what we are looking for.
    if (job.miss % 2 === 0) return void teach([{ say: it ? ["that", "is", "the", ...it.name.split(" ")] : [] }, ...way()], mode === "match" ? ["w" + job.want] : asks(job.mission)).then((here) => here && ask());
    pulse(mode === "match" ? $("names") : $("text"));
    window.Learn.saySeq(it ? ["that", "is", "the", ...it.name.split(" ")] : []).then((end) => {
      if (end !== "ended" || job.over) return;
      if (job.easy) ask();
      else if (job.miss > 1) line?.read(); // Second slip: hear it, then look again.
    });
  }

  // The words a mission is about, for learn-back.js.
  const asks = (m) => [...new Set(m.go.slice(1).map((n) => n.replace(/^(big|small) /, "")).filter((w) => by[w]).map((w) => "w" + w))];
  // What is still to be done, toy by toy.
  function way() {
    const find = (name) => stage.items.find((i) => i.name === name && !i.glow && !i.label), step = (it, name) => ({ at: () => spot(it), say: ["the", ...name.split(" ")], tap: () => it && (it.vy = 3) });
    if (mode === "match") { // The name first: later he has to take it himself.
      const tag = [...$("names").children].find((n) => n.textContent === job.want && !n.classList.contains("gone"));
      return [{ at: () => tag, tap: () => tag && pickTag(tag) }, step(stage.items.find((i) => i.w === job.want && !i.label), job.want)];
    }
    const [verb, ...names] = job.mission.go;
    if (verb === "all") return stage.items.filter((i) => names.includes(i.name) && !i.glow).map((i) => step(i, i.name));
    return (verb === "give" ? names : names.slice(job.step)).map((n) => step(find(n) || stage.items.find((i) => i.name === n), n));
  }

  // ---------- missions ----------
  function mission(m) {
    job.mission = m;
    setText(m.t);
    window.Learn.preload([m.t, ...tokens(m.t)]);
    lineUp(shuffle(Logic.helped("do", standing("do")) ? Logic.few(m) : m.s));
    job.ask = () => line.read();
    // Later he gets time to read it himself first.
    later(() => { job.helped = true; ask(); }, job.easy ? 700 : 9000);
  }
  function touch(it) {
    if (job.over || job.closing) return;
    const [verb, ...names] = job.mission.go;
    if (verb === "give") {
      // Dragging is the main way; tapping one and then the other also works.
      if (!job.held) {
        job.held = it;
        it.glow = true;
        sfx("pop");
      } else {
        const held = job.held;
        job.held = null;
        held.glow = false;
        if (held !== it) give(held, it, { x: held.x, z: held.z });
      }
      return;
    }
    if (it.glow) return;
    const right = verb === "all" ? names.includes(it.name) : it.name === names[job.step];
    if (!right) return wrong(it);
    it.glow = it.past = true;
    it.sqv = 6;
    sfx("note", job.step * 2);
    stage.burst(it.box.x + it.box.w / 2, it.box.y, "heart", 5);
    job.step++;
    const need = verb === "all" ? stage.items.filter((i) => names.includes(i.name)).length : names.length;
    if (job.step >= need) job.closing = true, later(won, 550);
  }
  function give(it, target, from) {
    const [verb, a, b] = job.mission.go;
    if (job.over || job.closing || verb !== "give") {
      Object.assign(it, from, { y: 0.4 });
      return true;
    }
    if (job.held) job.held.glow = false;
    job.held = null;
    if (job.easy && it.name === b && target?.name === a) [it, target] = [target, it]; // The pig may come to the hat.
    if (it.name === a && target?.name === b) {
      sfx("magic");
      if (it.kind === "food" && ["walk", "hop", "person", "swim", "fly"].includes(target.kind)) stage.eat(target, it);
      else {
        it.hold = { on: target, up: ((target.box?.h || stage.U) / stage.U) * 0.8 };
        target.sqv = 6;
        stage.burst(target.box.x + target.box.w / 2, target.box.y, "heart", 8);
      }
      job.closing = true;
      later(won, 700);
      return true;
    }
    Object.assign(it, from, { y: 0.6, vy: 2 });
    if (target) wrong(it.name === a || it.name === b ? target : it); // He hears the one that does not belong.
    return true;
  }

  // ---------- name match ----------
  // At first the names come to him one by one: printed large, said, and already in his hand. He finds the toy.
  // Then he picks the names himself, and up to level 2 a name is said when he takes it.
  function match() {
    setText("");
    const level = window.Learn.level("match", 4), s = standing("match");
    job.call = Logic.helped("match", s);
    const size = job.call ? ((s?.run || 0) < 2 ? 2 : 3) : level === 1 ? 3 : innerWidth < 700 ? Math.min(5, 3 + level) : 3 + level;
    const words = (job.words = window.LearnBack.bring("w", (id) => Logic.owners(list, id ? by[id.slice(1)].tier : level, size), (l) => l.map((w) => "w" + w),
      (id) => { const x = by[id.slice(1)]; return x && x.tier <= level && x.kind !== "sky" && !job.had?.has(id); })); // A word from an easier level comes with its own kind.
    words.forEach((w) => (job.had ||= new Set()).add("w" + w)); // Not twice in one set.
    lineUp(words);
    job.left = words.length;
    job.queue = shuffle(words);
    window.Learn.preload(words);
    $("names").classList.toggle("called", job.call);
    job.ask = () => {
      if (job.easy && !job.picked) pickTag($("names").querySelector(".name:not(.gone)")); // He can not read which one: it is handed to him.
      return job.easy ? window.Learn.saySeq(["find", "the", job.want]) : say(job.picked ? job.picked.textContent : Lines.match);
    };
    if (job.call) return callOne(700);
    $("names").replaceChildren(...job.queue.map((w) => tag(w)));
    if (job.easy || !job.at) ask();
  }
  function callOne(wait = 0) {
    const node = tag(job.queue.pop());
    $("names").replaceChildren(node);
    pickTag(node);
    pulse(node);
    fit();
    later(ask, wait);
  }
  function pickTag(node) {
    $("names").querySelectorAll(".picked").forEach((n) => n.classList.remove("picked"));
    job.picked = node;
    if (node) job.want = node.textContent;
    node?.classList.add("picked");
  }
  function tag(word) {
    let dropped = -1e9; // A mouse sends a click after a drag: that is not a new choice.
    const node = el("button", { class: "name", type: "button", onclick: () => performance.now() - dropped > 100 && take() }, word);
    const take = () => {
      if (node.classList.contains("gone")) return; // The click that ends a drag comes after its toy has the name.
      sfx("pop");
      pickTag(node);
      if (job.easy) clearTimeout(timer), ask(); // Now, and not once more in a moment.
    };
    node.addEventListener("pointerdown", (down) => {
      if (down.pointerType === "touch" && Math.max(down.width, down.height) > 110) return; // A palm.
      node.setPointerCapture(down.pointerId);
      const box = node.getBoundingClientRect();
      let ghost = null;
      const move = (e) => {
        if (!ghost && Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) > 10) {
          take();
          ghost = el("span", { class: "name ghost picked" }, word);
          Object.assign(ghost.style, { left: box.left + "px", top: box.top + "px", display: "grid", placeItems: "center" });
          document.body.append(ghost);
          node.style.opacity = 0.25;
        }
        if (ghost) ghost.style.transform = `translate(${e.clientX - down.clientX}px,${e.clientY - down.clientY}px) rotate(-4deg)`;
      };
      const up = (e) => {
        node.removeEventListener("pointermove", move);
        node.removeEventListener("pointerup", up);
        node.removeEventListener("pointercancel", up);
        node.style.opacity = "";
        if (!ghost) return;
        ghost.remove();
        dropped = performance.now();
        // The finger on a toy, or the name itself, held where he took it.
        const it = e.type === "pointerup" && (stage.hit(e.clientX, e.clientY) || stage.hit(box.left + box.width / 2 + e.clientX - down.clientX, box.top + box.height / 2 + e.clientY - down.clientY));
        if (it) owner(it);
      };
      node.addEventListener("pointermove", move);
      node.addEventListener("pointerup", up);
      node.addEventListener("pointercancel", up);
    });
    return node;
  }
  function owner(it) {
    if (job.over || it.label) return;
    const node = job.picked;
    if (!node) return job.easy ? say(it.w) : shake($("names"));
    if (node.textContent !== it.w) {
      if (!job.easy) pickTag(null);
      return wrong(it);
    }
    pickTag(null);
    node.classList.add("gone");
    it.label = it.w;
    it.past = true;
    it.vy = 5;
    sfx("note", job.at + 7 - job.left);
    say(it.w).then((end) => end !== "canceled" && window.Learn.cry(it.w));
    stage.burst(it.box.x + it.box.w / 2, it.box.y, "heart", 6);
    clearTimeout(idle);
    if (!--job.left) later(won, 900);
    else if (job.call) later(callOne, 1700);
    else if (job.easy) later(ask, 2200);
  }

  // ---------- read a line: he reads it first, then finds its picture (data/reading-lines.js) ----------
  const LOOK_FIND = ["look", "find", "it"];
  function linePage() {
    const level = window.Learn.level("lines", 3), q = window.ReadingLines.round(level, (job.before ||= []));
    job.before.push(q.pair);
    Object.assign(job, { q, easy: false });
    setText("");
    $("text").hidden = false;
    $("text").classList.add("long");
    job.nodes = q.words.map((w, i) => el("button", { class: "word", type: "button", onclick: () => { if (job.over) return; job.helped = true; readOut([w], [job.nodes[i]]); quiet(); } }, i ? w : w.toUpperCase()));
    $("text").replaceChildren(...job.nodes.flatMap((n, i) => [i ? " " : "", n]), ".");
    const nodes = job.nodes, mine = run, at = job.at, here = () => mine === run && job.at === at && !job.over;
    $("choices").replaceChildren(...q.three.map(([who, on], i) => el("button", { class: "big plain pic pair", type: "button", "aria-label": `${who} on a ${on}`, onclick: (e) => {
      if (!here()) return;
      if (i !== q.right) {
        if (window.Learn.hasty(e.currentTarget)) return;
        job.miss++;
        sfx("pop");
        shake(e.currentTarget);
        if (job.miss > 1) pulse($("choices").children[q.right], 3);
        readOut(q.words, nodes).then((end) => end === "ended" && here() && window.Learn.saySeq(LOOK_FIND));
        return quiet();
      }
      job.over = true;
      clearTimeout(idle);
      cheer(!job.miss && !job.helped);
      window.Learn.grade("lines", !job.miss, 3, job.helped && !job.miss);
      readOut(q.words, nodes);
      later(nextOne, 3400);
    } }, picture(who), picture(on))));
    window.Learn.preload([...q.words, ...LOOK_FIND]);
    job.ask = () => readOut(q.words, nodes); // The ear.
    // What to do, never what it says.
    const tell = () => window.Learn.saySeq(LOOK_FIND);
    function quiet() {
      remind((again) => { tell(); Path.point?.(again < 2 ? nodes : [$("hear")]); });
    }
    later(async () => {
      if (shown.lines) await tell();
      else {
        shown.lines = 1;
        put("learn-shown", shown);
        await window.Learn.guide([{ at: () => $("text"), say: ["look"], look: true }, { at: () => $("choices"), say: ["find", "it"], look: true }]);
      }
      if (here()) quiet();
    }, 600);
    fit();
  }

  // ---------- act it out: one word, and his finger makes the toy do it (act-play.js) ----------
  function actOut() {
    $("text").hidden = false;
    line = null;
    window.Learn.preload([...window.ActPlay.WORDS, ...window.ActPlay.PALS]);
    job.ask = play.ask;
    play.begin(window.Learn.level("act", 4), standing("act")?.run);
  }
  // ---------- same start and word drum: nothing to read, only to hear (sound-play.js) ----------
  function listen() {
    if (job.kind === "letter" && window.LearnFlow.out().includes("letter")) return menu(); // The recordings are gone.
    setText("");
    job.ask = ears.ask;
    ears.begin(job.kind, window.Learn.level(job.kind, 4), job.at === 0);
    const { lead, names } = ears.state;
    const spoken = names.filter((w) => w[0] !== "@");
    for (const w of names) if (w[0] === "@") window.Learn.preload([w[1]], { letter: w[1] });
    window.Learn.preload([lead, ...spoken, ...window.SoundPlay.ASK[job.kind]]);
    window.Learn.preload([lead], { slow: true });
  }
  function hideAndSeek() {
    setText("");
    job.ask = seek.ask;
    seek.begin(window.Learn.level("hide", 4));
    if (!window.Learn.settings.voice) $("choices").replaceChildren(el("span", { class: "wanted" }, picture(seek.state.want))); // Without a voice he sees whom to look for.
    window.Learn.preload([...seek.state.names, ...window.HidePlay.ASK]);
  }
  function acted(alone, clean) {
    if (job.over) return;
    job.over = true;
    cheer(alone);
    if (clean !== null) window.Learn.grade(job.kind, clean, mode === "act" ? window.ActPlay.top(window.Learn.level("act", 4), standing("act")?.run) : 4, job.guided);
    const p = mode === "hide" ? seek.state : mode === "act" || mode === "beats" ? null : ears.state;
    if (p && clean) window.LearnBack.saw(mode, [mode === "letter" ? "l" + p.sound : "w" + p.want], false);
    later(nextOne, 2300);
  }

  // ---------- sentences: the toys act, he tells it; or he tells it and they act ----------
  const spoken = (parts) => parts.map((p) => p.w || p);
  // What happened? He hears what he has built so far. At level 1 he hears it all, and then the word to find.
  const sayScene = () => window.Learn.saySeq(mode !== "tell" ? spoken(job.parts) : job.easy ? [...spoken(job.parts), job.parts[job.next]?.w].filter(Boolean) : spoken(job.parts).slice(0, job.next));
  const MOVES = {
    sleeps(it, dt) {
      it.rot += (1.3 - it.rot) * Math.min(1, dt * 14);
      it.y = Math.max(it.y, it.size * 0.24);
      it.vy = 0;
      if ((it.beat -= dt) < 0) {
        it.beat = 1;
        const p = stage.place(it);
        stage.burst(p.x, p.y - p.s * 0.6, "zed", 1);
      }
    },
    spins(it, dt) {
      it.whirl = 8;
      if (!stage.view && (it.beat -= dt * 6) < 0) Object.assign(it, { beat: 1, face: -it.face }); // The painted toy can only flip.
    },
    bounces: (it) => it.y <= 0 && (it.vy = 5.4),
    eats(it, dt) {
      if ((it.beat -= dt) > 0) return;
      const food = stage.items.find((x) => x.food);
      if (!food) return serve(it, job.thing); // More of the same, so that he can watch again.
      it.beat = 1.4;
      it.vy = 2.4;
      const size = it.size;
      stage.eat(it, food);
      it.size = size;
    },
    carries(it) {
      const to = 0.38 + 0.22 * Math.sin(it.t * 0.9);
      it.face = to > it.x ? -1 : 1;
      it.x = to;
      it.rot = Math.sin(it.t * 9) * 0.06;
    },
  };
  function serve(it, food) {
    it.beat = 1.6;
    const made = stage.add(food, { still: true, x: it.x - 0.13, z: 0.8, y: 1.2, pop: true, scale: 1.1 });
    if (made) made.food = true;
  }
  function perform(parts) {
    const by = Object.fromEntries(parts.filter((p) => p.is).map((p) => [p.is, p.w])), thing = by.eats || by.carries;
    stage.clear();
    const room = Math.min(1.5, stage.W / (stage.U * 3.4));
    const SCALE = { big: 1.25, small: 0.6 };
    const it = stage.add(by.who, { still: true, name: by.who, x: by.size ? 0.4 : 0.5, z: 0.62, y: 1.4, pop: true, scale: room * (SCALE[by.size] || 1) });
    // Big and small mean nothing alone: the other one stands by and watches.
    if (by.size) stage.add(by.who, { still: true, name: "twin", x: 0.84, z: 0.3, y: 1.8, pop: true, scale: room * SCALE[by.size === "big" ? "small" : "big"] }).act = stage.watch;
    // Room for the biggest toy and what it carries, also on a phone held sideways.
    const cast = [...stage.items], tall = ((stage.floor - 76) / stage.U) * 0.72 - (by.carries ? 0.9 : 0);
    const fits = Math.min(1, Math.max(0.6, tall) / Math.max(...cast.map((x) => x.size)));
    cast.forEach((x) => (x.size *= fits));
    const sky = by.sky === "dark" ? "moon" : by.sky;
    Object.assign(it, { beat: 1, sky: 0, act(dt) {
      MOVES[by.does](it, dt);
      if (sky && (it.sky -= dt) < 0) { // Weather passes; keep it while he thinks.
        it.sky = 15;
        stage.weather(sky);
      }
    } });
    job.thing = thing;
    if (by.eats) serve(it, thing);
    if (by.carries) {
      const load = stage.add(thing, { still: true, scale: 0.9 });
      load.hold = { on: it, get up() { return it.size * 0.86; } };
    }
  }
  // What happened? The toys act and he builds the sentence, word by word.
  function tell() {
    const parts = Logic.scene(window.Learn.level("tell", 4));
    Object.assign(job, { parts, next: 0, closing: false });
    $("hear").lastChild.textContent = " Hear";
    setText("");
    $("text").hidden = false;
    perform(parts);
    window.Learn.preload(spoken(parts));
    window.Learn.preload(Logic.SHOW.does.concat("eats", "carries"));
    $("choices").replaceChildren(...Logic.sceneTiles(parts).map((w) => el("button", { class: "name", type: "button", "data-w": w, onclick: (e) => place(w, e.currentTarget) }, job.easy && by[w] ? picture(w) : null, w)));
    fill();
    if (job.easy) later(sayScene, 900);
    remind(showNext);
  }
  const nextTile = () => [...$("choices").children].find((n) => n.dataset.w === job.parts[job.next]?.w && !n.classList.contains("gone"));
  // He hears it again while the gap swells; then, and at level 1 at once, the word for it lights up.
  function showNext(again) {
    sayScene();
    const gap = $("text").querySelector(".now");
    if (gap) pulse(gap);
    if (!again && !job.easy) return;
    job.shown = true;
    nextTile()?.classList.add("picked");
  }
  function fill() {
    while (typeof job.parts[job.next] === "string") job.next++; // The, in and the come by themselves.
    $("text").replaceChildren(...job.parts.flatMap((p, i) => [i ? " " : "", el("span", { class: !p.is ? "" : i < job.next ? "word lit" : "gap" + (i === job.next ? " now" : "") }, !p.is ? p : i < job.next ? p.w : "\u00a0")]), ".");
    fit();
  }
  function place(w, node) {
    if (job.over || job.closing) return;
    if (w !== job.parts[job.next].w) {
      if (window.Learn.hasty(node)) return;
      job.miss++;
      sfx("pop");
      shake(node);
      if (job.miss % 2 === 0) {
        const right = nextTile();
        return void teach([{ say: [w] }, { at: () => right, say: [job.parts[job.next].w], tap: () => right?.classList.add("picked") }], by[job.parts[job.next].w] ? ["w" + job.parts[job.next].w] : []).then((here) => here && remind(showNext));
      }
      window.Learn.saySeq(job.easy ? [w, job.parts[job.next].w] : [w, ...spoken(job.parts).slice(0, job.next)]);
      const gap = $("text").querySelector(".now");
      if (gap) pulse(gap);
      if (job.easy || job.miss > 1) nextTile()?.classList.add("picked");
      return void remind(showNext);
    }
    node.classList.remove("picked");
    node.classList.add("gone");
    sfx("note", job.next);
    job.next++;
    fill();
    if (job.next < job.parts.length) return remind(showNext), void window.Learn.saySeq(job.easy ? [w, job.parts[job.next].w] : [w]);
    job.next = job.parts.length;
    job.closing = true;
    const mine = run, at = job.at;
    later(won, 12000); // A sound that never comes must not hold him here.
    sayScene().then(() => mine === run && job.at === at && won());
  }
  // Make a show: change any gold word and the toys play it at once.
  function makeShow() {
    show("tray", "show");
    job = { kind: "show", parts: Logic.scene(4), open: -1 };
    $("names").hidden = true;
    pips(0, 0);
    $("hear").lastChild.textContent = " Read to me";
    stage.setWorld("farm", true);
    setText("");
    $("text").hidden = false;
    act();
  }
  function act() {
    perform(job.parts);
    drawShow();
    sayScene();
    remind(() => Path.point?.([...$("text").querySelectorAll(".pickable")]));
  }
  function drawShow() {
    $("text").replaceChildren(...job.parts.flatMap((p, i) => [i ? " " : "", p.is
      ? el("button", { class: "word pickable", type: "button", "aria-expanded": String(job.open === i), "aria-label": `Change ${p.w}`, onclick: () => { job.open = job.open === i ? -1 : i; sfx("pop"); say(p.w); drawShow(); } }, p.w)
      : el("span", {}, p)]), ".");
    const part = job.parts[job.open];
    const list = !part ? [] : part.is === "does" ? [...Logic.SHOW.does, "eats", "carries"] : Logic.SHOW[part.is];
    const six = shuffle(list.filter((w) => w !== part?.w)).slice(0, 6);
    $("choices").replaceChildren(...six.map((w) => el("button", { class: "name", type: "button", onclick: () => swap(w) }, ["who", "eats", "carries"].includes(part.is) ? picture(w) : null, w)));
    fit();
  }
  function swap(w) {
    const part = job.parts[job.open], had = job.parts.findIndex((p) => p.is === "eats" || p.is === "carries");
    part.w = w;
    if (part.is === "does") {
      if (had >= 0) job.parts.splice(had - 1, 2);
      if (w === "eats" || w === "carries") job.parts.splice(job.open + 1, 0, "the", { is: w, w: Logic.SHOW[w][Math.floor(Math.random() * 8)] });
    }
    job.open = -1;
    sfx("magic");
    window.Learn.award(0, { taps: 1 });
    act();
  }

  // ---------- my first book: one short sentence on every page, and only its last word is new ----------
  // Two pages are read to him. On the others the voice stops before the last word: he says it, and the toy tells him he is right.
  const BOOK = "cat dog pig cow duck frog bee bear fish bus car ball bird lion fox hat cake boat tree".split(" ");
  const OPENING = [["I", "see", "the"], ["Here", "is", "the"], ["Look", "at", "the"]];
  function firstBook() {
    show("tray", "book");
    $("names").hidden = true;
    $("choices").replaceChildren();
    $("hear").lastChild.textContent = " Read to me";
    job = { kind: "book", at: -1, of: 5, over: false, opening: OPENING[Math.floor(Math.random() * OPENING.length)], toys: shuffle(BOOK).slice(0, 5), places: shuffle(PLACES) };
    window.Learn.preload([...job.opening, ...job.toys, "I", "see", "you", "Aury"]);
    nextPage();
  }
  function bookLine(words) {
    line = null;
    $("text").hidden = false;
    $("text").classList.remove("long");
    job.nodes = words.map((w) => el("button", { class: "word", type: "button", onclick: () => tapWord(w, words.indexOf(w)) }, w));
    $("text").replaceChildren(...job.nodes.flatMap((n, i) => [i ? " " : "", n]), ".");
  }
  function tapWord(w, i) {
    if (job.turning) return;
    if (!job.over && w === job.want && job.at > 1) return turnPage(stage.items[0]); // The word he was asked for.
    if (!job.over) job.nag();
    readOut([w], [job.nodes[i]]);
  }
  // Every word lights up while it is said.
  async function readOut(words, nodes) {
    const id = run, mine = (job.reading = {});
    for (const [i, w] of words.entries()) {
      job.nodes.forEach((n) => n.classList.toggle("lit", n === nodes[i]));
      const end = await say(w);
      if (id !== run || job.reading !== mine) return "canceled";
      nodes[i].classList.remove("lit");
      if (end === "canceled") return end;
    }
    return "ended";
  }
  function nextPage() {
    job.at++;
    pips(Math.min(job.at, job.of - 1), job.of);
    stage.clear();
    if (job.at >= job.of) { // The last page sees him.
      job.over = true;
      job.turning = false;
      const words = ["I", "see", "you", "Aury"];
      bookLine(words);
      job.toys.forEach((w, i) => stage.add(w, { still: true, x: 0.1 + i * 0.2, z: i % 2 ? 0.8 : 0.3, y: 1.5 + i * 0.5 }));
      job.ask = () => readOut(words, job.nodes);
      job.ask();
      fit();
      return later(() => party("You read a book!", firstBook), 5000);
    }
    const w = job.toys[job.at], words = [...job.opening, w];
    stage.setWorld(job.places[job.at], true);
    job.want = w;
    job.turning = true; // Until the page is there and its reading begins, so that fast fingers skip nothing.
    bookLine(words);
    stage.add(w, { still: true, name: w, x: 0.5, z: 0.55, y: 2, pop: true, scale: 1.7 });
    const his = job.at > 1, last = job.nodes[words.length - 1];
    const read = (whole) => readOut(whole ? words : job.opening, job.nodes).then((end) => {
      const toy = stage.items[0];
      if (end !== "ended" || job.turning || !toy?.box) return end;
      if (!whole) pulse(last, 3); // Now you.
      toy.vy = 4; // Touch me, and the page turns.
      stage.burst(toy.box.x + toy.box.w / 2, toy.box.y, "heart", 5);
      return end;
    });
    job.nag = () => remind((again) => read(!his || again > 0));
    job.ask = () => (job.turning ? Promise.resolve("ended") : (job.nag(), read(true)));
    later(() => {
      job.turning = false;
      job.nag();
      read(!his);
    }, 700);
    fit();
  }
  function turnPage(it) {
    if (job.turning || job.over || it?.w !== job.want) return;
    job.turning = true;
    clearTimeout(idle);
    it.vy = 5;
    sfx("pop");
    stage.burst(it.box.x + it.box.w / 2, it.box.y, "heart", 6);
    readOut([job.want], [job.nodes.at(-1)]).then((end) => end !== "canceled" && window.Learn.cry(it.w));
    window.Learn.award(0, { reads: 1 });
    later(nextPage, 3000); // A cow takes her time.
  }

  // ---------- stories ----------
  function page(id, at) {
    const story = STORIES[id], p = story.pages[at];
    show("tray", "story");
    job = { kind: "story", helped: false, over: false };
    $("names").hidden = true;
    $("hear").lastChild.textContent = " Read to me";
    pips(0, 0);
    stage.clear();
    stage.setWorld(story.world);
    if (p.sky) stage.weather(p.sky);
    p.in.forEach((c, i) => {
      const [w, x, scale] = c.split(" ");
      stage.add(w, { still: true, x: +x, z: 0.42 + (i % 3) * 0.16, y: 1.6 + i * 0.7, scale: 1.25 * (scale || 1) });
    });
    setText(p.t, true);
    window.Learn.preload([p.t, ...tokens(p.t), ...(p.go || []).map((g) => g[0])]);
    // A choice shows the toy it speaks of, so he can choose without reading.
    const next = (label, to, i) => {
      const toy = tokens(label).filter((w) => by[w]).pop();
      // He can not read the two ways: the first touch says it, the next one takes it. Once read to him, one touch is enough.
      return el("button", { class: "big " + ["", "teal"][i % 2], type: "button", onclick: (e) => {
        const b = e.currentTarget;
        if (!b.heard) return (b.heard = true), sfx("pop"), pulse(b), void say(label);
        sfx("whoosh");
        page(id, to);
      } }, toy ? picture(toy) : null, label);
    };
    if (p.go) $("choices").replaceChildren(...p.go.map(([label, to], i) => next(label, to, i)));
    else {
      const [q, right, ...others] = p.ask;
      $("choices").replaceChildren(window.LearnFlow.way("star", "next", () => question(id, at, q, right, others), "next", "The end"));
    }
    // The page, then each choice while its button swells.
    job.ask = async () => {
      let end = await line.read();
      for (const b of $("choices").children) {
        if (end !== "ended") break;
        pulse(b);
        if (p.go && (end = await say(b.textContent)) === "ended") b.heard = true;
      }
      // Quiet for a while: the page once more, and the hand at the ways on.
      if (end === "ended" && mode === "story") remind(() => { job.ask(); Path.point([...$("choices").children]); });
      return end;
    };
    later(ask, 700); // Far more print than he can read yet: it is read to him, and each word lights up.
    fit();
  }
  function question(id, at, q, right, others) {
    const mine = run;
    let slips = 0;
    clearTimeout(timer);
    setText(q);
    job.ask = () => line.read();
    const wink = () => pulse($("choices").querySelector(`[aria-label="${right}"]`), Infinity);
    ask();
    remind(() => line.read());
    $("choices").replaceChildren(...shuffle([right, ...others]).map((w) =>
      el("button", { class: "big plain pic", type: "button", "aria-label": w, onclick: (e) => {
        if (mine !== run) return;
        if (w !== right) {
          sfx("pop");
          shake(e.currentTarget);
          if (++slips > 1) wink();
          remind(() => line.read());
          return void say(w).then((end) => end === "ended" && mine === run && line.read());
        }
        const ends = new Set(saved.ends[id] || []), fresh = !ends.has(at);
        saved.ends[id] = [...ends.add(at)];
        put("learn-read", saved);
        window.Learn.award(fresh ? 5 : 1, { reads: 1 });
        const story = STORIES[id], left = endings(story).length - ends.size;
        party(left ? `${left} more ${left === 1 ? "ending" : "endings"} to find!` : "You found every ending!", () => page(id, "start"));
      } }, picture(w))));
    fit();
  }
  function party(title, again) {
    const from = mode, linked = job?.trip;
    if (linked) window.Learn.trip.finish("read");
    show("party", mode);
    stage.fireworks(7);
    sfx("cheer");
    if (from !== "story") window.Learn.award(3);
    const moves = from === "act" ? window.ActPlay.WORDS.map((w, i) => el("button", { class: "name", type: "button", onclick: () => { say(w); play.all(i); } }, w)) : [];
    if (moves.length) {
      stage.clear();
      stage.tour = false;
      play.party(moves);
    }
    const id = run;
    say(window.Learn.praise()).then((end) => end === "ended" && id === run && play.all(0)); // One word goes first, so that he sees what they do.
    if (window.LearnFlow.after($("party"))) return fit();
    const way = window.LearnFlow.way, book = from === "story" || from === "book";
    if (!linked && !book) { // One arrow, into another game.
      $("party").replaceChildren(el("h2", { class: "sr" }, title), ...(moves.length ? [el("div", { class: "names-tray" }, ...moves)] : []));
      window.LearnFlow.onward($("party"), "read", () => startSet(mine()));
      return fit();
    }
    $("party").replaceChildren(el("h2", {}, title), ...(moves.length ? [el("div", { class: "names-tray" }, ...moves)] : []),
      el("div", { class: "row" },
        linked ? window.Learn.trip.link("read") : way(from === "story" ? "dragon" : "book", "again", again, "next", from === "story" ? "Read it again" : "Play again"),
        way(from === "story" ? "star" : "house", from === "story" ? "star" : "house", from === "story" ? shelf : menu, "plain", from === "story" ? "More stories" : "All reading")));
    fit();
    invited = Path.invite?.(() => mode === from && !$("party").hidden, () => [$("party").querySelector(".row .big")], () => window.Learn.saySeq(["again"]), 3000);
  }
  menu();
  window.OwnSounds.all().then(() => mode === "menu" && new URLSearchParams(location.search).has("menu") && !window.LearnFlow.on && !document.querySelector(".door") && menu()); // Now it is sure which sounds there are.
  // Read opens in a game. "?menu" opens the menu, "?rhyme" and the like that game.
  const asked = new URLSearchParams(location.search), wanted = [...asked.keys()].find((k) => TURNS.includes(k));
  const flow = () => window.LearnFlow.begin("read", Object.fromEntries(["rhyme", "start", "beats", "letter"].filter((k) => !window.LearnFlow.out().includes(k)).map((k) => [k, () => startSet(k)])));
  if (window.Learn.trip.asked) startSet("do", window.Learn.trip.get());
  else if (!asked.has("menu") && !(asked.has("flow") && flow())) {
    const go = () => startSet(wanted || mine());
    window.OwnSounds.all().then(go, go); // Which letter sounds there are decides which games there are.
  }
})();
