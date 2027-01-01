/* For grown-ups: what he can do, what to practice next, and one thing to try away from the screen. */
(function () {
  "use strict";
  const { $, el, get, picture, level } = window.Learn;
  const { list, by } = window.LearnWords, { MISSIONS, STORIES } = window.LearnRead, Logic = window.LearnLogic;
  let name = "Aury";
  try {
    const n = (localStorage.getItem("words-name") || "").replace(/[^\p{L} '-]/gu, "").trim();
    if (n) name = n[0].toUpperCase() + n.slice(1).toLowerCase();
  } catch (_) {} // Blocked storage: an empty report.
  document.title = `${name}'s progress`;

  // The races go their own way, run by run (learn-run.js).
  const Run = window.LearnRun, RACES = { racen: "numbers", racer: "words", races: "spell" }, runs = (road) => Run.ROADS[road].map(([, title]) => title);
  // What each level asks of him, in a grown-up's words. Each line reads on from "He": it is also what he can do.
  const SKILLS = [
    ["Spelling", "wand", "spell.html", [
      ["build", "Spell with Pip", ["Hears sit, nap, sip or tap and finds the letter for each sound", "Spells words with m, d, g, o, c and k"],
        "Say a short word slowly: t, a, p. He finds the letters on paper cards. Say the sounds, not the names."],
      ["spell", "Spelling", ["Matches letters, then spells three-letter words", "Spells four-letter words: frog, ship, moon", "Spells five and six letters: tiger, rocket", "Spells long words: elephant, butterfly"],
        "Say a word at dinner and ask for its first sound, then its last."],
      ["catch", "Letter catch", ["Hears a short word and finds its letters in order", "Leaves out a letter that does not belong", "Leaves out a letter that looks alike", "Leaves out two letters that look alike"],
        "Write his name on paper, cut the letters apart and build it together."],
      ["road", "Letter road", ["Drives along letters with few strokes: L, T, O", "Drives along letters with more strokes: E, M, K", "Drives along letters that turn back: B, G, S"],
        "Draw a big letter in sand or flour. His finger, or a toy car, drives along it."],
      ["switch", "Switch", ["Swaps the marked letter: cat to hat", "Finds which letter to swap", "Swaps letters in longer words: goat to boat"],
        "Write CAT on paper. Rub out one letter together and see what else it can be."],
      ["races", "Spelling races", runs("spell"),
        "Say sun, slowly. Which sound comes first? Who finds that letter on the cereal box?"],
    ]],
    ["Reading", "book", "read.html", [
      ["todo", "Missions", ["Reads a line of five words and does what it says"],
        "Write SIT PIP IN A TIN in small letters. Put out a tin, a pan and two toys, and wait."],
      ["drive", "Drive and read", ["Reads tip, pit, sip and nap", "Reads gap, top, kit, dig and dam too", "Reads bus, log, mud, hut and rock too"],
        "Write TIP and PIT in small letters. Which one is which? Push the letters together with a toy car."],
      ["book", "My first book", ["Reads a line of five words and knows what it tells", "Reads lines with m, d, g, o, c and k too"],
        "Write PIP SAT IN A PAN in small letters. Let him put a toy dog where the line says."],
      ["lesson", "Pip, Bolt and the dinosaur", ["Reads words of three sounds with s a t p i n", "Reads words with m d g o c k too", "Reads words with every short sound", "Reads words with j v w x y z too", "Reads longer words, and sh, ch, th"],
        "Write SIT on a card in small letters. Say nothing. Wait until he does it."],
      ["gift", "What is in it?", ["Reads pan, pin, tin, tap and ant", "Reads mat, map, cap, mop, pot and sock too", "Reads bed, bell, cup, egg, hen, duck and bug too"],
        "Hide a pan under a towel and lay the word PAN on it, in small letters. What could it be?"],
      ["rhyme", "Rhyme time", ["Hears which of two words rhymes with another", "Hears which of three words rhymes", "Is not fooled by a word that only begins the same", "Thinks of the names himself and finds the rhyme"],
        "At bath time: I say cat, you say... hat! Silly words count too."],
      ["start", "Same start", ["Hears which of two words begins like another", "Hears which of three words begins the same", "Hears it when another word sounds close", "Thinks of the names himself and compares how they begin"],
        "In the car: I see something that begins like ball. What could it be?"],
      ["beats", "Word drum", ["Taps along with the beats of a word", "Copies the beats of a word, up to 3", "Finds the beats by himself, up to 3", "Finds the beats of longer words, up to 4"],
        "Clap the names of everyone at the table. Who has the most claps?"],
      ["letter", "Find the letter", ["Finds one of two letters by its sound", "Finds one of three letters by its sound", "Finds it beside a letter that looks or sounds alike", "Finds it among four that are alike, such as b, d and p"],
        "Say a sound he knows, not the name: sss. Who finds it first on signs and boxes today?"],
      ["match", "Whose name?", ["Reads names of three letters, such as cat and fox", "Reads names of four letters", "Reads names of five and six letters", "Reads the long names"],
        "Lay name cards in small letters before three toys. Which name belongs to whom?"],
      ["hide", "Hide and seek", ["Finds one of two names: where is the cat?", "Finds one of three names", "Finds the name again when the places have changed", "Tells two names apart that begin the same"],
        "Write the names of three animals on three cups and hide a toy. Where is the dog?"],
      ["act", "Act it out", ["Reads two words, jump and sleep or spin and hide, and does them", "Reads all four: jump, sleep, spin, hide", "Reads as well which of two shall do it", "Reads which of three shall do it, with names that look alike"],
        "Hold up a card with JUMP on it, in small letters, and say nothing. What does he do?"],
      ["lines", "Read a line", ["Reads a cat on a box, and finds its picture", "Reads a cat sat on a box", "Reads lines with longer words, such as a frog on a truck"],
        "Write A HEN ON A HAT in small letters. He builds it with his toys."],
      ["do", "Do what it says", ["Reads one short order and does it", "Reads two orders, one after the other", "Reads a riddle and finds who it is", "Reads a long sentence and does what it tells"],
        "One order a day on the fridge, in small letters: HOP TO THE DOOR."],
      ["tell", "What happened?", ["Says who did what", "Says how big they were too", "Says what they ate or carried", "Says what the weather was as well"],
        "At dinner: who did what today? Let him say the whole sentence."],
      ["racer", "Word races", runs("words"),
        "Put three toys on the floor. Which one begins like sun? Then he asks you."],
    ]],
    ["Math", "bridge", "numbers.html", [
      ["pop", "Balloon pop", ["Finds one of two numbers by its name, up to 3", "Finds one of three numbers, up to 5", "Knows the numbers without dots, up to 10", "Puts five numbers in counting order", "Finds the teens by name", "Hears thirteen or thirty", "Finds numbers up to 100", "Tells 48 from 84", "Finds numbers up to 1,000"],
        "On the way home: who finds a 3 first? Look at doors and signs."],
      ["feed", "Feed the dragon", ["Knows when to stop, up to 3", "Knows when to stop, up to 5", "Counts only what was asked for, up to 5", "Counts out up to 10, or two things in one order", "Counts out ten and some more", "Counts out up to 50, a ten as one piece", "Counts out up to 100"],
        "In the shop: can you put three apples in the bag? Let him stop by himself."],
      ["ride", "All aboard", ["Adds one more, up to 3", "Adds up to 5", "Adds up to 7", "Adds up to 10", "Adds to a teen", "Adds whole tens", "Adds to tens and ones, like 34 and 4", "Adds tens and ones, like 43 and 23"],
        "Two cars here, one car there. Push them together. How many now?"],
      ["snow", "Snowballs", ["Takes one away", "Takes away, up to 5", "Takes away, up to 7", "Takes away, up to 10", "Takes away from a teen", "Takes away whole tens", "Takes away from tens and ones, like 46 and 3", "Takes away tens and ones, like 47 and 23"],
        "Put out four grapes. He eats one. How many are left?"],
      ["same", "Seesaw", ["Makes up to 3 the same", "Makes up to 5 the same", "Says how many are missing, up to 7", "Says how many are missing, up to 10", "Says how many are missing, up to 20", "Says how many tens are missing"],
        "Give yourself three blocks and him two. Who has more? How do we make it the same?"],
      ["tower", "Tall tower", ["Builds as tall, up to 3 blocks", "Builds as tall, up to 5 blocks", "Says how many blocks tall, up to 6", "Says how many blocks tall, up to 8", "Says how many blocks tall, up to 20", "Counts whole tens, up to 100"],
        "How many blocks tall is his teddy? Guess first, then build it."],
      ["bridge", "Bridges", ["Fills a gap block by block, then makes 3, 4 and 5", "Makes 6 to 10", "Finds the missing part", "Makes ten and some more, up to 20", "Builds equal groups", "Builds tens and ones, up to 99", "Adds tens and ones, like 43 and 25", "Builds hundreds", "Builds thousands"],
        "Hold up some fingers. How many more make ten?"],
      ["jump", "Frog jumps", ["Jumps up to 3, then counts on, up to 10", "Counts on and back, up to 20", "Makes bigger jumps on and back", "Counts in tens, up to 100", "Counts in twos and fives", "Works out how many jumps", "Ten more, ten less", "Jumps in tens from any number", "Jumps in hundreds"],
        "On the stairs: start on step 3 and go up 2. Which step now?"],
      ["share", "Fair feast", ["Gives one to each friend, then shares between two", "Shares between two or three", "Shares between up to five", "Works out how many each", "Works out how many altogether", "Shares whole tens", "Makes groups of ten", "Shares hundreds"],
        "Ask him to share out grapes so every plate has the same."],
      ["racen", "Number races", runs("numbers"),
        "Lay raisins in rows of ten. How many rows, and how many are left over?"],
    ]],
  ];
  if (window.LearnPath.voiced(get("learn-path", {}), get("learn-own", [])).length < 3) SKILLS.forEach((g) => (g[3] = g[3].filter((s) => s[0] !== "letter"))); // Not offered before three letter sounds are recorded.
  if (!get("learn-marks", {}).spell) SKILLS[0][3] = SKILLS[0][3].filter((s) => s[0] !== "spell"); // The old spelling is not offered any more: only what he did in it stays.
  const known = Logic.met(get("learn-spell", {}), get("aury-words", {})), marks = get("learn-marks", {}), sounds = get("learn-sounds", {}), log = get("aury-activity", {}), read = get("learn-read", {});
  const words = Object.keys(known).filter((w) => by[w]), day = Logic.today();
  const link = (href, text, tone = "") => el("a", { class: "big " + tone, href }, text);
  const count = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;

  // ---------- this week ----------
  const key = (back) => {
    const d = new Date();
    d.setDate(d.getDate() - back);
    return [d, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`];
  };
  const week = [6, 5, 4, 3, 2, 1, 0].map((back) => {
    const [d, k] = key(back);
    return { d, back, ...(log[k] || {}) };
  });
  const sum = (field) => week.reduce((n, d) => n + (Number(d[field]) || 0), 0);
  const played = week.filter((d) => d.stars > 0 || d.taps > 0).length, most = Math.max(10, ...week.map((d) => Number(d.stars) || 0));
  const chart = el("div", { class: "week", role: "img", "aria-label": `Stars each day this week: ${week.map((d) => `${d.d.toLocaleDateString("en", { weekday: "long" })} ${d.stars || 0}`).join(", ")}` },
    ...week.map((d) => el("div", { class: d.back ? "" : "today" }, el("b", {}, d.stars || ""), el("i", { style: `height:${((d.stars || 0) / most) * 100}%` }), el("span", {}, d.d.toLocaleDateString("en", { weekday: "short" })))));
  const did = [sum("words") && count(sum("words"), "word") + " spelled", sum("reads") && count(sum("reads"), "reading") + " finished", sum("sums") && count(sum("sums"), "math puzzle") + " solved", sum("runs") && count(sum("runs"), "race") + " finished"].filter(Boolean);

  // ---------- what to practice ----------
  const tips = [];
  const card = (art, title, text, ...more) => el("article", { class: "tip" }, picture(art), el("div", {}, el("h3", {}, title), el("p", {}, text)), ...more);
  for (const c of Logic.tricky(sounds).slice(0, 2)) {
    const has = list.filter((x) => Logic.chunks(x.w).includes(c)).sort((a, b) => a.tier - b.tier);
    if (has.length) tips.push(card(has[0].w, `The sound “${c}”`, `He often picks another letter here. Hear it in ${has.slice(0, 3).map((x) => x.w).join(", ")}.`));
  }
  const sums = window.NumberMemory.written(get("learn-sums", {}));
  if (sums.length) tips.push(card("cookie", "Sums he is still learning", `${sums.slice(0, 5).join(",  ")}. They come back in Math by themselves. Try one with real cookies.`, link("numbers.html", "Practice")));
  const blocks = Object.keys(get("math-sums", {}) || {}).filter((k) => /^\d{1,3} [+-] \d{1,3}$/.test(k)).map((k) => k.replace("-", "−"));
  if (blocks.length) tips.push(card("apple", "Sums to try again", `${blocks.slice(0, 5).join(",  ")}. Counting blocks brings them back on a later day.`, link("math.html", "Practice")));
  const letters = Object.entries((get("word-rocket-mastery", {}) || {}).letters || {}).filter(([l, k]) => /^[A-Z]$/.test(l) && k?.hard).map(([l]) => l);
  if (letters.length) tips.push(card("pencil", "Letters to trace again", `${letters.slice(0, 6).join(", ")}. Letter tracing brings them back the next day.`, link("words.html#trace", "Practice")));
  const levels = get("learn-levels", {}) || {}, raced = Run.along(Run.clean(get("learn-run", {}))), heard = [...get("learn-own", []), ...window.LearnPath.recorded()];
  const roads = Object.fromEntries(Object.entries(RACES).map(([k, road]) => [k, Run.map(road, raced, get("learn-path", {}), (l) => heard.includes(l))]));
  const rung = (s) => (roads[s.key] ? (Run.onward(RACES[s.key], raced, get("learn-path", {}), (l) => heard.includes(l)) ?? 0) + 1 : level(s.key, s.levels.length));
  const all = SKILLS.flatMap(([, , href, skills]) => skills.map((s) => ({ href, key: s[0], title: s[1], levels: s[2], home: s[3], tries: marks[s[0]]?.[0] || 0, right: marks[s[0]]?.[1] || 0, helped: marks[s[0]]?.[2] || 0 })));
  // What he did this week says more than what was hard long ago.
  const lately = {};
  for (const [d, games] of Object.entries(get("learn-week", {}) || {})) if (d > day - 7 && d <= day) for (const [k, n] of Object.entries(games || {})) (lately[k] ||= [0, 0, 0]).forEach((_, i) => (lately[k][i] += Number(n?.[i]) || 0));
  const score = (s) => (lately[s.key]?.[0] >= 4 ? lately[s.key] : [s.tries, s.right, s.helped]);
  const hard = all.filter((s) => s.key !== "spell" && score(s)[0] >= 4 && score(s)[1] / score(s)[0] < 0.5).sort((a, b) => score(a)[1] / score(a)[0] - score(b)[1] / score(b)[0])[0];
  const week3 = SKILLS.map(([title, , , skills]) => [title, skills.filter((s) => lately[s[0]]).map((s) => s[1])]).filter(([, games]) => games.length);
  const play = (s) => link(["switch", "catch"].includes(s.key) ? `spell.html?${s.key}` : RACES[s.key] ? `run.html?road=${RACES[s.key]}` : s.href, "Play");
  if (hard) tips.unshift(card("magnet", hard.title, `${hard.levels[rung(hard) - 1]}. On his own in ${score(hard)[1]} of ${score(hard)[0]} rounds${lately[hard.key]?.[0] >= 4 ? " this week" : ""}${score(hard)[2] ? `, needed help in ${score(hard)[2]}` : ""}. Play one round together.${["lesson", "drive", "gift", "build", "book", "todo"].includes(hard.key) || RACES[hard.key] ? "" : " The level drops by itself when he needs it."}`, play(hard)));
  const tough = tips.shift(); // One hard thing at a time; the rest waits in the details.
  const fresh = all.find((s) => !s.tries && s.key !== "spell");
  if (tips.length < 3 && fresh) tips.push(card("compass", `Not tried yet: ${fresh.title}`, fresh.levels[0] + ".", play(fresh)));
  // The game away from the screen helps with what is hard, or else with something he plays, another one each day.
  const home = hard || all.filter((s) => s.tries).sort((a, b) => b.tries - a.tries)[day % Math.max(1, all.filter((s) => s.tries).length)] || all[0];

  // ---------- what he does on his own: one line for each idea; what he is still learning is in the details ----------
  // Passed are the levels he climbed himself: three right answers each, so a level a grown-up set does not count.
  function idea(s) {
    if (roads[s.key]) { const best = roads[s.key].filter((m) => m.stars > 1).at(-1); return { can: !!best, text: best?.title, title: s.title }; }
    if (["lesson", "drive", "gift", "build", "book", "todo"].includes(s.key)) {
      const path = get("learn-path", {}) || {}, step = s.key === "book" ? (Object.entries(path.lines || {}).some(([l, ok]) => ok === 1 && window.LearnPath.sounds(l.toLowerCase().replace(/[^a-z]/g, "")).some((x) => window.LearnPath.STEPS[1].letters.includes(x))) ? 2 : 1) : [3, 2].find((n) => window.LearnPath.steps(path) >= n && s.levels[n - 1] && Object.entries(path.last || {}).some(([w, ok]) => ok === 1 && window.LearnPath.stepOf(w) === n && (s.key === "lesson" || s.levels[n - 1].split(/\W+/).includes(w)))) || 1; // Only what he has read himself.
      return { can: window.LearnPath.ready(path[s.key === "lesson" ? "days" : s.key]), text: s.levels[step - 1], title: s.title };
    } // 85 of 100, three days running.
    const at = level(s.key, s.levels.length), full = at === s.levels.length && (levels[s.key]?.run || 0) >= 3;
    const passed = s === hard ? 0 : Math.min(full ? at : at - 1, Math.floor(s.right / 3));
    return { can: passed > 0, text: s.levels[(passed || at) - 1], title: s.title };
  }
  const met = SKILLS.map(([title, art, , skills]) => [title, art, skills.map((s) => all.find((x) => x.key === s[0])).filter((s) => s.tries).map(idea).filter((i) => i.can)]);
  const now = words.length || met.some(([, , ideas]) => ideas.length) ? met.map(([title, art, ideas]) => el("div", { class: "met" }, el("h3", {}, picture(art), title),
    ideas.length ? el("ul", {}, ...ideas.map((i) => el("li", { class: "can" }, el("b", {}, "Can do"), el("span", {}, i.text + ". ", el("small", {}, i.title)))))
      : title === "Spelling" && words.length ? null : el("p", { class: "quiet" }, "Nothing on his own yet. A game shows up here when he passes its first level."),
    title === "Spelling" && words.length ? el("p", { class: "quiet" }, `${count(words.length, "word")} spelled so far.`) : null)) : [el("p", {}, `This fills up as ${name} plays.`)];

  // ---------- what he knows, thing by thing: right at the first try on three different days, and it is sure (learn-know.js) ----------
  const facts = window.LearnKnow.get(), sight = Object.fromEntries([..."lrsnh"].map((k) => [k, window.LearnKnow.view(facts, k, day)])), title = Object.fromEntries(Run.ROADS.numbers), some = (l) => l.slice(0, 8).join(", ") + (l.length > 8 ? ` and ${l.length - 8} more` : "");
  const TONES = [["sure", "Knows it: alone on three days"], ["learning", "On its way"], ["missed", "Missed last time, comes back"]], chips = (items) => el("div", { class: "chips" }, ...items.map(([text, tone]) => el("span", { class: tone }, text)));
  const row = (head, k, items) => items.length && Object.values(sight[k]).some((l) => l.length) ? [el("h3", {}, head, el("small", {}, ` ${sight[k].sure.length} sure, ${sight[k].learning.length} on the way`)), chips(items)] : [];
  const each = (k, text = (x) => x) => TONES.flatMap(([tone]) => sight[k][tone].map((x) => [text(x), tone]));
  const letterRow = window.LearnPath.LETTERS.filter((l) => l !== "ck" && !(l.length === 2 && l[0] === l[1])).map((l) => [l, TONES.map(([t]) => t).find((t) => sight.l[t].includes(l)) || ""]);
  const news = [["l", "the sounds "], ["r", "reads "], ["s", "spells "], ["n", ""]].filter(([k]) => sight[k].week.length).map(([k, what]) => what + some(sight[k].week.map((x) => (k === "n" ? title[x] || x : x)))), understands = sight.h.sure.length + sight.h.learning.length;
  // The worlds he races in: how many of its things he has found, and how many he knows for sure by their name.
  const places = window.LearnWorlds.map((w) => [w, w.words.filter((x) => Run.found(facts, x)).length, w.words.filter((x) => sight.h.sure.includes(x)).length]).filter(([, n]) => n);
  const knows = Object.keys(facts).length ? el("section", { id: "knows" }, el("h2", {}, `What ${name} knows`),
    el("p", { class: "lead" }, news.length ? `New and sure this week: ${news.join("; ")}.` : "Nothing became sure this week yet. A thing is sure when he does it alone on three different days."),
    el("p", { class: "tones" }, ...TONES.map(([tone, text]) => el("span", { class: tone }, text)), el("span", {}, "Not met yet")),
    ...row("Letter sounds", "l", letterRow), ...row("Words he reads", "r", each("r")), ...row("Words he spells", "s", each("s")), ...row("Numbers", "n", each("n", (x) => title[x] || x)),
    understands ? el("p", { class: "quiet" }, `Understands ${count(understands, "word")} when he hears ${understands === 1 ? "it" : "them"}, ${sight.h.sure.length} of them for sure.`) : null,
    places.length ? el("div", { class: "chips places" }, ...places.map(([w, n, sure]) => el("span", { class: n === w.words.length ? "sure" : "" }, picture(w.cover), `${w.title}: ${n} of ${w.words.length}${sure ? `, ${sure} sure` : ""}`))) : null) : "";

  // ---------- skills ----------
  const skill = (s) => {
    const at = rung(s);
    return el("div", { class: "skill" },
      el("div", { class: "top" }, el("h3", {}, s.title), el("span", {}, s.tries ? `${RACES[s.key] ? "Race" : "Level"} ${at} of ${s.levels.length}` : "Not tried yet")),
      el("div", { class: "rungs", "aria-hidden": "true" }, ...s.levels.map((_, i) => el("i", { class: !s.tries ? "" : i + 1 < at ? "done" : i + 1 === at ? "now" : "" }))),
      el("p", {}, s.tries ? el("strong", {}, "Now: ") : el("strong", {}, "Starts with: "), s.levels[at - 1] + "."),
      s.tries && at < s.levels.length ? el("p", {}, el("strong", {}, "Next: "), s.levels[at] + ".") : null,
      s.tries ? el("p", { class: "quiet" }, `On his own: ${s.right} of ${s.tries}${s.helped ? `. Needed help: ${s.helped}` : ""}`) : null);
  };

  // ---------- words ----------
  const pile = (title, note, items) => items.length ? [el("h3", {}, `${title} (${items.length})`), el("p", { class: "quiet" }, note),
    el("div", { class: "chips" }, ...items.sort().map((w) => el("span", {}, picture(w), w)))] : [];
  const needs = words.filter((w) => known[w].hard), sure = words.filter((w) => !known[w].hard && known[w].gap >= 4), rest = words.filter((w) => !needs.includes(w) && !sure.includes(w));
  let body = {}, space = 0, solved = 0, best = 0;
  body = get("body-explorer", {});
  space = Number(get("nebula-stars-best", 0)) || 0;
  best = Number(get("aury-mathbest", 0)) || 0;
  solved = Object.values(get("aury-math", {})).filter((v) => v === true).length;
  const traces = Object.values(log).reduce((n, d) => n + (Number(d?.traces) || 0), 0);
  const ends = Object.values(read.ends || {}).reduce((n, e) => n + (Array.isArray(e) ? e.length : 0), 0), allEnds = Object.values(STORIES).reduce((n, s) => n + Object.values(s.pages).filter((p) => !p.go).length, 0);
  // ---------- a copy for a new tablet, or in case this one is wiped ----------
  const OURS = /^(learn|aury|kid|words?|earth|rolling|beepo|body|math|nebula|surv|ramps|space|solar|home|report)-?[a-z-]*$/;
  function saveCopy() {
    const data = Object.fromEntries(Object.entries(localStorage).filter(([k]) => OURS.test(k) && k !== "learn-own")); // The recordings themselves stay behind, so their names do too.
    const a = el("a", { href: URL.createObjectURL(new Blob([JSON.stringify({ app: "aury-progress", data })], { type: "application/json" })), download: `${name}-progress-${key(0)[1]}.json` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    said.textContent = "Saved a file. Open this page on the other device and press Bring a copy.";
  }
  async function bringCopy(file) {
    let copy;
    try {
      copy = JSON.parse(await file.text());
      if (copy.app !== "aury-progress" || !Object.entries(copy.data).every(([k, v]) => OURS.test(k) && typeof v === "string")) throw new Error();
    } catch (_) {
      return void (said.textContent = "That file is not a progress copy. Nothing was changed.");
    }
    let stars = 0;
    try {
      stars = Number(JSON.parse(copy.data["kid-stars"] || "0")) || 0;
    } catch (_) {}
    // One question before anything is replaced.
    said.replaceChildren(`The copy has ${stars} stars. This device has ${Number(get("kid-stars", 0)) || 0}. Use the copy instead? `,
      el("button", { class: "tool", type: "button", onclick: () => {
        try {
          for (const [k, v] of Object.entries(copy.data)) localStorage.setItem(k, v);
          location.reload();
        } catch (_) {
          said.textContent = "This browser would not store the copy.";
        }
      } }, "Use the copy"));
  }
  const said = el("div", { class: "quiet", role: "status" }, "Progress lives only on this device. Keep a copy, or take it to another one.");
  const chooser = el("input", { type: "file", accept: "application/json,.json", hidden: true, "aria-label": "Progress copy", onchange: (e) => e.target.files[0] && bringCopy(e.target.files[0]) });
  const copies = el("section", { class: "copies" }, el("h2", {}, "Keep his progress safe"), said,
    el("div", { class: "row" }, el("button", { class: "tool", type: "button", id: "saveCopy", onclick: saveCopy }, "Save a copy"), el("button", { class: "tool", type: "button", onclick: () => chooser.click() }, "Bring a copy"), chooser));

  const stat = (id, value, label) => el("div", { class: "stat" }, el("b", { id }, value), el("span", { class: "lbl" }, label));

  // ---------- everything else that is not for him: the only way in ----------
  const GUIDES = { "": "Fire", "-storm": "Storms", "-bleed": "Bleeding", "-cold": "Cold", "-heat": "Heat", "-shelter": "Shelter", "-water": "Water", "-food": "Food", "-tire": "Flat tires", "-fracture": "Broken bones", "-navigate": "Finding your way", "-knots": "Knots", "-signal": "Signaling" };
  const door = (href, text) => el("a", { class: "tool", href }, text);
  const yours = el("section", { id: "yours" }, el("h2", {}, "For you"),
    el("div", { class: "row" }, door("record.html", "Record your voice for him"), door("index.html#space", "Space view and effects"), door("models/credits.html", "Body picture credits")),
    el("details", {}, el("summary", {}, "Survival guides"), el("nav", { class: "row", "aria-label": "Survival guides" }, ...Object.entries(GUIDES).map(([k, title]) => door(`survival${k}.html`, title)))));

  const show = () => $("report").replaceChildren(
    el("header", { class: "top" },
      el("div", {}, el("h2", {}, el("span", { id: "pilot" }, name), "'s progress"),
        el("p", {}, new Date().toLocaleDateString("en", { day: "numeric", month: "long", year: "numeric" }))),
      el("button", { class: "tool", type: "button", id: "b-print", onclick: () => window.print() }, "Print")),
    el("section", { class: "week-box" },
      el("p", { class: "lead" }, !words.length && !played ? `Nothing here yet. Play one game with ${name} and come back.`
        : played ? `${name} played on ${count(played, "day")} this week${did.length ? ": " + did.join(", ") : ""}.` : `${name} has not played this week. Old friends are waiting.`),
      week3.length ? el("ul", { id: "week3" }, ...week3.map(([title, games]) => el("li", {}, el("strong", {}, title + ": "), games.join(", ")))) : null),
    knows,
    el("section", { id: "now" }, el("h2", {}, `What ${name} does on his own`), ...now),
    el("section", { id: "hard" }, el("h2", {}, "What is still hard"), tough || el("p", {}, "Nothing stands out. Let him choose what to play.")),
    el("section", { id: "together" }, el("h2", {}, "One idea to do together"),
      el("article", { class: "tip home" }, picture("house"), el("div", {}, el("p", {}, home.home), el("p", { class: "quiet" }, `No screen needed. It goes with ${home.title}.`)))),
    el("details", { id: "more" }, el("summary", {}, "Every game and word in detail"),
    played ? el("section", {}, el("h2", {}, "Stars this week"), chart) : null,
    tips.length ? el("section", { id: "practice" }, el("h2", {}, "More to practice"), ...tips) : null,
    ...SKILLS.map(([title, art, href, skills]) =>
      el("section", { class: "area" }, el("h2", {}, picture(art), title), el("div", { class: "skills" }, ...skills.map((s) => skill(all.find((x) => x.key === s[0]))))
        , title === "Reading" ? el("p", { class: "quiet" }, `${Object.keys(read.done || {}).length} of ${MISSIONS.length} missions done. ${ends} of ${allEnds} story endings found.`) : null)),
    el("section", { id: "wordChips" }, el("h2", {}, `Words he can spell: ${words.length} of ${list.length}`),
      ...pile("Needs practice", "These were hard last time. They come back tomorrow.", needs),
      ...pile("Learning", "Spelled at least once. They come back in a few days.", rest),
      ...pile("Knows well", "Spelled right again and again, days apart.", sure)),
    el("section", {}, el("h2", {}, "Everything else"),
      el("div", { class: "stats" }, stat("stStars", Number(get("kid-stars", 0)) || 0, "Total stars"), stat("stRace", `${raced.points} · level ${Run.level(raced.points)}`, "Race points"), stat("stTraces", traces, "Letters traced"), stat("stMath", solved + (best ? ` · best ${best}` : ""), "Number puzzles"),
        stat("stBody", Array.isArray(body.solved) ? body.solved.length : 0, "Body discoveries"), stat("stSolar", space, "Best space quiz")))),
    yours, copies, window.Offline?.panel() || "");

  // ---------- the lock: a sum no small child can do. It stays open until the browser is closed. ----------
  const OPEN = "learn-grownup";
  let open = false;
  try {
    open = sessionStorage.getItem(OPEN) === "1";
  } catch (_) {}
  if (open) return show();
  const a = 6 + Math.floor(Math.random() * 4), b = 6 + Math.floor(Math.random() * 4);
  const answer = el("input", { id: "answer", inputmode: "numeric", autocomplete: "off", maxlength: "3" }), wrong = el("p", { class: "quiet", role: "status" });
  $("report").replaceChildren(el("form", { id: "lock", onsubmit: (e) => {
    e.preventDefault();
    if (Number(answer.value) !== a * b) return (answer.value = ""), (wrong.textContent = "Not quite. Try again."), answer.focus();
    try {
      sessionStorage.setItem(OPEN, "1");
    } catch (_) {}
    show();
  } }, el("h2", {}, "For grown-ups"), el("label", { for: "answer" }, `How much is ${a} × ${b}?`), el("div", { class: "row" }, answer, el("button", { class: "big", type: "submit" }, "Open")), wrong));
})();
