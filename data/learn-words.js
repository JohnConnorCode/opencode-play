/* Every word Aury can spell. One line per behaviour: "kind: word glyph, word glyph".
   The kind decides what the word does when it comes to life in learn-stage.js. */
(function (root) {
  "use strict";
  const WORLDS = {
    farm: {
      name: "Farm",
      cover: "tractor",
      words: `walk: cat 🐈, dog 🐕, pig 🐖, cow 🐄, rat 🐀, ram 🐏, ant 🐜, goat 🐐, duck 🦆, sheep 🐑, horse 🐎, mouse 🐁, snail 🐌, turkey 🦃, rooster 🐓
hop: hen 🐔, bug 🐛, chick 🐥, worm 🪱, rabbit 🐇
fly: bee 🐝
grow: tree 🌳, rose 🌹, plant 🌱, tulip 🌷, sunflower 🌻
food: egg 🥚, corn 🌽, milk 🥛, pear 🍐, apple 🍎, carrot 🥕
drop: log 🪵, axe 🪓, bell 🔔, nest 🪹, bucket 🪣, feather 🪶, basket 🧺
drive: tractor 🚜
person: farmer 🧑‍🌾
build: hut 🛖
sky: sun ☀️, rain 🌧️`,
    },
    jungle: {
      name: "Jungle",
      cover: "tiger",
      words: `walk: tiger 🐅, zebra 🦓, hippo 🦛, rhino 🦏, camel 🐫, llama 🦙, sloth 🦥, snake 🐍, lizard 🦎, turtle 🐢, spider 🕷️, beetle 🪲, giraffe 🦒, gorilla 🦍, leopard 🐆, elephant 🐘, hedgehog 🦔, crocodile 🐊, skunk 🦨, beaver 🦫, otter 🦦, deer 🦌
hop: frog 🐸, fox 🦊, lion 🦁, bear 🐻, wolf 🐺, panda 🐼, koala 🐨, raccoon 🦝, monkey 🐒, kangaroo 🦘, cricket 🦗
fly: bat 🦇, owl 🦉, bird 🐦, parrot 🦜, ladybug 🐞, butterfly 🦋, mosquito 🦟
grow: palm 🌴, leaf 🍃, cactus 🌵, mushroom 🍄
food: nut 🌰, mango 🥭, banana 🍌, coconut 🥥
drop: web 🕸️
walk: peacock 🦚, flamingo 🦩`,
    },
    ocean: {
      name: "Ocean",
      cover: "octopus",
      words: `swim: fish 🐟, seal 🦭, shark 🦈, whale 🐋, squid 🦑, shrimp 🦐, octopus 🐙, dolphin 🐬, jellyfish 🪼
walk: crab 🦀, lobster 🦞
float: ship 🚢, boat ⛵, swan 🦢, canoe 🛶, buoy 🛟
drop: map 🗺️, gem 💎, shell 🐚, anchor ⚓, oyster 🦪, coral 🪸, coin 🪙, mask 🤿, money 💰
build: island 🏝️
sky: wave 🌊`,
    },
    city: {
      name: "City",
      cover: "bus",
      words: `drive: bus 🚌, car 🚗, van 🚐, taxi 🚕, bike 🚲, truck 🚚, train 🚂, scooter 🛴, police 🚓, ambulance 🚑, skateboard 🛹
fly: plane ✈️, helicopter 🚁, balloon 🎈, kite 🪁
build: shop 🏪, tent ⛺, house 🏠, tower 🗼, school 🏫, statue 🗽, bridge 🌉, hospital 🏥, fountain ⛲
drop: box 📦, bag 👜, bed 🛏️, pen 🖊️, book 📖, drum 🥁, lamp 💡, door 🚪, ball ⚽, gift 🎁, mail 📬, sock 🧦, shoe 👟, boot 👢, chair 🪑, clock ⏰, phone 📱, brick 🧱, wheel 🛞, paint 🎨, shirt 👕, dress 👗, broom 🧹, bath 🛁, soap 🧼, teddy 🧸, piano 🎹, guitar 🎸, pencil ✏️, crayon 🖍️, hammer 🔨, ladder 🪜, puzzle 🧩, violin 🎻, trumpet 🎺, camera 📷, umbrella ☂️, glasses 👓
person: baby 👶, singer 🧑‍🎤, artist 🧑‍🎨, pilot 🧑‍✈️`,
    },
    snow: {
      name: "Snow",
      cover: "snowman",
      words: `drop: ice 🧊, ski 🎿, hat 🎩, cap 🧢, sled 🛷, coat 🧥, scarf 🧣, glove 🧤, skate ⛸️, candle 🕯️, fire 🔥
food: soup 🍲, cocoa ☕
walk: penguin 🐧, mammoth 🦣
hop: moose 🫎, snowman ⛄
person: elf 🧝
build: mountain 🏔️
grow: pine 🌲
sky: snow ❄️, cloud ☁️`,
    },
    feast: {
      name: "Feast",
      cover: "cake",
      words: `food: pie 🥧, cake 🎂, taco 🌮, rice 🍚, meat 🍖, bread 🍞, pizza 🍕, candy 🍬, donut 🍩, fries 🍟, honey 🍯, lemon 🍋, melon 🍉, peach 🍑, grapes 🍇, cherry 🍒, cookie 🍪, cheese 🧀, burger 🍔, bacon 🥓, butter 🧈, orange 🍊, tomato 🍅, potato 🥔, onion 🧅, waffle 🧇, bagel 🥯, salad 🥗, beans 🫘, kiwi 🥝, noodles 🍜, popcorn 🍿, pretzel 🥨, pancakes 🥞, broccoli 🥦, sandwich 🥪, pineapple 🍍, chocolate 🍫, strawberry 🍓, blueberries 🫐, cucumber 🥒, avocado 🥑, lollipop 🍭, juice 🧃
drop: cup 🥤, pan 🍳, jar 🫙, tea 🫖, salt 🧂, fork 🍴, bowl 🥣, spoon 🥄
person: chef 🧑‍🍳`,
    },
    space: {
      name: "Space",
      cover: "rocket",
      words: `fly: ufo 🛸, rocket 🚀, planet 🪐, comet ☄️, satellite 🛰️
sky: star ⭐, moon 🌙, zap ⚡, galaxy 🌌
hop: robot 🤖, alien 👽, monster 👾
person: astronaut 🧑‍🚀
drop: key 🔑, earth 🌍, gear ⚙️, radio 📻, magnet 🧲, battery 🔋, compass 🧭, computer 💻, telescope 🔭, microscope 🔬, flashlight 🔦`,
    },
    magic: {
      name: "Magic",
      cover: "dragon",
      words: `hop: unicorn 🦄
walk: dragon 🐉, dinosaur 🦕, zombie 🧟, dodo 🦤
fly: ghost 👻, fairy 🧚, genie 🧞
person: ninja 🥷, clown 🤡, wizard 🧙, prince 🤴, princess 👸, vampire 🧛
drop: bone 🦴, ring 💍, lock 🔒, wand 🪄, crown 👑, sword 🗡️, shield 🛡️, potion 🧪, mirror 🪞, scroll 📜, trophy 🏆, medal 🏅, heart ❤️, pumpkin 🎃
build: castle 🏰, volcano 🌋
sky: storm ⛈️, rainbow 🌈, tornado 🌪️`,
    },
  };
  const tierOf = (w) =>
    w.length <= 3 ? 1 : w.length === 4 ? 2 : w.length <= 6 ? 3 : 4;
  const list = [];
  for (const [world, data] of Object.entries(WORLDS))
    for (const line of data.words.split("\n")) {
      const [kind, rest] = line.split(": ");
      for (const pair of rest.split(", ")) {
        const [w, glyph] = pair.trim().split(" ");
        list.push({ w, glyph, kind, world, tier: tierOf(w) });
      }
    }
  // Two words in the same world mix into a third.
  const MIXES = [
    ["egg", "hen", "chick"],
    ["corn", "fire", "popcorn"],
    ["potato", "fire", "fries"],
    ["bread", "cheese", "sandwich"],
    ["bread", "meat", "burger"],
    ["tomato", "cheese", "pizza"],
    ["milk", "chocolate", "cocoa"],
    ["egg", "pan", "pancakes"],
    ["bee", "rose", "honey"],
    ["bee", "sunflower", "honey"],
    ["bug", "leaf", "butterfly"],
    ["frog", "princess", "prince"],
    ["wand", "mouse", "horse"],
    ["hat", "wand", "rabbit"],
    ["plant", "bucket", "tree"],
    ["apple", "pan", "pie"],
    ["box", "ring", "gift"],
    ["wheel", "box", "car"],
    ["snowman", "fire", "bucket"],
    ["gear", "battery", "robot"],
  ];
  const api = {
    MIXES, WORLDS, list, by: Object.fromEntries(list.map((x) => [x.w, x])) };
  if (typeof module === "object") module.exports = api;
  else root.LearnWords = api;
})(this);
