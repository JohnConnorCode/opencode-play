/* Shared lesson rules: concrete quantities, place value, number patterns, and which missed sums return. */
(function (root) {
  "use strict";
  // Without it (a blocked file) every puzzle still works; missed ones just do not return.
  const Memory =
    typeof module === "object" ? require("./learn-logic.js") : root.LearnLogic;
  const prompts = {
    build: "Build this number. A long block is ten. A small block is one.",
    count: "How many? Count the tens, then the ones.",
    apples: "Touch each apple once to count.",
    more: "Which group has more?",
    find: "Find this number.",
    add: "Put the two groups together. How many altogether?",
    sub: "How many are left?",
    seq: "Which number is missing?",
    jump: "Jump by",
    start: "Start with",
    take: "Take away",
    plus: "plus",
    equals: "equals",
    correct: "You did it!",
    retry: "Try again. You can change your blocks.",
    ten: "Ten ones make one ten.",
    undo: "One ten makes ten ones.",
    built: "You built",
    target: "Make",
  };
  const split = (n) => ({ tens: Math.floor(n / 10), ones: n % 10 });
  // `asked` holds the numbers of a puzzle that is coming back.
  function makeRound(mode, limit, random = Math.random, asked = {}) {
    const rand = (a, b) => a + Math.floor(random() * (b - a + 1));
    const shuffle = (a) => {
      for (let i = a.length - 1; i > 0; i--) {
        const j = rand(0, i);
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };
    function choices(answer, zero = false) {
      const pool = [
        ...new Set([
          answer - 1,
          answer + 1,
          answer - 10,
          answer + 10,
          answer - 2,
          answer + 2,
        ]),
      ].filter((n) => n >= (zero ? 0 : 1) && n <= limit);
      for (let n = zero ? 0 : 1; pool.length < 2 && n <= limit; n++)
        if (n !== answer && !pool.includes(n)) pool.push(n);
      return shuffle([answer, ...shuffle(pool).slice(0, 2)]);
    }
    const items = (n, group = 0) =>
      Array.from({ length: n }, (_, index) => ({
        id: `${group}:${index}`,
        index,
        group,
        counted: false,
        removed: false,
        ordinal: 0,
      }));
    const value =
      asked.value ?? rand(mode === "build" && limit > 10 ? 11 : 1, limit);
    const r = {
      mode,
      items: [],
      choices: [],
      answer: value,
      key: `${mode}:${value}`,
      tiles: false,
      grouped: false,
      blocks: limit > 10,
      built: 0,
    };
    if (mode === "build") {
      r.choices = [value];
    } else if (mode === "count") {
      r.items = items(value);
      r.choices = choices(value);
    } else if (mode === "find") {
      r.tiles = true;
      r.choices = choices(value);
    } else if (mode === "add") {
      const a = asked.a ?? rand(1, limit - 1),
        b = asked.b ?? rand(1, limit - a);
      Object.assign(r, {
        a,
        b,
        answer: a + b,
        items: [...items(a), ...items(b, 1)],
        grouped: true,
        key: `${a} + ${b}`,
        choices: choices(a + b),
      });
    } else if (mode === "sub") {
      const a = asked.a ?? rand(2, limit),
        b = asked.b ?? rand(1, a);
      Object.assign(r, {
        a,
        b,
        answer: a - b,
        items: items(a),
        key: `${a} - ${b}`,
        choices: choices(a - b, true),
      });
    } else if (mode === "more") {
      const a = asked.a ?? rand(1, limit);
      let b = asked.b ?? rand(1, limit - 1);
      if (!asked.b && b >= a) b++;
      Object.assign(r, {
        a,
        b,
        answer: a > b ? 0 : 1,
        items: [...items(a), ...items(b, 1)],
        grouped: true,
        key: `more:${a}:${b}`,
        choices: [0, 1],
      });
    } else if (mode === "seq") {
      const steps = [2, 5, 10].filter((n) => n * 2 <= limit);
      const step =
        asked.step ?? (limit > 10 ? steps[rand(0, steps.length - 1)] : 1);
      const start =
        asked.start ??
        (step === 1
          ? rand(1, limit - 2)
          : step === 2
            ? rand(0, limit - step * 2)
            : rand(0, Math.floor((limit - step * 2) / step)) * step);
      const gap = asked.gap ?? rand(1, 2),
        sequence = [start, start + step, start + step * 2];
      Object.assign(r, {
        step,
        sequence,
        gap,
        answer: sequence[gap],
        tiles: true,
        key: step === 1 ? `seq:${start}:${gap}` : `seq:${start}:${step}:${gap}`,
        choices: choices(sequence[gap], true),
      });
    }
    return r;
  }

  // ---------- puzzles he missed come back on a later day ----------
  const MOST = 40,
    KNOWN = 3,
    TOP = 100;
  // A puzzle's key holds its numbers. Null when it is broken or too big for this range.
  function numbers(key, limit) {
    const sum = /^(\d{1,3}) ([+-]) (\d{1,3})$/.exec(key),
      one = /^(build|count|find):(\d{1,3})$/.exec(key),
      two = /^more:(\d{1,3}):(\d{1,3})$/.exec(key),
      row = /^seq:(\d{1,3}):(?:(2|5|10):)?([12])$/.exec(key);
    const fits = (n) => n >= 1 && n <= limit;
    if (sum) {
      const a = +sum[1],
        b = +sum[3],
        add = sum[2] === "+";
      return fits(a) && fits(b) && (add ? a + b <= limit : b <= a)
        ? { mode: add ? "add" : "sub", a, b }
        : null;
    }
    if (one) return fits(+one[2]) ? { mode: one[1], value: +one[2] } : null;
    if (two) {
      const a = +two[1],
        b = +two[2];
      return fits(a) && fits(b) && a !== b ? { mode: "more", a, b } : null;
    }
    if (row) {
      const start = +row[1],
        step = +(row[2] || 1);
      return start + step * 2 <= limit
        ? { mode: "seq", start, step, gap: +row[3] }
        : null;
    }
    return null;
  }
  function again(key, limit, random) {
    const asked = numbers(key, limit),
      round = asked && makeRound(asked.mode, limit, random, asked);
    return round?.key === key ? round : null; // "007" is not a key we wrote.
  }
  // What is stored may be old or broken. Only a puzzle that can be solved is kept.
  const whole = (n, a, b) => Number.isInteger(n) && n >= a && n <= b;
  const kept = (store) =>
    Object.fromEntries(
      Object.entries(store || {}).filter(
        ([key, e]) =>
          e &&
          Number.isInteger(e.due) &&
          whole(e.gap, 1, 64) &&
          whole(e.ok, 0, KNOWN - 1) &&
          again(key, TOP),
      ),
    );
  // A slip brings a puzzle in. Clean answers count once per due day, and the third lets it go.
  function learn(store, key, clean, day = Memory?.today()) {
    const all = kept(store),
      old = all[key];
    if (!Memory || (clean && !(old?.due <= day))) return all;
    const ok = clean ? old.ok + 1 : 0;
    delete all[key];
    if (ok < KNOWN) all[key] = { ...Memory.remember(old, clean, day), ok };
    // Too many: let go of the one that can wait longest, never the one just missed.
    const spare = Object.keys(all)
      .filter((k) => k !== key)
      .sort((a, b) => all[b].due - all[a].due);
    while (Object.keys(all).length > MOST) delete all[spare.shift()];
    return all;
  }
  // The missed puzzles of this game that fit the range and have waited long enough, hardest first.
  function due(store, mode, limit, day = Memory?.today()) {
    if (!Memory) return [];
    const mine = Object.fromEntries(
      Object.entries(kept(store)).filter(
        ([key]) => numbers(key, limit)?.mode === mode,
      ),
    );
    return Memory.waiting(mine, mine, day);
  }
  // Two in every five puzzles at most: the second and the fourth. `turn` counts from zero.
  function returning(store, mode, limit, turn, last, day) {
    if ((turn % 5) % 2 === 0) return null;
    const key = due(store, mode, limit, day).find((k) => k !== last);
    return key ? { ...again(key, limit), back: true } : null;
  }
  const api = {
    prompts,
    split,
    makeRound,
    again,
    learn,
    due,
    returning,
    ranges: [5, 10, 20, 50, 100],
  };
  if (typeof module === "object" && module.exports) module.exports = api;
  root.MathMeadowLessons = api;
})(typeof window === "object" ? window : globalThis);
