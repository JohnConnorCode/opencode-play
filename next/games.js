/* Every game there is, once: where it stands at home, what a grown-up calls it, how he is called to it, which skills it trains and what he does there. The app, the home place and the grown-ups' page read only this list.
   place: robots, letters, reading, numbers, matching (the five places at home), gate (Gus drives out to another place), or wonder (what the world is like). */
export const GAMES = {
  workshop: { place: "robots", name: "The robot workshop", call: "Come and play with Gus!", skills: ["read", "spell", "count"], what: "Reads what the robot needs, spells what he should do, counts his bolts", load: () => import("./games/workshop.js") },
  drive: { ready: true, place: "gate", name: "Out with the robot", call: "Let's drive!", skills: ["read"], what: "Reads the board and fetches the right thing in another place", load: () => import("./games/drive.js") },
  train: { place: "letters", name: "The letter train", call: "All aboard!", skills: ["spell"], what: "Puts the letters of a word into the wagons", load: () => import("./games/spell-train.js") },
  ship: { place: "letters", name: "The cargo ship", call: "Let's load the ship!", skills: ["spell"], what: "Spells a word with the harbour crane", load: () => import("./games/ship.js") },
  way: { place: "reading", name: "The road", call: "Let's go for a walk!", skills: ["read"], what: "Reads what the robot has to do: hop, dig, zip", load: () => import("./games/read-way.js") },
  theatre: { place: "reading", name: "The little theatre", call: "Let's go to the theatre!", skills: ["read"], what: "Reads who comes on the stage, later two words and whole lines", load: () => import("./games/theatre.js") },
  bridge: { place: "numbers", name: "The bridge", call: "Build the bridge!", skills: ["count"], what: "Builds a bridge exactly as long as the gap", load: () => import("./games/bridge.js") },
  plane: { place: "numbers", name: "The cargo plane", call: "Let's load the plane!", skills: ["count"], what: "Loads as many as the number says, later tens, hundreds and thousands", load: () => import("./games/plane.js") },
  planets: { place: "wonder", name: "Planets", call: "Planets", skills: ["know"], what: "Flies a little rocket to the planets; finds one by its name, what it is like and where it comes", load: () => import("./games/planets.js") },
  lab: { place: "wonder", name: "Rolling lab", call: "Let's roll!", skills: ["know", "count"], what: "Says which one will roll down first, then tries it out; rolls things to a number; builds a loop, a jump, water", load: () => import("./games/lab.js") },
  race: { place: "wonder", name: "The number race", call: "Ready, set, go!", skills: ["count"], what: "Drives through the wall with the right number; collects golden nuts by tens", load: () => import("./games/race.js") },
  garage: { place: "wonder", name: "The robot garage", call: "Let's drive!", skills: [], what: "Free play with all the robots: knock towers over, throw balls, jump for stars", load: () => import("./games/garage.js") },
  earth: { place: "wonder", name: "The animal globe", call: "To the Earth!", skills: ["know"], what: "Spins the globe, finds continents, seas and animals, carries lost animals home", load: () => import("./games/earth.js") },
  coaster: { place: "matching", name: "The roller coaster", call: "All aboard!", skills: ["ear"], what: "Finds two that belong together: same beginning, rhyme, same end", load: () => import("./games/coaster.js") },
  marbles: { place: "matching", name: "The marble run", call: "Here we go!", skills: ["sound"], what: "Hears a word and sends it to its first letter", load: () => import("./games/marbles.js") },
  house: { place: "matching", name: "The tall house", call: "Let's go home!", skills: ["read"], what: "Reads the names on the doors and brings everyone home", load: () => import("./games/house.js") },
  body: { place: "wonder", name: "The body", call: "The body", skills: ["know"], what: "Opens a doll like a soft suit: every part does what it does, food goes all the way through, and it asks where things are and what they do", load: () => import("./games/body.js") },
};
/* The finished ones: what the grown-ups' page shows and what his levels come from. One that is not finished stands in "space"; until then the start page opens the page he had before. */
export const DONE = Object.fromEntries(Object.entries(GAMES).filter(([, g]) => g.place !== "space"));
