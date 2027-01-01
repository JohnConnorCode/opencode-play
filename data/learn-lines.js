/* Short spoken lines, shared by the games and the voice recorder. */
(function (root) {
  "use strict";
  const LINES = {
    yes: ["You did it!", "Wow!", "Brilliant!", "Nice work!", "Look at that!", "Boom!"],
    retry: ["Not quite. Try again.", "Almost! Listen again.", "Hmm, try another one."],
    spell: "Listen, then build the word.",
    oops: "I do not know that word yet. Try another one.",
    close: "So close! Look at the word.",
    mix: "You found a secret mix!",
    quest: "You filled the world!",
    match: "Read each name. Take it to its owner.",
    bridge: "Build a bridge that fits the gap.",
    fixed: "Part of the bridge is here. What is missing?",
    groups: "How many blocks do we need?",
    short: "Too short! Add some more.",
    long: "Too long! It does not fit.",
    jump: "Where will the frog land?",
    howmany: "How many jumps?",
    share: "Share them so everyone gets the same.",
    uneven: "That is not fair yet. Some have more.",
    each: "How many will each one get?",
    total: "How many are there altogether?",
    home: "Where shall we go? Spell a word and it comes to life. Read a story and choose what happens. Build bridges with numbers. Or explore your body, the planets, and the whole wide world!",
    switch: "Change one letter to make a new word.",
    friends: "Your old friends are back! Can you still spell them?",
    trip: "A new adventure! Spell your friends, read what they do, then help them with numbers.",
    secret: "Tap your friends twice to hear a secret.",
    finale: "You finished the whole adventure! Your friends are waiting in your world.",
    start: "Start at",
    forward: "Jump forward",
    back: "Jump back",
    jumps: "jumps of",
    plus: "plus",
    minus: "minus",
    times: "times",
    divided: "shared by",
    equals: "equals",
  };
  if (typeof module === "object") module.exports = LINES;
  else root.LearnLines = LINES;
})(this);
