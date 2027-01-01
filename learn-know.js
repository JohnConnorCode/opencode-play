/* What he knows, thing by thing, wherever he showed it: l a letter by its sound, r a word he read, s a word he spelled, h a word he understood when he
   heard it, n a sum or a kind of number task. Alone on a new day: one day more. Missed: it starts over and comes back tomorrow. What he can do comes back
   after 1, 2, 4, 8, 16, 32 days. Three days in a row, and it is sure (docs/reading-path.md). Everything stays on this device. Tested in tests/learn-know.cjs. */
(function (root) {
  "use strict";
  const GAPS = [1, 1, 2, 4, 8, 16, 32], SURE = 3, MOST = 1500, KIND = /^[lrshn]:./;
  // all: { "r:cat": [days alone in a row, the last day, the day it comes back, the race it came from, the day it became sure] }.
  const clean = (all) => Object.fromEntries(Object.entries(all && typeof all === "object" && !Array.isArray(all) ? all : {}).filter(([id, v]) => KIND.test(id) && Array.isArray(v) && [v[0], v[1], v[2]].every(Number.isInteger)).map(([id, [n, last, due, from, since]]) => [id, [n, last, due, typeof from === "string" ? from : "", since || 0]]));
  function note(all, id, alone, day, from = "") {
    const [n = 0, last = 0, , was = "", since = 0] = all[id] || [], days = !alone ? 0 : last === day && n ? n : n + 1; // Twice on one day is once.
    const next = { ...all, [id]: [days, day, day + GAPS[Math.min(days, GAPS.length - 1)], from || was, days < SURE ? 0 : since || day] };
    const ids = Object.keys(next);
    if (ids.length > MOST) for (const old of ids.filter((x) => x !== id).sort((a, b) => next[b][0] - next[a][0] || next[a][1] - next[b][1]).slice(0, ids.length - MOST)) delete next[old]; // What sits best goes first.
    return next;
  }
  // A whole game at once. tally: { id: [right at the first try, asked, race] }. Four of five is alone.
  const add = (all, tally, day) => Object.entries(tally).reduce((s, [id, [right, of, from]]) => note(s, id, right / of >= 0.8, day, from), clean(all));
  // What should come back today: first what he missed, then what has waited longest.
  const due = (all, day, fit = () => true) => Object.entries(clean(all)).filter(([id, v]) => v[2] <= day && fit(id, v[3])).sort(([, a], [, b]) => (a[0] ? 1 : 0) - (b[0] ? 1 : 0) || a[2] - b[2]).map(([id]) => id);
  // For the grown-ups: of one kind, what is sure, what is on its way, and what became sure in the last seven days.
  function view(all, kind, day) {
    const list = Object.entries(clean(all)).filter(([id]) => id[0] === kind).map(([id, v]) => [id.slice(2), v]), names = (l) => l.sort((a, b) => b[1][0] - a[1][0] || (a[0] < b[0] ? -1 : 1)).map(([x]) => x);
    return { sure: names(list.filter(([, v]) => v[0] >= SURE)), learning: names(list.filter(([, v]) => v[0] > 0 && v[0] < SURE)), missed: names(list.filter(([, v]) => !v[0])), week: names(list.filter(([, v]) => v[0] >= SURE && v[4] > day - 7)) };
  }
  const rules = { SURE, GAPS, MOST, clean, note, add, due, view };
  if (typeof module === "object") return void (module.exports = rules);
  // On the pages: everything that asks one thing says here how it went.
  const get = () => { try { return clean(JSON.parse(localStorage.getItem("learn-know"))); } catch (_) { return {}; } };
  const saw = (tally, from = get()) => { const all = add(from, tally, root.LearnLogic.today()); try { localStorage.setItem("learn-know", JSON.stringify(all)); } catch (_) {} return all; };
  root.LearnKnow = { ...rules, get, saw };
})(this);
