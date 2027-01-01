/* The worlds of the races (run.html): every thing that has a picture and a name, each in one world, from every day to rare.
   He picks a world by its cover. place: where its races are driven (PLACES in run-world.js). Tested in tests/learn-run.cjs. */
(function (root) {
  "use strict";
  const WORLDS = [
    ["farm", "Farm", "tractor", "valley", "dog cat cow pig hen duck horse sheep goat chick rabbit mouse rooster egg turkey llama swan nest ram tractor farmer basket bucket sunflower"],
    ["zoo", "Zoo", "lion", "canyon", "lion tiger elephant monkey giraffe zebra bear snake panda kangaroo hippo crocodile koala gorilla parrot camel rhino leopard lizard flamingo sloth peacock"],
    ["forest", "Forest and bugs", "owl", "valley", "bird bee ant fox frog spider owl bug snail butterfly wolf deer worm ladybug bat raccoon hedgehog skunk rat beaver otter moose beetle cricket mosquito mushroom web log feather"],
    ["sea", "Sea", "whale", "ice", "fish boat turtle crab whale shark ship dolphin octopus shell island seal penguin wave anchor jellyfish lobster squid shrimp canoe coral oyster buoy"],
    ["go", "Cars, trucks and more", "truck", "canyon", "car bus truck train bike plane fire wheel taxi van helicopter police bridge ambulance scooter skateboard pilot sled gear magnet"],
    ["fruit", "Fruit and vegetables", "apple", "valley", "apple banana orange carrot strawberry grapes tomato potato corn pumpkin cherry lemon pear peach melon blueberries pineapple cucumber broccoli onion beans kiwi mango coconut nut avocado"],
    ["food", "Things to eat", "pizza", "canyon", "milk bread cheese cookie pizza cake juice candy soup rice burger fries pancakes butter honey popcorn chocolate donut pie meat sandwich noodles salt tea taco waffle lollipop salad bacon bagel pretzel cocoa chef"],
    ["home", "At home", "bed", "ice", "bed chair cup door spoon book baby lamp phone bath key box soap fork bowl clock pan bag broom candle pen mail jar mirror lock computer radio flashlight battery"],
    ["play", "Toys, music and art", "ball", "valley", "ball teddy balloon gift drum kite puzzle crayon paint pencil guitar piano robot clown camera violin trumpet singer artist mask trophy medal coin money"],
    ["clothes", "What we wear", "shoe", "ice", "shoe hat sock shirt boot coat dress cap glasses umbrella glove scarf ring ski skate"],
    ["space", "Space", "rocket", "moon", "moon star sun rocket earth planet astronaut alien ufo comet satellite galaxy telescope monster zap microscope"],
    ["castle", "Castle and magic", "dragon", "moon", "dragon castle dinosaur princess crown prince sword wizard unicorn ghost fairy wand shield bone heart ninja potion zombie vampire elf genie scroll mammoth dodo gem"],
    ["weather", "Weather and nature", "rainbow", "ice", "tree snow rain rainbow cloud snowman leaf mountain storm ice plant volcano rose tulip cactus tornado pine palm"],
    ["town", "Town and tools", "house", "canyon", "house school tent shop tower hospital hammer ladder brick fountain statue hut map bell axe compass"],
  ].map(([key, title, cover, place, words]) => ({ key, title, cover, place, words: words.split(" ") }));
  // Never side by side when he is asked for one of them: both could be right, or they look or sound too much alike.
  WORLDS.alike = [
    "hen rooster chick turkey", "sheep ram goat llama", "duck swan", "tiger leopard", "monkey gorilla", "bear panda koala", "hippo rhino", "crocodile lizard",
    "bird owl", ..."bee ant ladybug beetle cricket mosquito butterfly spider worm".split(" ").map((w) => "bug " + w), "ladybug beetle", "bee mosquito", "deer moose", "beaver otter rat", "spider web",
    "boat ship canoe", "fish shark whale dolphin", "crab lobster shrimp", "octopus squid jellyfish", "shell oyster", "car taxi van police ambulance", "bus van", "truck van ambulance", "wheel gear", "bike scooter",
    "apple tomato peach", "orange peach mango", "lemon pear mango", "coconut nut", "grapes blueberries", "beans nut", "cake pie", "burger sandwich bread", "donut bagel pretzel", "candy lollipop", "soup noodles rice salad", "tea cocoa chocolate", "pancakes waffle", "meat bacon", "cheese butter",
    "lamp candle flashlight", "phone computer radio", "bowl spoon fork", "cup jar", "crayon pencil", "paint artist", "guitar violin", "coin money medal trophy", "ball balloon", "hat cap", "shoe boot skate ski", "shirt coat",
    "earth planet moon", "star sun galaxy", "alien monster", "telescope microscope", "princess prince crown", "dragon dinosaur", "zombie vampire ghost", "wizard fairy wand", "elf genie prince",
    "rain cloud storm rainbow", "tree pine palm", "plant leaf", "rose tulip", "mountain volcano", "snow snowman ice", "tornado storm", "house school shop hospital hut tent", "hammer axe",
  ].map((l) => l.split(" "));
  if (typeof module === "object") module.exports = WORLDS;
  else root.LearnWorlds = WORLDS;
})(this);
