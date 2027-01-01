/* Everything Aury reads: missions he acts out, and stories he steers.
   Mission: t = sentence, s = things in the scene, go = what to do:
   ["tap", thing, ...] in order, ["all", thing] every one, ["give", thing, to]. */
(function (root) {
  "use strict";
  const MISSIONS = [
    // Level 1: short words, one idea
    { l: 1, t: "Tap the cat.", s: ["cat", "bus", "egg"], go: ["tap", "cat"] },
    { l: 1, t: "Tap the red car.", s: ["car", "van", "hen"], go: ["tap", "car"] },
    { l: 1, t: "Pet the big dog.", s: ["big dog", "small dog", "pig"], go: ["tap", "big dog"] },
    { l: 1, t: "The hen has an egg. Tap the egg.", s: ["hen", "egg", "hat"], go: ["tap", "egg"] },
    { l: 1, t: "Put the hat on the pig.", s: ["hat", "pig", "cow"], go: ["give", "hat", "pig"] },
    { l: 1, t: "Give the bone to the dog.", s: ["bone", "dog", "cat"], go: ["give", "bone", "dog"] },
    { l: 1, t: "Tap the bug. It is small.", s: ["bug", "cow", "bed"], go: ["tap", "bug"] },
    { l: 1, t: "The cat is wet. Give the cat a hat.", s: ["cat", "hat", "fish"], go: ["give", "hat", "cat"] },
    { l: 1, t: "Put the egg in the box.", s: ["egg", "box", "cup"], go: ["give", "egg", "box"] },
    { l: 1, t: "Tap all the bugs.", s: ["bug", "bug", "bug", "ant", "log"], go: ["all", "bug"] },
    { l: 1, t: "Tap the sun. It is hot.", s: ["sun", "ice", "van"], go: ["tap", "sun"] },
    { l: 1, t: "Not the log! Put the pig on the bed.", s: ["pig", "bed", "log"], go: ["give", "pig", "bed"] },
    { l: 1, t: "Is it a fox? Is it a dog? Tap the fox.", s: ["fox", "dog", "cat"], go: ["tap", "fox"] },
    { l: 1, t: "Get the key. Give it to the man with a hat.", s: ["key", "farmer", "baby"], go: ["give", "key", "farmer"] },
    // Level 2: two ideas, order, blends
    { l: 2, t: "Tap the frog. Then tap the fish.", s: ["frog", "fish", "duck", "crab"], go: ["tap", "frog", "fish"] },
    { l: 2, t: "The rabbit wants a snack. Give it the carrot.", s: ["rabbit", "carrot", "sock", "drum"], go: ["give", "carrot", "rabbit"] },
    { l: 2, t: "It is dark. Tap the thing that gives us light.", s: ["lamp", "shoe", "cake", "book"], go: ["tap", "lamp"] },
    { l: 2, t: "Tap the thing that you can not eat.", s: ["cake", "corn", "truck", "pizza"], go: ["tap", "truck"] },
    { l: 2, t: "Give the milk to the small cat, not the big cat.", s: ["milk", "small cat", "big cat"], go: ["give", "milk", "small cat"] },
    { l: 2, t: "The ship is stuck. Tap the anchor to set it free.", s: ["ship", "anchor", "shell", "crab"], go: ["tap", "anchor"] },
    { l: 2, t: "This animal has black and white stripes. Tap it.", s: ["zebra", "tiger", "panda", "sheep"], go: ["tap", "zebra"] },
    { l: 2, t: "Tap the duck last. Tap the goat first.", s: ["duck", "goat", "sheep"], go: ["tap", "goat", "duck"] },
    { l: 2, t: "The prince lost his crown. Give it back to him.", s: ["crown", "prince", "clown", "sock"], go: ["give", "crown", "prince"] },
    { l: 2, t: "Tap all the things that can fly.", s: ["bird", "bee", "plane", "truck", "goat"], go: ["all", "bird", "bee", "plane"] },
    { l: 2, t: "Brr! The snowman is melting. Move the fire to the log.", s: ["fire", "log", "snowman"], go: ["give", "fire", "log"] },
    { l: 2, t: "The bear wants to sleep. Put the bear in the bed.", s: ["bear", "bed", "drum", "tent"], go: ["give", "bear", "bed"] },
    { l: 2, t: "Tap the thing that you put on your foot.", s: ["shoe", "glove", "hat", "scarf"], go: ["tap", "shoe"] },
    { l: 2, t: "Feed the monkey. It likes the long yellow one.", s: ["monkey", "banana", "apple", "grapes"], go: ["give", "banana", "monkey"] },
    // Level 3: clues and longer sentences
    { l: 3, t: "I have eight legs and I spin a web. Who am I?", s: ["spider", "octopus", "ant", "bee"], go: ["tap", "spider"] },
    { l: 3, t: "The farmer woke up before the sun. What made all that noise?", s: ["rooster", "snail", "sheep", "worm"], go: ["tap", "rooster"] },
    { l: 3, t: "It is raining! Give the baby something to keep dry.", s: ["umbrella", "baby", "guitar", "pie"], go: ["give", "umbrella", "baby"] },
    { l: 3, t: "Tap the animals from smallest to biggest.", s: ["ant", "rabbit", "elephant"], go: ["tap", "ant", "rabbit", "elephant"] },
    { l: 3, t: "The astronaut is ready to fly to the moon. Take the astronaut to the rocket.", s: ["astronaut", "rocket", "bike", "canoe"], go: ["give", "astronaut", "rocket"] },
    { l: 3, t: "Someone left a mess on the floor. What do we need to clean it up?", s: ["broom", "piano", "pizza", "kite"], go: ["tap", "broom"] },
    { l: 3, t: "The bees made something sweet and sticky. Bring it to the hungry bear.", s: ["honey", "bear", "cheese", "lemon"], go: ["give", "honey", "bear"] },
    { l: 3, t: "Tap everything that has wheels.", s: ["bus", "bike", "skateboard", "boat", "horse"], go: ["all", "bus", "bike", "skateboard"] },
    { l: 3, t: "First wake the owl. Next feed the mouse. Tap them in order.", s: ["owl", "mouse", "whale"], go: ["tap", "owl", "mouse"] },
    { l: 3, t: "This hunter has rows and rows of sharp teeth, and it lives in the sea.", s: ["shark", "crocodile", "tiger", "crab"], go: ["tap", "shark"] },
    { l: 3, t: "The wizard can not do magic without this. Give it to him.", s: ["wand", "wizard", "fork", "sock"], go: ["give", "wand", "wizard"] },
    { l: 3, t: "The chef has bread and tomato, but something is missing from the pizza. Find it.", s: ["cheese", "chef", "soap", "clock"], go: ["tap", "cheese"] },
    // Level 4: inference and rich vocabulary
    { l: 4, t: "Nobody could see in the cave, so the explorer switched on her bright, trusty tool.", s: ["flashlight", "compass", "bucket", "scarf"], go: ["tap", "flashlight"] },
    { l: 4, t: "The enormous animal lifted water with its trunk and sprayed the thirsty tree. Bring the animal to the tree.", s: ["elephant", "tree", "camel", "giraffe"], go: ["give", "elephant", "tree"] },
    { l: 4, t: "Although the turtle was slow, it finished the race before the rabbit. Tap the winner, then the loser.", s: ["turtle", "rabbit", "horse"], go: ["tap", "turtle", "rabbit"] },
    { l: 4, t: "This creature begins life as a tiny egg, becomes a caterpillar, and then grows wings.", s: ["butterfly", "parrot", "bat", "chick"], go: ["tap", "butterfly"] },
    { l: 4, t: "The scientist wanted to study a very small bug. Which tool makes tiny things look large?", s: ["microscope", "telescope", "camera", "mirror"], go: ["tap", "microscope"] },
    { l: 4, t: "Tap every animal that hatches from an egg.", s: ["turtle", "penguin", "snake", "horse", "rabbit"], go: ["all", "turtle", "penguin", "snake"] },
    { l: 4, t: "The volcano is about to erupt! Quickly move the dinosaur to the safe island.", s: ["dinosaur", "island", "volcano"], go: ["give", "dinosaur", "island"] },
    { l: 4, t: "The sailor was lost. He needed the tool with a needle that always points north.", s: ["compass", "clock", "hammer", "trophy"], go: ["tap", "compass"] },
    { l: 4, t: "The prince needs something to protect him from the dragon's fire. Give it to him.", s: ["shield", "prince", "dragon", "candle"], go: ["give", "shield", "prince"] },
    { l: 4, t: "Tap two planets in order: the one we live on, then the one with giant rings.", s: ["earth", "planet", "moon", "ball"], go: ["tap", "earth", "planet"] },
  ];

  /* Story page: t = text, in = cast (word, or "word x size"), sky = effect,
     go = [label, next page]. A page without go is an ending with a question. */
  const STORIES = {
    egg: {
      title: "The Lost Egg", cover: "egg", world: "farm", level: 1,
      pages: {
        start: { t: "Hen had an egg. It was a big egg. Then the egg ran!", in: ["hen .3", "egg .62"], go: [["Run to the log.", "log"], ["Go to the pond.", "pond"]] },
        log: { t: "Hen ran to the log. A red fox sat on it. Did you see my egg?", in: ["log .6 1.4", "fox .62", "hen .25"], go: [["Ask the fox.", "fox"], ["Hop in the log.", "hop"]] },
        pond: { t: "The egg went plop in the pond. A duck swam up. Quack!", in: ["duck .5", "egg .75", "hen .2"], go: [["Get the duck to help.", "duck"], ["Jump in!", "jump"]] },
        fox: { t: "The fox got up. The egg was in his hat! I sat on it to keep it hot, said the fox.", in: ["fox .55", "hat .72", "egg .84", "hen .25"], go: [["Hug the fox.", "hug"], ["Get the egg.", "crack"]] },
        hop: { t: "It was dark in the log. Bugs! Bugs! Bugs! Hen ran back out.", in: ["log .5 1.6", "bug .3", "bug .66", "bug .8", "hen .15"], go: [["Ask the fox.", "fox"]] },
        duck: { t: "The duck gave the egg a push. It went up on the grass. Crack!", in: ["duck .35", "egg .6", "hen .8"], go: [["Look at the egg.", "crack"]] },
        jump: { t: "Splash! Hen got wet. Hens can not swim! But the duck can.", in: ["hen .5", "duck .72"], sky: "rain", go: [["Get the duck to help.", "duck"]] },
        hug: { t: "Hen gave the fox a big hug. Now the fox helps Hen sit on the egg. The end.", in: ["fox .4", "hen .58", "egg .75"], sky: "rainbow", ask: ["Who sat on the egg to keep it hot?", "fox", "duck", "pig"] },
        crack: { t: "Crack! Crack! Out came a chick. That is why the egg ran! The end.", in: ["hen .32", "chick .55 1.6"], sky: "sun", ask: ["What was in the egg?", "chick", "frog", "bug"] },
      },
    },
    snow: {
      title: "The Big Snow", cover: "snowman", world: "snow", level: 2,
      pages: {
        start: { t: "Snow fell all night. In the morning, the door would not open! Moose and Penguin wanted to play.", in: ["moose .3", "penguin .55", "door .8"], sky: "snow", go: [["Push the door.", "push"], ["Climb up and slide down.", "slide"]] },
        push: { t: "They pushed and pushed. Pop! The door fell flat. It made a very good sled.", in: ["moose .25", "penguin .45", "door .7"], go: [["Ride the door down the hill.", "ride"], ["Make a snowman.", "man"]] },
        slide: { t: "Down they went, bump, bump, bump, on a real sled. Moose lost his scarf.", in: ["sled .5 1.3", "moose .48", "penguin .62", "scarf .15"], go: [["Look for the scarf.", "scarf"], ["Make a snowman.", "man"]] },
        ride: { t: "The door went so fast that it jumped over a frozen lake and landed in a tree!", in: ["pine .6 1.4", "door .6", "penguin .4", "moose .2"], go: [["Call for help.", "help"], ["Look around from the top.", "scarf"]] },
        man: { t: "They rolled a small ball, a big ball, and a very big ball. They gave him a hat. Then the snowman winked.", in: ["snowman .5 1.5", "hat .7", "moose .2", "penguin .85"], go: [["Wink back.", "wink"], ["Give him a cup of cocoa.", "cocoa"]] },
        scarf: { t: "Someone small was asleep in the scarf. It was a lost baby seal. It was cold and sad.", in: ["scarf .5 1.5", "seal .52", "moose .2", "penguin .8"], go: [["Take the seal home.", "home"], ["Call for help.", "help"]] },
        help: { t: "Help! they called. A helicopter came down with a loud chop, chop, chop. The pilot gave them all a ride.", in: ["helicopter .5 1.6", "pilot .3", "moose .7", "penguin .85"], go: [["Fly over the hill.", "home"]] },
        wink: { t: "The snowman ran and they all ran after him. They played until the stars came out. The end.", in: ["snowman .4 1.3", "moose .6", "penguin .75"], sky: "star", ask: ["Who winked?", "snowman", "seal", "moose"] },
        cocoa: { t: "Oh no! The hot cocoa made the snowman melt. All that was left was his hat. They will make a new one with ice cream! The end.", in: ["cocoa .35", "hat .52", "moose .72", "penguin .88"], sky: "sun", ask: ["Why did the snowman melt?", "cocoa", "sled", "door"] },
        home: { t: "The mother seal clapped and clapped. My baby is safe! She gave the friends a fish for lunch. The end.", in: ["seal .35 1.6", "seal .5", "fish .68", "moose .82", "penguin .18"], sky: "rainbow", ask: ["Who was lost?", "seal", "penguin", "fish"] },
      },
    },
    robot: {
      title: "Zap the Robot", cover: "robot", world: "space", level: 2,
      pages: {
        start: { t: "Zap was a robot. He lived on the moon with one friend, a rock. One day his light began to blink. Low battery!", in: ["robot .5 1.3", "battery .75"], go: [["Look for a battery.", "look"], ["Send a message to Earth.", "send"]] },
        look: { t: "Zap rolled past a deep hole. Something in the hole was glowing green.", in: ["robot .3", "alien .7"], go: [["Reach into the hole.", "alien"], ["Roll away fast.", "send"]] },
        send: { t: "Beep, beep, help! Far away on Earth, a girl heard the beep on her radio. I am coming, she said.", in: ["earth .75 1.6", "radio .3", "robot .5"], go: [["Wait for the girl.", "girl"], ["Look in the green hole.", "alien"]] },
        alien: { t: "Out popped an alien. She was not scary. She was lost. Her ship had no gear.", in: ["alien .5 1.2", "ufo .75", "robot .28"], go: [["Give her your gear.", "gear"], ["Ask for a battery.", "trade"]] },
        girl: { t: "The rocket landed with a thump. The girl had a battery, but it was too big for Zap.", in: ["rocket .75 1.4", "astronaut .5", "battery .35 1.6", "robot .18"], go: [["Make Zap bigger.", "big"], ["Ask the alien.", "alien"]] },
        gear: { t: "Zap took a gear from his own arm. That was very kind. The ship began to hum and shine.", in: ["gear .5", "robot .3", "alien .62", "ufo .8"], go: [["Fly with the alien.", "fly"], ["Stay on the moon.", "stay"]] },
        trade: { t: "I have a star battery, said the alien. It will never run out. But first, make me laugh.", in: ["alien .6", "star .8", "robot .35"], go: [["Tell a joke.", "stay"], ["Do a silly dance.", "fly"]] },
        big: { t: "They built Zap new legs and new arms. Now he was as tall as a tower! He could hold a rocket in one hand. The end.", in: ["robot .5 2.6", "rocket .75 .7", "astronaut .25"], sky: "star", ask: ["What was too big for Zap?", "battery", "rocket", "earth"] },
        fly: { t: "Zip! They flew around the rings of a planet and past a comet. Zap was never lonely again. The end.", in: ["ufo .5 1.6", "robot .4", "alien .58", "planet .8", "comet .2"], sky: "star", ask: ["Who became Zap's friend?", "alien", "comet", "monster"] },
        stay: { t: "The alien laughed so hard that the moon shook. She left Zap a star to keep him bright. Now the moon has a night light. The end.", in: ["robot .45", "star .6 1.5", "alien .8"], sky: "star", ask: ["What keeps Zap bright now?", "star", "candle", "lamp"] },
      },
    },
    dragon: {
      title: "The Dragon Who Sneezed", cover: "dragon", world: "magic", level: 3,
      pages: {
        start: { t: "High on a hill lived a dragon named Ember. She had a terrible problem. Every time she sneezed, she set something on fire.", in: ["dragon .5 1.2", "fire .78"], go: [["Visit the wizard.", "wizard"], ["Hide in the castle.", "castle"]] },
        wizard: { t: "The wizard looked up her nose with a spoon. Aha! he said. You are allergic to something. But what?", in: ["wizard .35", "spoon .5", "dragon .72"], go: [["Test the flowers.", "flowers"], ["Test the cat.", "cat"]] },
        castle: { t: "Ember tried to hide, but a dragon is hard to hide. The princess saw her tail behind the curtain and giggled.", in: ["castle .7", "princess .35", "dragon .55"], go: [["Say hello.", "hello"], ["Hold in a sneeze.", "sneeze"]] },
        flowers: { t: "She sniffed a rose. Nothing. She sniffed a tulip. Nothing. She sniffed a sunflower as tall as a house. Nothing at all!", in: ["rose .25", "tulip .4", "sunflower .55 1.7", "dragon .78"], go: [["Test the cat.", "cat"], ["Ask the princess.", "hello"]] },
        cat: { t: "The wizard's cat rubbed against her leg. Ah... ah... AH-CHOO! The wizard's hat was gone. Only smoke was left.", in: ["cat .5", "wizard .3", "dragon .72", "fire .4"], go: [["Say sorry.", "sorry"], ["Run away.", "castle"]] },
        hello: { t: "I am not afraid of you, said the princess. My little brother sneezes worse than that. Do you want to help me light the birthday cake?", in: ["princess .4", "cake .55 1.3", "dragon .75"], go: [["Try a tiny sneeze.", "cake"], ["Hold in a sneeze.", "sneeze"]] },
        sneeze: { t: "She held it in. Her cheeks grew round and her ears turned purple. Then BOOM! She shot into the sky like a rocket.", in: ["dragon .5 1.4", "fire .5", "castle .8"], sky: "star", go: [["Fly over the village.", "village"], ["Land softly.", "hello"]] },
        sorry: { t: "The wizard laughed. I never liked that hat! He mixed a potion that smelled of mint and old socks. Ember drank every drop.", in: ["wizard .35", "potion .52 1.4", "dragon .72"], go: [["Sniff the cat again.", "cured"], ["Save some for later.", "village"]] },
        cake: { t: "Ember sneezed the smallest sneeze of her life. One hundred candles lit up at once, and everybody cheered. The end.", in: ["cake .5 1.8", "candle .3", "candle .68", "dragon .82", "princess .15"], sky: "star", ask: ["What did Ember light with her sneeze?", "cake", "hat", "broom"] },
        village: { t: "It was the coldest night of the year, and every fire had gone out. One sneeze from Ember, and the whole village was warm. The end.", in: ["house .25", "hut .75", "fire .5 1.3", "dragon .55"], sky: "snow", ask: ["Why was the village happy?", "fire", "snow", "cake"] },
        cured: { t: "The cat curled up on her tail. No sneeze! From that day on, the dragon and the cat were never apart. The end.", in: ["dragon .5 1.3", "cat .68", "wizard .2"], sky: "rainbow", ask: ["What was making Ember sneeze?", "cat", "rose", "potion"] },
      },
    },
    map: {
      title: "The Secret of the Deep", cover: "octopus", world: "ocean", level: 4,
      pages: {
        start: { t: "Aury found an old bottle on the beach. Inside was a map, and on the map someone had written: Trust the one with three hearts.", in: ["map .5 1.4", "shell .3", "boat .75"], go: [["Sail toward the island.", "sail"], ["Dive under the waves.", "dive"]] },
        sail: { t: "Halfway there, the wind began to howl. Waves as tall as houses crashed over the little boat.", in: ["boat .5 1.2"], sky: "storm", go: [["Steer into the storm.", "storm"], ["Drop the anchor and dive.", "dive"]] },
        dive: { t: "Under the water, everything was quiet and blue. A shark circled on the left. An octopus waved from the right.", in: ["shark .25", "octopus .75", "mask .5"], go: [["Follow the shark.", "shark"], ["Follow the octopus.", "octopus"]] },
        storm: { t: "Lightning flashed, and in that moment Aury saw a whale holding the boat steady on its enormous back.", in: ["whale .5 1.3", "boat .5"], sky: "zap", go: [["Thank the whale.", "whale"], ["Look at the map again.", "clue"]] },
        shark: { t: "The shark was not hungry. It was hurt. A fishing hook was caught in its fin, and nobody had been brave enough to help.", in: ["shark .5 1.4"], go: [["Pull out the hook.", "brave"], ["Swim to the octopus.", "octopus"]] },
        octopus: { t: "Did you know that an octopus has three hearts and nine brains? It pointed one long arm at a dark cave.", in: ["octopus .5 1.4", "heart .25", "heart .33", "heart .41"], go: [["Enter the cave.", "cave"], ["Check the map first.", "clue"]] },
        clue: { t: "Aury turned the map upside down. The island was not an island at all. It was the shape of an octopus!", in: ["map .4 1.5", "octopus .7"], go: [["Find the octopus.", "octopus"]] },
        whale: { t: "The whale sang a song so low that Aury could feel it in his bones. It was a song about the first whales, who once walked on land. The end.", in: ["whale .5 1.5", "boat .8"], sky: "star", ask: ["Who held the boat steady in the storm?", "whale", "shark", "anchor"] },
        brave: { t: "The hook came free. After that day, wherever Aury swam, a quiet gray shadow swam beside him to keep him safe. The end.", in: ["shark .5 1.3", "fish .3", "fish .72"], sky: "sun", ask: ["What was the quiet gray shadow?", "shark", "map", "crab"] },
        cave: { t: "Inside the cave there was no gold. There were ten thousand baby octopuses, glowing like stars. Now you know the secret, and you must protect it. The end.", in: ["octopus .3", "octopus .5 .6", "octopus .62 .6", "octopus .74 .6", "gem .85"], sky: "star", ask: ["What was the real treasure?", "octopus", "coin", "gem"] },
      },
    },
  };
  const tokens = (text) => text.toLowerCase().replace(/[^a-z' -]/g, " ").split(/[\s-]+/).filter((w) => /[a-z]/.test(w));
  const api = { MISSIONS, STORIES, tokens };
  if (typeof module === "object") module.exports = api;
  else root.LearnRead = api;
})(this);
