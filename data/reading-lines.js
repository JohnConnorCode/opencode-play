/* Read a line: "A cat sat on a box." Three pictures, one fits; each of the others is one word off, so he has to read all of it.
   Only words he can sound out (letter steps 1 to 5 of learn-path.js) and a, on, sat. Each has a picture in learn-art and a recorded voice.
   Level 1: the easiest words, "a cat on a box". 2: "sat". 3: the long words too. Tested in tests/reading-lines.cjs. */
(function (root) {
  "use strict";
  const WHO = ["cat dog pig rat ram duck hen bug elf", "fox cow owl", "frog fish bird chick crab swan wolf worm shark skunk sloth"].map((s) => s.split(" "));
  const ON = ["bed box bus hat hut log map cap pan bag car cup", "van web jar", "truck sled ship tent drum gift brick shell star sock"].map((s) => s.split(" "));
  const upTo = (groups, level) => groups.slice(0, level).flat();
  const words = (who, on, level) => ["a", who, ...(level > 1 ? ["sat"] : []), "on", "a", on];
  function round(level, before = [], r = Math.random) {
    const l = Math.min(3, Math.max(1, level)), who = upTo(WHO, l), on = upTo(ON, l);
    const pick = (list, not) => { const left = list.filter((x) => !not.includes(x)); return left[Math.floor(r() * left.length)]; };
    const old = before.slice(-4), a = pick(who, old.map((q) => q[0])), b = pick(on, old.map((q) => q[1]));
    const three = [[a, b], [a, pick(on, [b])], [pick(who, [a]), b]];
    for (let i = 2; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [three[i], three[j]] = [three[j], three[i]];
    }
    return { level: l, pair: [a, b], words: words(a, b, l), three, right: three.findIndex((p) => p[0] === a && p[1] === b) };
  }
  const api = { WHO, ON, words, round };
  if (typeof module === "object") module.exports = api;
  else root.ReadingLines = api;
})(this);
