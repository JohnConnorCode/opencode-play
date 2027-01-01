/* Sums he found hard, kept as whole puzzles until he knows them. Tested in tests/number-memory.cjs. */
(function (root) {
  "use strict";
  const L = typeof module === "object" ? require("./learn-logic.js") : root.LearnLogic;
  const MOST = 40, KNOWN = 3, FOODS = ["apple", "banana", "carrot", "egg"]; // As in number-play.js.
  const int = (n, a, b) => Number.isInteger(n) && n >= a && n <= b;
  const ints = (list, a, b) => Array.isArray(list) && list.length > 0 && list.length <= 9 && list.every((n) => int(n, a, b));
  const offers = (p, answer) => ints(p.choices, 1, 10000) && p.choices.includes(answer);
  const count = (list, n) => list.filter((x) => x === n).length;

  // What is stored may be old or broken. Only a puzzle that can be solved comes back.
  const SOUND = {
    bridge: (p) => p.kind === "groups"
      ? int(p.size, 1, 10) && int(p.answer, 1, 10) && p.target === p.size * p.answer && offers(p, p.answer)
      : int(p.target, 2, 10000) && int(p.given, 0, 9999) && p.kind === (p.given ? "missing" : "make") && ints(p.need, 1, 10000) && ints(p.rods, 1, 10000)
        && p.need.reduce((a, n) => a + n, p.given) === p.target && p.need.every((n) => count(p.rods, n) >= count(p.need, n)),
    jump: (p) => int(p.step, 1, 100) && int(p.hops, 1, 8) && typeof p.back === "boolean" && p.end === p.start + (p.back ? -1 : 1) * p.step * p.hops
      && ints(p.pads, 0, 1000) && [6, 9].includes(p.pads.length) && p.pads.every((n, i) => n === p.pads[0] + i * p.step) && p.pads.includes(p.start) && p.pads.includes(p.end)
      && (p.ask === "land" || (p.ask === "hops" && offers(p, p.hops))),
    share: (p) => int(p.groups, 2, 5) && int(p.each, 1, 6) && p.total === p.groups * p.each && [undefined, 10, 100].includes(p.unit)
      && (p.kind === "deal" ? !p.unit : (p.kind === "each" && offers(p, p.each * (p.unit || 1))) || (p.kind === "total" && offers(p, p.total * (p.unit || 1)))),
    pop: (p) => ints(p.calls, 1, 1000) && ints(p.choices, 1, 1000) && p.calls.length > 1 && p.calls.length < 6 && new Set(p.calls).size === p.calls.length && p.choices.length === p.calls.length
      && p.calls.every((n) => p.choices.includes(n)) && typeof p.dots === "boolean" && typeof p.order === "boolean" && (!p.order || p.calls.every((n, i) => n === p.calls[0] + i)),
    feed: (p) => int(p.want, 1, 100) && (!p.extra || FOODS.includes(p.extra)) && (p.orders === undefined || (Array.isArray(p.orders) && [1, 2].includes(p.orders.length)
      && p.orders.every((o) => Array.isArray(o) && FOODS.includes(o[0]) && int(o[1], 1, 100)) && new Set([p.extra, ...p.orders.map((o) => o[0])]).size === p.orders.length + 1 && p.orders.reduce((n, o) => n + o[1], 0) === p.want)),
    ride: (p) => int(p.a, 1, 100) && int(p.b, 1, 100) && p.total === p.a + p.b && p.total <= 100 && offers(p, p.total),
    snow: (p) => int(p.have, 2, 100) && int(p.away, 1, p.have - 1) && p.left === p.have - p.away && offers(p, p.left),
    tower: (p) => int(p.tall, 2, 100) && Array.isArray(p.choices) && (!p.choices.length || offers(p, p.tall)),
    same: (p) => int(p.more, 2, 100) && int(p.less, 1, p.more - 1) && typeof p.right === "boolean" && Array.isArray(p.choices) && (!p.choices.length || offers(p, p.more - p.less)),
  };
  const valid = (kind, p) => Object.hasOwn(SOUND, kind) && !!p && SOUND[kind](p);

  // The same sum has one name, whatever wrong answers or empty pads came with it.
  const NAME = {
    bridge: (p) => (p.kind === "groups" ? `groups ${p.answer}x${p.size}` : `${p.kind} ${[p.given, ...[...p.need].sort((a, b) => a - b)].join("+")}`),
    jump: (p) => `${p.ask} ${p.start}${p.back ? "-" : "+"}${p.hops}x${p.step}`,
    share: (p) => `${p.kind} ${p.groups}x${p.each}${p.unit ? `x${p.unit}` : ""}`,
    pop: (p) => (p.order ? "order " : "") + [...p.calls].sort((a, b) => a - b).join(" "),
    feed: (p) => (p.orders?.length > 1 ? p.orders.map((o) => o[1]).sort().join(" and ") : `${p.want}`),
    ride: (p) => `${p.a}+${p.b}`,
    snow: (p) => `${p.have}-${p.away}`,
    same: (p) => `${p.less} to ${p.more}`,
    tower: (p) => `${p.tall}`,
  };
  const key = (kind, p) => `${kind} ${NAME[kind](p)}`;
  const kept = (store) => Object.fromEntries(Object.entries(store || {}).filter(([k, e]) =>
    e && valid(e.kind, e.p) && k === key(e.kind, e.p) && Number.isInteger(e.due) && int(e.gap, 1, 64) && int(e.ok, 0, KNOWN - 1)));

  // A slip brings a sum in. Clean answers count once per due day, and the third lets it go.
  function learn(store, kind, p, clean, day) {
    const all = kept(store), k = key(kind, p), old = all[k];
    if (clean && !(old?.due <= day)) return all;
    const ok = clean ? old.ok + 1 : 0;
    delete all[k];
    if (ok < KNOWN) all[k] = { ...L.remember(old, clean, day), kind, p, ok };
    // Too many: let go of the one that can wait longest, never the one just missed.
    const spare = Object.keys(all).filter((x) => x !== k).sort((a, b) => all[b].due - all[a].due);
    while (Object.keys(all).length > MOST) delete all[spare.shift()];
    return all;
  }
  // Copies, so a game can write on them.
  function due(store, kind, day, many = 2) {
    const mine = Object.fromEntries(Object.entries(kept(store)).filter(([, e]) => e.kind === kind));
    return L.waiting(mine, mine, day).slice(0, many).map((k) => JSON.parse(JSON.stringify(mine[k].p)));
  }
  // How a grown-up would write the sum, hardest first.
  const SUM = {
    bridge: (p) => (p.kind === "groups" ? `${p.answer} × ${p.size}` : p.kind === "missing" ? `${p.given} + ? = ${p.target}` : p.need.join(" + ")),
    jump: (p) => `${p.start} ${p.back ? "−" : "+"} ${p.hops * p.step}`,
    share: (p) => (p.kind === "total" ? `${p.groups} × ${p.each * (p.unit || 1)}` : `${p.total * (p.unit || 1)} ÷ ${p.groups}`),
    pop: (p) => (p.order ? `count on from ${p.calls[0]}` : `find ${[...p.calls].sort((a, b) => a - b).join(", ")}`),
    feed: (p) => `count out ${p.orders?.length > 1 ? p.orders.map((o) => o[1]).join(" and ") : p.want}`,
    ride: (p) => `${p.a} + ${p.b}`,
    snow: (p) => `${p.have} − ${p.away}`,
    same: (p) => `${p.less} + ? = ${p.more}`,
    tower: (p) => `a tower of ${p.tall}`,
  };
  const written = (store) => [...new Set(Object.values(kept(store)).sort((a, b) => a.ok - b.ok || a.due - b.due).map((e) => SUM[e.kind](e.p)))];
  // A new puzzle that is not the one he just had.
  function other(kind, make, last) {
    let p = make();
    for (let i = 0; i < 30 && key(kind, p) === last; i++) p = make();
    return p;
  }
  const api = { MOST, written, valid, key, learn, due, other };
  if (typeof module === "object") module.exports = api;
  else root.NumberMemory = api;
})(this);
