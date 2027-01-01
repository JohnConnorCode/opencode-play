/* The Body's finds, with no picture: which question comes, and which part is the right one. The ladder is `know` (engine/levels.js): 1 its name, 2 what it is like, 3 what it does or where it belongs, 4 what will happen.
   Every part is in sight while a question is open, so there are always far more than three to choose from, and each property below is true of one part only. */
export const PARTS = ["brain", "eyes", "nerves", "lungs", "heart", "liver", "stomach", "spleen", "pancreas", "kidneys", "intestines", "bladder", "bones", "muscles"];
/** What is true of each, and of no other. */
export const FACTS = {
  brain: ["thinks"], eyes: ["sees"], nerves: ["messages"], lungs: ["air", "breathes"], heart: ["thumps", "pumps"], liver: ["bile"], stomach: ["mashes"], spleen: ["oldred"], pancreas: ["juice"],
  kidneys: ["beans", "makespee"], intestines: ["curly", "soaks"], bladder: ["holdspee"], bones: ["hard"], muscles: ["pulls"],
};
/** How often a part is asked by its name: what a small child meets first comes most. */
const OFTEN = { heart: 3, brain: 3, lungs: 3, stomach: 3, bones: 3, eyes: 2, muscles: 2, intestines: 2, kidneys: 1, bladder: 1, liver: 1, nerves: 1 };
const q = (level, ask, line, more) => ({ level, ask, line, ...more });
export const QUESTIONS = [
  q(1, "brain", "Find the brain!"), q(1, "eyes", "Find the eyes!"), q(1, "nerves", "Find the nerves!"), q(1, "lungs", "Find the lungs!"), q(1, "heart", "Find the heart!"), q(1, "liver", "Find the liver!"),
  q(1, "stomach", "Find the tummy!"), q(1, "kidneys", "Find the kidneys!"), q(1, "intestines", "Find the long gut!"), q(1, "bladder", "Find the bladder!"), q(1, "bones", "Find the bones!"), q(1, "muscles", "Find the muscles!"),
  q(2, "thumps", "Which one goes thump, thump?"), q(2, "air", "Which one fills with air?"), q(2, "thinks", "Which one does the thinking?"), q(2, "curly", "Which one is long and curly?"), q(2, "hard", "Which ones are hard?"),
  q(2, "sees", "Which ones can see?"), q(2, "beans", "Which ones look like beans?"), q(2, "holdspee", "Which one holds the pee?"),
  q(3, "pumps", "What pumps the blood?"), q(3, "breathes", "What helps you breathe?"), q(3, "mashes", "What mashes up your food?"), q(3, "makespee", "What makes the pee?"), q(3, "messages", "What carries the brain's messages?"),
  q(3, "pulls", "What pulls to bend your arm?"), q(3, "soaks", "What soaks up the good food?"),
  ...["heart", "lungs", "brain", "stomach", "liver", "kidneys", "bladder"].filter((p) => p !== "lungs").map((p) => q(3, p, "Put it back where it goes!", { back: p })),
  q(4, "stomach", "Where will the apple go first?", { try: "apple" }), q(4, "bladder", "Where will the water wait?", { try: "water" }), q(4, "heart", "Run! What will go faster?", { try: "run" }),
  q(4, "lungs", "Big breath! What will get big?", { try: "air" }), q(4, "muscles", "Lift! What will get fat?", { try: "lift" }), q(4, "stomach", "Where will the carrot go first?", { try: "carrot" }),
];
/** The one part that answers it. */
export const right = (x) => (x.back || x.try || x.level === 1 ? [x.back || x.ask] : PARTS.filter((p) => FACTS[p].includes(x.ask)));
/** The next question: never the same part twice running. rng: 0…1. */
export function pick(level, rng = Math.random, last = "") {
  const list = QUESTIONS.filter((x) => x.level === level && right(x)[0] !== last), weight = list.map((x) => (x.level === 1 ? OFTEN[x.ask] || 1 : 1));
  let r = rng() * weight.reduce((a, b) => a + b, 0), i = 0;
  while (i < list.length - 1 && (r -= weight[i]) >= 0) i++;
  return { ...list[i], answer: right(list[i])[0], choices: PARTS };
}
