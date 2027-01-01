/* Centerline strokes in a 100 × 100 writing space. No font or ink-area scoring.
   Also decides which letter comes next. Tested in tests/words-tracing.cjs. */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  // The same 1, 2, 4, 8 day memory as Spell and Read. Without it, letters simply go in order.
  const logic = node ? require('./learn-logic.js') : root.LearnLogic;
  const line = (...points) => points;
  function curve(...points) {
    const result = [];
    for (let i = 0; i <= 60; i++) {
      const t = i / 60,
        u = 1 - t;
      result.push(
        [0, 1].map(
          (axis) =>
            u ** 3 * points[0][axis] +
            3 * u ** 2 * t * points[1][axis] +
            3 * u * t ** 2 * points[2][axis] +
            t ** 3 * points[3][axis],
        ),
      );
    }
    return result;
  }
  const oval = () => [
    ...curve([50, 18], [14, 18], [14, 82], [50, 82]),
    ...curve([50, 82], [86, 82], [86, 18], [50, 18]).slice(1),
  ];
  const bowl = (top, bottom) => curve([30, top], [83, top], [83, bottom], [30, bottom]);
  const strokes = {
    A: [line([50, 18], [24, 82]), line([50, 18], [76, 82]), line([35, 55], [65, 55])],
    B: [line([30, 18], [30, 82]), bowl(18, 50), bowl(50, 82)],
    C: [curve([74, 27], [13, -9], [10, 110], [74, 73])],
    D: [line([30, 18], [30, 82]), bowl(18, 82)],
    E: [
      line([30, 18], [30, 82]),
      line([30, 18], [72, 18]),
      line([30, 50], [65, 50]),
      line([30, 82], [72, 82]),
    ],
    F: [line([30, 18], [30, 82]), line([30, 18], [72, 18]), line([30, 50], [65, 50])],
    G: [curve([74, 27], [13, -9], [10, 110], [74, 73]), line([74, 73], [74, 53], [54, 53])],
    H: [line([28, 18], [28, 82]), line([72, 18], [72, 82]), line([28, 50], [72, 50])],
    I: [line([50, 18], [50, 82]), line([32, 18], [68, 18]), line([32, 82], [68, 82])],
    J: [
      line([70, 18], [70, 65]).concat(curve([70, 65], [70, 91], [27, 91], [27, 65]).slice(1)),
      line([43, 18], [78, 18]),
    ],
    K: [line([28, 18], [28, 82]), line([72, 18], [28, 52]), line([28, 52], [74, 82])],
    L: [line([30, 18], [30, 82]), line([30, 82], [74, 82])],
    M: [line([23, 18], [23, 82]), line([23, 18], [50, 57], [77, 18]), line([77, 18], [77, 82])],
    N: [line([27, 18], [27, 82]), line([27, 18], [73, 82]), line([73, 18], [73, 82])],
    O: [oval()],
    P: [line([30, 18], [30, 82]), bowl(18, 51)],
    Q: [oval(), line([57, 66], [78, 88])],
    R: [line([30, 18], [30, 82]), bowl(18, 51), line([47, 51], [76, 82])],
    S: [
      [
        ...curve([73, 26], [18, -6], [8, 48], [50, 50]),
        ...curve([50, 50], [94, 53], [79, 108], [25, 74]).slice(1),
      ],
    ],
    T: [line([24, 18], [76, 18]), line([50, 18], [50, 82])],
    U: [
      line([27, 18], [27, 62]).concat(curve([27, 62], [27, 89], [73, 89], [73, 62]).slice(1), [
        [73, 18],
      ]),
    ],
    V: [line([24, 18], [50, 82], [76, 18])],
    W: [line([17, 18], [32, 82], [50, 43], [68, 82], [83, 18])],
    X: [line([26, 18], [74, 82]), line([74, 18], [26, 82])],
    Y: [line([24, 18], [50, 50]), line([76, 18], [50, 50]), line([50, 50], [50, 82])],
    Z: [line([25, 18], [75, 18], [25, 82], [75, 82])],
  };
  const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function sample(points) {
    const result = [points[0]];
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i],
        steps = Math.ceil(distance(a, b));
      for (let j = 1; j <= steps; j++)
        result.push([a[0] + ((b[0] - a[0]) * j) / steps, a[1] + ((b[1] - a[1]) * j) / steps]);
    }
    return result;
  }
  const paths = Object.fromEntries(
    Object.entries(strokes).map(([letter, parts]) => [letter, parts.map(sample)]),
  );
  function begin(path, point) {
    if (!point.every(Number.isFinite) || distance(path[0], point) > 7) return null;
    return { path, index: 0, furthest: 0, last: point, travel: 0, valid: true, ink: [point] };
  }
  function move(attempt, point) {
    if (!attempt.valid) return false;
    if (!point.every(Number.isFinite)) {
      attempt.valid = false;
      return false;
    }
    const start = attempt.last,
      travel = distance(start, point),
      steps = Math.max(1, Math.ceil(travel / 1.5));
    for (let i = 1; i <= steps; i++) {
      const p = [
        start[0] + ((point[0] - start[0]) * i) / steps,
        start[1] + ((point[1] - start[1]) * i) / steps,
      ];
      let nearest = attempt.index,
        best = Infinity;
      for (
        let j = Math.max(0, attempt.index - 8);
        j <= Math.min(attempt.path.length - 1, attempt.index + 14);
        j++
      ) {
        const d = distance(attempt.path[j], p);
        if (d < best) {
          best = d;
          nearest = j;
        }
      }
      if (best > 7 || nearest < attempt.furthest - 5) {
        attempt.valid = false;
        return false;
      }
      attempt.index = nearest;
      attempt.furthest = Math.max(attempt.furthest, nearest);
    }
    attempt.travel += travel;
    attempt.last = point;
    attempt.ink.push(point);
    return true;
  }
  function finish(attempt) {
    if (!attempt || !attempt.valid) return false;
    const length = attempt.path.reduce((sum, p, i, a) => sum + (i ? distance(a[i - 1], p) : 0), 0);
    return (
      attempt.index >= attempt.path.length - 5 &&
      distance(attempt.last, attempt.path.at(-1)) <= 5 &&
      attempt.travel >= length * 0.8 &&
      attempt.travel <= length * 1.65 + 10
    );
  }
  // ---------- which letter next ----------
  // Saved beside the older "trace:A": true marks, as letters: { A: { n, gap, due, hard } }.
  function memory(saved) {
    const kept = saved?.letters && typeof saved.letters === 'object' ? saved.letters : {}, out = {};
    for (const letter of Object.keys(paths)) {
      const { n, gap, due, hard } = kept[letter] || {};
      if ([n, gap, due].every(Number.isInteger) && n > 0 && gap > 0)
        out[letter] = { n, gap, due, ...(hard ? { hard: 1 } : {}) };
    }
    return out;
  }
  // One slip is a wobble. Two, or being shown how, means he should see it again tomorrow.
  const recall = (known, slips, helped, day) =>
    logic ? logic.remember(known, !helped && slips < 2, day) : known;
  // Two letters that are due, hardest first, then a new one. seen: today's letters so far, in order,
  // so a skipped letter does not bounce straight back.
  function next(order, saved, day, seen = []) {
    const done = (letter) => saved[`trace:${letter}`] === true;
    const known = memory(saved), at = seen.at(-1), unseen = (letter) => !seen.includes(letter);
    // Letters traced before there was a memory are due once, after the hard ones.
    for (const letter of order) if (done(letter)) known[letter] ||= { n: 1 };
    const back = logic ? logic.waiting(known, paths, day).filter(unseen) : [];
    const fresh = order.filter((letter) => !done(letter) && !known[letter] && unseen(letter));
    if (back.length && (seen.length % 3 !== 2 || !fresh.length)) return back[0];
    if (fresh.length) return fresh[0];
    const start = order.indexOf(at) + 1, turn = [...order.slice(start), ...order.slice(0, start)];
    return turn.find((letter) => letter !== at && !done(letter)) || turn[0];
  }
  const api = { paths, begin, move, finish, memory, recall, next };
  if (node) module.exports = api;
  else root.WordTrace = api;
})(typeof window === 'undefined' ? globalThis : window);
