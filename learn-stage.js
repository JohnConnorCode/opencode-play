/* The living world behind Spell, Read and Numbers. Every word is an actor.
   This file holds the rules and the paint for sky, sparkle and labels; learn-3d.js builds and
   films the solid world. Without WebGL 2 the same rules drive a painted version instead.
   Positions: x and z are 0..1 across the ground (z grows toward the child), y is height
   above the ground in units of U, the size of one ordinary actor. */
(function () {
  "use strict";
  const TAU = Math.PI * 2;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const LAND = {
    farm: {
      sky: ["#3fb2f0", "#dff6ff"],
      hills: ["#a9dd84", "#7ecb62", "#58b34c"],
      ground: ["#8fd45a", "#3f9440"],
      dots: ["#ffffff", "#ffe066", "#ff8fa3"],
    },
    jungle: {
      sky: ["#12a08e", "#e3f7c4"],
      hills: ["#5cb887", "#2f8f63", "#1d6e4c"],
      ground: ["#6cbb4c", "#1f6a3c"],
      dots: ["#ff7a59", "#ffd166", "#c5f277"],
    },
    ocean: {
      sky: ["#2aa7ee", "#ffeccb"],
      hills: ["#8fd0e6", "#63b7d8"],
      ground: ["#ffe6ab", "#efbd6b"],
      dots: ["#ffffff", "#ff9f80", "#e0a24f"],
    },
    city: {
      sky: ["#5bb6ff", "#ffe4cf"],
      hills: ["#b9c9e8", "#93a8d4"],
      ground: ["#8ccf6d", "#4b9a51"],
      dots: ["#ffffff", "#ffe066"],
    },
    snow: {
      sky: ["#4a9fe6", "#cfe9fa"],
      hills: ["#8fbfe6", "#b9daf2", "#cfe7f8"],
      ground: ["#c9dff1", "#86b4da"],
      dots: ["#d3e8f7", "#a9d0ec"],
    },
    feast: {
      sky: ["#8f7be8", "#ffd0e0"],
      hills: ["#f7a8c0", "#8fd9bd", "#c9a4ee"],
      ground: ["#e796b4", "#b9608f"],
      dots: ["#ff5d8f", "#4cc9b0", "#ffffff", "#7a5cff"],
    },
    space: {
      sky: ["#070b2b", "#3b3a8f"],
      hills: ["#565d9c", "#7a80b8"],
      ground: ["#c3c8e4", "#6c719f"],
      dots: [],
      dark: true,
      gravity: 4.2,
    },
    magic: {
      sky: ["#2b1f66", "#ff9a9e"],
      hills: ["#7d5bb0", "#5a4191", "#3e2d73"],
      ground: ["#4f9d86", "#1f4f59"],
      dots: ["#ffe27a", "#9df5e0", "#ff9ad5"],
      dark: true,
    },
    canyon: {
      sky: ["#38b0ea", "#ffe9c9"],
      hills: ["#f3bd8b", "#e59a68"],
      ground: ["#f0a868", "#b8623c"],
      dots: [],
      bare: true,
    },
  };
  // Scenery drawn along the horizon: [picture, x, height in U].
  const DECOR = {
    farm: [["tree", 0.05, 1.7], ["tree", 0.13, 1.25], ["hut", 0.23, 1.15], ["sunflower", 0.31, 0.7], ["sunflower", 0.35, 0.8], ["tree", 0.9, 1.5], ["tree", 0.98, 1.9]],
    jungle: [["palm", 0, 2.7], ["palm", 0.1, 1.9], ["tree", 0.19, 1.3], ["palm", 0.3, 1.3], ["mushroom", 0.37, 0.5], ["palm", 0.7, 1.2], ["tree", 0.79, 1.4], ["palm", 0.88, 2], ["palm", 1, 2.9]],
    ocean: [["island", 0.13, 1], ["boat", 0.4, 0.42], ["island", 0.9, 0.7]],
    snow: [["mountain", 0.12, 1.9], ["mountain", 0.86, 2.2], ["pine", 0.02, 1.7], ["pine", 0.24, 1.2], ["pine", 0.3, 0.9], ["pine", 0.72, 1.1], ["pine", 0.97, 1.8]],
    feast: [["lollipop", 0.04, 1.9], ["donut", 0.15, 1.1], ["cake", 0.27, 1.2], ["candy", 0.73, 0.8], ["cookie", 0.83, 1.2], ["lollipop", 0.95, 2]],
    space: [["planet", 0.12, 1.5, 0.3], ["earth", 0.85, 1.1, 0.42], ["satellite", 0.68, 0.5, 0.2]],
    magic: [["mushroom", 0.05, 1.1], ["mushroom", 0.11, 0.7], ["castle", 0.2, 2], ["tree", 0.76, 1.2], ["mushroom", 0.87, 0.8], ["tree", 0.95, 1.9]],
  };
  const KIND_SIZE = {
    walk: 1.05,
    hop: 0.95,
    fly: 0.85,
    swim: 1.05,
    float: 1.3,
    grow: 1.3,
    food: 0.7,
    drop: 0.8,
    drive: 1.35,
    person: 1.15,
    build: 1.9,
    sky: 1,
  };
  const SIZE = {
    ant: 0.55, bee: 0.55, bug: 0.55, worm: 0.55, ladybug: 0.5, mosquito: 0.5, beetle: 0.6,
    spider: 0.6, snail: 0.65, chick: 0.6, mouse: 0.65, rat: 0.7, cricket: 0.6, butterfly: 0.65,
    elephant: 1.7, mammoth: 1.8, giraffe: 1.75, dinosaur: 2, dragon: 1.8, whale: 1.9, shark: 1.5,
    hippo: 1.35, rhino: 1.35, horse: 1.35, camel: 1.35, cow: 1.25, castle: 2.4, volcano: 2.4,
    mountain: 2.6, tree: 1.9, palm: 1.9, pine: 1.8, tower: 2.4, ship: 1.9, bike: 1.05,
    scooter: 0.95, skateboard: 0.8, tent: 1.4, fountain: 1.4, coin: 0.5, ring: 0.5, key: 0.55,
    gem: 0.6, plant: 0.8, rose: 0.95, tulip: 0.95, train: 1.6, rocket: 1.3, planet: 1.3,
    fire: 0.9, piano: 1.1, bed: 1.2, door: 1.2, leaf: 0.6, nut: 0.45, cherry: 0.55,
  };
  const DIET = {
    rabbit: "carrot", monkey: "banana", mouse: "cheese", rat: "cheese", dog: "bone",
    cat: "milk", bear: "honey", hen: "corn", horse: "apple", elephant: "melon",
    pig: "corn", raccoon: "pizza", panda: "leaf", bird: "worm", koala: "leaf",
  };
  const CHASE = {
    cat: ["mouse", "rat", "bird"], dog: ["cat"], fox: ["hen", "chick", "rabbit"],
    lion: ["zebra"], shark: ["fish", "squid", "seal"], ghost: ["clown", "prince", "princess", "baby"],
    bee: ["bear"], wolf: ["sheep", "goat"], frog: ["bug", "cricket"], police: ["taxi", "car"],
  };
  const EMIT = {
    fire: "flame", candle: "flame", volcano: "flame", train: "smoke", tractor: "smoke",
    fountain: "drop", rocket: "flame", wand: "spark", potion: "bubble", heart: "heart",
    soap: "bubble", cocoa: "smoke", soup: "smoke", tea: "smoke", bath: "bubble", star: "spark",
  };
  const art = new Map();
  // "@a" is the letter a as a fat balloon toy.
  const INKS = ["#ff5a3c", "#3d8bfd", "#12b5a6", "#ffb703", "#a56bff", "#ff6fae"];
  function glyph(c) {
    const el = document.createElement("canvas"), x = el.getContext("2d");
    const font = "900 210px Grandstander, sans-serif";
    x.font = font;
    const m = x.measureText(c), l = Math.ceil(m.actualBoundingBoxLeft) + 26, w = l + Math.ceil(m.actualBoundingBoxRight) + 26, up = Math.ceil(m.actualBoundingBoxAscent) + 26;
    el.width = w;
    el.height = up + Math.ceil(m.actualBoundingBoxDescent) + 26;
    x.font = font;
    x.lineJoin = "round";
    x.lineWidth = 40;
    x.strokeStyle = "#17324d"; // A dark edge keeps the letter easy to read against any sky.
    x.strokeText(c, l, up);
    x.lineWidth = 8;
    x.strokeStyle = x.fillStyle = INKS[c.charCodeAt(0) % INKS.length];
    x.strokeText(c, l, up);
    x.fillText(c, l, up);
    el.ok = true;
    el.ready = Promise.resolve();
    return el;
  }
  function load(word) {
    if (word[0] === "@") {
      if (!art.has(word)) art.set(word, glyph(word.slice(1)));
      return art.get(word);
    }
    if (!art.has(word)) {
      const image = new Image();
      image.src = `learn-art/${word}.webp`;
      image.ready = image.decode().then(
        () => (image.ok = true),
        () => (image.ok = false),
      );
      art.set(word, image);
    }
    return art.get(word);
  }

  function create(canvas, options = {}) {
    const ctx = canvas.getContext("2d");
    const back = document.createElement("canvas"), far = document.createElement("canvas");
    const light = calm.matches ? null : window.LearnLight?.create(canvas);
    const words3 = window.Learn3D?.create(() => LAND[world], DECOR, load) || null;
    let view = words3;
    const words = window.LearnWords.by;
    const sound = (name, ...rest) => options.sound?.(name, ...rest);
    let W = 1, H = 1, U = 100, horizon = 1, floor = 1, dpr = 1;
    let world = options.world || "farm", plain = false;
    let inset = { top: 0, bottom: 0 };
    let items = [], bits = [], tags = [];
    let night = 0, nightTo = 0, shake = 0, flash = 0, pond = 0, pondTo = 0;
    let arriving = false, tour = false, frameTime = 0.016, time = 0, last = 0, frame = 0, tick = 0, drag = null, serial = 0;
    const sky = {}; // name -> seconds left
    const finger = { x: 0, y: 0, on: false, look: 0, lean: 0 };
    const clouds = Array.from({ length: 5 }, (_, i) => ({
      x: i / 5 + rand(0, 0.1), y: rand(0.12, 0.6), s: rand(0.6, 1.3), v: rand(0.003, 0.009),
    }));
    const stars = Array.from({ length: 110 }, () => [Math.random(), Math.random(), rand(0.5, 1.8), rand(0, 6)]);
    const land = () => LAND[world];
    const gravity = () => land().gravity || 13;
    const groundY = (z) => (view ? view.groundY(z) : horizon + (0.1 + 0.82 * z) * (floor - horizon));
    const depth = (z) => 0.66 + 0.42 * z;
    const water = () =>
      world === "ocean" ? { x0: 0.05, x1: 0.95, z0: 0.02, z1: 0.42 } : { x0: 0.62, x1: 0.92, z0: 0.12, z1: 0.38 };

    // ---------- scenery ----------
    function ridge(c, base, height, seed, color, shade) {
      const top = (x) =>
        base - height * (0.5 + 0.32 * Math.sin(x * 5.2 + seed) + 0.18 * Math.sin(x * 11.7 + seed * 2.3));
      const g = c.createLinearGradient(0, base - height, 0, base + height * 0.5);
      g.addColorStop(0, color);
      g.addColorStop(1, shade);
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0, H);
      for (let i = 0; i <= 60; i++) c.lineTo((i / 60) * W, top(i / 60));
      c.lineTo(W, H);
      c.fill();
      return top;
    }
    function paintBack() {
      let c = far.getContext("2d");
      const l = land();
      for (const layer of [far, back]) {
        layer.width = canvas.width;
        layer.height = canvas.height;
        layer.getContext("2d").setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      let g = c.createLinearGradient(0, 0, 0, horizon);
      g.addColorStop(0, l.sky[0]);
      g.addColorStop(1, l.sky[1]);
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
      let seed = 7;
      const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      if (world === "city") {
        for (let row = 0; row < 2; row++) {
          for (let x = -20; x < W; ) {
            const w = U * (0.45 + r() * 0.5), h = U * (0.9 + r() * 1.7) * (row ? 0.75 : 1.1);
            c.fillStyle = l.hills[row];
            c.beginPath();
            c.roundRect(x, horizon - h, w, h + 8, [8, 8, 0, 0]);
            c.fill();
            c.fillStyle = row ? "#fff2b8" : "#dfe8fa";
            for (let wy = horizon - h + 14; wy < horizon - 12; wy += 20)
              for (let wx = x + 9; wx < x + w - 12; wx += 17) if (r() > 0.35) c.fillRect(wx, wy, 7, 9);
            x += w + r() * 9;
          }
        }
      } else
        l.hills.forEach((color, i) => {
          const n = l.hills.length;
          const base = horizon + U * 0.2;
          const top = ridge(c, base, U * (1.7 - i * 0.45), i * 2.4 + 1, color, l.hills[Math.min(n - 1, i + 1)]);
          if (["farm", "jungle", "snow", "magic"].includes(world) && i)
            for (let k = 0; k < 9; k++) {
              const x = r(), s = U * (0.14 + r() * 0.16), y = top(x) + s * 0.4;
              c.fillStyle = world === "snow" ? "#8fb9d6" : l.hills[n - 1];
              c.beginPath();
              if (world === "snow" || world === "magic") {
                c.moveTo(x * W, y - s * 2.2);
                c.lineTo(x * W + s * 0.8, y);
                c.lineTo(x * W - s * 0.8, y);
              } else c.arc(x * W, y - s, s, 0, TAU);
              c.fill();
            }
        });
      c = back.getContext("2d");
      g = c.createLinearGradient(0, horizon, 0, floor);
      g.addColorStop(0, l.ground[0]);
      g.addColorStop(1, l.ground[1]);
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0, horizon + 10);
      c.quadraticCurveTo(W / 2, horizon - 14, W, horizon + 10);
      c.lineTo(W, H);
      c.lineTo(0, H);
      c.fill();
      if (world === "ocean") {
        const shore = groundY(0.46);
        g = c.createLinearGradient(0, horizon, 0, shore);
        g.addColorStop(0, "#1592d3");
        g.addColorStop(1, "#4bd6dc");
        c.fillStyle = g;
        c.fillRect(0, horizon, W, 14);
        c.beginPath();
        c.moveTo(0, horizon);
        c.lineTo(W, horizon);
        c.lineTo(W, shore);
        for (let i = 40; i >= 0; i--) c.lineTo((i / 40) * W, shore + Math.sin(i * 0.7) * U * 0.07);
        c.fill();
        c.strokeStyle = "rgba(255,255,255,.75)";
        c.lineWidth = 5;
        c.beginPath();
        for (let i = 0; i <= 40; i++) c.lineTo((i / 40) * W, shore + Math.sin(i * 0.7) * U * 0.07);
        c.stroke();
      }
      if (world === "city") {
        const a = groundY(0.42), b = groundY(0.72);
        c.fillStyle = "#e9e4da";
        c.fillRect(0, a - 7, W, b - a + 14);
        c.fillStyle = "#59616f";
        c.fillRect(0, a, W, b - a);
        c.fillStyle = "#ffe066";
        for (let x = 0; x < W; x += U * 0.8) c.fillRect(x, (a + b) / 2 - 3, U * 0.4, 6);
      }
      if (world === "space")
        for (let i = 0; i < 16; i++) {
          const z = r(), x = r() * W, s = U * (0.16 + r() * 0.3) * depth(z), y = groundY(z);
          c.fillStyle = "rgba(60,64,110,.28)";
          c.beginPath();
          c.ellipse(x, y, s, s * 0.32, 0, 0, TAU);
          c.fill();
          c.fillStyle = "rgba(255,255,255,.25)";
          c.beginPath();
          c.ellipse(x, y + s * 0.07, s, s * 0.32, 0, 0.1, Math.PI - 0.1);
          c.fill();
        }
      for (const [word, x, size, up] of (!plain && DECOR[world]) || []) {
        const im = load(word);
        if (im.ok === undefined) im.ready.then(() => !im.used && ((im.used = true), paintBack()));
        if (!im.ok) continue;
        im.used = true;
        const h = size * U, w = (h * im.width) / im.height;
        const y = up ? horizon * up + h / 2 : horizon + (floor - horizon) * (world === "ocean" ? 0.03 : 0.07);
        c.save();
        c.globalAlpha = up ? 1 : 0.93;
        c.filter = "saturate(.8)";
        c.fillStyle = "rgba(10,30,40,.16)";
        c.beginPath();
        if (!up && world !== "ocean") c.ellipse(x * W, y, w * 0.42, w * 0.07, 0, 0, TAU);
        c.fill();
        c.drawImage(im, x * W - w / 2, y - h, w, h);
        c.restore();
      }
      for (let i = 0; i < 90 && l.dots.length; i++) {
        const z = r(), x = r() * W, s = (1.6 + r() * 2.6) * depth(z), y = groundY(z);
        if (world === "ocean" && z < 0.5) continue;
        if (world === "city" && z > 0.38 && z < 0.76) continue;
        c.strokeStyle = "rgba(0,60,30,.16)";
        c.lineWidth = 2;
        if (world !== "feast" && world !== "snow" && world !== "ocean") {
          c.beginPath();
          c.moveTo(x - 4, y - 8);
          c.lineTo(x, y);
          c.lineTo(x + 4, y - 9);
          c.stroke();
        }
        c.fillStyle = l.dots[i % l.dots.length];
        c.beginPath();
        c.arc(x, y - (world === "feast" ? 0 : 6), s, 0, TAU);
        c.fill();
      }
      plantGrass(r);
    }

    // ---------- grass that bends for the wind, the animals and his finger ----------
    const GRASS = { farm: ["#2f8f3a", "#9be15d"], jungle: ["#11572f", "#7fdc5b"], city: ["#2f8a45", "#8ccf6d"], magic: ["#155e63", "#7ff0cf"] };
    let blades = [];
    function plantGrass(r) {
      const tone = !plain && GRASS[world];
      blades = !tone ? [] : Array.from({ length: Math.round(clamp(W / 7, 60, 190)) }, (_, i) => {
        const z = i % 3 ? 0.9 + r() * 0.16 : r();
        return { x: r() * W, z, h: U * (0.13 + r() * 0.17) * depth(z), p: r() * 6, b: 0, c: tone[i % 2], w: 2.5 + r() * 3 };
      }).filter((b) => world !== "city" || b.z < 0.36 || b.z > 0.8).sort((a, b) => a.z - b.z);
    }
    function drawGrass(dt) {
      const gust = (sky.storm || sky.tornado ? 1.1 : 0.28);
      ctx.lineCap = "round";
      const w = water(), wet = pond > 0.1 && world !== "ocean", mid = (w.x0 + w.x1) / 2, deep = (w.z0 + w.z1) / 2;
      for (const b of blades) {
        const y = groundY(b.z);
        if (wet && Math.hypot((b.x / W - mid) / 0.22, (b.z - deep) / 0.2) < 1) continue;
        let push = Math.sin(time * 1.7 + b.x * 0.012 + b.p * 0.4) * gust;
        const near = (x, py, reach) => {
          const d = b.x - x;
          if (Math.abs(d) < reach && Math.abs(y - py) < reach * 0.8) push += Math.sign(d || 1) * (1 - Math.abs(d) / reach) * 2.2;
        };
        if (finger.on) near(finger.x, finger.y, U * 0.9);
        for (const i of items) if (i.going && i.y < 0.2) near(i.x * W, groundY(i.z), U * 0.55);
        b.b += (push - b.b) * Math.min(1, dt * 8);
        ctx.strokeStyle = b.c;
        ctx.lineWidth = b.w;
        ctx.beginPath();
        ctx.moveTo(b.x, y + 3);
        ctx.quadraticCurveTo(b.x, y - b.h * 0.6, b.x + b.b * b.h * 0.55, y - b.h * (1 - Math.min(0.5, Math.abs(b.b) * 0.16)));
        ctx.stroke();
      }
    }

    // ---------- small lives of their own: birds far off, butterflies that flee a touch ----------
    const FLOCK = { farm: 5, jungle: 7, ocean: 6, city: 5, canyon: 4 };
    const FLUTTER = { farm: 4, jungle: 5, magic: 6, feast: 3 };
    const wings = Array.from({ length: 6 }, (_, i) => ({ x: rand(0, 1), y: rand(0.2, 0.9), vx: 0, vy: 0, p: i * 1.7, c: ["#ff7bbd", "#ffc93c", "#7ad7ff", "#ff8a2b", "#c79bff", "#ffffff"][i] }));
    function drawLife(dt) {
      if (night < 0.4) {
        const n = FLOCK[world] || 0, lead = ((time * 0.018) % 1.5) - 0.25;
        ctx.strokeStyle = "rgba(23,50,77,.5)";
        ctx.lineWidth = Math.max(2, U * 0.025);
        ctx.lineCap = "round";
        for (let i = 0; i < n; i++) {
          const row = Math.ceil(i / 2) * (i % 2 ? 1 : -1);
          const x = (lead - Math.abs(row) * 0.028) * W, y = inset.top + horizon * 0.16 + row * U * 0.13 + Math.sin(time * 0.8) * 9;
          const s = U * 0.12, f = Math.sin(time * 7 + i) * s * 0.7;
          ctx.beginPath();
          ctx.moveTo(x - s, y - f);
          ctx.quadraticCurveTo(x - s * 0.3, y - s * 0.35, x, y);
          ctx.quadraticCurveTo(x + s * 0.3, y - s * 0.35, x + s, y - f);
          ctx.stroke();
        }
      }
      for (const b of wings.slice(0, plain ? 0 : FLUTTER[world] || 0)) {
        const top = horizon * 0.75, x = b.x * W, y = top + b.y * (floor - top);
        b.vx += Math.sin(time * 0.9 + b.p * 3) * dt * 0.09;
        b.vy += Math.cos(time * 1.3 + b.p * 2) * dt * 0.35;
        const d = Math.hypot(x - finger.x, y - finger.y);
        if (finger.on && d < U * 1.1) {
          b.vx += ((x - finger.x) / d) * dt * 2.2;
          b.vy += ((y - finger.y) / d) * dt * 4;
        }
        b.vx *= 1 - dt * 1.6;
        b.vy *= 1 - dt * 1.6;
        b.x = (b.x + b.vx * dt + 1.04) % 1.04;
        b.y = clamp(b.y + b.vy * dt, 0, 0.95);
        const s = U * 0.1, open = 0.25 + 0.75 * Math.abs(Math.sin(time * 9 + b.p));
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(b.vx * 3);
        ctx.fillStyle = b.c;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.ellipse(side * s * 0.6 * open, -s * 0.35, s * 0.62 * open, s * 0.72, side * 0.4, 0, TAU);
          ctx.ellipse(side * s * 0.45 * open, s * 0.45, s * 0.42 * open, s * 0.48, side * -0.4, 0, TAU);
          ctx.fill();
        }
        ctx.fillStyle = "#17324d";
        ctx.fillRect(-1.5, -s * 0.6, 3, s * 1.2);
        ctx.restore();
      }
    }
    function resize() {
      const box = canvas.getBoundingClientRect();
      if (!box.width || !box.height) return;
      W = box.width;
      H = box.height;
      dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      floor = Math.max(H - inset.bottom, H * 0.35);
      const open = floor - inset.top;
      U = clamp(Math.min(W / (W < 600 ? 4.9 : 7.2), open / 4.6), 46, 165);
      horizon = inset.top + open * 0.56;
      if (view) {
        view.setPlace(world, plain, arriving);
        arriving = false;
        horizon = view.resize(W, H, U, inset, floor);
      } else paintBack();
      options.onresize?.(api);
      wake();
    }

    // ---------- little pieces: confetti, smoke, sparks ----------
    const TONES = ["#ff5a3c", "#ffc93c", "#2ec4b6", "#4d8dff", "#ff7bbd", "#9be15d"];
    const tame = () => window.Cheer?.wild() === false; // 7: only what belongs to what he just did (next/engine/grow.js).
    function burst(x, y, type, count = 12, power = 1) {
      if (type === "confetti" && tame()) count = window.Cheer.some(count);
      if (calm.matches) count = Math.min(count, 5);
      if (bits.length > 420) return;
      for (let i = 0; i < count; i++) {
        const a = rand(0, TAU), v = rand(0.3, 1) * U * 3.2 * power;
        const b = {
          type, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.7, 1.4), age: 0,
          s: U * rand(0.04, 0.09), r: rand(0, 6), vr: rand(-7, 7), c: pick(TONES),
        };
        if (type === "smoke") Object.assign(b, { vx: rand(-14, 14), vy: rand(-55, -25), s: U * rand(0.08, 0.15), life: rand(0.8, 1.5) });
        if (type === "dust") Object.assign(b, { vx: Math.cos(a) * v * 0.6, vy: -Math.abs(Math.sin(a)) * v * 0.15, s: U * rand(0.1, 0.2), life: rand(0.4, 0.8) });
        if (type === "flame") Object.assign(b, { vx: rand(-14, 14), vy: rand(-110, -50), s: U * rand(0.06, 0.13), life: rand(0.4, 0.8) });
        if (type === "heart" || type === "bubble" || type === "zed") Object.assign(b, { vx: rand(-32, 32), vy: rand(-95, -45), s: U * rand(0.09, 0.15), life: rand(0.9, 1.6) });
        if (type === "drop") b.vy -= U * 1.6;
        bits.push(b);
      }
    }
    function drawBits(dt) {
      const g = U * 7;
      bits = bits.filter((b) => (b.age += dt) < b.life);
      for (const b of bits) {
        const k = 1 - b.age / b.life;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (["confetti", "drop", "crumb"].includes(b.type)) b.vy += g * dt;
        if (["confetti", "spark", "dust"].includes(b.type)) {
          b.vx *= 1 - 1.8 * dt;
          b.vy *= 1 - 1.8 * dt;
        }
        b.r += b.vr * dt;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.globalAlpha = Math.min(1, k * 2);
        if (b.type === "confetti") {
          ctx.rotate(b.r);
          ctx.fillStyle = b.c;
          ctx.fillRect(-b.s, -b.s * 0.6 * Math.abs(Math.cos(b.r)), b.s * 2, b.s * 1.2 * Math.abs(Math.cos(b.r)) + 1);
        } else if (b.type === "spark") {
          ctx.globalCompositeOperation = "lighter";
          ctx.rotate(b.r);
          ctx.fillStyle = "#ffe9a0";
          const s = b.s * 1.5 * k;
          ctx.beginPath();
          for (let i = 0; i < 8; i++) {
            const q = i % 2 ? s * 0.3 : s * 1.3;
            ctx.lineTo(Math.cos((i * TAU) / 8) * q, Math.sin((i * TAU) / 8) * q);
          }
          ctx.fill();
        } else if (b.type === "flame") {
          ctx.globalCompositeOperation = "lighter";
          ctx.fillStyle = k > 0.6 ? "#ffd257" : k > 0.3 ? "#ff8a2b" : "#d8431f";
          ctx.beginPath();
          ctx.arc(0, 0, b.s * k, 0, TAU);
          ctx.fill();
        } else if (b.type === "smoke" || b.type === "dust") {
          ctx.globalAlpha = k * 0.55;
          ctx.fillStyle = "#fff";
          ctx.beginPath();
          ctx.arc(0, 0, b.s * (1.8 - k), 0, TAU);
          ctx.fill();
        } else if (b.type === "bubble") {
          ctx.strokeStyle = "rgba(255,255,255,.95)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, b.s, 0, TAU);
          ctx.stroke();
        } else if (b.type === "zed") {
          ctx.fillStyle = "#fff";
          ctx.font = `800 ${b.s * 2.4}px Grandstander, sans-serif`;
          ctx.fillText("z", 0, 0);
        } else if (b.type === "heart") {
          const s = b.s;
          ctx.fillStyle = "#ff4d6d";
          ctx.beginPath();
          ctx.moveTo(0, s * 0.9);
          ctx.bezierCurveTo(-s * 1.7, -s * 0.3, -s * 0.7, -s * 1.4, 0, -s * 0.4);
          ctx.bezierCurveTo(s * 0.7, -s * 1.4, s * 1.7, -s * 0.3, 0, s * 0.9);
          ctx.fill();
        } else {
          ctx.fillStyle = b.type === "drop" ? "#7fd4ff" : "#d99a4e";
          ctx.beginPath();
          ctx.arc(0, 0, b.s * 0.7, 0, TAU);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // ---------- sky words ----------
    function weather(name) {
      const long = 22;
      if (name === "sun") {
        nightTo = 0;
        sky.sun = 60;
        delete sky.moon;
        delete sky.rain;
        delete sky.storm;
      } else if (name === "moon" || name === "star" || name === "galaxy") {
        nightTo = 1;
        delete sky.sun;
        sky[name === "moon" ? "moon" : "shooting"] = 60;
      } else if (name === "zap") {
        strike(rand(0.2, 0.8));
      } else sky[name] = long;
      if (name === "storm") sky.rain = long;
      if (name === "cloud") for (let i = 0; i < 4; i++) clouds.push({ x: rand(0, 1), y: rand(0.15, 0.5), s: rand(0.9, 1.6), v: rand(0.004, 0.012) });
      if (clouds.length > 14) clouds.splice(0, clouds.length - 14);
      if (name === "wave") items.forEach((i) => (i.vy = rand(4, 7)));
      if (name === "tornado") sound("wind");
      options.onplace?.(world, sky.rain ? "rain" : name === "wave" ? "waves" : name === "tornado" ? "wind" : "");
      if ((name === "rain" && sky.sun) || (name === "sun" && sky.rain)) sky.rainbow = long;
      wake();
    }
    function strike(x) {
      flash = calm.matches ? 0.25 : 0.8;
      sky.bolt = 0.35;
      sky.boltX = x;
      light?.ring(x * W, groundY(0.4), 2, 900, 0.9);
      sound("thunder");
      shake = 0.4;
      items.forEach((i) => i.y < 0.1 && (i.vy = rand(2, 5)));
    }
    function drawSky(dt) {
      const l = land();
      if (view) {
        const g = ctx.createLinearGradient(0, 0, 0, horizon + U * 0.4);
        g.addColorStop(0, l.sky[0]);
        g.addColorStop(1, l.sky[1]);
        ctx.fillStyle = g;
        ctx.fillRect(-20, -20, W + 40, H + 40);
      }
      const dark = Math.max(night, l.dark ? 1 : 0);
      if (night > 0.01) {
        const g = ctx.createLinearGradient(0, 0, 0, horizon);
        g.addColorStop(0, `rgba(8,12,56,${0.92 * night})`);
        g.addColorStop(1, `rgba(58,48,130,${0.72 * night})`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, view ? H : horizon + 12);
      }
      if (dark > 0.05) {
        ctx.fillStyle = "#fff";
        for (const [x, y, s, p] of stars) {
          ctx.globalAlpha = dark * (0.45 + 0.5 * Math.sin(time * 1.6 + p) ** 2);
          ctx.beginPath();
          ctx.arc(x * W, y * horizon * 0.86, s, 0, TAU);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      if (sky.rainbow) {
        const a = Math.min(1, sky.rainbow / 3, (22 - sky.rainbow) / 1.5 + 0.05);
        ["#ff5a5a", "#ff9f43", "#ffe066", "#5fd068", "#48b8ff", "#8f6bff"].forEach((c, i) => {
          ctx.globalAlpha = a * 0.75;
          ctx.strokeStyle = c;
          ctx.lineWidth = U * 0.15;
          ctx.beginPath();
          ctx.arc(W / 2, horizon + U * 0.6, Math.min(W * 0.44, horizon * 0.95) - i * U * 0.145, Math.PI, TAU);
          ctx.stroke();
        });
        ctx.globalAlpha = 1;
      }
      for (const orb of ["sun", "moon"])
        if (sky[orb]) {
          const x = W * (orb === "sun" ? 0.84 : 0.16), y = inset.top + U * 0.95, s = U * 1.25;
          const g = ctx.createRadialGradient(x, y, s * 0.2, x, y, s * 1.7);
          g.addColorStop(0, orb === "sun" ? "rgba(255,236,150,.95)" : "rgba(200,215,255,.6)");
          g.addColorStop(1, "rgba(255,240,180,0)");
          ctx.fillStyle = g;
          ctx.fillRect(x - s * 2, y - s * 2, s * 4, s * 4);
          const im = load(orb);
          if (im.ok) {
            ctx.save();
            ctx.translate(x, y);
            if (orb === "sun") ctx.rotate(time * 0.15);
            ctx.drawImage(im, -s / 2, -s / 2, s, s * (im.height / im.width));
            ctx.restore();
          }
        }
      if (sky.shooting && Math.random() < dt * 1.6)
        bits.push({ type: "spark", x: rand(0, W * 0.8), y: rand(0, horizon * 0.4), vx: U * 6, vy: U * 2.2, life: 0.9, age: 0, s: U * 0.12, r: 0, vr: 5 });
      if (world !== "space" && !view)
        for (const c of clouds) {
          c.x += c.v * dt * (sky.storm ? 4 : 1);
          if (c.x > 1.25) c.x = -0.25;
          const x = c.x * W, y = inset.top * 0.4 + c.y * horizon * 0.55, s = U * 0.36 * c.s;
          ctx.fillStyle = sky.rain || sky.storm ? "rgba(120,134,168,.92)" : dark > 0.5 ? "rgba(190,180,235,.28)" : "rgba(255,255,255,.88)";
          ctx.beginPath();
          ctx.arc(x, y, s, 0, TAU);
          ctx.arc(x + s, y - s * 0.45, s * 1.15, 0, TAU);
          ctx.arc(x + s * 2.1, y, s * 0.9, 0, TAU);
          ctx.roundRect(x - s * 0.4, y, s * 3, s * 0.9, s * 0.45);
          ctx.fill();
        }
      if (sky.bolt) {
        ctx.strokeStyle = "#fff6b8";
        ctx.lineWidth = U * 0.09;
        ctx.lineJoin = "miter";
        ctx.beginPath();
        let x = sky.boltX * W;
        ctx.moveTo(x, 0);
        for (let i = 1; i <= 6; i++) ctx.lineTo((x += rand(-1, 1) * U * 0.4), (i / 6) * groundY(0.4));
        ctx.stroke();
      }
    }
    function drawWeather(dt) {
      if (sky.storm && Math.random() < dt * 0.45) strike(rand(0.1, 0.9));
      if (sky.rain) {
        ctx.strokeStyle = "rgba(190,228,255,.75)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < 90; i++) {
          const x = ((i * 97.3 + time * 70) % (W + 40)) - 20, y = (i * 53.7 + time * 950) % floor;
          ctx.moveTo(x, y);
          ctx.lineTo(x - 5, y + 20);
        }
        ctx.stroke();
      }
      if (sky.snow || (world === "snow" && !sky.sun)) {
        ctx.fillStyle = "#fff";
        for (let i = 0; i < (sky.snow ? 130 : 40); i++) {
          const x = (i * 131.7 + Math.sin(time + i) * 26 + time * 16) % W, y = (i * 71.3 + time * (34 + (i % 7) * 9)) % floor;
          ctx.beginPath();
          ctx.arc(x, y, 1.6 + (i % 4), 0, TAU);
          ctx.fill();
        }
      }
      if (sky.tornado) {
        const x = W * (1.15 - (1.3 * (22 - sky.tornado)) / 22), im = load("tornado");
        if (im.ok) {
          ctx.save();
          ctx.translate(x, groundY(0.5));
          ctx.scale(Math.cos(time * 9) * 0.35 + 0.9, 1);
          ctx.drawImage(im, -U * 1.3, -U * 3, U * 2.6, U * 3);
          ctx.restore();
        }
        for (const i of items) if (Math.abs(i.x * W - x) < U * 1.1 && i.y < 1.5 && i.kind !== "build") Object.assign(i, { vy: rand(6, 10), spin: rand(-9, 9) });
      }
      if (sky.wave) {
        const x = W * (((22 - sky.wave) / 5) * 1.5 - 0.3), im = load("wave");
        if (im.ok && x < W * 1.3) ctx.drawImage(im, x - U * 1.6, groundY(0.55) - U * 2.4, U * 3, U * 3);
      }
      if (world === "magic" || night > 0.5) {
        ctx.fillStyle = "#ffef9a";
        for (let i = 0; i < 18; i++) {
          ctx.globalAlpha = 0.25 + 0.7 * Math.sin(time * 1.7 + i * 2.1) ** 2;
          ctx.beginPath();
          ctx.arc(((i * 0.137 + 0.02 * Math.sin(time * 0.5 + i)) % 1) * W, horizon + ((i * 0.31) % 1) * (floor - horizon) * 0.8 - 14 * Math.sin(time * 0.7 + i), 2.6, 0, TAU);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    }

    // ---------- actors ----------
    function add(word, o = {}) {
      const kind = o.kind || words[word]?.kind || "drop";
      if (kind === "sky" && !o.still) {
        weather(word);
        return null;
      }
      const wet = kind === "swim" || kind === "float";
      if (wet && !o.still && world !== "ocean") pondTo = 1;
      const w = water();
      const it = {
        id: ++serial, w: word, kind, img: load(word),
        size: (SIZE[word] || KIND_SIZE[kind] || 0.8) * (o.scale || 1),
        x: o.x ?? 0.5, z: o.z ?? rand(0.25, 0.8), y: o.y ?? 0, vx: 0, vy: o.vy ?? 0,
        grow: o.pop ? 0.05 : 1, sq: 0, sqv: 0, rot: 0, spin: 0, face: 1, t: rand(0, 6), age: 0,
        wait: rand(1, 2.5), still: !!o.still, label: o.label || "", name: o.name || word,
        alt: kind === "fly" ? rand(1.3, 2.3) : 0, fed: 0, hold: null,
      };
      if (wet && !o.still) {
        it.tx = rand(w.x0, w.x1);
        it.tz = rand(w.z0, w.z1);
      }
      if (!o.still && (kind === "build" || kind === "grow")) it.z = o.z ?? rand(0.02, 0.3);
      items.push(it);
      const max = options.max || 24;
      if (word[0] !== "@" && items.length > max) vanish(items.find((i) => !i.still) || items[0]);
      wake();
      return it;
    }
    function vanish(it) {
      const p = place(it);
      burst(p.x, p.y - p.s / 2, "smoke", 8);
      items = items.filter((i) => i !== it);
    }
    function place(it) {
      if (view) return view.place(it);
      if (it.px !== undefined) return { x: it.px, y: it.py, s: it.ps };
      return { x: it.x * W, y: groundY(it.z) - it.y * U, s: U * it.size * depth(it.z) };
    }
    const speed = { walk: 0.09, hop: 0.12, fly: 0.13, swim: 0.1, float: 0.04, drive: 0.26, person: 0.08 };
    function steer(it, dt) {
      const goes = speed[it.kind];
      if (!goes || it.still) return false;
      const w = water(), wet = it.kind === "swim" || it.kind === "float";
      if (it.kind !== "fly" && it.y > 0.05) return false;
      if (it.tx === undefined) {
        if ((it.wait -= dt) > 0) return false;
        if (night > 0.6 && it.kind === "walk" && Math.random() < 0.6) {
          burst(place(it).x, place(it).y - place(it).s, "zed", 1);
          it.wait = 1.6;
          return false;
        }
        it.tx = wet ? rand(w.x0, w.x1) : it.kind === "drive" ? (it.x > 0.5 ? rand(0.05, 0.3) : rand(0.7, 0.95)) : rand(0.07, 0.93);
        it.tz = wet ? rand(w.z0, w.z1) : it.kind === "drive" ? rand(0.45, 0.7) : rand(world === "ocean" ? 0.55 : 0.2, 0.95);
        if (it.kind === "fly") it.alt = rand(1.1, 2.7);
      }
      const dx = it.tx - it.x, dz = it.tz - it.z, d = Math.hypot(dx, dz * 0.5);
      const v = goes * (it.rush ? 2.3 : 1) * dt;
      if (d < v * 1.5) {
        it.tx = undefined;
        it.rush = false;
        it.wait = rand(0.8, it.kind === "drive" ? 1.5 : 3.6);
        return false;
      }
      it.x += (dx / d) * v;
      it.z = clamp(it.z + (dz / d) * v, 0, 1);
      if (Math.abs(dx) > 0.01) it.face = dx < 0 ? 1 : -1;
      return true;
    }
    // Whatever is thrown or driven into something knocks it aside.
    function bump(dt) {
      for (const it of items) {
        it.dizzy = Math.max(0, (it.dizzy || 0) - dt);
        const fast = Math.abs(it.vx) > 0.12 || (it.kind === "drive" && it.going);
        if (!fast || it.still || it.kind === "swim" || it.kind === "float" || it.hold || it.y > 0.9 || it === drag?.it) continue;
        for (const o of items) {
          if (o === it || o.still || o.hold || o.meet || it.meet || o.dizzy || o.fixed3 || o === drag?.it || o.y > 0.9 || ["build", "grow", "swim", "float"].includes(o.kind)) continue;
          const dx = (o.x - it.x) * view.S, dz = (o.z - it.z) * view.D;
          if (Math.hypot(dx, dz) > (o.size + it.size) * 0.36) continue;
          const way = Math.sign(dx || it.vx || 1);
          Object.assign(o, { vx: way * clamp(Math.abs(it.vx) * 0.8 + 0.16, 0.16, 0.7), vy: 2.6, whirl: way * 10, dizzy: 1.2, tx: undefined, wait: 1.4 });
          it.vx *= 0.45;
          const p = place(o);
          burst(p.x, p.y - p.s / 2, "spark", 6, 0.7);
          sound("boing");
        }
      }
    }
    const LIVELY = ["walk", "hop", "fly", "swim", "person"];
    function think() {
      if (api.quiet) return;
      // Hungry animals find food, chasers chase, and two special words mix.
      const free = items.filter((i) => !i.still && i.age > 2 && i !== drag?.it);
      if (options.mix !== false)
        for (const [a, b, c] of window.LearnWords.MIXES) {
          const p = free.find((i) => i.w === a), q = free.find((i) => i.w === b && i !== p);
          if (!p || !q) continue;
          p.meet = q;
          q.meet = p;
          if (Math.hypot(p.x - q.x, (p.z - q.z) * 0.5) < 0.05) {
            const at = place(p);
            items = items.filter((i) => i !== p && i !== q);
            burst(at.x, at.y - U * 0.5, "spark", 26, 1.3);
            burst(at.x, at.y - U * 0.5, "smoke", 8);
            light?.ring(at.x, at.y - U * 0.5, 2.4, 760, 1.2);
            const made = add(c, { x: p.x, z: p.z, y: 0.6, vy: 5, pop: true });
            sound("magic");
            options.onmix?.(a, b, c, made);
          }
          return;
        }
      for (const it of free) {
        if (!["walk", "hop", "person", "swim"].includes(it.kind) || it.rush || it.meet) continue;
        const prey = CHASE[it.w] && free.find((i) => CHASE[it.w].includes(i.w));
        if (prey && Math.random() < 0.3) {
          Object.assign(it, { tx: prey.x, tz: prey.z, rush: true });
          Object.assign(prey, { tx: prey.x > 0.5 ? 0.08 : 0.92, tz: rand(0.2, 0.9), rush: true });
          continue;
        }
        if (it.kind === "swim" || it.fed > 3) continue;
        const want = DIET[it.w];
        const meal = free.find((i) => i.w === want) || (Math.random() < 0.25 && free.find((i) => i.kind === "food" && i.y < 0.1 && !i.still));
        if (!meal) continue;
        if (Math.hypot(meal.x - it.x, (meal.z - it.z) * 0.5) < 0.07) eat(it, meal);
        else Object.assign(it, { tx: meal.x, tz: meal.z, wait: 0 });
      }
    }
    function eat(it, meal) {
      const p = place(meal);
      burst(p.x, p.y - p.s / 2, "crumb", 12, 0.5);
      items = items.filter((i) => i !== meal);
      it.fed++;
      it.size *= 1.07;
      it.sqv = 5;
      const q = place(it);
      burst(q.x, q.y - q.s, "heart", 3);
      sound("munch");
    }
    function update(dt) {
      if (view && !api.quiet) bump(dt);
      for (const it of items) {
        it.age += dt;
        it.t += dt;
        it.grow = Math.min(1, it.grow + dt * 2.6);
        it.sqv += (-it.sq * 190 - it.sqv * 11) * dt;
        it.sq = clamp(it.sq + it.sqv * dt, -0.45, 0.45);
        if ((it.px !== undefined && !view) || it.fixed3 || drag?.it === it) continue;
        if (it.letter && letterLife(it, dt)) continue;
        if (it.hold) {
          Object.assign(it, { x: it.hold.on.x, z: Math.min(1, it.hold.on.z + 0.004), y: it.hold.on.y + it.hold.up, rot: 0 });
          continue;
        }
        if (it.still && it.y <= 0 && LIVELY.includes(it.kind) && !it.act && Math.random() < dt * 0.16) it.vy = 2.8;
        if (it.meet) {
          if (!items.includes(it.meet)) it.meet = null;
          else {
            it.x += clamp(it.meet.x - it.x, -1, 1) * dt * 0.9;
            it.z += clamp(it.meet.z - it.z, -1, 1) * dt * 0.9;
          }
        }
        const going = !it.meet && steer(it, dt);
        it.going = going;
        if (it.kind === "fly" && !it.still) it.y += (it.alt + Math.sin(it.t * 2.2) * 0.12 - it.y) * dt * 2.2;
        else if ((it.kind === "swim" || it.kind === "float") && !it.still) {
          const target = it.kind === "swim" && Math.sin(it.t * 0.9) > 0.985 ? 1 : 0;
          if (target && it.y < 0.05) it.vy = 6;
          it.vy -= gravity() * dt;
          it.y = Math.max(0, it.y + it.vy * dt);
          if (it.y === 0) it.vy = 0;
          it.x += clamp((it.tx ?? it.x) - it.x, -1, 1) * dt * 0.2;
        } else {
          if (going && it.kind === "hop" && it.y <= 0) it.vy = 3.4;
          const falling = it.vy;
          it.vy -= gravity() * dt;
          it.y += it.vy * dt;
          if (it.y <= 0) {
            it.y = 0;
            if (falling < -3.2) {
              const p = place(it);
              it.sqv = Math.min(9, -falling);
              burst(p.x, p.y, "dust", it.kind === "build" ? 16 : 6, 0.6);
              sound(it.kind === "build" ? "boom" : "land");
              if (it.kind === "build") {
                shake = 0.35;
                light?.ring(p.x, p.y, 1.6, 620, 0.9);
              }
              it.vy = ["food", "drop"].includes(it.kind) ? -falling * 0.42 : 0;
            } else it.vy = 0;
            it.spin = 0;
            it.rot *= 1 - Math.min(1, dt * 9);
          }
          it.x = clamp(it.x + it.vx * dt, 0.03, 0.97);
          it.vx *= 1 - Math.min(1, dt * (it.y > 0 ? 0.6 : 5));
          it.rot += it.spin * dt;
        }
        it.act?.(dt); // A toy playing its part in a sentence.
        const e = EMIT[it.w];
        if (e && Math.random() < dt * (e === "flame" ? 26 : e === "drop" ? 20 : 4)) {
          const p = place(it), up = ["rocket"].includes(it.w) ? 0.05 : it.w === "fire" ? 0.55 : it.w === "volcano" ? 0.98 : 0.95;
          burst(p.x + (it.w === "rocket" ? -p.s * 0.35 : rand(-0.1, 0.1) * p.s), p.y - p.s * up, e, 1, 0.3);
        }
      }
      if (Math.floor(time * 5) !== Math.floor((time - dt) * 5)) handleAll();
      if ((tick += dt) > 0.5) {
        tick = 0;
        think();
      }
      for (const k of Object.keys(sky)) if (k !== "boltX" && (sky[k] -= dt) <= 0) {
        delete sky[k];
        if (["rain", "wave", "tornado"].includes(k)) options.onplace?.(world, "");
      }
      night += (nightTo - night) * Math.min(1, dt * 1.5);
      pond += (pondTo - pond) * Math.min(1, dt * 2);
      flash = Math.max(0, flash - dt * 2.4);
      shake = Math.max(0, shake - dt);
    }
    function drawItem(it) {
      const im = it.img, p = place(it);
      if (!im.ok) return;
      if (it.grow <= 0) return void (it.box = null);
      const k = it.grow < 1 ? 1 + 0.35 * Math.sin(it.grow * Math.PI * 2.4) * (1 - it.grow) - (1 - it.grow) ** 3 : 1;
      const s = (p.s * k) / Math.max(im.width, im.height), w = im.width * s, h = im.height * s;
      const wet = (it.kind === "swim" || it.kind === "float") && !it.still && (view || it.px === undefined);
      const base = view || it.px === undefined ? groundY(it.z) : p.y;
      if (!view && !wet && !it.noShadow) {
        const far = clamp(1 - it.y * 0.22, 0.25, 1);
        ctx.fillStyle = `rgba(10,20,45,${0.26 * far})`;
        ctx.beginPath();
        ctx.ellipse(p.x, base, w * 0.44 * far, w * 0.11 * far, 0, 0, TAU);
        ctx.fill();
      }
      let bob = 0, tilt = it.rot;
      if (it.going && ["walk", "person"].includes(it.kind)) {
        bob = Math.abs(Math.sin(it.t * 9)) * h * 0.06;
        tilt += Math.sin(it.t * 9) * 0.07;
      } else if (it.kind === "drive" && it.going) bob = Math.abs(Math.sin(it.t * 22)) * 2;
      else if (wet) {
        bob = Math.sin(it.t * 2) * 4;
        tilt += Math.sin(it.t * 1.6) * 0.06;
      } else if (it.kind === "grow") tilt += Math.sin(it.t * 1.5) * 0.035;
      if (finger.on && LIVELY.includes(it.kind) && !it.going && (view || it.px === undefined)) {
        const dx = finger.x - p.x, near = clamp(1 - Math.hypot(dx, finger.y - p.y + h / 2) / (U * 3.2), 0, 1);
        it.lean = (it.lean || 0) + (Math.sign(dx) * near * 0.16 - (it.lean || 0)) * 0.12;
        if (near > 0.15 && !it.still && Math.abs(dx) > w * 0.3) it.face = dx < 0 ? 1 : -1;
      } else it.lean = (it.lean || 0) * 0.9;
      tilt += it.lean;
      const breathe = it.still || !it.going ? Math.sin(it.t * 2.6) * 0.018 : 0;
      if (view) {
        const unit = p.s / it.size;
        const box = view.pose(it, { size: it.size * k, bob: bob / Math.max(1, h), tilt, breathe, wet, dt: frameTime, sway: it.going ? Math.sin(it.t * 9) * 0.16 : it.kind === "grow" ? 0 : Math.sin(it.t * 0.9) * 0.14 });
        const bw = box.w * p.s * k, bh = box.h * p.s * k, by = p.y - bob + (wet ? 0.24 * it.size * unit : 0);
        it.box = { x: p.x - bw / 2, y: by - bh * 0.97, w: bw, h: bh * 0.97 };
        if (it.label) tags.push([it.label, p.x, it.box.y - U * 0.08]);
        return;
      }
      ctx.save();
      if (wet) {
        // Swimmers sit in the water: hide the part below the surface.
        ctx.beginPath();
        ctx.rect(p.x - w, 0, w * 2, base + 2);
        ctx.clip();
      }
      ctx.translate(p.x, p.y - bob + (wet ? h * 0.22 : 0));
      ctx.rotate(tilt);
      ctx.scale(it.face * (1 + it.sq * 0.7), 1 - it.sq + breathe);
      if (it.dim) ctx.globalAlpha = 0.35;
      if (it.glow) {
        ctx.shadowColor = "#fff3a6";
        ctx.shadowBlur = 26 * dpr * (0.7 + 0.3 * Math.sin(time * 5));
      }
      ctx.drawImage(im, -w / 2, -h, w, h);
      ctx.restore();
      if (wet) {
        // A broken mirror image shimmers under every swimmer.
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.translate(p.x + Math.sin(it.t * 2.3) * 3, base + 3);
        ctx.scale(it.face, -0.42);
        ctx.beginPath();
        ctx.rect(-w, -h, w * 2, h);
        ctx.clip();
        ctx.drawImage(im, -w / 2, -h * 0.78, w, h);
        ctx.restore();
        ctx.strokeStyle = "rgba(255,255,255,.7)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(p.x, base + 2, w * (0.5 + 0.05 * Math.sin(it.t * 3)), w * 0.09, 0, 0, TAU);
        ctx.stroke();
      }
      it.box = { x: p.x - w / 2, y: p.y - h - bob, w, h };
      if (it.label) tags.push([it.label, p.x, p.y - h - bob - U * 0.1]);
    }
    // Finished words hang in the air as balloon letters, then tumble down and burst.
    function letterLife(it, dt) {
      const l = it.letter;
      if (it.age < l.hang) {
        it.y = l.y + Math.sin(it.age * 4 + l.i) * 0.05;
        it.vy = 0;
        return true;
      }
      if (it.age > l.hang + 1.8) {
        const p = place(it);
        burst(p.x, p.y - p.s / 2, "spark", 8, 0.7);
        items = items.filter((i) => i !== it);
        return true;
      }
      if (!l.fell) {
        l.fell = true;
        it.still = false;
        it.vx = rand(-0.12, 0.12);
        it.whirl = rand(-7, 7);
      }
      return false;
    }
    function spellOut(chunks) {
      if (!view) return false;
      const letters = [...chunks.join("")], step = Math.min(0.86, (view.S * 0.95) / letters.length), y = Math.min(2.5, (floor - inset.top) / U * 0.5);
      letters.forEach((c, i) => {
        const it = add("@" + c, { kind: "drop", x: 0.5 + ((i - (letters.length - 1) / 2) * step) / view.S, z: 0.62, y, pop: true, scale: step * 1.12 });
        it.age = -i * 0.07;
        it.grow = 0.05 - i * 0.18;
        it.still = true;
        it.letter = { i, y, hang: 2.5 };
      });
      return true;
    }
    function drawTag(text, x, y) {
      const f = clamp(U * 0.26, 17, 34);
      ctx.font = `700 ${f}px Andika, sans-serif`;
      const w = ctx.measureText(text).width + f * 1.1;
      x = clamp(x, w / 2 + 6, W - w / 2 - 6);
      y = Math.max(y, inset.top + f * 1.7);
      ctx.fillStyle = "#fffdf4";
      ctx.beginPath();
      ctx.roundRect(x - w / 2, y - f * 1.6, w, f * 1.6, f * 0.5);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x - 8, y - 1);
      ctx.lineTo(x + 8, y - 1);
      ctx.lineTo(x, y + 9);
      ctx.fill();
      ctx.fillStyle = "#17324d";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, x, y - f * 0.76);
    }

    // ---------- the wish bubble holding the next word ----------
    const bubble = { word: "", charge: 0, show: 0, wob: 0 };
    function bubbleSpot() {
      const r = Math.min(U * 1.2, (floor - inset.top) * 0.24); // The same big picture in every world, hills or not.
      return { x: W / 2, y: inset.top + r * 1.14 + 8, r };
    }
    function drawBubble(dt) {
      if (!bubble.word) return;
      bubble.show += (1 - bubble.show) * Math.min(1, dt * 7);
      bubble.wob *= 1 - Math.min(1, dt * 5);
      const { x, y, r: R } = bubbleSpot();
      const wob = bubble.wob * Math.sin(time * 38) * 0.09;
      const r = R * bubble.show * (1 + 0.02 * Math.sin(time * 2.4));
      ctx.save();
      ctx.translate(x + wob * R * 1.4, y + Math.sin(time * 1.5) * 6);
      const halo = ctx.createRadialGradient(0, 0, r * 0.7, 0, 0, r * 1.75);
      halo.addColorStop(0, `rgba(255,236,150,${0.35 + 0.5 * bubble.charge})`);
      halo.addColorStop(1, "rgba(255,236,150,0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.75, 0, TAU);
      ctx.fill();
      ctx.scale(1 + wob, 1 - wob);
      const glass = ctx.createRadialGradient(-r * 0.35, -r * 0.45, r * 0.1, 0, 0, r);
      glass.addColorStop(0, "rgba(255,255,255,.96)");
      glass.addColorStop(0.65, "rgba(255,255,255,.72)");
      glass.addColorStop(1, "rgba(176,226,255,.85)");
      ctx.fillStyle = glass;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.fill();
      const im = load(bubble.word);
      if (view) view.portrait(ctx, bubble.word, 0, 0, r * 1.9, Math.sin(time * 0.9) * 0.75, 0.12);
      else if (im.ok) {
        const s = (r * 1.22) / Math.max(im.width, im.height);
        ctx.save();
        ctx.rotate(Math.sin(time * 1.8) * 0.06);
        ctx.drawImage(im, (-im.width * s) / 2, (-im.height * s) / 2, im.width * s, im.height * s);
        ctx.restore();
      }
      ctx.fillStyle = "rgba(255,255,255,.8)";
      ctx.beginPath();
      ctx.ellipse(-r * 0.5, -r * 0.62, r * 0.22, r * 0.1, -0.7, 0, TAU);
      ctx.fill();
      ctx.lineCap = "round";
      ctx.lineWidth = r * 0.075;
      ctx.strokeStyle = "rgba(255,255,255,.55)";
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.1, 0, TAU);
      ctx.stroke();
      if (bubble.charge > 0) {
        ctx.strokeStyle = "#ffb703";
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.1, -Math.PI / 2, -Math.PI / 2 + TAU * bubble.charge);
        ctx.stroke();
      }
      ctx.restore();
    }
    function popBubble() {
      const { x, y, r } = bubbleSpot(), word = bubble.word;
      bubble.word = "";
      bubble.show = 0;
      flash = calm.matches || tame() ? 0 : 0.35; // The white flash over everything: only at 10.
      burst(x, y, "spark", 34, 1.7);
      burst(x, y, "confetti", 46, 1.5);
      light?.ring(x, y, 2.6, 900, 1.2);
      light?.ring(x, y, 1.4, 520, 1.2);
      const z = rand(0.45, 0.8);
      const made = add(word, { x: 0.5, z, y: (groundY(z) - y - r * 0.5) / U, vy: 3, pop: true });
      if (made) made.vx = (rand(0, 1) < 0.5 ? -1 : 1) * rand(0.15, 0.55); // Tumble aside, so the middle stays free.
      return made;
    }

    // What the light needs to know: where the sun and the water are, and the mood of the place.
    const TINT = { jungle: [0.95, 1.04, 0.96], ocean: [1, 1.01, 1.02], snow: [0.96, 1, 1.05], space: [0.96, 0.98, 1.1], magic: [1.06, 0.98, 1.08], feast: [1.05, 1, 0.98], canyon: [1.06, 1, 0.95] };
    function lighting() {
      const dark = Math.max(night, land().dark ? 0.8 : 0), y = inset.top + U * 0.95;
      const shines = sky.rain || sky.storm || dark > 0.5 ? 0 : 1, w = water();
      const pool = view ? [0, 0, 0, 0] : options.pool?.(api) || (world === "ocean" ? [horizon, groundY(0.46), W / 2, W * 2]
        : pond > 0.1 ? [groundY(w.z0) - 12, groundY(w.z1) + 12, ((w.x0 + w.x1) / 2) * W, (w.x1 - w.x0) * W * 0.7] : [0, 0, 0, 0]);
      return { W, H, time, dark, pool, sun: [W * 0.84, sky.sun ? y : -U * 0.3, shines * (sky.sun ? 1 : 0.6)], tint: [...(TINT[world] || [1.03, 1.01, 0.97]), 1 - night] };
    }

    // ---------- frame ----------
    function draw(now) {
      frame = 0;
      if (document.hidden) return;
      // A panel that opens and closes within one picture changes the size twice, and the observer tells nobody: then the scene was stretched, and hand and ring stood beside the things.
      if (Math.abs(canvas.clientWidth - W) > 1 || Math.abs(canvas.clientHeight - H) > 1) resize();
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016), raw = (now - last) / 1000;
      frameTime = dt;
      last = now;
      time += dt;
      update(dt);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      // Far things move less than near things, so the flat picture gains depth.
      finger.lean += (finger.look - finger.lean) * Math.min(1, dt * 3);
      if (view && !view.ok) lose();
      if (view) return draw3(dt, raw);
      const sway = Math.round((finger.lean + Math.sin(time * 0.21) * 0.35) * canvas.width * 0.012);
      ctx.drawImage(far, sway - canvas.width * 0.02, 0, canvas.width * 1.04, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (shake && !calm.matches) ctx.translate(rand(-1, 1) * shake * 16, rand(-1, 1) * shake * 16);
      drawSky(dt);
      ctx.drawImage(back, 0, 0, W, H);
      if (night > 0.02 && !land().dark) {
        // Hills and ground were covered by nothing yet: tint them for the evening.
        ctx.fillStyle = `rgba(16,18,74,${0.5 * night})`;
        ctx.fillRect(-20, horizon - U * 1.4, W + 40, H);
      }
      if (pond > 0.02 && world !== "ocean") {
        const w = water(), x = ((w.x0 + w.x1) / 2) * W, y = groundY((w.z0 + w.z1) / 2);
        const rx = (w.x1 - w.x0) * W * 0.66 * pond, ry = (groundY(w.z1) - groundY(w.z0)) * 0.95 * pond;
        ctx.fillStyle = "rgba(255,255,255,.55)";
        ctx.beginPath();
        ctx.ellipse(x, y, rx + 6, ry + 5, 0, 0, TAU);
        ctx.fill();
        const g = ctx.createLinearGradient(0, y - ry, 0, y + ry);
        g.addColorStop(0, "#2b9fe0");
        g.addColorStop(1, "#5fdce0");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
        ctx.fill();
      }
      if (world === "ocean") {
        ctx.strokeStyle = "rgba(255,255,255,.4)";
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        for (let i = 0; i < 16; i++) {
          const z = ((i * 0.37) % 1) * 0.42, x = (((i * 0.219 + time * 0.006) % 1.1) - 0.05) * W, w = U * 0.3 * depth(z);
          ctx.beginPath();
          ctx.moveTo(x - w, groundY(z));
          ctx.quadraticCurveTo(x, groundY(z) - 6 * Math.sin(time + i), x + w, groundY(z));
          ctx.stroke();
        }
      }
      options.paint?.(ctx, api, dt);
      tags = [];
      items.sort((a, b) => a.z - b.z);
      drawGrass(dt);
      items.forEach(drawItem);
      drawLife(dt);
      options.paintOver?.(ctx, api, dt);
      drawWeather(dt);
      drawBubble(dt);
      drawBits(dt);
      tags.forEach((t) => drawTag(...t));
      if (flash > 0.01) {
        ctx.fillStyle = `rgba(255,255,255,${flash})`;
        ctx.fillRect(-20, -20, W + 40, H + 40);
      }
      light?.draw(lighting(), dt);
      wake();
    }
    // Slow frames in a row: ask the 3D world to do less. If that is not enough, paint it flat.
    let heavy = 0;
    function lose() {
      view = null;
      resize();
    }
    function draw3(dt, raw) {
      heavy = raw > 0.05 && raw < 1 ? heavy + 1 : Math.max(0, heavy - 0.5);
      if (heavy > 40) {
        heavy = 0;
        if (!view.ease()) light?.quit();
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (shake && !calm.matches) ctx.translate(rand(-1, 1) * shake * 14, rand(-1, 1) * shake * 14);
      drawSky(dt);
      tags = [];
      options.paint3?.(view, api, dt);
      items.forEach(drawItem);
      view.draw({ ctx, time, dt, items, night, gloom: sky.storm ? 1 : sky.rain ? 0.6 : 0, gust: sky.storm || sky.tornado ? 3.4 : 1, lean: calm.matches ? 0 : -finger.lean, finger, pond, water: water(), tour, river: options.river?.() });
      options.paintOver3?.(ctx, api, dt);
      drawLife(dt);
      drawWeather(dt);
      drawBubble(dt);
      drawBits(dt);
      tags.forEach((t) => drawTag(...t));
      if (flash > 0.01) {
        ctx.fillStyle = `rgba(255,255,255,${flash})`;
        ctx.fillRect(-20, -20, W + 40, H + 40);
      }
      light?.draw(lighting(), dt);
      wake();
    }
    // ---------- the same toys for a keyboard, a switch or a screen reader ----------
    // A real button lies over each thing he can touch. Fingers pass through it to the picture.
    const reach = document.createElement("div"), handles = new Map();
    let lost = false;
    reach.className = "reach";
    document.body.append(reach);
    function handleAll() {
      const list = tour ? [] : options.spots?.() || items.filter((i) => i.box && i.w[0] !== "@" && !i.hold && i.act !== api.watch)
        .map((it) => ({ id: it.id, label: it.name + (it.glow ? ", picked" : ""), x: it.box.x, y: it.box.y, w: it.box.w, h: it.box.h, it }));
      const keep = new Set(list.map((s) => s.id));
      for (const [id, b] of handles) if (!keep.has(id)) {
        lost ||= b === document.activeElement;
        b.remove();
        handles.delete(id);
      }
      for (const s of list) {
        let b = handles.get(s.id);
        if (!b) {
          b = document.createElement("button");
          b.type = "button";
          b.addEventListener("click", () => {
            const t = b.spot;
            if (!options.ondown?.({ x: t.x + t.w / 2, y: t.y + t.h / 2 }, t.it) && t.it) options.ontap?.(t.it);
          });
          handles.set(s.id, b);
          reach.append(b);
        }
        b.spot = s;
        if (b.getAttribute("aria-label") !== s.label) b.setAttribute("aria-label", s.label);
        Object.assign(b.style, { left: s.x + "px", top: s.y + "px", width: s.w + "px", height: s.h + "px" });
      }
      if (lost && reach.firstChild) { // The next round took it away: stay in the game.
        lost = false;
        if (document.activeElement === document.body) reach.firstChild.focus({ preventScroll: true });
      }
    }

    function wake() {
      if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
    }

    // ---------- touch ----------
    // He takes what lies under his finger: of two there, the one whose middle is closer for its size, and a small one before the big one behind it. Only where nothing lies, the nearest edge within 10 points.
    // A toy that is done, and may still be jumping, never takes a tap from another.
    function hit(x, y, skip) {
      let best = null, close = Infinity;
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i], b = it.box;
        if (it === skip || !b || it.ghost) continue;
        const dx = Math.abs(x - b.x - b.w / 2), dy = Math.abs(y - b.y - b.h / 2), out = Math.max(dx - b.w / 2, dy - b.h / 2);
        if (out >= 10) continue;
        const far = (out < 0 ? Math.max(dx / b.w, dy / b.h) * 2 * b.w * b.h : 1e7 + out) + (it.past ? 1e9 : 0);
        if (far < close) [best, close] = [it, far];
      }
      return best;
    }
    const at = (e) => {
      const b = canvas.getBoundingClientRect();
      return { x: e.clientX - b.left, y: e.clientY - b.top };
    };
    const follow = (e) => {
      Object.assign(finger, { x: e.clientX, y: e.clientY, on: true, look: (e.clientX / W) * -2 + 1 });
      if (e.type !== "pointermove" && e.pointerType !== "mouse") finger.on = e.type === "pointerdown";
    };
    ["pointermove", "pointerdown", "pointerup", "pointercancel"].forEach((n) => addEventListener(n, follow, { passive: true }));
    document.documentElement.addEventListener("pointerleave", () => (finger.on = false));
    // The finger the game itself answered (a balloon, a plate), while it stays on the glass.
    let taken = null;
    // Held still for a moment: a thumb that holds the phone. It keeps no other finger from anything.
    const rests = (f, e) => !f.moved && e.timeStamp - f.since >= 300;
    canvas.addEventListener("pointerdown", (e) => {
      // A palm does nothing, nor a second finger beside one that has just come or is moving.
      // A thumb that rests, on empty ground or on a toy, never keeps his other finger from a toy.
      if (e.isPrimary) taken = null; // No other finger is down.
      if (e.pointerType === "touch" && Math.max(e.width, e.height) > 110) return;
      if ((taken && !rests(taken, e)) || (drag && !(drag.turn && !drag.moved) && !rests(drag, e))) return;
      const p = at(e), it = hit(p.x, p.y);
      if (drag && !it) return void options.ondown?.(p, it); // What the game draws itself still answers.
      drag = null;
      if (options.ondown?.(p, it)) return void (taken = { id: e.pointerId, x: e.clientX, y: e.clientY, since: e.timeStamp });
      const c = bubbleSpot();
      if (bubble.word && Math.hypot(p.x - c.x, p.y - c.y) < c.r) return options.onbubble?.();
      if (!it) {
        burst(p.x, p.y, "spark", 5, 0.4);
        light?.ring(p.x, p.y, 0.8, 330, 0.8);
        sound("tap");
        // An empty spot is a handle: pull it to look around the world.
        if (view) drag = { turn: true, id: e.pointerId, x: p.x, y: p.y, px: p.x, py: p.y, since: e.timeStamp };
        return;
      }
      const b = it.box; // Where he holds it: it stays under that spot of his finger.
      drag = { it, id: e.pointerId, since: e.timeStamp, x: p.x, y: p.y, px: p.x, py: p.y, ox: b.x + b.w / 2 - p.x, oy: b.y + b.h - p.y, vx: 0, vy: 0, moved: false, from: { x: it.x, z: it.z } };
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch (_) {}
    });
    canvas.addEventListener("pointermove", (e) => {
      if (taken?.id === e.pointerId) taken.moved ||= Math.hypot(e.clientX - taken.x, e.clientY - taken.y) >= 9;
      if (drag?.id !== e.pointerId) return;
      const p = at(e), it = drag.it;
      if (drag.turn) {
        drag.moved ||= Math.hypot(p.x - drag.x, p.y - drag.y) >= 9; // A thumb that only trembles is not turning.
        view?.orbit(p.x - drag.px, p.y - drag.py);
        drag.px = p.x;
        drag.py = p.y;
        return;
      }
      if (!drag.moved && Math.hypot(p.x - drag.x, p.y - drag.y) < 9) return;
      if (options.drag === false || it.fixed || it.fixed3 || it.px !== undefined) return;
      drag.moved = true;
      drag.vx = drag.vx * 0.6 + (p.x - drag.px) * 0.4;
      drag.vy = drag.vy * 0.6 + (p.y - drag.py) * 0.4;
      drag.px = p.x;
      drag.py = p.y;
      drag.at = e.timeStamp;
      const x = p.x + drag.ox, foot = p.y + drag.oy;
      if (view) {
        // The finger points at a spot on the ground; above the far edge the toy is lifted instead.
        const edge = groundY(0), spot = view.pick(x, Math.max(foot, edge));
        if (spot) {
          it.x = clamp(spot.x, 0.02, 0.98);
          it.z = clamp(spot.z, 0, 1);
        }
        it.y = foot < edge ? (edge - foot) / view.unitAt(it) : 0;
        it.vy = 0;
        it.whirl = (it.whirl || 0) * 0.8 + (p.x - (drag.lx ?? p.x)) * 0.12;
        drag.lx = p.x;
        return;
      }
      it.x = clamp(x / W, 0.02, 0.98);
      it.z = clamp(((foot - horizon) / (floor - horizon) - 0.1) / 0.82, foot < groundY(0) ? it.z : 0, 1);
      it.y = Math.max(0, (groundY(it.z) - foot) / U);
      it.vy = 0;
    });
    function drop(e) {
      if (taken?.id === e.pointerId) taken = null;
      if (drag?.id !== e.pointerId) return;
      const { it, moved, vx, vy, from, px, py, turn, at: drag_at } = drag;
      drag = null;
      if (turn) return;
      if (e.type === "pointercancel") return Object.assign(it, from);
      if (!moved) {
        if (it.px === undefined) it.vy = Math.max(it.vy, 4.2);
        it.sqv = 5;
        it.whirl = 13; // A tap spins the toy, so he sees that it is solid.
        if (it.w === "volcano" || it.w === "dragon") burst(it.box.x + it.box.w / 2, it.box.y, "flame", 40);
        options.ontap?.(it);
        return;
      }
      if (options.ondrop?.(it, hit(px, py, it), from)) return;
      if (e.timeStamp - drag_at > 90) return void (it.vx = it.vy = 0); // Held still and let go: it stays where he put it. Only a flick throws.
      it.vx = clamp((vx / W) * 45, -1.4, 1.4);
      it.vy = clamp((-vy / U) * 35, -4, 11);
      it.spin = clamp(vx * 0.5, -9, 9) * (view ? 0.4 : 1);
      it.whirl = clamp(vx * 0.9, -16, 16);
      it.tx = undefined;
      if (it.y > 0.4) sound("whoosh");
    }
    canvas.addEventListener("pointerup", drop);
    canvas.addEventListener("pointercancel", drop);
    new ResizeObserver(resize).observe(canvas);
    document.addEventListener("visibilitychange", () => {
      last = performance.now();
      wake();
    });

    const api = {
      watch() {}, // The part of a toy that only looks on.
      add, vanish, burst, weather, place, load, hit, popBubble, resize, bubble, groundY, eat, quiet: false,
      get items() { return items.filter((i) => i.w[0] !== "@"); }, // Balloon letters are only a cheer.
      get W() { return W; },
      get H() { return H; },
      get U() { return U; },
      get horizon() { return horizon; },
      get floor() { return floor; },
      get time() { return time; },
      get world() { return world; },
      clear() {
        items = [];
        bits = [];
        bubble.word = "";
        for (const k of Object.keys(sky)) delete sky[k];
        nightTo = night = pond = pondTo = 0;
        view?.clearProps();
      },
      // plain: no scenery, so nothing on screen can be mistaken for an answer.
      setWorld(name, bare = false) {
        plain = bare;
        world = LAND[name] ? name : "farm";
        options.onplace?.(world, "");
        arriving = true;
        resize();
      },
      setInsets(next) {
        if (Math.abs(next.bottom - inset.bottom) + Math.abs(next.top - inset.top) < 2) return;
        inset = next;
        resize();
      },
      setBubble(word, charge = 0) {
        if (word !== bubble.word) bubble.show = 0;
        Object.assign(bubble, { word, charge });
        if (word) load(word);
        wake();
      },
      ring: (x, y, ...how) => light?.ring(x, y, ...how),
      get view() { return view; },
      set tour(on) { tour = on; }, // Behind menus the camera looks round by itself.
      cheer: () => tame() || view?.cheer(), // The picture swings: only at 10.
      // He did it: at 10 it bursts out of the middle of everything, at 7 where his finger was.
      joy(type, count, power) {
        if (!tame()) return burst(W / 2, horizon, type, count, power);
        const by = finger.y > 0; // Nobody has touched it yet: in the middle.
        burst(by ? clamp(finger.x, W * 0.12, W * 0.88) : W / 2, by ? clamp(finger.y, horizon, floor - U * 0.4) : horizon, type, count, power * 0.75);
      },
      spellOut,
      focus: (it, s) => view?.focus(it, s),
      wobble() { bubble.wob = 1; },
      beam(x, y) {
        // Energy flies from a letter up into the bubble.
        const c = bubbleSpot();
        for (let i = 0; i < 12; i++)
          bits.push({ type: "spark", x: x + rand(-14, 14), y: y + rand(-14, 14), vx: (c.x - x) * rand(1.6, 2.4), vy: (c.y - y) * rand(1.6, 2.4), life: rand(0.4, 0.6), age: 0, s: U * rand(0.08, 0.15), r: 0, vr: 8 });
      },
      fireworks(n = 6) {
        // At 7 the paper comes out of the things that stand there, one after the other, each with its own hop.
        if (tame()) {
          const all = items.filter((i) => i.kind !== "build");
          for (let k = 0; k < window.Cheer.some(n); k++) setTimeout(() => {
            const it = all[k % (all.length || 1)], o = it && place(it), x = o ? o.x : W / 2, y = o ? o.y - o.s * 0.5 : horizon;
            burst(x, y, "confetti", 36, 1.1);
            burst(x, y, "spark", 12, 1);
            sound("pop");
            if (it && it.y < 0.1) it.vy = rand(4, 6);
          }, k * 420);
          return;
        }
        for (let i = 0; i < n; i++)
          setTimeout(() => {
            const x = rand(0.15, 0.85) * W, y = rand(0.12, 0.5) * horizon + inset.top * 0.5;
            burst(x, y, "confetti", 36, 1.5);
            burst(x, y, "spark", 22, 1.8);
            sound("pop");
          }, i * 330);
        items.forEach((i) => i.y < 0.1 && i.kind !== "build" && (i.vy = rand(4, 7)));
      },
    };
    window.addEventListener("resize", resize);
    resize();
    return api;
  }
  window.LearnStage = { create, load };
})();
