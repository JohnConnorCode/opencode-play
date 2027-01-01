/* One action for every stop on the world. The arrows go to the next game in the same subject. */
export const subjects = {
  Words: ["workshop", "marbles", "coaster", "train", "ship", "house", "drive", "theatre", "way", "read", "spell", "letters", "stories"],
  Numbers: ["races", "bridge", "plane", "math", "blocks"],
  Explore: ["planets", "earth", "body", "lab"],
  Play: ["garage", "rocket"],
};
export const goals = {
  workshop: "Choose what the robot needs",
  marbles: "Listen for the first sound",
  coaster: "Match words by sound",
  train: "Spell a word on the train",
  ship: "Load the letters in order",
  house: "Match each name to a door",
  drive: "Read a word and find its toy",
  theatre: "Read who comes on stage",
  way: "Read a move and act it out",
  read: "Match words and pictures",
  spell: "Build words from sounds",
  letters: "Learn the letters",
  stories: "Follow a robot story",
  bridge: "Count pieces to cross the gap",
  plane: "Count the cargo",
  math: "Count and compare groups",
  blocks: "Build with blocks",
  planets: "Fly to a planet",
  earth: "Explore Earth",
  body: "See how your body works",
  lab: "Guess what rolls faster",
  rocket: "Visit the moons",
  races: "Drive to the matching number",
  garage: "Explore the garage",
};

/** Related games stay together. The world opens with a concrete choice. */
export const ROUND = ["workshop", "marbles", "coaster", "races", "bridge", "plane"];
export const after = (last) => ROUND[(ROUND.indexOf(last) + 1) % ROUND.length];

// Compare with the result on entry so opening and immediately leaving never advances the lesson.
export function completed(keep, id) {
  if (id !== "races") return keep.data.stars;
  const runs = keep.read("learn-run", {})?.runs || {};
  return Object.entries(runs).filter(([k]) => k.startsWith("numbers:")).reduce((n, [,v]) => n + (Number(v?.[0]) || 0), 0);
}
