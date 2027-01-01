/* The words he learns to read, by theme. In each theme they open up in the order of the reading path (STEPS in learn-path.js):
   a word is only here under a step when he has met every sound in it. tests/learn-path.cjs proves that.
   Many early words are something the hero does, so a theme can begin with six sounds. The theme's own name (robot, car) is said
   and shown, never asked. To add a word: put it under any step; the test says when it is too early or late. */
(function (root) {
  "use strict";
  const w = (s) => s.split(" ").filter(Boolean);
  // also: pictures that stand beside the right one, for a word he cannot read yet. Without the apple, "ant" could be told by its first letter.
  // ready: up to this step the theme is built (lesson.js): each word has its pose and its recording. later: words of these steps that still need both.
  const THEMES = [
    { key: "pup", ready: 3, later: "beg", title: "Pip the pup", scene: "Pip on his round stage", after: "Pip does it.",
      words: [w("sit nap sip tap"), w("mat cap dig nod"), w("run hug hop bug"), w("wag"), w("jump spin")] },
    { key: "robots", ready: 3, later: "hum leg", title: "Robots", scene: "Bolt the robot in his workshop", after: "Bolt does it, with lights and moving joints. A part he read about is bolted on.",
      words: [w("tin tap tip sit nap"), w("pop kick pick pack dig nod cog"), w("hop hug run red bell"), w("zap zip fix box buzz"), w("spin clap jump stop flash")] },
    { key: "go", ready: 3, later: "cab tug sub rig hub", title: "Cars, trucks and more", scene: "A small town with a road; a red truck pushes the letters together", after: "The truck does it: tips its load, lands in the pit, jumps the gap, stands on top of a hill. Later the thing he read drives in.",
      words: [w("tip pit sip nap"), w("gap top kit sack dock"), w("bus log hut mud"), w("van jet fix wax"), w("truck stop tram bump crash sled")] },
    { key: "animals", ready: 3, later: "pup cub bat", also: ["horse"], title: "Animals", scene: "A red barn with its doors shut, and a windmill", after: "The doors swing open, the animal walks out and moves its own way. The barn itself appears once he can read four of its words.",
      words: [w("ant"), w("cat dog pig"), w("hen rat ram duck bug"), w("fox yak vet wag"), w("fish crab frog chick skunk")] },
    { key: "diggers", ready: 3, later: "cut fill hill", title: "Diggers", scene: "A building site with a crane, a wall and one yellow digger", after: "The digger does it: it tips sand, taps a post, digs, builds a dam. The crane turns.",
      words: [w("tip pit tap nap"), w("dig dam top"), w("rock log hut mud"), w("box fix wet job"), w("brick drill block dump crush sand")] },
    { key: "dinos", ready: 1, title: "Dinosaurs", scene: "A warm valley with ferns and a volcano", after: "The dinosaur does it: it taps an egg and a little one looks out, and the volcano puffs.",
      words: [w("sit nap sip tap ant"), w("mom dig kid"), w("egg big leg rib den hug run"), w("rex yum"), w("stomp chomp swamp crack")] },
    { key: "food", title: "Food", scene: "A kitchen table with a hungry bear", after: "It lands on the table and the bear eats or drinks it.",
      words: [w("sip pan tin tap"), w("pot pop can cod dip"), w("egg bun nut ham cup hot mug fig bib"), w("jam mix jug yam yum wok"), w("milk fish chips plum lunch")] },
    { key: "home", ready: 3, later: "rug tub mug lid doll", also: ["apple", "envelope"], title: "At home", scene: "A present in a small room", after: "The present springs open and the thing comes out; the lamp goes on.",
      words: [w("pan pin tin tap ant"), w("mat map cap mop pot sock"), w("bed hat bell bag cup egg"), w("box zip wig web"), w("lamp brush shelf dress")] },
    { key: "space", title: "Space", scene: "A small moon with a rocket and stars", after: "The rocket or the moon does it, and a star is added to the sky.",
      words: [[], w("pod dock map kit"), w("sun rock red hot hop lab"), w("zip zap jet"), w("ship spin lift land")] },
    { key: "sea", title: "The sea", scene: "Clear water, half above and half below", after: "It swims, floats or dives.",
      words: [[], w("cod dip dock"), w("sub tug fin net rod gull"), w("wet"), w("ship shell fish crab swim")] },
  ];
  const all = [...new Set(THEMES.flatMap((t) => [...t.words.flat(), ...w(t.later || "")]))];
  const upTo = (key, step) => THEMES.find((t) => t.key === key).words.slice(0, step).flat();
  const built = THEMES.filter((t) => t.ready), ready = [...new Set(built.flatMap((t) => upTo(t.key, t.ready)))];
  // The first book: who (its one word with a picture), and where, the last word. Only sounds of step 1; "a" sounds as in "ant".
  const BOOK = ["Pip sat in a pan.", "Pip sat in a tin.", "Pip sat at a tap.", "An ant sat in a pan.", "An ant sat in a tin.", "An ant sat at a tap.", "A pin sat in a pan.", "A pin sat in a tin."];
  // The next lines of the book, with the letters of step 2: Tock the robot, Tim the truck and Dot the dinosaur. Their names can be sounded out.
  const NEXT = ["Tock can nap on a mat.", "Tim can nap on a mat.", "Dot can nap on a mat.", "Tock got a cap.", "Tim got a cap.", "Dot got a cap.", "Tock sat in a pit.", "Tim sat in a pit.", "Dot sat in a pit."];
  // The missions: the same, but he does it himself.
  const TODO = ["Sit Pip in a pan.", "Sit Pip in a tin.", "Sit Pip at a tap.", "Sit an ant in a pan.", "Sit an ant in a tin.", "Sit an ant at a tap.", "Tip a pin in a pan.", "Tip a pin in a tin."];
  const parts = (line) => line.toLowerCase().replace(".", "").split(" "), who = (line) => parts(line).find((x) => ["pip", "ant", "pin", "tock", "tim", "dot"].includes(x)), where = (line) => parts(line).at(-1);
  // Beside the right picture: the same place with someone else, and the same one somewhere else. So neither the first nor the last word is enough.
  function pictures(line, r = Math.random) {
    const one = (l) => l[Math.floor(r() * l.length)], all = NEXT.includes(line) ? NEXT : BOOK, list = [line, one(all.filter((b) => where(b) === where(line) && who(b) !== who(line))), one(all.filter((b) => who(b) === who(line) && where(b) !== where(line)))];
    return list.map((b) => [r(), b]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  }
  // Five pages. It opens with Pip; what he missed last time comes next.
  function pages(last = {}, r = Math.random, lines = BOOK) {
    const mixed = lines.map((b) => [last[b] === 0 ? 0 : 1, r(), b]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]), first = mixed.find((b) => who(b) === "pip" && last[b] !== 0) || mixed[0];
    return [first, ...mixed.filter((b) => b !== first)].slice(0, 5);
  }
  const api = { THEMES, all, upTo, built, ready, BOOK, NEXT, TODO, parts, who, where, pictures, pages };
  if (typeof module === "object") module.exports = api;
  else root.ReadingWords = api;
})(this);
