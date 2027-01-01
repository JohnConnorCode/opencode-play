/* The page for his grown-ups. Each part is a function that gives back HTML; start() puts them on the screen and answers the buttons.
   Looking changes nothing: only a level button, a switch or "replace with the file" writes. No 3D engine here, nothing from outside. */
import { Keep, dayOf } from "../engine/keep.js";
import { SKILLS, names } from "../engine/levels.js";
import { DONE } from "../games.js";
import { MOONS, pageOf } from "../home/moons.js";
const { Grow } = globalThis; // engine/grow.js, brought by keep.js
import { plural, lower, date, mins, shown, totals, latest, anyPlay, glance, suggestion, gamesFor, idea, chartGap, copyOf, readCopy, putCopy, withDiary } from "./advice.js";

const MOST = 8; // So many things of one kind are shown at once; the rest opens on a press.
const SHORT = { sound: "Sounds", read: "Reading", spell: "Spelling", count: "Numbers", ear: "Listening", know: "World" };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const none = (text) => `<p class="none">${text}</p>`;
const the = (id) => DONE[id].name.replace(/^The /, "the ");
const href = (id) => `${globalThis.location ? new URL("../", location.href).href : "../"}#${id}`; // From the address of this page, not from where its files lie.
const lis = (skill, items) => items.map((x) => `<li>${esc(shown(skill, x))}</li>`).join("");
/** Things as short chips: the first few, then "and 23 more", which opens in place. */
const chips = (skill, items, kind, id, open) => {
  const rest = items.slice(MOST);
  return `<ul class="chips ${kind}">${lis(skill, items.slice(0, MOST))}${rest.length ? `<li class="more"><details data-id="${id}"${open.has(id) ? " open" : ""}><summary>and ${rest.length} more</summary><ul class="chips ${kind}">${lis(skill, rest)}</ul></details></li>` : ""}</ul>`;
};
const fold = (id, open, summary, body) => `<details data-id="${id}"${open.has(id) ? " open" : ""}><summary>${summary}</summary>${body}</details>`;
const onOff = (on, attrs, label) => `<button type="button" role="switch" aria-checked="${on}" class="switch" ${attrs}><span>${label}</span><i aria-hidden="true"></i></button>`;

export function glancePart(report, data, name) {
  const said = glance(report, data);
  return `<h1>${name ? `${esc(name)}'s progress` : "His progress"}</h1><p class="hint">${date(report.day, { weekday: "long", day: "numeric", month: "long" })}</p>
<div class="three">${["This week", "Ready next", "Could use a hand"].map((head, i) => `<section><h2>${head}</h2><p>${esc(said[i])}</p></section>`).join("")}</div>`;
}

const SCALES = { numbers: "Numbers and math", reading: "Reading", spelling: "Spelling" };
/** The one setting: everything easier or harder (engine/grow.js). It holds in every game at once, the earlier ones too. Each of the three alone is folded under it. */
export function levelPart(view, open = new Set()) {
  const all = (n, sign, word, end) => `<button type="button" class="step" data-act="all" data-n="${n}" data-key="all-${word}" aria-label="Everything ${word}"${end ? " disabled" : ""}><b aria-hidden="true">${sign}</b><span aria-hidden="true">${word}</span></button>`;
  const row = (v) => {
    // The button at an end stays in place, greyed, so the other one never moves under the thumb.
    const step = (to, sign, word) => `<button type="button" class="step" data-act="scale" data-kind="${v.kind}" data-n="${to}" data-key="${v.kind}-${word}" aria-label="${word[0].toUpperCase() + word.slice(1)}, ${SCALES[v.kind].toLowerCase()}"${to < 1 || to > v.of ? " disabled" : ""}><b aria-hidden="true">${sign}</b><span aria-hidden="true">${word}</span></button>`;
    const after = v.stay ? "He stays here" : v.looking ? "Still finding his level" : v.next ? `Next: ${v.next[0].toLowerCase()}${v.next.slice(1)}` : "The last step for now";
    return `<section class="card" id="scale-${v.kind}" tabindex="-1"><h3>${SCALES[v.kind]}</h3><div class="level">${step(v.step - 1, "−", "easier")}<p><strong>${esc(v.name)}</strong><span>Like: ${esc(v.like)}</span></p>${step(v.step + 1, "+", "harder")}</div>
<div class="rungs" aria-hidden="true">${Array.from({ length: v.of }, (_, i) => `<i${i < v.step ? ' class="on"' : ""}></i>`).join("")}</div><p class="hint">${esc(after)}</p>
${onOff(v.stay, `data-act="hold" data-kind="${v.kind}" data-n="${v.step}" data-key="${v.kind}-stay"`, `Stay here<span class="sr">, ${SCALES[v.kind].toLowerCase()}</span>`)}</section>`;
  };
  return `<h2>His level</h2><section class="card" id="scale-all" tabindex="-1"><div class="level">${all(-1, "−", "easier", view.every((v) => v.step <= 1))}<div>${view.map((v) => `<p><strong>${esc(v.name)}</strong><span>${SCALES[v.kind]}, like ${esc(v.like)}</span></p>`).join("")}</div>${all(1, "+", "harder", view.every((v) => v.step >= v.of))}</div>
<p class="hint">Games adapt as he plays. These buttons adjust all three levels together.</p></section>
${fold("each", open, "Only math, reading or spelling", `<div class="scales">${view.map(row).join("")}</div>`)}`;
}

/** How much is celebrated, in every game at once (Cheer in engine/grow.js): 7 is what everybody has, 10 is everything, as it was first. */
export function cheerPart(level) {
  const one = (n, name, what) => `<button type="button" class="much" data-act="cheer" data-n="${n}" data-key="cheer-${n}" aria-pressed="${level === n}"><b>${n}</b><strong>${name}</strong><span>${what}</span></button>`;
  return `<h2>Celebrations</h2><section class="card" id="cheers"><div class="muches">${one(7, "Lively", "Color, movement and sound where he plays.")}${one(10, "Everything", "Adds visitors and confetti across the screen.")}</div><p class="hint">This setting applies to every game.</p></section>`;
}

export function nextPart(report, data) {
  const s = suggestion(report, data), game = DONE[s.id], today = idea(report, data);
  return `<h2>What next</h2><div class="pairs">
<section class="card"><h3>Play ${esc(the(s.id))}</h3><p>${esc(s.why)}</p><p class="hint">${esc(game.what)}. ${game.skills.map((k) => `${SKILLS[k].name}: level ${report.skills[k].level}`).join(", ")}.</p><p><a class="go" href="${href(s.id)}">Open ${esc(the(s.id))}</a></p></section>
<section class="card"><h3>Together, no screen</h3><p class="idea">${esc(today.text)}</p><p class="hint">For ${lower(today.skill)}. A new one tomorrow.</p></section></div>`;
}

export function skillsPart(report, data, open = new Set()) {
  const card = (s) => {
    const k = report.skills[s], levels = SKILLS[s].levels, t = totals(data, s), any = k.knows.length + k.learning.length + k.hard.length;
    const group = (title, list, kind, empty) => `<div class="group"><h4>${title} <span>${list.length}</span></h4>${list.length ? chips(s, latest(data, s, list), kind, `${kind}-${s}`, open) : `<p class="hint">${empty}</p>`}</div>`;
    const tries = [t.alone, t.helped, t.missed];
    const counted = t.tries ? `<div class="bar" aria-hidden="true">${tries.map((n, i) => (n ? `<i class="${["own", "help", "miss"][i]}" style="flex-grow:${n}"></i>` : "")).join("")}</div>
<p class="tries">${plural(t.tries, "try", "tries")}: <b class="key own" aria-hidden="true"></b>${t.alone} alone <b class="key help" aria-hidden="true"></b>${t.helped} with help <b class="key miss" aria-hidden="true"></b>${t.missed} missed</p>` : `<p class="hint">What is below comes from the old app.</p>`;
    const played = !t.tries && !any ? none(`Not enough play yet: no tries in ${lower(s)} are written down. They show after he plays ${gamesFor(s, report).map(the).join(" or ")}.`) :
      counted + fold(`examples-${s}`, open, `${k.knows.length} known · ${k.learning.length} learning · ${k.hard.length} to practice`,
        group("Knows", k.knows, "knows", "none yet") + group("Learning", k.learning, "learning", "nothing half way") + group("Still hard", k.hard, "hard", "nothing just now"));
    return `<section class="card skill" id="skill-${s}" tabindex="-1"><div><h3>${k.title}</h3>
<p class="now"><span>Level ${k.level} of ${k.of}</span><strong>${esc(k.name)}</strong><span>Like: ${esc(k.like)}</span></p>
<div class="rungs" aria-hidden="true">${levels.map((_, i) => `<i${i < k.level ? ' class="on"' : ""}></i>`).join("")}</div></div>
<div class="his">${played}</div></section>`;
  };
  const every = names.map((s) => `<h4>${SKILLS[s].name}</h4><ol>${SKILLS[s].levels.map((l) => `<li><b>${l.name}</b>, like ${esc(l.like)}</li>`).join("")}</ol>`).join("");
  return `<h2>By skill</h2><p class="hint">An item counts as known after he gets it right on his own on three different days. Items he missed last time are marked for practice.</p>
<div class="rows">${names.map(card).join("")}</div>${fold("all-levels", open, "See every level of every skill", every)}`;
}

/** Fourteen days of minutes as two blocks of seven; the week before is striped, so it reads without colour. */
function daysChart(report, open) {
  const gap = chartGap(report);
  if (gap) return none(gap);
  const most = Math.max(...report.days.map((d) => d.minutes)), peak = report.days.findIndex((d) => d.minutes === most);
  const col = (d, i) => `<div class="col"><b>${d.minutes && (i === peak || i === 13) ? mins(d.minutes).replace("under 1", "&lt;1") : ""}</b><span class="well">${d.minutes ? `<i style="height:${Math.max(4, (d.minutes / most) * 100)}%"></i>` : d.tries ? "<em>?</em>" : ""}</span><span>${date(d.day, { weekday: "narrow" })}</span></div>`;
  const week = (from, label, kind) => `<div class="week ${kind}"><div class="cols">${report.days.slice(from, from + 7).map((d, i) => col(d, from + i)).join("")}</div><p>${label}</p></div>`;
  return `<div class="days" role="img" aria-label="Minutes each day for 14 days. Most: ${mins(most)} on ${date(report.days[peak].day)}. The numbers are listed below.">${week(0, "Week before", "before")}${week(7, "Last 7 days", "now")}</div>
${report.days.some((d) => d.tries && !d.minutes) ? `<p class="hint">A ? is a day with tries but no minutes written down.</p>` : ""}
${fold("numbers", open, "The numbers, day by day", `<table><thead><tr><th scope="col">Day</th><th scope="col">Minutes</th><th scope="col">Tries</th></tr></thead><tbody>${report.days.map((d) => `<tr><th scope="row">${date(d.day, { weekday: "short", day: "numeric", month: "short" })}</th><td>${d.minutes ? mins(d.minutes) : 0}</td><td>${d.tries}</td></tr>`).join("")}</tbody></table>`)}`;
}

/** This week against the last: one sentence in words, then the numbers. */
function weeks({ week, last }) {
  if (!week.played && !last.played) return none("Not enough play yet to compare: nothing is written down in the last 14 days.");
  const fresh = (span, ids) => span.fresh.filter((id) => ids.includes(id.split(":")[0])).length, before = last.played > 0;
  const rows = [["Days he played", (x) => x.played], ["Minutes", (x) => mins(x.minutes)], ["Tries", (x) => x.tries], ["On his own", (x) => x.alone], ["With help", (x) => x.helped], ["Missed", (x) => x.missed], ["New words", (x) => fresh(x, ["read", "spell"])], ["New letter sounds", (x) => fresh(x, ["sound"])]];
  const more = week.played - last.played;
  const words = !before ? "Not enough play yet to compare: nothing is written down the week before." :
    `He played on ${more > 0 ? `${plural(more, "more day", "more days")} than` : more < 0 ? `${plural(-more, "day", "days")} fewer than` : "as many days as"} in the week before, ${mins(week.minutes)} minutes against ${mins(last.minutes)}.`;
  return `<p>${words}</p><table><thead><tr><th scope="col"><span class="sr">What</span></th><th scope="col">This week</th>${before ? `<th scope="col">Before</th>` : ""}</tr></thead><tbody>${rows.map(([label, of]) => `<tr><th scope="row">${label}</th><td>${of(week)}</td>${before ? `<td>${of(last)}</td>` : ""}</tr>`).join("")}</tbody></table>`;
}

/** How many stars he has. */
function stars(report) {
  const all = report.stars;
  if (!all) return none("No stars yet. A star he has won is never taken away.");
  return `<p><strong class="big">${all}</strong> ${all === 1 ? "star" : "stars"}.</p><p class="hint">Stars never go down.</p>`;
}

export function timePart(report, data, open = new Set()) {
  const head = "<h2>Over time</h2>";
  if (!anyPlay(report, data)) return `${head}${none("Not enough play yet: nothing is written down. Days, minutes and new words show here after his first game.")}<section class="card"><h3>Stars</h3>${stars(report)}</section>`;
  const news = names.map((s) => [s, report.week.fresh.filter((id) => id.startsWith(s + ":")).map((id) => id.slice(s.length + 1))]).filter(([, l]) => l.length);
  return `${head}<div class="pairs">
<section class="card"><h3>Minutes, last 14 days</h3>${daysChart(report, open)}</section>
<section class="card"><h3>This week and the week before</h3>${weeks(report)}</section>
<section class="card"><h3>New on his own this week</h3>${news.map(([s, l]) => `<h4>${SKILLS[s].name} <span>${l.length}</span></h4>${chips(s, l, "new", `new-${s}`, open)}`).join("") || none("Nothing new on his own yet this week.")}</section>
<section class="card"><h3>Stars</h3>${stars(report)}</section></div>`;
}

/** The jobs a game gives stars for: its own name, except that the drive calls its job "fetch" and the workshop names each present. */
function starred(id, data) {
  // The workshop's jobs and the reading outside belong to whichever robot did them; every other game gives its stars under its own name.
  const jobs = { workshop: ["read", "spell", "count"], drive: ["fetch"] }[id] || [id];
  return Object.values(data.own || {}).reduce((n, o) => n + jobs.reduce((m, job) => m + (o.count?.[job] || +!!o.stars?.includes(job)), 0), 0);
}

export function gamesPart(report, data, open = new Set()) {
  const level = (s) => `<span class="set"><b>${SHORT[s]} ${report.skills[s].level}</b></span>`;
  // The page that stood in a game's place before stays, for whoever misses something of it: here, and above the clouds in his world.
  const before = (id) => MOONS.filter((m) => m.old && m.to === id).map((m) => `<p class="was"><a href="${globalThis.location ? esc(pageOf(m.page)) : m.page}">${esc(m.old)}</a>, the page from before. In his world it is above the clouds.</p>`).join("");
  const row = ([id, g]) => {
    const played = report.week.games[id]?.minutes || 0;
    return `<li><h3>${esc(g.name)}</h3><p>${esc(g.what)}</p><p class="hint">${played ? `${mins(played)} min this week` : "not this week"} · ${starred(id, data) ? plural(starred(id, data), "star") : "no star yet"}</p><div class="sets">${g.skills.map(level).join("")}</div>${before(id)}<a class="open" href="${href(id)}" aria-label="Open ${esc(the(id))}">Open</a></li>`;
  };
  // Folded on a phone, where eleven rows would make the page half as long again.
  return `<h2>All games</h2>${fold("games", open, `${Object.keys(DONE).length} games: what he does there, minutes, stars, level`, `<ul class="games">${Object.entries(DONE).map(row).join("")}</ul>`)}`;
}

export function creditsPart(credits) {
  return Object.entries(credits).map(([what, c]) => `<li>${/^https:\/\//.test(c.url) ? `<a href="${esc(c.url)}">${esc(what)}</a>` : esc(what)}: ${esc(c.by)}, ${esc(c.licence)}</li>`).join("");
}

export function start(doc = document, store = globalThis.localStorage, today = dayOf) {
  const at = (id) => doc.getElementById(id), get = (k) => { try { return store.getItem(k); } catch (_) { return null; } };
  const say = (id, text) => (at(id).textContent = text);
  const stamp = () => [today(), get("aury-keep"), get("kid-stars"), get("words-name"), get("learn-diary")].join("\n");
  Cheer.use(store); // The same place as everything else on this page.
  const keep = new Keep(store, today), read = () => ((keep.data = keep.load()), keep);
  let drawn = null, offered = null, credited = false;
  function draw() {
    const open = new Set([...(doc.querySelectorAll?.("details[data-id]") || [])].filter((d) => d.open).map((d) => d.dataset.id));
    if (drawn === null && globalThis.matchMedia?.("(min-width: 760px)").matches) open.add("games");
    read().data = withDiary(keep.data, get("learn-diary"));
    const report = keep.report(), data = keep.data, name = (get("words-name") || "").replace(/[^\p{L} '-]/gu, "").trim();
    at("glance").innerHTML = glancePart(report, data, name && name[0].toUpperCase() + name.slice(1).toLowerCase());
    at("level").innerHTML = levelPart(Grow.view(), open);
    at("cheer").innerHTML = cheerPart(Cheer.level());
    at("next").innerHTML = nextPart(report, data);
    at("skills").innerHTML = skillsPart(report, data, open);
    at("time").innerHTML = timePart(report, data, open);
    at("games").innerHTML = gamesPart(report, data, open);
    drawn = stamp();
  }
  /* Read afresh before writing, so nothing a game wrote meanwhile is lost; then draw again with the pressed button staying under the thumb. */
  function put(el, stay) {
    const { kind, key, n } = el.dataset, was = el.getBoundingClientRect?.().top, now = () => Grow.view().filter((v) => !kind || v.kind === kind);
    read(); if (kind) Grow.put(kind, Number(n), stay(now()[0].stay)); else Grow.nudge(Number(n)); const kept = JSON.parse(get(Grow.KEY) || "{}").at;
    draw();
    say("said", now().every((v) => kept?.[v.kind] === v.step) ? now().map((v) => `${SCALES[v.kind]}: ${v.name}${v.stay ? ", and it stays there" : ""}.`).join(" ") : "This browser would not save that.");
    let to = doc.querySelector?.(`[data-key="${key}"]`);
    if (to?.disabled) to = at(`scale-${kind || "all"}`);
    if (!to) return;
    to.focus?.({ preventScroll: true });
    if (was !== undefined) globalThis.scrollBy?.(0, to.getBoundingClientRect().top - was);
  }
  const settings = () => { try { const s = JSON.parse(get("learn-settings")); return s && typeof s === "object" && !Array.isArray(s) ? s : {}; } catch (_) { return {}; } };
  const switches = () => { for (const id of ["voice", "sound", "moves"]) at(id).setAttribute("aria-checked", String(settings()[id] !== false)); };

  at("page").addEventListener("click", async (e) => {
    const el = e.target.closest("button[data-act]");
    if (!el) return;
    const act = el.dataset.act;
    if (act === "scale" || act === "all") put(el, (stay) => stay);
    if (act === "hold") put(el, (stay) => !stay);
    if (act === "cheer") {
      const n = Number(el.dataset.n), kept = Cheer.set(n) === n;
      at("cheer").innerHTML = cheerPart(Cheer.level());
      doc.querySelector?.(`[data-key="cheer-${n}"]`)?.focus?.({ preventScroll: true });
      say("said", kept ? `Celebrations: ${n}.` : "This browser would not save that.");
    }
    if (act === "switch") {
      try {
        store.setItem("learn-settings", JSON.stringify({ ...settings(), [el.id]: settings()[el.id] === false }));
      } catch (_) {
        say("said", "This browser would not save that.");
      }
      switches();
    }
    if (act === "save") {
      const a = doc.createElement("a");
      a.href = URL.createObjectURL(new Blob([copyOf(store)], { type: "application/json" }));
      a.download = `progress-${new Date().toLocaleDateString("sv")}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      say("copied", "A file was saved. Keep it somewhere safe.");
    }
    if (act === "bring") at("file").click();
    if (act === "no") { offered = null; at("ask").hidden = true; say("copied", "Nothing was changed."); }
    if (act === "yes" && offered) {
      const ok = putCopy(store, offered);
      offered = null;
      at("ask").hidden = true;
      say("copied", ok ? "Done. The page now shows what was in the file." : "This browser would not store the file. Nothing was changed.");
      draw();
      switches();
    }
  });
  at("file").addEventListener("change", async () => {
    const el = at("file");
    if (!el.files[0]) return;
    const got = readCopy(await el.files[0].text(), store, today);
    el.value = "";
    offered = got.data || null;
    at("ask").hidden = !offered;
    say("copied", got.error || "");
    say("question", got.ask || "");
  });
  // Fetched only when opened: who made the sounds.
  at("settings").addEventListener("toggle", async () => {
    if (!at("settings").open) return;
    const pace = Number(get("aury-pace"));
    say("paced", pace ? `On this device the games show ${pace} pictures a second. 60 is as smooth as it gets on most screens.` : "How smoothly the games run on this device is measured while they are played.");
    if (credited) return;
    try {
      at("credits").innerHTML = creditsPart(await (await fetch(new URL("../sounds/credits.json", import.meta.url))).json());
      credited = true;
    } catch (_) {
      at("credits").innerHTML = "<li>The list did not load. Open this again with internet.</li>";
    }
  });
  // Coming back from a game, or from another tab: show what is true now.
  const again = () => { if (doc.visibilityState !== "hidden" && stamp() !== drawn) draw(); switches(); };
  doc.addEventListener("visibilitychange", again);
  globalThis.addEventListener?.("pageshow", again);
  globalThis.addEventListener?.("storage", again);
  const back = at("back"); // From the address of this page, as every way into the app here.
  if (back && globalThis.location) back.href = new URL("../", location.href).href;
  draw();
  switches();
  if (doc.documentElement?.dataset) doc.documentElement.dataset.ready = "grownups";
}

if (typeof document !== "undefined") start();
