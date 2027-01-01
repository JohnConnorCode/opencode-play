/* The reading lesson. For every word, always in this order:
   1 print: three letters, no voice and no picture. 2 his try: he slides them together and chooses what it says.
   3 help, when he asks, waits or misses: the letters part, and each one sounds while he joins it to the next.
   4 only now the voice says the word, and Pip or Bolt does it. Who it is he chooses at the start: each has a theme of words.
   Spelling (lesson.html?build) turns it round: he sees and hears the word, and finds the letters. Nobody shows him the print.
   Rules and order of words: learn-path.js. Looks: lesson-scene.js. Played in tests/lesson.browser.cjs. */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id), Path = window.LearnPath, Words = window.ReadingWords, Scene = window.LessonScene, Base = window.LessonBase, T = window.THREE;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, { clamp, mix, soft, col, INK } = Scene;
  // Four games on one page: Pip or Bolt does the word; a truck or a digger pushes the letters together (lesson.html?drive); a present or a barn opens (?gift); he spells (?build).
  const asked = new URLSearchParams(location.search), GAME = ["drive", "gift", "build"].find((k) => asked.has(k) || asked.get("flow") === k) || "lesson", BUILD = GAME === "build", LAST = BUILD ? "spelt" : "last"; // What he spelled is kept apart from what he read.
  // For a grown-up to look ahead (?step=2 or 3; &new=o to meet the o; &words=dig,cog for those): as if he had come so far. Nothing of it is kept.
  const AHEAD = ["2", "3"].includes(asked.get("step")), mine = Base.memory(), { today } = mine, diary = AHEAD ? null : window.LearnLogic.diary(window), store = AHEAD ? { met: Path.STEPS.slice(1, +asked.get("step")).flatMap((s) => s.letters).filter((l) => l !== asked.get("new")) } : mine.store, keep = AHEAD ? () => {} : mine.keep;
  // Letters and words of later steps wait for a person's voice: nobody learns the m from a tone.
  const own = window.OwnSounds.names(), can = (n) => AHEAD || own.includes(n) || ![...Path.STAND_IN, ...Path.LATER].includes(n);
  // Today's words of each hero. He spells only what he can read by now, and no word with two letters for one sound (kick).
  const distinct = (w) => { const l = Path.sounds(w); return new Set(l).size === new Set(l.map(Path.heard)).size; };
  const PLANS = Object.fromEntries(({ drive: ["go", "diggers"], gift: ["home", "animals"] }[GAME] || ["pup", "dinos", "robots"]).map((k) => { const t = Words.built.find((x) => x.key === k); return [k, { also: t.also || [], ...Path.plan(Words.upTo(k, t.ready).filter((w) => !BUILD || distinct(w)), store, today(), can, { last: store[LAST] || {}, meet: !BUILD }) }]; }).filter(([, p]) => p.list.length > 3)); // The barn waits until there is enough to read in it.
  if (AHEAD && asked.get("words")) for (const p of Object.values(PLANS)) { const l = asked.get("words").split(",").filter((w) => p.known.includes(w)); if (l.length) p.list = l.slice(0, 5); }

  // ---------- sound ----------
  const { hush, voice, holds, knock, tok, chime } = Base.sound([...new Set([...Path.met(store), ...Object.values(PLANS).flatMap((p) => [...p.known, ...(p.add ? [...Path.sounds(p.add), p.add] : [])])].map((n) => (Path.LETTERS.includes(n) ? Path.heard(n) : n)))]);
  const speak = (ch, at, long) => voice(Path.heard(ch), at, long);
  // Sounds that run into each other without a gap; each letter lights while it sounds. Returns how long it takes.
  function blend(from, to, pace) {
    hush();
    let at = 0.02;
    for (let i = from; i <= to; i++) {
      const l = now.letters[i], d = speak(l.ch, at, holds(l.ch) ? pace : 0.14) || (holds(l.ch) ? pace : 0.14), start = at;
      after(start * 1000, () => (l.glow = 1));
      after((start + d) * 1000 + 60, () => (l.glow = now.need === i ? 0.5 : 0));
      at += d - (holds(l.ch) ? 0.06 : 0);
    }
    return at;
  }
  // ---------- the scene ----------
  const studio = Base.studio($("scene"));
  if (!studio) { $("sorry").hidden = false; $("who").hidden = true; return; }
  const { renderer, scene } = studio, camera = new T.PerspectiveCamera(26, 1, 1, 80), room = Scene.room(), STAGE = 1.4, BACK = -0.8, DESK = 2.35, BASE = 0.8;
  // What a card shows, for who can not see it: never the word itself.
  const PLAYERS = {
    pup: { name: "Pip the pup", make: Scene.pup, says: { sit: "Pip, on his seat", nap: "Pip, eyes closed", sip: "Pip, at his bowl", tap: "Pip, at his drum", mat: "Pip, wiping his paws", cap: "Pip, something on his head", dig: "Pip, sand flying", nod: "Pip, saying yes with his head", hop: "Pip, in the air over a stick", run: "Pip, legs stretched out, dust behind him", hug: "Pip, his paws around a bear", bug: "Pip, something small and red on his nose" },
      mark: '<path d="M12 11.500c3 0 6 3 6 6 0 2-1.500 3-3.200 3-1.200 0-1.800-.5-2.800-.5s-1.600.5-2.800.5C7.500 20.500 6 19.500 6 17.500c0-3 3-6 6-6z"/><ellipse cx="5" cy="11.500" rx="2" ry="2.700"/><ellipse cx="9.300" cy="6.500" rx="2" ry="2.900"/><ellipse cx="14.700" cy="6.500" rx="2" ry="2.900"/><ellipse cx="19" cy="11.500" rx="2" ry="2.700"/>', beat: () => (knock(150, 0.16, 0.5), knock(420, 0.03, 0.12, 0, "triangle")) },
    robots: { name: "Bolt the robot", make: Scene.robot, behind: Scene.workshop, floor: "#8ea6b0", says: { sit: "Bolt, legs out in front", nap: "Bolt, eyes closed", tip: "Bolt, leaning over on one leg", tap: "Bolt, at his button", tin: "Bolt, holding a can", pop: "Bolt, a balloon that bursts", kick: "Bolt, one foot at a ball", pick: "Bolt, at a small apple tree", pack: "Bolt, putting things in a bag", dig: "Bolt, with a spade in the sand", nod: "Bolt, saying yes with his head", cog: "Bolt, holding a wheel with teeth", hop: "Bolt, in the air over a box", run: "Bolt, one leg far in front, dust behind him", hug: "Bolt, his arms around a bear", red: "Bolt, in another colour", bell: "Bolt, holding up something that rings" },
      mark: '<path fill-rule="evenodd" d="M7 3h10l5 9-5 9H7l-5-9zM12 7.800a4.200 4.200 0 1 0 0 8.400 4.200 4.200 0 0 0 0-8.400z"/>', beat: () => (knock(620, 0.1, 0.24, 0, "triangle"), knock(1180, 0.16, 0.08, 0.02)) },
    dinos: { name: "The dinosaur", make: Scene.dino, behind: Scene.valley, floor: "#a9b96c", says: { sit: "The dinosaur, legs out in front", nap: "The dinosaur, eyes closed", sip: "The dinosaur, at the pool", tap: "The dinosaur, at an egg", ant: "The dinosaur, a small animal with six legs on its nose" },
      mark: '<path d="M12 21.500c-3.200 0-5.200-1.800-5.200-4.300 0-1.900 1-2.900 1.200-4.700L4.200 8.200c-1-1.200-.8-3 .4-3.700 1.200-.6 2.400 0 2.900 1.200l2.300 4.600h.5V4.300c0-1.400.7-2.300 1.700-2.300s1.700.9 1.700 2.300v6h.5l2.300-4.600c.5-1.200 1.700-1.800 2.900-1.200 1.200.7 1.400 2.500.4 3.700L16 12.500c.2 1.800 1.200 2.800 1.200 4.700 0 2.500-2 4.300-5.200 4.300z"/>', beat: () => (pup.pose === "tap" ? knock(900, 0.05, 0.3, 0, "triangle") : knock(95, 0.22, 0.6)) },
    home: { name: "The present", make: Scene.gift, behind: Scene.parlor, floor: "#b98a6d", says: { pan: "In it, something with a long handle for the stove", pin: "In it, something small with a sharp end", tin: "In it, a round can", tap: "In it, something that water comes out of", ant: "In it, a small animal with six legs", apple: "In it, a red fruit", mat: "In it, something with stripes for the floor", map: "In it, a paper that shows the way", cap: "In it, something for his head", mop: "In it, a long stick to clean the floor", pot: "In it, something with a lid for the stove", sock: "In it, something for his foot", bed: "In it, something to sleep in", hat: "In it, something for his head with a wide brim", bell: "In it, something that rings", bag: "In it, something red with two handles", cup: "In it, something to drink from", egg: "In it, something a bird has laid", envelope: "In it, something to post" },
      mark: '<path fill-rule="evenodd" d="M3 9h18v4H3zM4.500 14.500h6.200V22H4.500zM13.300 14.500h6.200V22h-6.200zM12 7.500C9 7.500 6.500 6.500 6.500 4.500 6.500 2 10.500 1.500 12 5.500c1.500-4 5.500-3.500 5.500-1 0 2-2.500 3-5.500 3z"/>', beat: () => [330, 440, 554, 740].forEach((f, i) => knock(f, 0.12, 0.16, i * 0.06, "triangle")) },
    animals: { name: "The barn", make: Scene.barn, behind: Scene.farm, floor: "#9db76a", says: { ant: "At the barn, a small animal with six legs", cat: "At the barn, a grey animal with whiskers", dog: "At the barn, a white animal with a brown patch on its eye", pig: "At the barn, a pink animal with a curly tail", hen: "At the barn, a white bird with a red comb", duck: "At the barn, a yellow bird with flat feet", ram: "At the barn, an animal with wool and two horns", rat: "At the barn, a small brown animal with round ears", bug: "At the barn, something red with black dots", horse: "At the barn, a tall brown animal with a mane" },
      mark: '<path fill-rule="evenodd" d="M12 2l7 4 3 6h-2v10H4V12H2l3-6zM8 13v9h3.500v-9zM12.500 13v9H16v-9z"/>', beat: () => [196, 262, 330].forEach((f, i) => knock(f, 0.14, 0.2, i * 0.08, "triangle")) },
    diggers: { name: "The digger", make: Scene.digger, behind: Scene.site, floor: "#d3b27c", says: { tip: "The digger, sand falling from its bucket", pit: "The digger, stuck in a hole", tap: "The digger, its bucket on a post", nap: "The digger, eyes closed in its garage", dig: "The digger, its bucket in the sand", top: "The digger, up on a hill", dam: "The digger, at a wall that holds the water back", rock: "The digger, pushing something big and grey", log: "The digger, rolling a piece of a tree", hut: "The digger, beside a small house of straw", mud: "The digger, brown and wet all over" },
      mark: '<path fill-rule="evenodd" d="M7 7h10a5 5 0 0 1 0 10H7A5 5 0 0 1 7 7zM7.500 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM16.500 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>', beat: () => (pup.pose === "tap" ? knock(520, 0.07, 0.34, 0, "triangle") : pup.pose === "tip" ? [0, 0.12, 0.24, 0.36].forEach((s, i) => knock(210 - i * 20, 0.09, 0.22, s)) : knock(100, 0.2, 0.5)) },
    go: { name: "The truck", make: Scene.truck, behind: Scene.town, floor: "#87909a", says: { tip: "The truck, its load sliding out", pit: "The truck, stuck in a hole", sip: "The truck, at the pump", nap: "The truck, eyes closed in its garage", gap: "The truck, in the air between two bits of road", top: "The truck, up on a hill", kit: "The truck, beside a box of tools", sack: "The truck, a big tied bag on its back", dock: "The truck, on planks at the water, beside a boat", bus: "The truck, beside something long and yellow with many windows", log: "The truck, a piece of a tree on its back", hut: "The truck, beside a small house of straw", mud: "The truck, brown and wet all over" },
      mark: '<path fill-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8z"/>', beat: () => (pup.pose === "tip" ? [0, 0.13, 0.26, 0.39, 0.52].forEach((s, i) => knock(300 + i * 40, 0.08, 0.26, s)) : pup.pose === "pit" ? knock(90, 0.25, 0.6) : knock(260, 0.14, 0.2)) },
  };
  const HEROES = Object.fromEntries(Object.keys(PLANS).map((k) => [k, { ...PLAYERS[k], made: PLAYERS[k].make() }]));
  let who = null, pup = Object.values(HEROES)[0].made, shop = null; // pup: the one on the stage. shop: what stands behind.
  room.desk.position.z = DESK;
  room.seat.scale.set(1, STAGE / 0.07, 1); // The rug is a round stage, so high that no letter hides what Pip does.
  room.seat.children[1].scale.z = 0.07 / STAGE;
  room.seat.children[1].position.y = 0.066;
  room.seat.position.z = BACK; // Far enough back that its foot hides behind the rail.
  const stand = new T.Group(), SMALL = Object.keys(PLANS).length > 1 ? 0.84 : 1; // Until he has chosen all three stand side by side.
  stand.position.set(0, STAGE, BACK);
  for (const [key, h] of Object.entries(HEROES)) {
    const { known, add, list, also } = PLANS[key];
    h.words = list;
    h.pictures = [...known, ...(add ? [add] : []), ...also];
    h.x = h.to = SMALL < 1 ? { pup: -1.2, robots: 1.2, go: -0.95, diggers: 0.95, home: -0.95, animals: 0.95 }[key] || 0 : 0;
    h.size = SMALL;
    h.spot = new T.Group(); // Where he is; how he moves there is his own.
    h.spot.rotation.y = h.x * -0.14;
    h.spot.add(h.made.group);
    stand.add(h.spot);
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.who = key;
    b.setAttribute("aria-label", h.name);
    $("who").append(b);
  }
  scene.add(room.group, stand);
  studio.shine();

  // What each word looks like, photographed once from the very pup he plays with.
  const photos = {};
  function photograph() {
    const c = new T.PerspectiveCamera(24, 1, 1, 40), all = Object.values(HEROES);
    renderer.setPixelRatio(1);
    renderer.setSize(384, 384, false);
    room.desk.visible = false;
    c.position.set(0.05, STAGE + 1.95, BACK + 6.3);
    c.lookAt(-0.02, STAGE + 0.86, BACK + 0.12);
    for (const [key, { made, pictures, spot }] of Object.entries(HEROES)) {
      const turn = spot.rotation.y;
      photos[key] = {};
      all.forEach((h) => (h.spot.visible = h.made === made));
      spot.rotation.y = { go: -0.62, home: 0 }[key] ?? -0.5;
      spot.position.x = 0;
      for (const w of pictures) {
        // What only happens takes two pictures: the head up and down, the balloon whole and burst.
        photos[key][w] = (["nod", "pop"].includes(w) ? [0, 1] : [null]).map((still) => {
          made.snap(w);
          made.still = still;
          for (let i = 0; i < 46; i++) made.step(1 / 60, true);
          made.blink = 9;
          renderer.render(scene, c);
          return $("scene").toDataURL("image/jpeg", 0.9);
        });
        made.still = null;
      }
      spot.rotation.y = turn;
      made.snap("stand");
    }
    all.forEach((h) => (h.spot.visible = true));
    room.desk.visible = true;
  }

  // Everything must fit: letters and pup in the part of the screen that the cards leave free.
  // near: while he chooses who drives, the camera is close to them. aside: on a phone on its side the scene makes room for the cards, and only then.
  let ratio = Math.min(2, window.devicePixelRatio || 1), W = 1, H = 1, near = 1, aside = 0;
  const goal = new T.Vector3(0, 1.78, 1.1);
  function fit() {
    W = innerWidth;
    H = innerHeight;
    renderer.setPixelRatio(ratio);
    renderer.setSize(W, H, false);
    aim();
  }
  const lying = () => H <= 520 && W > H;
  function aim() {
    const side = lying(), many = Object.keys(HEROES).length > 2, x1 = side ? W * (1 - 0.22 * aside) : W, y0 = side ? 40 : 84, y1 = side ? H - 14 : H - Math.min(H * 0.29, W * 0.28 + 40, 270), tall = H > W * 1.35, unit = Math.min(x1 / mix(tall ? 4.4 : 4.75, many ? 3.9 : 3.35, near), (y1 - y0) / mix(side ? 3.65 : 4.3, side ? 3 : 3.6, near)), middle = mix(mix(y0, y1, tall ? 0.56 : 0.5), H * (side ? 0.56 : 0.52), near); // Upright: as wide as it goes, and nearer to the cards.
    room.front.visible = tall || side;
    room.front.lay(side);
    room.sky.visible = true;
    camera.aspect = W / H;
    const far = H / (2 * Math.tan((camera.fov * Math.PI) / 360) * unit), up = 0.23;
    camera.position.set(0, goal.y + Math.sin(up) * far, goal.z + Math.cos(up) * far);
    camera.lookAt(goal);
    scene.fog.near = far + 7;
    scene.fog.far = far + 26;
    camera.far = far + 40;
    camera.setViewOffset(W, H, W / 2 - x1 / 2, H / 2 - middle, W, H);
    camera.updateMatrixWorld();
    for (const b of $("who").children) {
      const x = HEROES[b.dataset.who].to, a = onScreen(x - 0.59, STAGE + 1.75, BACK + 0.3), z = onScreen(x + 0.59, STAGE - 0.05, BACK + 0.3);
      Object.assign(b.style, { left: `${a.x}px`, top: `${a.y}px`, width: `${z.x - a.x}px`, height: `${z.y - a.y}px` });
    }
  }
  const spot = new T.Vector3(), ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 0, 1), -(DESK + 0.12)), hitAt = new T.Vector3();
  const onScreen = (x, y, z) => { spot.set(x, y, z).project(camera); return { x: (spot.x * 0.5 + 0.5) * W, y: (0.5 - spot.y * 0.5) * H }; };
  const seat = (l) => onScreen(l.x, BASE + 0.4 + l.y, DESK + 0.12);
  function toWorld(x) {
    ray.setFromCamera({ x: (x / W) * 2 - 1, y: 1 - (onScreen(0, BASE + 0.4, DESK + 0.12).y / H) * 2 }, camera);
    return ray.ray.intersectPlane(plane, hitAt) ? hitAt.x : 0;
  }

  // ---------- one word ----------
  const DRIVE = GAME === "drive", APART = DRIVE ? 1.12 : 1.36, NEAR = 0.2;
  // The truck on the rail: x is its middle, NOSE how far it reaches, START where it waits. on: it is there, not on the stage.
  const rig = { x: -4.4, to: -4.4, on: false, NOSE: 0.53, START: -1.7, putt: 0 };
  const place = (i, n) => (i - (n - 1) / 2) * APART + (DRIVE ? 0.5 : 0); // Where a letter stands before he moves it.
  // "ck" is as wide as two: then all letters are a little smaller, with the same gap between them.
  function lay(l) {
    if (l.some((x) => x.ch.length > 1)) {
      const z = DRIVE ? 0.68 : 0.86, left = DRIVE ? -1.1 : -1.9, gap = (1.9 - left - l.reduce((n, x) => n + x.wide * z, 0)) / (l.length - 1);
      let x = left;
      for (const a of l) { a.big = z; a.wide *= z; a.to = x + a.wide / 2; x += a.wide + gap; }
    }
    l.forEach((x) => (x.home = x.to));
    return l;
  }
  const front = () => now.letters[0].to - now.letters[0].wide / 2 - rig.NOSE;
  let now = { letters: [], phase: "idle" }, drag = null, words = [], at = -1, idle = 0, timers = [], right = 0;
  const after = (ms, fn) => { const id = setTimeout(() => { timers = timers.filter((t) => t !== id); fn(); }, ms); timers.push(id); };
  const quiet = () => { timers.forEach(clearTimeout); timers = []; };
  const pair = (i) => (now.letters[i].wide + now.letters[i + 1].wide) / 2 + 0.015;
  const block = (i) => { let a = i, b = i; while (a > 0 && now.joined[a - 1]) a--; while (b < now.joined.length && now.joined[b]) b++; return [a, b]; };

  // Where the letters go when he spells: an empty place for each sound.
  const pads = BUILD ? [0, 1, 2].map((i) => {
    const s = new T.Shape(), w = 0.46, h = 0.94, r = 0.2;
    s.moveTo(-w + r, 0).lineTo(w - r, 0).quadraticCurveTo(w, 0, w, r).lineTo(w, h - r).quadraticCurveTo(w, h, w - r, h).lineTo(-w + r, h).quadraticCurveTo(-w, h, -w, h - r).lineTo(-w, r).quadraticCurveTo(-w, 0, -w + r, 0);
    const p = Scene.mesh(new T.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3, curveSegments: 10 }), "#a87848", 0.85);
    p.position.set(place(i, 3), BASE - 0.02, 0.08);
    p.material.emissive = col("#ffc93c");
    p.material.emissiveIntensity = 0;
    p.visible = false;
    room.desk.add(p);
    return p;
  }) : [];
  function begin(word) {
    quiet();
    hush();
    finger.clear();
    now.letters.forEach((l) => { room.desk.remove(l.group); l.mesh.geometry.dispose(); l.mesh.material.dispose(); });
    const [ch] = Path.news(word, Path.met(store));
    if (ch) return meet(ch, word);
    const sounds = Path.sounds(word), n = sounds.length;
    now = { word, sounds, phase: "print", helped: false, slips: 0, need: -1, joined: sounds.slice(1).map(() => false), miss: 0, told: false, letters: BUILD ? [] : lay(sounds.map((ch, i) => Object.assign(Scene.letter(ch), { to: place(i, n), drop: calm ? 0 : 1 + i * 0.22 }))) };
    now.letters.forEach((l) => { l.x = l.to; l.mesh.material.envMapIntensity = 0.45; room.desk.add(l.group); });
    pup.do("stand");
    pup.joy = 0;
    if ("parts" in pup) pup.parts = at;
    if (DRIVE) Object.assign(rig, { on: true, x: -4.4, to: rig.START });
    idle = 0;
    shown = 0;
    $("cards").hidden = $("next").hidden = true;
    $("hear").hidden = false;
    if (BUILD) return spell();
    // For a keyboard: each letter is a button that joins it to the next one.
    $("reach").replaceChildren(...now.letters.map((l, i) => { const b = document.createElement("button"); b.type = "button"; b.textContent = `Letter ${l.ch}`; b.onclick = () => { if (!open()) return; touch(i); if (i < now.joined.length && !now.joined[i]) link(i); }; return b; }));
    now.letters.forEach((_, i) => after(calm ? 0 : 420 + i * 130, tok));
    after(calm ? 100 : 950, () => (now.phase = "try"));
  }
  // A letter he has never met comes alone, before the first word that has it. He touches it and hears its sound, twice. Never its name, and not what it will spell.
  function meet(ch, word) {
    const l = Object.assign(Scene.letter(ch), { to: 0, x: 0, big: 1.3, drop: calm ? 0 : 1 });
    now = { word: "", sounds: [ch], phase: "new", joined: [], need: 0, touched: 0, then: word, letters: [l] };
    l.mesh.material.envMapIntensity = 0.45;
    room.desk.add(l.group);
    pup.do("stand");
    Object.assign(rig, { on: false });
    idle = 0;
    shown = performance.now();
    $("cards").hidden = $("next").hidden = true;
    $("hear").hidden = false;
    const b = document.createElement("button");
    Object.assign(b, { type: "button", textContent: "The new letter", onclick: greet });
    $("reach").replaceChildren(b);
    after(calm ? 0 : 420, tok);
    after(calm ? 300 : 1000, () => { blend(0, 0, 0.9); l.hop = 0.6; after(1300, () => { tapHere(); Path.tell?.(["touch", "me"]); }); });
  }
  function greet() {
    if (now.touched > 1 || performance.now() - shown < 900) return; // Each time he hears all of it.
    shown = performance.now();
    idle = 0;
    away();
    const { letters: [l], then, sounds: [ch] } = now;
    blend(0, 0, 0.9);
    l.hop = 0.8;
    pup.hop = 1;
    if (++now.touched < 2) return;
    store.met = [...Path.met(store).slice(Path.STEPS[0].letters.length), ch];
    if (!Path.news(then, Path.met(store)).length) Object.assign(store, { metDay: today(), newest: then });
    keep();
    after(1500, () => begin(then));
  }
  // The letter to take next: the first one, or, when that has its neighbour, the last.
  const loose = () => { const g = now.joined.indexOf(false); return g > 0 ? g + 1 : 0; };
  const open = () => now.phase === "try" || now.phase === "help";

  // He touches a letter. In his own try it stays silent; when he is helped it says its sound, or what is joined so far.
  function touch(i) {
    idle = 0;
    away();
    if (now.phase !== "help") return;
    const [a, b] = block(i);
    a === b ? blend(i, i, 0.75) : blend(a, b, 0.5);
  }
  function link(i) {
    if (now.joined[i]) return;
    const [a, b] = block(i), [, d] = block(i + 1), held = drag ? drag.i : finger.held ? 0 : i; // The truck pushes from the left.
    now.joined[i] = true;
    // The part that is not in his hand comes the last bit.
    const l = now.letters;
    if (held <= b) for (let k = i + 1; k <= d; k++) l[k].to = l[k - 1].to + pair(k - 1);
    else for (let k = i; k >= a; k--) l[k].to = l[k + 1].to - pair(k);
    for (let k = a; k <= d; k++) l[k].hop = Math.max(l[k].hop, 0.55);
    tok();
    pup.look = clamp(l[i].to * 0.2, -0.35, 0.35);
    idle = 0;
    const all = now.joined.every(Boolean);
    let wait = 0;
    if (now.phase === "help") {
      now.need = all ? -1 : loose();
      wait = blend(a, d, all ? 0.42 : 0.5) + 0.35;
      if (all) after(wait * 1000, () => { wait = blend(0, l.length - 1, 0.2); }), (wait += 0.95); // Slowly, then quicker: he hears it become a word, but nobody says it for him.
    }
    if (!all) return;
    drag = null;
    finger.clear();
    gather();
    now.phase = "ask";
    after(wait * 1000 + 520, ask);
  }
  // The whole word in the middle, letter to letter.
  function gather() {
    const l = now.letters, whole = l.reduce((n, _, k) => n + (k ? pair(k - 1) : 0), 0);
    l.forEach((x, k) => (x.to = -whole / 2 + l.slice(1, k + 1).reduce((n, _, m) => n + pair(m), 0)));
  }
  let shown = 0;
  function ask() {
    idle = 0;
    now.letters.forEach((l) => (l.hop = 0.5));
    pup.look = 0;
    pup.tilt = 1;
    const list = now.list ||= Path.choices(now.word, HEROES[who].pictures), left = now.slips ? list.filter((w) => w === now.word || !now.gone.includes(w)) : list;
    $("cards").replaceChildren(...left.map((w) => {
      const b = document.createElement("button");
      Object.assign(b, { type: "button", className: "card", onclick: () => choose(w, b) });
      b.setAttribute("aria-label", HEROES[who].says[w]);
      b.append(...photos[who][w].map((src) => Object.assign(new Image(), { src, alt: "" })));
      return b;
    }));
    $("cards").hidden = false;
    Path.tell?.(["tap", "a", "picture"]);
    after(6000, () => now.phase === "ask" && Path.point?.([...$("cards").children]));
  }
  function choose(w, card) {
    if (now.phase !== "ask" || performance.now() - shown < 350) return;
    shown = performance.now();
    hush();
    if (w === now.word) return alive();
    // No buzzer: the picture goes, and we look at the letters again.
    now.slips++;
    (now.gone ||= []).push(w);
    card.classList.add("away");
    knock(210, 0.12, 0.16);
    pup.tilt = -1;
    now.phase = "wait";
    after(650, now.slips > 1 ? show : help);
  }
  // Help: the letters part, the first one glows. He joins them again, and now they sound.
  function help() {
    if (!["try", "ask", "wait"].includes(now.phase)) return;
    quiet();
    hush();
    drag = null;
    finger.clear();
    now.helped = true;
    now.phase = "help";
    now.need = 0;
    now.met = false;
    now.joined.fill(false);
    now.letters.forEach((l) => { l.to = l.home; l.glow = 0; });
    rig.to = rig.START;
    $("cards").hidden = true;
    idle = 0;
    knock(300, 0.1, 0.18);
    after(500, () => now.phase === "help" && !drag && hand(0));
  }
  // Still not: The voice joins it for him, twice, and one picture is left. He still finishes it himself.
  function show() {
    quiet();
    now.helped = true;
    now.phase = "show";
    $("cards").hidden = true;
    now.gone = HEROES[who].pictures.filter((w) => w !== now.word);
    const n = now.letters.length - 1, one = blend(0, n, 0.6);
    after(one * 1000 + 450, () => {
      const two = blend(0, n, 0.25);
      after(two * 1000 + 500, () => { now.phase = "ask"; ask(); $("cards").firstChild.classList.add("only"); });
    });
  }
  // ---------- spelling: he hears the word and finds a letter for each sound ----------
  function spell() {
    const { word } = now, met = Path.met(store);
    after(calm ? 100 : 500, () => {
      say();
      now.phase = "build";
      $("cards").setAttribute("aria-label", "Which letter comes next?");
      $("cards").classList.add("tiles");
      $("cards").replaceChildren(...Path.tiles(word, met).map((ch) => {
        const b = document.createElement("button");
        Object.assign(b, { type: "button", className: "word tile", innerHTML: `<b class="${Path.VOWELS.includes(ch) ? "v" : ""}">${ch}</b>`, onclick: () => take(ch, b) });
        b.dataset.ch = ch;
        return b;
      }));
      shown = performance.now() + 250; // Not before he has heard the word, and no second tap on the arrow.
      $("cards").hidden = false;
      // The very first word: a hand shows where its first letter is. He puts it there himself.
      if (!at) after(2600, () => now.phase === "build" && !now.letters.length && Path.point?.([$("cards").querySelector(`[data-ch="${now.sounds[0]}"]`)]));
    });
  }
  // The word, and who does it: that is the question.
  const calmed = () => { quiet(); hush(); now.letters.forEach((l) => (l.glow = 0)); };
  function say() {
    calmed();
    pup.do("stand");
    const word = (tries) => voice(now.word) || (tries && after(400, () => word(tries - 1))); // Not here yet, on a slow line: it is the question, so wait for it.
    after(260, () => { word(12); pup.hop = 1; pup.do(now.word); });
  }
  const sound = (ch) => speak(ch, 0.03, holds(ch) ? 0.75 : 0.14);
  // Help, one sound at a time: the one that comes next, and its place glows.
  function tell() {
    calmed();
    now.helped = now.told = true;
    sound(now.sounds[now.letters.length]);
    if (now.miss > 1) $("cards").querySelector(`[data-ch="${now.sounds[now.letters.length]}"]:not(.gone)`)?.classList.add("only"); // Twice wrong: he sees which one.
  }
  function take(ch, tile) {
    if (now.phase !== "build" || performance.now() - shown < 350 || tile.classList.contains("gone")) return;
    shown = performance.now();
    idle = 0;
    calmed();
    const { sounds, letters } = now, i = letters.length;
    if (ch !== sounds[i]) {
      now.slips++;
      now.miss++;
      knock(210, 0.12, 0.16);
      tile.classList.remove("no");
      void tile.offsetWidth;
      tile.classList.add("no");
      const turn = now;
      after(150, () => sound(ch)); // This is what he took; and this is what he needs.
      return after(1250, () => turn === now && now.phase === "build" && now.letters.length === i && tell());
    }
    tile.classList.add("gone");
    tile.classList.remove("only");
    const l = Object.assign(Scene.letter(ch), { to: place(i, sounds.length), drop: calm ? 0 : 0.55 });
    l.x = l.to;
    if (sounds.some((s) => s.length > 1)) { l.big = 0.74; l.wide *= 0.74; }
    l.mesh.material.envMapIntensity = 0.45;
    room.desk.add(l.group);
    letters.push(l);
    Object.assign(now, { miss: 0, told: false });
    pup.look = clamp(l.to * 0.2, -0.35, 0.35);
    after(calm ? 0 : 300, () => { tok(); l.hop = 0.4; l.glow = 1; after(600, () => (l.glow = 0)); sound(ch); });
    if (letters.length < sounds.length) return;
    // All there: they move together, and he hears them run into one word.
    now.phase = "wait";
    $("cards").hidden = $("hear").hidden = true;
    now.joined.fill(true);
    after(1250, () => { gather(); tok(); after((blend(0, letters.length - 1, 0.42) + 0.3) * 1000, alive); });
  }
  // He has read it. Now, and never before, the voice says it, and Pip does it.
  function alive() {
    quiet();
    const alone = !now.helped && !now.slips, { word } = now;
    diary?.(BUILD ? "spell" : "read", alone ? 0 : now.helped ? 1 : 2);
    now.phase = "alive";
    now.need = -1;
    $("cards").hidden = $("hear").hidden = true;
    now.letters.forEach((l, i) => after(i * 90, () => { l.hop = 1; l.glow = 1; after(700, () => (l.glow = 0)); }));
    pup.hop = 1;
    pup.t = pup.tilt = pup.look = 0;
    voice(word, 0.12);
    rig.on = false; // Up on the stage he goes.
    after(DRIVE ? 760 : 430, () => { pup.do(word); if (word !== "nap") pup.joy = 2.2; });
    if (alone) after(700, chime);
    if ("parts" in pup) after(1500, () => { pup.parts = at + 1; tok(); after(170, tok); after(340, tok); }); // Bolt gets a part for every word.
    right += alone;
    (store[LAST] ||= {})[word] = +alone;
    window.LearnKnow.saw({ [(BUILD ? "s:" : "r:") + word]: [+alone, 1, ""] });
    keep();
    paws(alone);
    after(calm ? 1200 : 2900, () => ($("next").hidden = false));
    after(8000, () => { Path.tell?.(["next"]); Path.point?.([$("next")]); });
    idle = 0;
  }
  // He touches the word or Pip: it happens again.
  function again() {
    if (now.phase !== "alive" || pup.t < 0.9) return;
    const { word } = now;
    pup.do("stand");
    now.letters.forEach((l, i) => after(i * 70, () => (l.hop = 0.8)));
    after(260, () => { voice(word); pup.hop = 1; pup.do(word); });
    idle = 0;
  }
  const done = [];
  function paws(alone) {
    if (alone !== undefined) done.push(alone);
    $("paws").setAttribute("aria-label", `${done.length} of ${words.length} words`);
    $("paws").innerHTML = words.map((_, i) => `<svg viewBox="0 0 24 24" class="${i < done.length ? (done[i] ? "done alone" : "done") : ""} ${i === done.length - 1 && alone !== undefined ? "new" : ""}">${HEROES[who].mark}</svg>`).join("");
  }
  function next() {
    $("next").hidden = true;
    if (++at < words.length) return begin(words[at]);
    // The end: his words, in print. He reads one and Pip does it. The voice comes after.
    quiet();
    hush();
    now.letters.forEach((l) => (l.group.visible = false));
    now.phase = "end";
    if ("parts" in pup) pup.parts = words.length;
    const days = GAME === "lesson" ? "days" : GAME; // Each game counts for itself.
    store[days] = Path.record(store[days], today(), right, words.length);
    keep();
    pup.do("stand");
    pup.joy = 1.5;
    // On with the day's trip, or once more from the start: when he has had time to read.
    if (!AHEAD) window.LearnFlow.note(GAME, words.length, right);
    const trip = !AHEAD && asked.get("flow") === GAME ? window.LearnFlow.finish(GAME, words.length, right) : null;
    setTimeout(() => {
      $("next").classList.add("on");
      $("next").setAttribute("aria-label", trip && !trip.to ? "Home" : trip ? "Next game" : BUILD ? "Spell again" : "Read again");
      $("next").hidden = false;
      Path.invite?.(() => now.phase === "end", () => [$("next")], () => Path.tell?.(["next"]), 9000);
      $("next").onclick = () => (AHEAD ? location.reload() : location.href = trip ? trip.href || "/" : GAME === "lesson" ? "lesson.html" : "lesson.html?" + GAME);
    }, 6000);
    $("reach").replaceChildren();
    $("cards").classList.remove("tiles");
    $("cards").setAttribute("aria-label", BUILD ? "The words you spelled" : "The words you read");
    $("cards").replaceChildren(...words.map((w) => {
      const b = document.createElement("button");
      Object.assign(b, { type: "button", className: "word", innerHTML: [...w].map((c) => `<b class="${Path.VOWELS.includes(c) ? "v" : ""}">${c}</b>`).join("") });
      b.onclick = () => {
        quiet();
        hush();
        $("cards").querySelectorAll(".on").forEach((n) => n.classList.remove("on"));
        b.classList.add("on");
        if (pup.pose !== "stand") pup.do("stand");
        after(240, () => { pup.hop = 1; pup.do(w); });
        after(900, () => voice(w));
      };
      return b;
    }));
    $("cards").classList.add("end");
    $("cards").classList.toggle("many", words.length > 4);
    $("cards").hidden = false;
  }

  // ---------- the hand that shows him, without a word ----------
  function hand(i) {
    const n = $("hand"), a = now.letters[i], b = now.letters[i + 1];
    if (!b || !open()) return;
    const from = DRIVE ? seat({ x: rig.x, y: 0 }) : seat(a), to = seat(b);
    n.style.opacity = 1;
    n.animate([{ transform: `translate(${from.x - 24}px, ${from.y + 34}px)` }, { transform: `translate(${from.x - 24}px, ${from.y + 14}px) scale(.92)`, offset: 0.25 }, { transform: `translate(${mix(from.x, to.x, 0.55) - 24}px, ${from.y + 14}px) scale(.92)`, offset: 0.8 }, { transform: `translate(${mix(from.x, to.x, 0.55) - 24}px, ${from.y + 34}px)` }], { duration: 1700, easing: "ease-in-out" }).onfinish = away;
    if (!DRIVE) a.hop = 0.5;
  }
  // One finger that taps: touch it.
  function tapHere() {
    const n = $("hand"), { x, y } = seat(now.letters[0]), at = (d, s) => ({ transform: `translate(${x - 24}px, ${y + d}px) scale(${s})` });
    n.style.opacity = 1;
    n.animate([at(44, 1), at(18, 0.9), at(44, 1), at(18, 0.9), at(44, 1)], { duration: 1500, easing: "ease-in-out" }).onfinish = away;
  }
  const away = () => { $("hand").style.opacity = 0; };

  // ---------- his finger ----------
  // A letter is taken where it is: its drawn size and 10 points around. A finger anywhere else drives the truck (next/engine/pull.js).
  const finger = new Pull.Finger(), GAIN = 1.2;
  function under(x, y) {
    const unit = Math.abs(onScreen(1, BASE, DESK).x - onScreen(0, BASE, DESK).x);
    let best = -1, close = 10;
    now.letters.forEach((l, i) => {
      const box = l.mesh?.geometry.boundingBox || (l.mesh?.geometry.computeBoundingBox(), l.mesh?.geometry.boundingBox), big = l.big || 1, low = box ? box.min.y * big : 0, high = box ? box.max.y * big : 0.8;
      const p = onScreen(l.x, BASE + l.y + (low + high) / 2, DESK + 0.12), out = Math.max(Math.abs(x - p.x) - (l.wide * unit) / 2, Math.abs(y - p.y) - ((high - low) * unit) / 2);
      if (out < close) [best, close] = [i, out];
    });
    return best;
  }
  const beep = () => { knock(392, 0.12, 0.12, 0, "triangle"); knock(494, 0.16, 0.12, 0.13, "triangle"); };
  function down(e) {
    if (e.pointerType === "touch" && Math.max(e.width, e.height) > Pull.PALM) return; // A resting palm.
    if (now.phase === "alive") return again();
    if (now.phase === "new") return greet();
    if (now.phase === "build") { idle = 0; return say(); } // He touches Pip: the word once more.
    if (!open() || drag || finger.held) return;
    const best = under(e.clientX, e.clientY);
    if (best < 0) return void (DRIVE && finger.down(e.pointerId, e.clientX, e.clientY));
    finger.clear();
    drag = { i: best, id: e.pointerId, off: now.letters[best].to - toWorld(e.clientX), x: e.clientX, y: e.clientY, far: 0 };
    $("scene").setPointerCapture?.(e.pointerId);
    touch(best);
  }
  // Once for each picture: the truck goes as far as his finger pulled.
  function steer(dt) {
    const f = finger.step(dt);
    if (!DRIVE || !open() || !f.dx) return;
    idle = 0;
    drive(rig.to + f.dx * (toWorld(1) - toWorld(0)) * GAIN);
  }
  function move(e) {
    const going = finger.held;
    if (finger.to(e.pointerId, e.clientX, e.clientY) && !going) { beep(); pup.joy = 0.5; away(); } // Beep, beep: off it goes.
    if (!drag || e.pointerId !== drag.id) return;
    drag.far = Math.max(drag.far, Math.hypot(e.clientX - drag.x, e.clientY - drag.y));
    idle = 0;
    const l = now.letters, [a, b] = block(drag.i), was = l[drag.i].to;
    const left = DRIVE ? rig.START + rig.NOSE + l[a].wide / 2 : -1.75; // Never into the waiting truck.
    let d = clamp(toWorld(e.clientX) + drag.off, left + was - l[a].to, 1.75 + was - l[b].to) - was; // The whole piece stays on the rail.
    if (a > 0) d = Math.max(d, l[a - 1].to + pair(a - 1) - l[a].to);
    if (b < l.length - 1) d = Math.min(d, l[b + 1].to - pair(b) - l[b].to);
    for (let k = a; k <= b; k++) l[k].to += d;
    pup.look = clamp(l[drag.i].to * 0.2, -0.35, 0.35);
    if (b < l.length - 1 && l[b + 1].to - l[b].to - pair(b) < NEAR) link(b);
    else if (a > 0 && l[a].to - l[a - 1].to - pair(a - 1) < NEAR) link(a - 1);
  }
  // The truck goes where his finger goes and pushes what stands before it. Each letter it reaches, when he is helped, says its sound.
  function drive(x) {
    const l = now.letters, [, b] = block(0), was = rig.to;
    let to = clamp(x, rig.START, 1.75);
    const push = to - front();
    if (push > 0) {
      const room = b < l.length - 1 ? l[b + 1].to - pair(b) - l[b].to : 0, d = Math.min(push, room);
      if (!now.met) { now.met = true; touch(0); }
      for (let k = 0; k <= b; k++) l[k].to += d;
      to = front();
    }
    rig.to = to;
    rig.putt += Math.abs(to - was);
    if (rig.putt > 0.24) { rig.putt = 0; knock(88, 0.07, 0.22, 0, "triangle"); }
    pup.look = 0;
    if (push > 0 && b < l.length - 1 && l[b + 1].to - l[b].to - pair(b) < NEAR) { link(b); rig.to = Math.max(rig.START, front()); }
  }
  function up(e) {
    if (finger.up(e.pointerId, e.type !== "pointerup") === "tap") beep();
    if (!drag || e.pointerId !== drag.id) return;
    const { i, far } = drag;
    drag = null;
    if (e.type !== "pointerup" || far > 10 || now.phase !== "try") return;
    // A tap and no slide: he asks for the sound. From here on he is helped, and what is joined stays joined.
    now.helped = true;
    now.phase = "help";
    now.need = loose();
    now.met = block(i)[0] === 0; // Heard now, so not once more when the truck gets there.
    touch(i);
  }
  $("scene").addEventListener("pointerdown", down);
  addEventListener("pointermove", move);
  for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) addEventListener(n, up);
  $("hear").onclick = () => {
    idle = 0;
    if (now.phase === "new") return greet();
    if (now.phase === "build") { // The word first. Asked again: the next sound. A quick second tap is the same question.
      if (performance.now() - (now.ear || -1e4) < 900) return;
      now.ear = performance.now();
      return now.told ? tell() : ((now.told = true), say());
    }
    if (now.phase === "try" || (now.phase === "ask" && !now.slips)) return help();
    if (now.phase === "help") return touch(Math.max(0, now.need));
    if (now.phase === "ask" && !$("cards").hidden) blend(0, now.letters.length - 1, 0.5); // Its sounds once more, never the word.
  };
  $("next").onclick = next;
  // He touches the one he wants: that one comes to the middle, the other hops off the stage.
  $("who").onclick = (e) => {
    if (who || !e.target.dataset.who) return;
    who = e.target.dataset.who;
    $("who").hidden = true;
    pup = HEROES[who].made;
    for (const [key, h] of Object.entries(HEROES)) (h.to = key === who ? 0 : h.to * 2.2), (h.gone = key !== who), (h.made.hop = 1);
    const { behind, floor } = HEROES[who];
    if (behind) { shop = { ...behind(), floor: col(floor) }; scene.add(shop.group); shop.group.traverse((m) => m.isMesh && (m.material.envMapIntensity = 0.45)); shop.group.position.y = calm ? 0 : -4.2; }
    pup.joy = 1.2;
    pup.onbeat = () => !["try", "build", "wait"].includes(now.phase) && HEROES[who].beat();
    tok();
    words = HEROES[who].words;
    paws();
    after(calm ? 300 : 1300, next);
  };

  // Between the stage, where the truck does what the word says, and the rail, where it pushes: one jump in a bow.
  function ride(h, dt) {
    const was = rig.x;
    if (open() && !finger.held) rig.to = Math.max(rig.START, Math.min(rig.to, front())); // A letter he pulls by hand moves it back.
    if (now.phase === "ask" || now.phase === "wait") rig.to = Math.max(-2, front() - 0.05);
    rig.x += (rig.to - rig.x) * Math.min(1, dt * (drag || finger.held ? 22 : 7));
    if (rig.on && now.letters[0]) rig.x = Math.min(rig.x, now.letters[0].x - now.letters[0].wide / 2 - rig.NOSE); // It touches a letter and never drives through it.
    rig.up = clamp((rig.up ?? 1) + (rig.on ? -dt : dt) / (calm ? 0.05 : 0.62), 0, 1);
    const u = soft(0, 1, rig.up), bow = Math.sin(Math.PI * rig.up) * 0.7 * (calm ? 0 : 1);
    if (rig.on && rig.up === 0) h.made.roll += (rig.x - was) / 0.13;
    h.spot.position.set(mix(rig.x, 0, u), mix(0.75 - STAGE, 0, u) + bow, mix(DESK + 0.08 - BACK, 0, u));
    h.spot.scale.setScalar(mix(0.58, 1, u));
    h.spot.rotation.y = mix(1.22, -0.55, u);
  }

  // ---------- every frame ----------
  let before = performance.now(), slow = 0, frames = 0, turns = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (t - before) / 1000), real = Math.min(100, t - before); // After a pause the first picture says nothing about speed.
    before = t;
    if (document.hidden || studio.lost) return;
    // A slow phone gets fewer points, never fewer frames.
    if (++frames > 60) { slow = slow * 0.95 + real * 0.05; if (slow > 26 && ratio > 1) { ratio = Math.max(1, ratio * 0.75); frames = slow = 0; fit(); } }
    const close = who ? 0 : 1, over = lying() && !$("cards").hidden ? 1 : 0;
    if (Math.abs(near - close) + Math.abs(aside - over) > 0.003) { const k = calm ? 1 : Math.min(1, dt * 4.5); near = mix(near, close, k); aside = mix(aside, over, k); aim(); }
    if (!calm) room.sky.children.forEach((it, i) => (it.rotation.z = Math.sin(t / 1300 + i * 1.7) * 0.035));
    steer(dt);
    if (open() && !drag && !finger.held) {
      idle += dt;
      if (now.phase === "try") {
        if (idle > (at ? 4.5 : 1) && !now.showed) { now.showed = true; hand(now.joined.indexOf(false)); Path.tell?.([DRIVE ? "push" : "slide", "it"]); }
        if (idle > 11) help();
      } else if (idle > 6) { idle = 0; const i = Math.max(0, now.joined.indexOf(false)); touch(i); hand(i); }
    } else if (now.phase === "ask" && !$("cards").hidden && (idle += dt) > 11) {
      idle = 0;
      now.slips ? now.letters.forEach((l) => (l.hop = 0.6)) : help();
    }
    if (now.phase === "new" && now.touched < 2 && (idle += dt) > 6) { idle = 0; blend(0, 0, 0.9); tapHere(); }
    if (now.phase === "build" && (idle += dt) > 7) { // The word once more, and each letter lights up; when he still waits, the hand shows the next one.
      idle = 0;
      $("hear").onclick();
      const left = [...$("cards").children].filter((b) => !b.classList.contains("gone")), next = left.find((b) => b.dataset.ch === now.sounds[now.letters.length]);
      now.still = now.still === now.letters.length + 1 ? -now.still : now.letters.length + 1;
      Path.point?.(now.still < 0 && next ? [next] : left);
    }
    pads.forEach((p, i) => {
      const next = now.phase === "build" && i === now.letters.length;
      p.visible = !!now.word && i >= now.letters.length && now.phase !== "end";
      p.material.emissiveIntensity = next ? 0.7 + 0.3 * Math.sin(t / 260) : 0;
    });
    now.letters.forEach((l, i) => {
      const held = drag && block(drag.i)[0] <= i && i <= block(drag.i)[1];
      l.x += (l.to - l.x) * Math.min(1, dt * (held ? 26 : 13));
      l.drop = Math.max(0, (l.drop || 0) - dt / 0.55);
      l.lift += ((held ? 1 : 0) - l.lift) * Math.min(1, dt * 14);
      l.hop = Math.max(0, l.hop - dt / 0.42);
      const fall = Math.min(1, l.drop), wants = ["help", "new"].includes(now.phase) && i === Math.max(0, now.need) && !drag;
      l.y = (calm ? 0 : fall * fall * 5) + l.lift * 0.09 + Math.sin(Math.PI * l.hop) * 0.24 * (calm ? 0.3 : 1);
      l.tilt += (clamp((l.to - l.x) * -0.5, -0.16, 0.16) - l.tilt) * Math.min(1, dt * 12);
      l.group.position.set(l.x, BASE - 0.03 + l.y, 0.12 + l.lift * 0.08);
      l.group.rotation.z = l.tilt;
      const shine = Math.max(l.glow, wants ? 0.35 + 0.25 * Math.sin(t / 220) : 0);
      l.mesh.material.emissiveIntensity += (shine * 0.6 - l.mesh.material.emissiveIntensity) * Math.min(1, dt * 12);
      const s = (l.big || 1) + l.glow * 0.05;
      l.group.scale.setScalar(s);
    });
    pup.lean = mix(pup.lean || 0, pup.tilt || 0, Math.min(1, dt * 5));
    // Until he has chosen they take turns to hop: touch me.
    if (!who && !calm && (idle += dt) > 1.7) { idle = 0; const all = Object.values(HEROES), h = all[++turns % all.length].made; h.hop = 1; h.joy = 0.7; }
    for (const h of Object.values(HEROES)) {
      h.x += (h.to - h.x) * Math.min(1, dt * 5);
      h.size += ((h.gone ? 0 : who ? 1 : SMALL) - h.size) * Math.min(1, dt * 5);
      if (!(h.spot.visible = h.size > 0.03)) continue;
      if (DRIVE && who) ride(h, dt);
      else {
        h.spot.position.x = h.x;
        h.spot.scale.setScalar(h.size);
        h.spot.rotation.y += ((who ? -0.3 : h.x * -0.14) - h.spot.rotation.y) * Math.min(1, dt * 4);
      }
      h.made.step(dt, calm);
    }
    if (!DRIVE) pup.head.rotation.z += pup.lean * 0.2; // A cab sits where it is: nobody sets its head straight again, and it would turn over.
    if (shop) {
      shop.group.position.y *= 1 - Math.min(1, dt * 3.5);
      room.seat.children[0].material.color.lerp(shop.floor, Math.min(1, dt * 3));
      shop.step(dt, !calm && (now.phase === "alive" || now.phase === "end") && pup.pose !== "nap");
    }
    renderer.render(scene, camera);
    document.documentElement.dataset.ready ||= "lesson"; // The first picture stands.
  }
  // He chooses who to play with: he hears it, and the hand goes from one to the next.
  Path.invite?.(() => !who, () => [...$("who").children], () => Path.tell?.(["tap", "a", "picture"]), 1500);
  if (BUILD) { document.title = "Spell with Pip"; document.querySelector("h1").textContent = "Hear a word, and spell it"; $("hear").setAttribute("aria-label", "Say it again"); }
  else photograph();
  fit();
  addEventListener("resize", () => { drag = null; finger.clear(); fit(); });
  Pull.quiet(); // The page never scrolls, zooms or goes back under his hands.
  window.lesson = { get state() { return { who, phase: now.phase, word: now.word, joined: now.joined, helped: now.helped, slips: now.slips, at, n: now.letters.length, sounds: now.sounds }; }, seat: (i) => seat(now.letters[i]), truck: () => seat({ x: rig.x, y: 0 }), place: (i) => onScreen(place(i, 3), BASE + 0.4, DESK + 0.12), renderer };
  requestAnimationFrame(frame);
})();
