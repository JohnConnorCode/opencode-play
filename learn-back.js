/* What a hand had to show him comes back: a word, a letter or a number, early in the next day's play and once more three days
   after he did it alone. Alone that second time too, and it is gone. Shown again, and it starts over.
   Spelled words (learn-spell) and sums (learn-sums) have their own days already; here they only help to choose the game.
   Everything stays on this device. The rules are tested in tests/learn-back.cjs. */
(function (root) {
  "use strict";
  const MOST = 40, AGAIN = 3, OLD = 14, TRIES = 200, LIMIT = 30; // OLD: days it waits in vain. LIMIT: ms, so that no screen freezes.
  // An item is its kind and itself: "wcat", "lb", "n3".
  const sound = (id, e) => /^(w[a-z]{2,14}|l[a-z]|n([1-9]|10))$/.test(id) && e && Number.isInteger(e.due) && typeof e.g === "string";
  const kept = (store) => Object.fromEntries(Object.entries(store && typeof store === "object" ? store : {}).filter(([id, e]) => sound(id, e)));
  function note(store, id, helped, day, game = "") {
    const all = kept(store), old = all[id];
    if (helped) all[id] = { due: day + 1, ok: 0, g: game };
    else if (old?.due <= day) old.ok ? delete all[id] : (all[id] = { ...old, ok: 1, due: day + AGAIN });
    // Too many: let go of what can wait longest, never of the newest.
    const spare = Object.keys(all).filter((x) => x !== id).sort((a, b) => all[b].due - all[a].due);
    while (Object.keys(all).length > MOST) delete all[spare.shift()];
    return kept(all);
  }
  const due = (store, day, kind = "") => { const all = kept(store); return Object.keys(all).filter((id) => all[id].due <= day && all[id].due > day - OLD && id.startsWith(kind)).sort((a, b) => all[a].due - all[b].due); };
  // A puzzle with something in it that is due, if this game has one. holds: what a puzzle asks for. can: is it in this game at all?
  function bring(ids, make, holds, can = () => true) {
    const end = performance.now() + LIMIT;
    for (const id of ids.filter(can)) for (let i = 0; i < TRIES && performance.now() < end; i++) {
      const p = make(id);
      if (holds(p).includes(id)) return p;
    }
    return make();
  }
  // Which games can ask for it, by level.
  const RANGE = { pop: [[1, 3], [1, 5], [1, 10], [1, 10]], feed: [[1, 3], [2, 5], [2, 5], [1, 10]], tower: [[2, 3], [3, 5], [3, 6], [5, 8]] }, ROADS = ["ltivochuf", "aedpjnzkmw", "bgrsaekm"];
  function suits(id, level, by = {}, own = "abcdefghijklmnopqrstuvwxyz") { // own: the letters whose sound is recorded.
    const x = id.slice(1), at = (k, most) => Math.min(most, Math.max(1, level(k)));
    if (id[0] === "n") return Object.keys(RANGE).filter((k) => { const [low, high] = RANGE[k][at(k, 4) - 1]; return +x >= low && +x <= high && !(k === "feed" && at(k, 4) === 4 && +x === 5); }); // There it is up to four of two kinds, or six and more.
    if (id[0] === "l") return [...(own.includes(x) ? ["letter"] : []), ...(ROADS[at("road", 3) - 1].includes(x) ? ["road"] : [])];
    return [];
  }
  const ASK = ["rhyme", "start"];
  // The games that have something waiting today, what waited longest first.
  // know: what is due in the races (learn-know.js). From three on it is a race of its own.
  function games({ back, spell, sums, levels, by, own, know = [] }, day) {
    const level = (k) => Number(levels?.[k]?.level) || 1, all = kept(back), list = [];
    for (const id of due(back, day)) { const fit = suits(id, level, by, own); list.push(...(fit.length ? fit : ASK.includes(all[id].g) ? [all[id].g] : [])); } // Only a game that can ask for it.
    for (const e of Object.values(sums || {})) if (e?.due <= day && typeof e.kind === "string") list.push(e.kind);
    if (Object.entries(spell || {}).some(([w, e]) => e?.hard && e.due <= day && by?.[w] && (w.length < 5 || level("spell") > 1))) list.push("spell");
    if (know.length > 2) list.push(...know.map((id) => ({ n: "racen", s: "races" })[id[0]] || "racer"));
    return [...new Set(list)].filter(Boolean);
  }
  const rules = { MOST, AGAIN, note, due, bring, suits, games };
  if (typeof module === "object") return void (module.exports = rules);

  const get = (key) => { if (root.Learn) return root.Learn.get(key, {}); try { return JSON.parse(localStorage.getItem(key)) || {}; } catch (_) { return {}; } }, today = () => root.LearnLogic.today();
  root.LearnBack = {
    saw(game, ids, helped) {
      const old = get("learn-back"), day = today();
      root.Learn.put("learn-back", ids.reduce((s, id) => note(s, id, helped, day, game), old));
      if (game === "letter") root.LearnKnow.saw(Object.fromEntries(ids.map((id) => ["l:" + id.slice(1), [+!helped, 1, ""]])));
    },
    bring: (kind, make, holds, can) => bring(due(get("learn-back"), today(), kind), make, holds, can),
    due: (kind) => due(get("learn-back"), today(), kind),
    games: () => games({ back: get("learn-back"), spell: get("learn-spell"), sums: get("learn-sums"), levels: get("learn-levels"), know: root.LearnKnow?.due(root.LearnKnow.get(), today(), (_, from) => from), by: root.LearnWords?.by, own: root.LearnPath?.voiced(get("learn-path"), root.Learn ? root.Learn.get("learn-own", []) : get("learn-own")) || [] }, today()),
  };
})(this);
