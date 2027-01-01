/* Spell: each word he builds is set loose in the world. */
(function () {
  "use strict";
  const { $, el, get, put, picture, sfx, say, saySeq, hush, shout, shake } = window.Learn;
  const { WORLDS, list, by, MIXES } = window.LearnWords;
  const Logic = window.LearnLogic, Lines = window.LearnLines;
  const LOOK = { farm: ["#a6e067", "#5b9c2b"], jungle: ["#4fc98e", "#1d7f53"], ocean: ["#5cc8f2", "#1f83b5"], city: ["#ffc93c", "#cf9210"], snow: ["#d9efff", "#8dbbdc"], feast: ["#ff9db3", "#d65a78"], space: ["#a9a5f5", "#5d57bd"], magic: ["#e6a3f2", "#a44fb8"] };
  const known = Logic.met(get("learn-spell", {}), get("aury-words", {})), sounds = get("learn-sounds", {}), today = Logic.today;
  for (const c in sounds) if (!Array.isArray(sounds[c])) delete sounds[c]; // Broken entries start again.
  const mixes = get("learn-mixes", {});
  let mode = "menu", run = 0, quest = null, typed = "", timer = 0, idle = 0, missed = null, touched = false, invited = null;
  const Path = window.LearnPath, shown = get("learn-shown", {}); // Which games a hand has shown him once.

  const stage = window.LearnStage.create($("stage"), {
    world: "farm", sound: sfx, onplace: window.Learn.ambience,
    // Letter catch plays on the stage itself; everywhere else the toys answer by themselves.
    ondown: (p, it) => (mode === "road" ? (it?.press && road.push(), true) : mode === "catch" && (play.touch({ ...p, it }, asleep()), true)),
    spots: () => (mode === "catch" ? play.spots() : mode === "road" ? road.spots() : null),
    paint: (c, _, dt) => mode === "catch" && (play.tick(dt), play.flat(c)),
    paint3: (v, _, dt) => mode === "catch" && (play.tick(dt), play.solid(v)),
    paintOver: (c, _, dt) => (mode === "road" ? road.frame(c, dt) : mode === "catch" && play.over(c)),
    paintOver3: (c, _, dt) => (mode === "road" ? road.frame(c, dt) : mode === "catch" && play.over(c)),
    ontap(it) {
      window.Learn.meet(it);
      it.label = it.w;
      clearTimeout(it.off);
      it.off = setTimeout(() => (it.label = ""), 1800);
    },
    onbubble: () => {
      if (quest) stage.wobble(), say(quest.word);
    },
    onmix(a, b, c, made) {
      mixes[c] = true;
      put("learn-mixes", mixes);
      if (made) made.label = c;
      setTimeout(() => made && (made.label = ""), 3500);
      if (mode === "magic") {
        shout(c, `${a} + ${b}`);
        say(Lines.mix);
        window.Learn.award(1);
        keep();
      }
    },
  });
  const later = (fn, ms) => {
    const id = run;
    clearTimeout(timer);
    timer = setTimeout(() => id === run && fn(), ms);
  };
  // A page opened by a link stays silent until it is touched: what he missed is said at that first touch.
  const tellHim = (tell) => tell().then((end) => ((missed = end === "failed" ? tell : null), end));
  const asleep = () => !!missed && !touched;
  for (const e of ["pointerup", "keyup"]) addEventListener(e, (event) => {
    const tell = missed, id = run, at = quest?.at;
    touched = true;
    if (mode === "magic" && event.target.closest?.("#stage")) return; // The toy he taps says its own name first.
    missed = null;
    if (tell && (mode === "catch" || mode === "road")) return void tellHim(tell);
    // A first touch on a letter names that letter, and then he hears what to do.
    const still = { quest: () => quest?.open && quest.at === at, swap: () => job?.open, magic: () => !typed && !aim }[mode];
    if (tell && still) setTimeout(() => id === run && still() && (again(), tellHim(tell)), event.target.closest?.(".tile, .slot, .idea, .key") || e === "keyup" ? 900 : 0);
  });
  // The first half of level 1: the letters stand in their slots and he finds the same ones. See LearnLogic.helped.
  const standing = () => window.Learn.standing("spell"), helped = () => Logic.helped("spell", standing()), size = () => (helped() || window.LearnFlow.on ? 4 : 6);
  // He asked to hear it, or hears it only now: the waiting starts over, so that help never talks over it.
  const again = () => (mode === "quest" ? quest?.open && nudge() : mode === "swap" && job?.open && patience());
  // He waits: help(0), help(1) ... come one after the other until he does something. After four they come only now and then.
  function waits(same, help, ms, round = 0) {
    clearTimeout(idle);
    const id = run;
    idle = setTimeout(() => {
      if (id !== run || !same()) return;
      const away = asleep() || document.hidden;
      if (!away) help(Math.min(round, 3));
      waits(same, help, ms, away ? round : round + 1);
    }, round < 4 ? ms : Math.max(ms, 25000));
  }
  const pageBar = window.Learn.shell({
    page: "spell",
    skills: [["spell", "Spelling level", 4], ["catch", "Letter catch level", 4], ["road", "Letter road level", 3], ["switch", "Switch level", 3]],
    back: () => (mode === "menu" ? false : (menu(), true)),
  });
  const fit = window.Learn.fit(stage, pageBar, [$("quest"), $("catch"), $("road"), $("swap"), $("magic"), $("party")]);
  // Every second wrong try he is shown how: a hand does it slowly, then it is his turn.
  let guided = false;
  function teach(steps, ids = []) {
    const id = run;
    window.LearnBack.saw(mode === "quest" ? "spell" : mode, ids, true); // It comes back tomorrow.
    clearTimeout(idle);
    guided = true;
    return window.Learn.guide(steps).then((end) => end && id === run);
  }
  function grade(skill, clean, max) {
    window.Learn.grade(skill, clean, max, guided);
    guided = false;
  }
  function show(name) {
    run++;
    guided = false;
    window.Learn.unguide();
    play.stop();
    road.stop();
    invited?.();
    Path.away?.();
    clearTimeout(timer);
    clearTimeout(idle);
    missed = null;
    hush();
    mode = name;
    stage.tour = name === "menu" || name === "party";
    for (const id of ["menu", "quest", "catch", "road", "swap", "magic", "party"]) $(id).hidden = id !== name;
    document.documentElement.dataset.ready = name === "menu" ? "menu" : "spell";
    document.body.classList.toggle("typing", name === "magic");
    document.querySelectorAll(".ghost, .shout, .fact").forEach((n) => n.remove());
    fit();
  }

  // ---------- for a child alone: the first time a hand shows the way ----------
  async function first(game, steps) {
    if (shown[game] || mode !== game) return false;
    shown[game] = 1;
    put("learn-shown", shown);
    const id = run;
    clearTimeout(idle);
    await window.Learn.guide(steps);
    if (id !== run) return false;
    again();
    return true;
  }
  // While he stays on this screen: after a quiet while the hand shows where to touch.
  function invite(targets, start, wait, speak, trace) {
    const at = mode, id = run;
    invited?.();
    invited = Path.invite?.(() => id === run && mode === at, targets, speak, start, wait, trace);
  }
  const onStage = (it, up = 0.45) => () => { const o = stage.place(it); return { x: o.x, y: o.y - o.s * up }; };
  // The hand on the menu goes to what suits him next, else to what he has not played for longest.
  const DOORS = { build: "openBuild", catch: "openCatch", road: "openRoad", switch: "openSwitch", spell: "worlds" };
  function suited() {
    const door = (k) => (k === "spell" ? $("worlds").firstElementChild : $(DOORS[k])), week = get("learn-week", {});
    const open = Object.keys(DOORS).filter((k) => door(k) && !door(k).hidden), next = window.LearnFlow.next()?.k;
    const last = (k) => Math.max(0, ...Object.keys(week).filter((d) => week[d]?.[k]).map(Number));
    const card = door(open.includes(next) ? next : [...open].sort((a, b) => last(a) - last(b))[0]);
    return card;
  }
  // A touched picture says its name, then opens.
  const opens = (word, go) => () => { sfx("magic"); Path.named(say, word, go); };

  // ---------- start screen ----------
  const count = (world) => list.filter((x) => x.world === world && known[x.w]).length;
  function menu() {
    window.LearnFlow.stop();
    show("menu");
    quest = null;
    stage.clear();
    // Letter catch opens with three words he can spell by ear, Switch when he spells well.
    $("openCatch").hidden = toys().length < 3;
    $("openSwitch").hidden = !window.LearnPath.ready(path().build);
    stage.setWorld("farm");
    ["cow", "duck", "rabbit", "tree", "tractor", "balloon"].forEach((w, i) => stage.add(w, { x: 0.1 + i * 0.16, y: 2 + i * 0.7 }));
    $("trip").replaceChildren(); // The daily adventure rests: its missions were read aloud before he tried.
    const back = Logic.waiting(known, by, today());
    $("openFriends").hidden = back.length < 3;
    $("openFriends").onclick = opens("teddy", () => startQuest(by[back[0]].world, "", back.slice(0, size()), Lines.friends));
    $("worlds").replaceChildren(...Object.entries(WORLDS).map(([key, w]) => {
      const all = list.filter((x) => x.world === key).length, got = count(key);
      return el("button", { class: "card", type: "button", style: `--c:${LOOK[key][0]};--d:${LOOK[key][1]}`, onclick: opens(w.cover, () => startQuest(key)) },
        picture(w.cover), w.name, el("small", {}, `${got} of ${all} words`), el("span", { class: "meter" }, el("i", { style: `width:${(got / all) * 100}%` })));
    }));
    window.LearnFlow.lay?.($("menu"), suited());
    $("menu").scrollTop = 0;
    invite(() => [suited()], 700, 9000, () => saySeq(["tap", "a", "picture"]));
  }
  // The game that suits him next: the one he has not had for longest, and in "spell" the world he has not had for longest.
  function mine() {
    const can = ["spell", "road", toys().length >= 3 && "catch", window.LearnPath.ready(path().build) && "switch"].filter(Boolean);
    return window.LearnFlow.turn(can);
  }
  function playNext(k) {
    if (k === "road") startRoad();
    else if (k === "catch") startCatch();
    else if (k === "switch") startSwitch();
    else startQuest(window.LearnFlow.turn(Object.keys(WORLDS).map((w) => "world:" + w)).slice(6));
    window.LearnFlow.had(k);
  }
  const onward = () => window.LearnFlow.onward($("party"), "spell", () => playNext(mine()));

  // ---------- a quest: six words that fill one world, four while he is helped ----------
  function learned(word, clean, matched = quest?.help) {
    // Matching is not yet knowing: such a word comes back tomorrow, however often he matched it.
    known[word] = Logic.remember(matched ? { n: known[word]?.n } : known[word], clean, today());
    put("learn-spell", known);
    if (!matched) window.LearnKnow.saw({ ["s:" + word]: [+!!clean, 1, ""] });
    const done = get("aury-words", {});
    done[word.toUpperCase()] = true;
    put("aury-words", done);
  }
  // Their pictures are hard to tell: a lumpy sun, and a rat that looks like the mouse. They come later.
  const HARD_TO_SEE = ["sun", "rat"];
  function startQuest(world, first, only, hello) {
    show("quest");
    window.LearnFlow.had("world:" + world);
    stage.clear();
    stage.setWorld(world);
    const level = window.Learn.level("spell", 4);
    let words = Logic.quest(list.filter((x) => x.world === world && (!helped() || x.w.length < 5) && (level > 2 || !HARD_TO_SEE.includes(x.w))), known, level, size(), Math.random, today(), Logic.tricky(sounds)).map((x) => x.w);
    if (only) words = [...only];
    else if (first) words = [first, ...words.filter((w) => w !== first)].slice(0, size());
    quest = { world, words, at: -1, clean: 0, hello: hello || (level === 1 ? Lines.spell : "") };
    window.Learn.preload(words);
    window.Learn.preload(words, { slow: true });
    for (const c of new Set(words.join(""))) window.Learn.preload([c], { letter: c });
    nextWord();
  }
  function startTrip() {
    const t = window.Learn.trip.get();
    startQuest(by[t.pals[0]].world, "", [...t.back, ...t.words]); // Old friends first, to warm up.
    quest.trip = true;
  }
  function pips() {
    $("pips").setAttribute("aria-label", `Word ${quest.at + 1} of ${quest.words.length}`);
    $("pips").replaceChildren(...quest.words.map((_, i) => el("i", { class: i < quest.at ? "on" : i === quest.at ? "now" : "" })));
  }
  // Browsers send a click only for the first finger. A resting thumb can own that click.
  let finger = null;
  function letterTap(take) {
    let touch = false;
    return {
      onpointerdown(e) {
        touch = e.pointerType === "touch";
        if (!touch || Math.max(e.width, e.height) > 110 || (finger && e.timeStamp - finger.since < 400)) return;
        finger = { id: e.pointerId, since: e.timeStamp, x: e.clientX, y: e.clientY };
      },
      onpointercancel(e) { if (finger?.id === e.pointerId) finger = null; },
      onpointerup(e) {
        if (finger?.id !== e.pointerId) return;
        const f = finger; finger = null;
        if (e.timeStamp - f.since < 1000 && Math.hypot(e.clientX - f.x, e.clientY - f.y) < 16) take(e);
      },
      onclick(e) { if (!touch || !e.detail) take(e); }, // Mouse, keyboard and assistive activation.
    };
  }
  function nextWord() {
    quest.at++;
    if (quest.at >= quest.words.length) return party();
    const word = quest.words[quest.at], level = window.Learn.level("spell", 4), help = helped();
    Object.assign(quest, { word, help, pos: 0, miss: 0, here: 0, peeked: false, shown: false, open: false, slips: new Set(), told: new Set() });
    pips();
    stage.setBubble(word, 0);
    $("quest").classList.toggle("first", help && word.length < 5); // Bigger tiles, while they fit.
    $("peek").hidden = help; // Nothing is hidden, so there is nothing to peek at.
    const least = help ? 3 : 5;
    $("slots").style.setProperty("--n", Math.max(word.length, least));
    let n = 0;
    $("slots").replaceChildren(...Logic.chunks(word).map((c) => el("span", { class: "team" }, ...[...c].map(() => el("span", { class: "slot", "data-i": n++ })))));
    const letters = Logic.tiles(word, help ? 0 : level);
    $("tiles").style.setProperty("--n", Math.min(Math.max(letters.length, least), innerWidth < 700 ? 7 : 14));
    $("tiles").replaceChildren(...letters.map((c) => el("button", { class: "tile" + ("aeiou".includes(c) ? " vowel" : ""), type: "button", "aria-label": `Letter ${c}`, "data-c": c, ...letterTap((e) => choose(c, e.currentTarget)) }, c)));
    fit();
    const hello = quest.at ? "" : quest.hello;
    tellHim(async () => (quest?.word !== word ? "canceled" : saySeq([...(hello ? [hello] : []), ...task()]))).then((end) => {
      if (end !== "ended" || quest?.word !== word || quest.pos || quest.miss) return;
      const c = word[0];
      first("quest", [{ at: () => [...$("tiles").children].find((t) => t.dataset.c === c), say: find(c, word), tap: hint }, { at: () => slots()[0], say: [], tap: hop }]);
    });
    // He hears the word and tries. It is never shown before: it stands there when he has built it.
    quest.open = true;
    mark();
    nudge();
  }
  const slots = () => [...$("slots").querySelectorAll(".slot")];
  function mark() {
    slots().forEach((s, i) => {
      s.classList.toggle("in", i < quest.pos);
      s.classList.toggle("now", i === quest.pos);
      s.textContent = i < quest.pos ? quest.word[i] : "";
    });
  }
  // What he hears: the word. A letter only as help, by its sound, and only once somebody has recorded that sound.
  const voiced = (c) => window.OwnSounds.names().includes(window.LearnPath.heard(c)), find = (c, word) => (voiced(c) ? ["find", "@" + c] : [word]), task = () => [quest.word];
  // He waits: first the word again, slowly, and its place hops. Then, and at once while he is helped, the letter itself.
  function nudge() {
    const { word, pos, help } = quest;
    waits(() => quest?.open && quest.word === word && quest.pos === pos, (round) => {
      if (help || round) return point();
      Path.point?.([slots()[quest.pos]]);
      hop();
      say(word, { slow: true });
    }, help ? 7000 : 10000);
  }
  const hop = () => slots()[quest.pos].parentElement.animate?.([0, -14, 0, -7, 0].map((y) => ({ transform: `translateY(${y}px)` })), 600);
  // The letter he needs: its tile waves and he hears its name.
  function point() {
    quest.shown ||= !quest.help;
    quest.told.add(teamAt(quest.pos));
    hop();
    hint();
    Path.point?.([$("tiles").querySelector(".hint")]);
    saySeq(find(quest.word[quest.pos], quest.word));
  }
  function fly(text, from, to, ms) {
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    const g = el("span", { class: "tile ghost" + ("aeiou".includes(text) ? " vowel" : "") }, text);
    Object.assign(g.style, { left: a.left + "px", top: a.top + "px", width: a.width + "px", height: a.height + "px", display: "grid", placeItems: "center", fontSize: a.width * 0.7 + "px" });
    document.body.append(g);
    const dx = b.left - a.left, dy = b.top - a.top;
    const go = g.animate([{ transform: "none" }, { transform: `translate(${dx * 0.5}px,${dy * 0.5 - 70}px) rotate(${dx > 0 ? 160 : -160}deg) scale(1.15)` }, { transform: `translate(${dx}px,${dy}px) rotate(${dx > 0 ? 360 : -360}deg)` }], { duration: ms, easing: "cubic-bezier(.4,0,.5,1)" });
    go.onfinish = go.oncancel = () => g.remove();
  }
  function choose(c, tile) {
    if (mode !== "quest" || !quest?.open) return;
    const want = quest.word[quest.pos];
    if (c !== want) {
      if (window.Learn.hasty(c)) return;
      quest.miss++;
      quest.here++;
      quest.slips.add(teamAt(quest.pos));
      sfx("tap"); // Nothing scolds him.
      if (tile) shake(tile);
      slots()[quest.pos].dataset.g = want; // Now it stands faintly in its place.
      // Every wrong letter brings help to see and to hear: at first the letter itself, later the word again before that.
      if (quest.here % 2 === 0) {
        const c = quest.word[quest.pos], place = slots()[quest.pos];
        quest.shown ||= !quest.help;
        quest.told.add(teamAt(quest.pos));
        window.Learn.award(0, { taps: 1 });
        const right = () => [...$("tiles").children].find((t) => t.dataset.c === c && !t.classList.contains("gone"));
        return void teach([{ at: right, say: find(c, quest.word), tap: hint }, { at: () => place, say: [], tap: hop }], ["l" + c]).then((here) => here && nudge());
      }
      if (quest.here > 1 || window.Learn.level("spell", 4) === 1) point();
      else hop(), say(quest.word, { slow: true });
      nudge();
      window.Learn.award(0, { taps: 1 });
      return;
    }
    tile ||= [...$("tiles").children].find((t) => t.dataset.c === c && !t.classList.contains("gone"));
    const slot = slots()[quest.pos];
    $("tiles").querySelectorAll(".hint").forEach((t) => t.classList.remove("hint"));
    fly(c, tile, slot, 260);
    tile.classList.add("gone");
    sfx("note", quest.pos);
    quest.pos++;
    quest.here = 0;
    const box = slot.getBoundingClientRect();
    stage.beam(box.left + box.width / 2, box.top);
    stage.setBubble(quest.word, quest.pos / quest.word.length);
    mark();
    window.Learn.award(0, { taps: 1, correct: 1 });
    if (quest.pos < quest.word.length) {
      say(c, { letter: c });
      nudge();
    } else {
      quest.open = false;
      later(finish, 420);
    }
  }
  // Which sound of the word a letter belongs to: in "ship", s and h are both sound 0.
  const teamAt = (pos) => [...$("slots").children].findIndex((t) => t.querySelector(`[data-i="${pos}"]`));
  function hint() {
    [...$("tiles").children].find((t) => t.dataset.c === quest.word[quest.pos] && !t.classList.contains("gone"))?.classList.add("hint");
  }
  function finish() {
    const word = quest.word, clean = quest.miss === 0 && !quest.peeked;
    const made = stage.popBubble();
    if (made) made.vy = 1;
    sfx("win");
    stage.cheer();
    if (!stage.spellOut(Logic.chunks(word))) shout(Logic.chunks(word));
    window.LearnFlow.yay(true); // Beside the word, which stays readable.
    say(word).then((end) => end !== "canceled" && window.Learn.cry(word));
    const good = quest.miss < 2 && !quest.peeked;
    learned(word, good, quest.help || (good && quest.shown));
    Logic.chunks(word).forEach((c, i) => {
      if (quest.told.has(i) && !quest.slips.has(i)) return; // Shown, so neither right nor wrong.
      const s = (sounds[c] ||= [0, 0]);
      s[quest.slips.has(i) ? 1 : 0]++;
      if (s[0] + s[1] > 12) sounds[c] = s.map((n) => n / 2); // What he does lately counts most.
    });
    put("learn-sounds", sounds);
    if (clean) quest.clean++;
    window.Learn.award(2, { words: 1 }); // However he got there: help costs him nothing.
    if (!clean || !quest.shown) grade("spell", clean, Logic.top("spell", standing(), 4)); // Shown it: that says nothing about what he knows.
    later(nextWord, 2700);
  }
  // The toys he made: each one hops, spells its name and says it.
  const NAME = window.LetterPlay.NAME, face = (w) => (w === NAME ? "rocket" : w), written = (w) => (w === NAME ? "Aury" : w);
  let naming = null; // The latest tap; an older one leaves the lights alone.
  const friends = (words) => el("div", { class: "names" }, ...words.map((w) => el("button", { class: "friend", type: "button", async onclick(e) {
    const letters = [...e.currentTarget.querySelectorAll("b")], light = (at) => letters.forEach((b, i) => b.classList.toggle("lit", i === at || at === "all"));
    const toy = stage.items.find((i) => i.w === face(w));
    if (toy) toy.vy = 4;
    const mine = (naming = {}), id = run;
    document.querySelectorAll(".friend b.lit").forEach((b) => b.classList.remove("lit"));
    // Each letter lights up while its name is said, and also when the sound is off.
    for (const [i, c] of [...w].entries()) {
      light(i);
      const [end] = await Promise.all([say(c, { letter: c }), new Promise((done) => setTimeout(done, 350))]);
      if (mine !== naming || id !== run) return; // Another tap, or he left.
      if (end === "canceled") return light();
    }
    light("all");
    await say(w);
    if (mine === naming) light();
  } }, picture(face(w)), ...[...written(w)].map((c) => el("b", {}, c)))));
  function party() {
    const { world, words } = quest;
    stage.setBubble("");
    show("party");
    stage.fireworks(8);
    window.Learn.award(3);
    sfx("cheer");
    const linked = quest.trip, flow = window.LearnFlow.on;
    if (linked) window.Learn.trip.finish("spell");
    say(Lines.quest).then((end) => end === "ended" && !flow && mode === "party" && say(Lines.secret));
    if (window.LearnFlow.after($("party"))) return fit();
    if (!linked) {
      $("party").replaceChildren(el("h2", { class: "sr" }, `You made the ${WORLDS[world].name}!`), friends(words));
      onward();
      return fit();
    }
    $("party").replaceChildren(
      el("h2", {}, linked ? "Your friends are ready!" : `You made the ${WORLDS[world].name}!`),
      friends(words),
      el("div", { class: "row" },
        linked ? window.Learn.trip.link("spell") : window.LearnFlow.way(WORLDS[world].cover, "again", () => startQuest(world), "next", "More words"),
        window.LearnFlow.way("wand", "wand", () => magic(true), "teal", "Play in this world"),
        window.LearnFlow.way("star", "star", menu, "plain", "Worlds")));
    fit();
    $("party").querySelector(".big").focus({ preventScroll: true });
    invite(() => [$("party").querySelector(".row .big")], 3000);
  }

  // ---------- letter catch: the game itself is in letter-play.js ----------
  const path = () => get("learn-path", {}) || {}, toys = () => { const own = window.OwnSounds.names(), fit = window.LearnPath.able(window.LearnPath.NOUNS.flat(), path(), own); return list.filter((x) => fit.includes(x.w) && x.w.length === window.LearnPath.sounds(x.w).length); }; // One letter for each sound.
  let named = get("learn-name", 0); // From memory, so it holds without storage too.
  const play = window.LetterPlay.game({
    stage, sfx, say, guide: teach, bring: window.LearnBack.bring, cry: window.Learn.cry, capitals: () => window.Learn.settings.capitals,
    tell: (t) => tellHim(t).then((end) => (end === "ended" && catchSteps() && first("catch", catchSteps()), end)),
    prompt: (text) => (($("catchPrompt").textContent = text), $("catchPrompt").classList.toggle("sr", window.Learn.settings.voice && text.includes(" "))),
    pips(at, of) {
      $("catchPips").setAttribute("aria-label", `Word ${at + 1} of ${of}`);
      $("catchPips").replaceChildren(...Array.from({ length: of }, (_, i) => el("i", { class: i < at ? "on" : i === at ? "now" : "" })));
    },
    tapped: (right) => window.Learn.award(0, { taps: 1, ...(right ? { correct: 1 } : {}) }),
    calm: () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    letters: () => window.LearnPath.met(path()).filter((l) => l.length === 1).join(""),
    named: () => named,
    caught(word, miss) {
      if (word === NAME) { // His name is no word of the book and says nothing about his level.
        if (!miss) put("learn-name", ++named);
        guided = false;
        return window.Learn.award(2);
      }
      // A word that already has its day for spelling keeps it: catching proves less.
      caught.add(word);
      if (!known[word]?.due) learned(word, miss < 2, true);
      window.Learn.award(2, { words: 1 });
      grade("catch", !miss, window.LetterPlay.LEVELS);
    },
    done: caughtAll,
  });
  // The letter that comes next, and the car it rides in.
  function catchSteps() {
    const q = play.state, i = q?.full.indexOf(false), l = q?.letters.find((x) => x.to < 0 && x.c === q.word[i]);
    return l && !q.busy && !q.miss && !i ? [{ at: onStage(l.it), say: q.name ? [] : find(l.c, q.word), tap: () => (l.up = 1) }, { at: () => onStage(play.seat(i))(), tap: () => (q.cars[i].up = 1) }] : null;
  }
  // A resting thumb must not block him: the stage hears only the first finger.
  $("stage").addEventListener("pointerdown", (e) => mode === "catch" && !e.isPrimary && play.touch({ x: e.clientX, y: e.clientY, it: stage.hit(e.clientX, e.clientY) }, asleep()));
  const caught = new Set(); // Today's catch goes to the back of the line, so new words come.
  // The first game of all begins with his own name; later "My name" does.
  function startCatch(mine = !named) {
    show("catch");
    quest = null;
    stage.clear();
    stage.setWorld(["farm", "magic", "jungle"][Math.floor(Math.random() * 3)]);
    const level = window.Learn.level("catch", window.LetterPlay.LEVELS), words = window.LetterPlay.words(toys(), { ...known, ...Object.fromEntries([...caught].map((w) => [w, { ...known[w], due: Infinity }])) }, level);
    if (mine || !words.length) words.splice(0, words.length, NAME, ...words.slice(0, 2));
    window.Learn.preload(words);
    play.start(words, level);
    fit();
    invite(() => { const q = play.state, i = q?.full.indexOf(false), l = q?.letters.find((x) => x.to < 0 && x.c === q.word[i]); return l && !q.busy ? [onStage(l.it), onStage(play.seat(i))] : []; }, 9000, 12000, undefined, true);
  }
  function caughtAll(words) {
    show("party");
    words.forEach((w, i) => stage.add(face(w), { x: 0.2 + i * 0.3, y: 2 + i * 0.6 }));
    stage.fireworks(8);
    window.Learn.award(3);
    sfx("cheer");
    say(window.Learn.praise());
    if (window.LearnFlow.after($("party"))) return fit();
    $("party").replaceChildren(el("h2", { class: "sr" }, "Every letter found its place!"), friends(words));
    window.LearnFlow.yay(true); // Beside the word, which stays readable.
    onward();
    fit();
  }

  window.Pull?.quiet(); // The page keeps still under his hands; its lists still scroll.
  // ---------- letter road: his finger drives a car along a big letter (road-play.js) ----------
  // The first road a hand drives; when he waits it points along the way.
  function tellRoad(t) {
    const q = road.state, waited = q?.idle > 5;
    return tellHim(t).then((end) => {
      if (end !== "ended" || mode !== "road" || road.state !== q || !q || q.over) return end;
      if (!shown.road) { shown.road = 1; put("learn-shown", shown); road.show(true); }
      else if (waited) { const path = q.roads[q.s], from = Math.round(q.i); Path.point?.([0, 0.5, 1].map((k) => { const [x, y] = road.out(path[Math.round(from + (path.length - 1 - from) * k)]); return { x, y }; }), true); }
      return end;
    });
  }
  const road = window.RoadPlay.game({
    stage, sfx, say, guide: teach, demo: window.Learn.guide, bring: window.LearnBack.bring, tell: tellRoad, cry: window.Learn.cry,
    met: () => window.LearnPath.met(path()), voiced: (c) => window.OwnSounds.names().includes(window.LearnPath.heard(c)),
    prompt: (text) => (($("roadPrompt").textContent = text), $("roadPrompt").classList.toggle("sr", window.Learn.settings.voice)),
    pips(at, of) {
      $("roadPips").setAttribute("aria-label", `Letter ${at + 1} of ${of}`);
      $("roadPips").replaceChildren(...Array.from({ length: of }, (_, i) => el("i", { class: i < at ? "on" : i === at ? "now" : "" })));
      fit();
    },
    wrote(c, clean, mine) {
      if (clean && !guided) window.LearnBack.saw("road", ["l" + c], false);
      window.Learn.award(2, { taps: 1, correct: 1 });
      if (!mine && (guided || clean !== null)) grade("road", !!clean, window.RoadPlay.LEVELS);
      guided = false;
    },
    done: drove,
  });
  $("stage").addEventListener("pointerdown", (e) => mode === "road" && road.down(e.pointerId, e.clientX, e.clientY, Math.max(e.width || 0, e.height || 0)));
  addEventListener("pointermove", (e) => mode === "road" && road.move(e.pointerId, e.clientX, e.clientY));
  for (const e of ["pointerup", "pointercancel"]) addEventListener(e, (event) => mode === "road" && road.lift(event.pointerId, event.type === "pointercancel"));
  // The first road of all is his own name.
  function startRoad() {
    show("road");
    quest = null;
    stage.clear();
    stage.setWorld(["city", "farm", "snow"][Math.floor(Math.random() * 3)]);
    const mine = !get("learn-road", 0);
    window.Learn.preload(["follow", "the", "me"]);
    road.start(window.Learn.level("road", window.RoadPlay.LEVELS), mine);
    fit();
  }
  function drove(words, mine) {
    if (mine) put("learn-road", 1);
    show("party");
    words.forEach((w, i) => stage.add(face(w), { x: words.length > 1 ? 0.2 + i * 0.3 : 0.5, y: 2 + i * 0.6 }));
    stage.fireworks(8);
    window.Learn.award(3);
    sfx("cheer");
    mine ? saySeq(["hello", NAME]) : say(window.Learn.praise());
    if (window.LearnFlow.after($("party"))) return fit();
    $("party").replaceChildren(el("h2", { class: "sr" }, mine ? "You wrote your name!" : "You drove every letter!"), friends(words));
    window.LearnFlow.yay(true); // Beside the word, which stays readable.
    onward();
    fit();
  }

  // ---------- switch: change one letter and the toy turns into something else ----------
  let job = null;
  function startSwitch() {
    show("swap");
    quest = null;
    stage.clear();
    stage.setWorld("magic");
    const level = window.Learn.level("switch", 3), runs = Logic.chain(list.map((x) => x.w), level);
    job = { runs, run: 0, at: 0, done: 0, of: runs.reduce((n, r) => n + r.length - 1, 0), toy: null, made: [] };
    window.Learn.preload(runs.flat());
    turnUp(runs[0][0]);
    ask(true);
  }
  function turnUp(word, from) {
    const old = job.toy;
    job.toy = stage.add(word, { still: true, x: 0.5, z: 0.6, y: from ? 0.6 : 2.2, vy: from ? 4 : 0, pop: true, scale: 1.45 });
    if (job.toy) Object.assign(job.toy, { label: word, whirl: from ? 14 : 0 });
    job.made.push(word);
    if (!old) return;
    // The old toy hops aside and joins the crowd.
    const side = job.made.length % 2 ? 1 : -1;
    Object.assign(old, { still: false, label: "", size: old.size / 1.45, vx: side * (0.3 + Math.random() * 0.25), vy: 4, whirl: side * 6 });
  }
  function ask(opening) {
    const run = job.runs[job.run], from = run[job.at], to = run[job.at + 1], level = window.Learn.level("switch", 3);
    Object.assign(job, { from, to, spot: Logic.swapAt(from, to), miss: 0, lost: 0, shown: false, open: true });
    job.pick = level === 1 ? job.spot : -1;
    $("swapPips").setAttribute("aria-label", `Switch ${job.done + 1} of ${job.of}`);
    $("swapPips").replaceChildren(...Array.from({ length: job.of }, (_, i) => el("i", { class: i < job.done ? "on" : i === job.done ? "now" : "" })));
    $("swapGoal").replaceChildren(picture(to));
    $("swapGoal").dataset.w = to;
    $("swapGoal").setAttribute("aria-label", `Make ${to}`);
    $("swapGoal").animate?.([{ transform: "scale(.4) rotate(-20deg)" }, { transform: "none" }], { duration: 380, easing: "cubic-bezier(.2, 1.6, .4, 1)" });
    for (const id of ["swapWord", "swapTiles"]) $(id).style.setProperty("--n", Math.max(from.length, id === "swapWord" ? 3 : 5));
    $("swapWord").replaceChildren(...[...from].map((c, i) => el("button", { class: "slot in", type: "button", "aria-label": `Change letter ${c}`, ...letterTap(() => choosePlace(i)) }, c)));
    $("swapTiles").replaceChildren(...Logic.swapTiles(from, to, level).map((c) => el("button", { class: "tile" + ("aeiou".includes(c) ? " vowel" : ""), type: "button", "aria-label": `Letter ${c}`, "data-c": c, ...letterTap(() => trade(c)) }, c)));
    showPlace();
    fit();
    const mine = job;
    tellHim(() => saySeq([...(opening ? [Lines.switch] : []), ...turnInto()])).then((end) => {
      if (end !== "ended" || job !== mine || !job.open || job.miss || job.from !== from) return;
      const c = to[job.spot];
      first("swap", [{ at: () => $("swapWord").children[job.spot], say: [] }, { at: () => $("swapTiles").querySelector(`[data-c="${c}"]`), say: find(c, to) }]);
    });
    patience();
  }
  const turnInto = () => ["turn", "the", job.from, "into", "the", job.to];
  function patience() {
    const { to } = job;
    waits(() => job?.open && job.to === to, (round) => {
      if (round) job.shown = true, job.pick = job.spot, showPlace(); // Where, but not which one.
      Path.point?.([round ? $("swapWord").children[job.spot] : $("swapGoal")]);
      saySeq(turnInto());
    }, 12000);
  }
  // The place that changes glows, the letter for it waves, and he hears its name.
  function pointSwap(quiet) {
    const c = job.to[job.spot];
    job.shown = true;
    job.pick = job.spot;
    showPlace();
    $("swapTiles").querySelector(`[data-c=${c}]`).classList.add("hint");
    if (!quiet) saySeq(["find", "@" + c]);
  }
  function showPlace() {
    [...$("swapWord").children].forEach((s, i) => {
      s.classList.toggle("now", i === job.pick);
      s.setAttribute("aria-pressed", String(i === job.pick));
    });
    $("swapTiles").classList.toggle("asleep", job.pick < 0);
  }
  function choosePlace(i) {
    if (!job?.open) return;
    job.pick = i;
    sfx("pop");
    say(job.from[i], { letter: job.from[i] });
    showPlace();
    patience();
  }
  function trade(c) {
    if (!job?.open) return;
    const { from, to } = job, slots = [...$("swapWord").children];
    patience();
    if (job.pick < 0) { // Which letter first: let the word ask for it, and the second time show it.
      sfx("tap");
      shake($("swapWord"));
      if (++job.lost > 1) job.shown = true, job.pick = job.spot, showPlace();
      return void saySeq(turnInto());
    }
    const made = from.slice(0, job.pick) + c + from.slice(job.pick + 1);
    window.Learn.award(0, { taps: 1, ...(made === to ? { correct: 1 } : {}) });
    if (made !== to) {
      if (window.Learn.hasty(made)) return;
      job.miss++;
      sfx("tap");
      shake(slots[job.pick]);
      if (job.miss % 2 === 0) {
        pointSwap(true);
        const right = $("swapTiles").querySelector(`[data-c="${to[job.spot]}"]`);
        return void teach([{ at: () => slots[job.spot], say: ["@" + from[job.spot]] }, { at: () => right, say: ["find", "@" + to[job.spot]] }]).then((here) => here && patience());
      }
      if (job.miss > 1) return pointSwap();
      // A real word that is not the one in the bubble: hear what it says, then what we want.
      $("swapGoal").animate?.([0, -14, 0, -7, 0].map((y) => ({ transform: `translateY(${y}px)` })), 600);
      return void saySeq([...(by[made] ? [made] : []), ...turnInto()]);
    }
    job.open = false;
    const slot = slots[job.pick], tile = $("swapTiles").querySelector(`[data-c=${c}]`);
    fly(c, tile, slot, 260);
    tile.classList.add("gone");
    later(() => {
      slot.textContent = c;
      slot.classList.remove("now", "in");
      void slot.offsetWidth; // Restart the turning-over.
      slot.classList.add("in");
      turnUp(to, from);
      stage.joy("spark", 34, 1.6);
      stage.cheer();
      sfx("magic");
      say(to).then((end) => end !== "canceled" && window.Learn.cry(to));
      const clean = !job.miss;
      learned(to, clean, clean && job.shown);
      window.Learn.award(2, { words: 1 });
      if (!clean || !job.shown) grade("switch", clean, 3);
      job.done++;
      later(() => {
        if (++job.at < job.runs[job.run].length - 1) return ask();
        if (++job.run >= job.runs.length) return switched();
        job.at = 0;
        turnUp(job.runs[job.run][0]);
        ask();
      }, 2300);
    }, 270);
  }
  function switched() {
    show("party");
    stage.fireworks(7);
    window.Learn.award(3);
    sfx("cheer");
    say(window.Learn.praise());
    if (window.LearnFlow.after($("party"))) return fit();
    $("party").replaceChildren(el("h2", { class: "sr" }, "One letter changes everything!"), friends(job.made));
    window.LearnFlow.yay(true); // Beside the word, which stays readable.
    onward();
    fit();
  }

  // ---------- free magic: any word he can spell appears ----------
  const keep = () => put("aury-world", { world: stage.world, words: stage.items.map((i) => i.w).slice(-20) });
  let aim = ""; // The picture he tapped: its letters light up one by one.
  const wanted = () => (aim.startsWith(typed) ? aim[typed.length] || "" : "");
  function magic(stay) {
    show("magic");
    quest = null;
    aim = "";
    stage.setBubble("");
    typed = "";
    if (!stay) {
      const saved = get("aury-world", {});
      stage.clear();
      stage.setWorld(WORLDS[saved.world] ? saved.world : "farm");
      (Array.isArray(saved.words) ? saved.words : []).filter((w) => by[w]).forEach((w, i) => stage.add(w, { x: 0.08 + ((i * 0.23) % 0.86), y: 1 + i * 0.3 }));
    } else keep();
    renderTyped();
    tellHim(() => saySeq(["tap", "a", "picture"]));
    invite(() => [$("ideas").querySelector(".idea") || $("cast")], 4000, 12000, () => !typed && saySeq(["tap", "a", "picture"]));
  }
  function aimAt(word) {
    if (!word.startsWith(typed)) typed = "";
    aim = word;
    renderTyped();
    saySeq([word, ...(wanted() && voiced(wanted()) ? find(wanted()) : [])]);
  }
  function renderTyped() {
    $("typed").textContent = typed;
    const next = wanted();
    document.querySelectorAll("#keys .key").forEach((k) => k.classList.toggle("hint", !!next && k.textContent === next));
    $("cast").classList.toggle("hint", aim ? typed === aim : !!by[typed]);
    const near = aim ? [by[aim]] : typed ? list.filter((x) => x.w.startsWith(typed) && x.w !== typed) : Logic.shuffle(list).slice(0, 9);
    const lost = !near.length && !by[typed], max = innerWidth < 700 ? 3 : 5; // No word begins like this: new pictures.
    if (lost) near.push(...Logic.shuffle(list).slice(0, 9));
    $("ideas").replaceChildren(...near.sort((a, b) => a.w.length - b.w.length).slice(0, max).map((x) =>
      el("button", { class: "idea", type: "button", "aria-label": `Hear ${x.w}`, onclick: () => aimAt(x.w) }, picture(x.w), (lost ? "" : typed) + "_".repeat(x.w.length - (lost ? 0 : typed.length)).split("").join(" "))));
    fit();
    return lost;
  }
  function press(c) {
    if (c === "back") typed = typed.slice(0, -1), aim = ""; // This also lets go of the picture.
    else if (aim && c !== wanted()) { // Not this one: the right key, or the wand, keeps waving and he hears it.
      sfx("tap");
      shake($("typed"));
      return void saySeq(wanted() ? find(wanted(), aim) : [aim]);
    } else if (typed.length < 12) {
      typed += c;
      sfx("note", typed.length - 1);
      return void saySeq([...(voiced(c) ? ["@" + c] : []), ...(renderTyped() ? ["tap", "a", "picture"] : [])]);
    } else shake($("typed")), saySeq(["tap", "a", "picture"]);
    renderTyped();
  }
  function cast(word = typed) {
    if (!word) return void (aim ? aimAt(aim) : saySeq(["tap", "a", "picture"]));
    if (aim && word !== aim) return aimAt(aim); // Not finished yet: which letter comes next.
    if (by[word]) {
      const led = !!aim;
      typed = aim = "";
      renderTyped();
      sfx("magic");
      const it = stage.add(word, { x: 0.3 + Math.random() * 0.4, y: 2.4, vy: 3, pop: true });
      stage.joy("spark", 30, 1.5);
      if (it) {
        it.label = word;
        setTimeout(() => (it.label = ""), 2600);
      }
      say(word).then((end) => end !== "canceled" && window.Learn.cry(word));
      keep();
      if (!known[word]) {
        learned(word, true, led); // Following the lights is not yet knowing.
        window.Learn.award(2, { words: 1 });
      }
      return;
    }
    const near = Logic.nearest(word, list.map((x) => x.w));
    sfx("boing");
    shake($("typed"));
    stage.burst(stage.W / 2, stage.horizon, "smoke", 16);
    if (!near) {
      typed = "";
      renderTyped(); // New pictures to choose from.
      return void saySeq([Lines.oops, "tap", "a", "picture"]);
    }
    saySeq([Lines.close, near, "tap", "a", "picture"]);
    $("ideas").replaceChildren(el("button", { class: "idea hint", type: "button", onclick: () => { typed = ""; aimAt(near); } }, picture(near), near));
  }
  $("keys").append(...["qwertyuiop", "asdfghjkl", "zxcvbnm"].map((row, i) =>
    el("div", {}, ...[...row].map((c) => el("button", { class: "key" + ("aeiou".includes(c) ? " vowel" : ""), type: "button", ...letterTap(() => press(c)) }, c)),
      i === 2 ? el("button", { class: "key wide", type: "button", "aria-label": "Delete", ...letterTap(() => press("back")) }, "⌫") : null)));
  $("cast").onclick = () => cast();
  $("sweep").onclick = () => {
    const w = stage.world;
    [...stage.items].forEach(stage.vanish);
    stage.clear();
    stage.setWorld(w);
    sfx("whoosh");
    keep();
  };
  $("place").onclick = () => {
    const keys = Object.keys(WORLDS);
    stage.setWorld(keys[(keys.indexOf(stage.world) + 1) % keys.length]);
    sfx("whoosh");
    keep();
  };

  // ---------- word book ----------
  function book() {
    const d = $("book");
    d.replaceChildren(
      el("header", {}, el("h2", {}, `Word book: ${list.filter((x) => known[x.w]).length} of ${list.length}`), el("button", { class: "round", type: "button", "aria-label": "Close", onclick: () => d.close() }, "✕")),
      el("h3", {}, "Secret mixes"),
      el("div", { class: "mixes" }, ...MIXES.map(([a, b, c]) => el("span", { class: mixes[c] ? "" : "new" }, picture(a), "+", picture(b), "=", picture(c)))),
      ...Object.entries(WORLDS).flatMap(([key, w]) => [
        el("h3", {}, w.name),
        el("div", { class: "book" }, ...list.filter((x) => x.world === key).map((x) => {
          const img = picture(x.w);
          img.loading = "lazy";
          return el("button", { type: "button", class: known[x.w] ? "" : "new", "aria-label": known[x.w] ? x.w : "New word. Spell it", onclick: () => { d.close(); startQuest(key, x.w); } }, img, known[x.w] ? x.w : "?");
        })),
      ]));
    d.showModal();
  }
  $("openBook").onclick = $("magicBook").onclick = book;
  $("openMagic").onclick = opens("wand", () => magic());
  $("openCatch").onclick = opens("train", () => startCatch());
  $("catchHear").onclick = () => play.hear();
  $("openRoad").onclick = opens("car", () => startRoad());
  $("roadHear").onclick = () => road.hear();
  $("openName").onclick = opens("aury", () => startCatch(true));
  $("openSwitch").onclick = opens("hat", () => startSwitch());
  $("openBuild").onclick = (e) => { e.preventDefault(); opens("dog", () => (location.href = "lesson.html?build"))(); };
  $("swapGoal").onclick = () => job && (again(), say(job.to));
  $("swapHear").onclick = () => job && (again(), saySeq(turnInto()));
  $("hear").onclick = () => quest && (again(), saySeq(task()));
  $("slow").onclick = () => quest && (again(), say(quest.word, { slow: true }));
  $("peek").onclick = () => {
    if (!quest?.open) return;
    const at = quest.word;
    quest.peeked = true;
    slots().forEach((s, i) => (s.textContent = at[i]));
    setTimeout(() => quest?.word === at && quest.open && mark(), 1100);
  };
  addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector("dialog[open]")) return;
    const c = e.key.toLowerCase();
    if (mode === "quest" && /^[a-z]$/.test(c)) choose(c, [...$("tiles").children].find((t) => t.dataset.c === c && !t.classList.contains("gone")));
    if (mode === "catch") play.key(c, asleep());
    if (mode === "swap" && $("swapTiles").querySelector(`[data-c="${CSS.escape(c)}"]`)) trade(c);
    if (mode === "magic") {
      if (/^[a-z]$/.test(c)) press(c);
      else if (c === "backspace") press("back");
      else if (c === "enter" && !e.target.closest?.("button")) cast();
    }
  });

  menu();
  const asked = (new URLSearchParams(location.search).get("word") || "").toLowerCase();
  const open = new URLSearchParams(location.search);
  // The letters are painted once and kept, so their font has to be there first.
  const inked = (go) => (document.fonts?.load("900 210px Grandstander") || Promise.resolve()).catch(() => {}).then(() => mode === "menu" && go());
  // Spell opens in a game. "?menu" opens the menu; the older addresses keep what they did.
  if (by[asked]) startQuest(by[asked].world, asked);
  else if (window.Learn.trip.asked) startTrip();
  else if (open.has("switch")) startSwitch();
  else if (open.has("catch")) inked(startCatch);
  else if (open.has("flow") && window.LearnFlow.begin("spell", {
    catch: () => inked(startCatch), road: startRoad, switch: startSwitch,
  }));
  else if (open.has("friends") && Logic.waiting(known, by, today()).length > 2) $("openFriends").click();
  else if (open.has("sound")) {
    const all = list.filter((x) => Logic.chunks(x.w).includes(open.get("sound"))), level = window.Learn.level("spell", 4);
    const words = Logic.quest(all, known, level, size()).map((x) => x.w);
    if (words.length) startQuest(by[words[0]].world, "", words);
  }
  else if (open.has("world")) magic();
  else if (!open.has("menu")) inked(() => playNext(["road", "catch", "spell"].find((k) => open.has(k)) || mine()));
})();
