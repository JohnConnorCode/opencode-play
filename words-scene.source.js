/* Procedural toy rocket. Build with scripts/build-words-scene.cjs; no network assets. */
import {
  Scene,
  OrthographicCamera,
  WebGLRenderer,
  HemisphereLight,
  DirectionalLight,
  Group,
  Mesh,
  MeshStandardMaterial,
  MeshBasicMaterial,
  CapsuleGeometry,
  ConeGeometry,
  CylinderGeometry,
  SphereGeometry,
  TorusGeometry,
  Shape,
  ExtrudeGeometry,
  PlaneGeometry,
  CanvasTexture,
  SRGBColorSpace,
  ACESFilmicToneMapping,
  MeshPhysicalMaterial,
  BufferGeometry,
  Float32BufferAttribute,
  Points,
  PointsMaterial,
  Vector3,
  CatmullRomCurve3,
  TubeGeometry,
  Box3,
} from "three";

(function () {
  const canvas = document.getElementById("rocketCanvas");
  const button = document.getElementById("rocketBuddy");
  const stage = document.getElementById("pictureStage");
  const pictureButton = document.getElementById("clueButton");
  const card = document.getElementById("practiceCard");
  if (!canvas || !button || !stage || !pictureButton) return;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let renderer;
  try {
    const context = canvas.getContext("webgl2", {
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
    });
    if (!context) return;
    renderer = new WebGLRenderer({
      canvas,
      context,
      alpha: true,
      antialias: true,
    });
  } catch (_) {
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  const scene = new Scene();
  const camera = new OrthographicCamera(-2, 2, 2, -2, 0.1, 30);
  camera.position.set(0, 0, 7);
  camera.lookAt(0, 0, 0);
  scene.add(new HemisphereLight(0xffffff, 0x5a47a3, 1.6));
  const key = new DirectionalLight(0xfff6df, 2.6);
  key.position.set(-3, 5, 8);
  scene.add(key);
  const rim = new DirectionalLight(0xa6dbff, 2);
  rim.position.set(3, 2, -2);
  scene.add(rim);
  const material = (color) =>
    new MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.06 });
  const cream = material("#fff9ed"),
    purple = material("#8264e7"),
    mint = material("#79d8d0");
  const yellow = material("#ffd47e"),
    blue = material("#ace7fa"),
    ink = material("#29294e");
  function mesh(geometry, surface, parent, position = [0, 0, 0]) {
    const item = new Mesh(geometry, surface);
    item.position.set(...position);
    parent.add(item);
    return item;
  }
  const buddy = new Group(),
    rocket = new Group();
  scene.add(buddy);
  buddy.add(rocket);
  mesh(new CapsuleGeometry(0.46, 0.85, 12, 24), cream, rocket);
  mesh(new ConeGeometry(0.37, 0.64, 32), purple, rocket, [0, 1.02, 0]);
  const belt = mesh(
    new TorusGeometry(0.405, 0.045, 10, 32),
    purple,
    rocket,
    [0, -0.67, 0],
  );
  belt.rotation.x = Math.PI / 2;
  const nozzle = mesh(
    new CylinderGeometry(0.27, 0.24, 0.18, 24),
    purple,
    rocket,
    [0, -0.95, 0],
  );
  const finShape = new Shape();
  finShape.moveTo(0.3, -0.36);
  finShape.quadraticCurveTo(0.78, -0.42, 0.83, -0.99);
  finShape.quadraticCurveTo(0.6, -0.92, 0.31, -0.76);
  finShape.closePath();
  const finGeometry = new ExtrudeGeometry(finShape, {
    depth: 0.13,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.07,
    bevelThickness: 0.07,
  });
  const right = mesh(finGeometry, mint, rocket, [0, 0, -0.07]);
  const left = right.clone();
  left.scale.x = -1;
  rocket.add(left);
  const windowRing = mesh(
    new TorusGeometry(0.285, 0.065, 12, 32),
    yellow,
    rocket,
    [0, 0.17, 0.428],
  );
  const windowFace = mesh(
    new CylinderGeometry(0.265, 0.265, 0.065, 32),
    blue,
    rocket,
    [0, 0.17, 0.47],
  );
  windowFace.rotation.x = Math.PI / 2;
  for (const side of [-1, 1]) {
    const eye = mesh(new SphereGeometry(0.042, 12, 8), ink, rocket, [
      side * 0.102,
      0.23,
      0.51,
    ]);
    eye.scale.y = 1.2;
    mesh(new SphereGeometry(0.012, 8, 6), cream, rocket, [
      side * 0.102 - 0.009,
      0.243,
      0.55,
    ]);
    const cheek = mesh(
      new SphereGeometry(0.033, 12, 8),
      material("#f3aaa5"),
      rocket,
      [side * 0.18, 0.13, 0.5],
    );
    cheek.scale.z = 0.4;
  }
  const smile = mesh(
    new TorusGeometry(0.082, 0.014, 8, 16, Math.PI),
    ink,
    rocket,
    [0, 0.12, 0.523],
  );
  smile.rotation.z = Math.PI;
  const flame = new Group();
  flame.position.y = -1.02;
  rocket.add(flame);
  const outerFlame = mesh(
    new ConeGeometry(0.18, 0.52, 20),
    material("#ffb376"),
    flame,
    [0, -0.25, 0],
  );
  outerFlame.rotation.z = Math.PI;
  const innerFlame = mesh(
    new ConeGeometry(0.105, 0.35, 20),
    yellow,
    flame,
    [0, -0.15, 0.045],
  );
  innerFlame.rotation.z = Math.PI;
  const planet = new Group();
  planet.position.set(-0.89, 0.82, -0.4);
  buddy.add(planet);
  mesh(new SphereGeometry(0.19, 16, 12), mint, planet);
  const ring = mesh(new TorusGeometry(0.3, 0.028, 8, 32), yellow, planet);
  ring.rotation.x = 1.0;
  ring.rotation.z = -0.3;
  const coin = new Group();
  coin.position.set(0.92, -0.27, 0.05);
  buddy.add(coin);
  const coinBase = mesh(new SphereGeometry(0.28, 20, 16), yellow, coin);
  coinBase.scale.z = 0.32;
  const portraitCanvas = document.createElement("canvas");
  portraitCanvas.width = portraitCanvas.height = 128;
  const portraitTexture = new CanvasTexture(portraitCanvas);
  portraitTexture.colorSpace = SRGBColorSpace;
  mesh(
    new PlaneGeometry(0.42, 0.42),
    new MeshBasicMaterial({
      map: portraitTexture,
      transparent: true,
      toneMapped: false,
    }),
    coin,
    [0, 0, 0.095],
  );
  coin.rotation.y = 0.12;

  // A beveled picture tile shares the rocket's renderer and its bounded render loop.
  const picture = new Group();
  scene.add(picture);
  const tileShape = new Shape(),
    w = 1.375,
    h = 1.425,
    r = 0.38;
  tileShape.moveTo(-w + r, -h);
  tileShape.lineTo(w - r, -h);
  tileShape.quadraticCurveTo(w, -h, w, -h + r);
  tileShape.lineTo(w, h - r);
  tileShape.quadraticCurveTo(w, h, w - r, h);
  tileShape.lineTo(-w + r, h);
  tileShape.quadraticCurveTo(-w, h, -w, h - r);
  tileShape.lineTo(-w, -h + r);
  tileShape.quadraticCurveTo(-w, -h, -w + r, -h);
  mesh(
    new ExtrudeGeometry(tileShape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelSegments: 4,
      steps: 1,
      bevelSize: 0.07,
      bevelThickness: 0.07,
      curveSegments: 10,
    }),
    [cream, mint],
    picture,
    [0, 0, -0.16],
  );
  const pictureCanvas = document.createElement("canvas");
  pictureCanvas.width = pictureCanvas.height = 256;
  const pictureTexture = new CanvasTexture(pictureCanvas);
  pictureTexture.colorSpace = SRGBColorSpace;
  const pictureLabel = mesh(
    new PlaneGeometry(2.35, 2.35),
    new MeshBasicMaterial({
      map: pictureTexture,
      transparent: true,
      toneMapped: false,
    }),
    picture,
    [0, 0, 0.15],
  );
  let clueModel = null;
  // Real toy shapes make the first spelling words tangible. Less familiar
  // pictures and paired sentence clues retain their existing illustration.
  function makeClue(emoji) {
    const toy = new Group(),
      surfaces = new Map();
    const surface = (color) => {
      if (!surfaces.has(color))
        surfaces.set(
          color,
          new MeshPhysicalMaterial({
            color,
            roughness: 0.32,
            clearcoat: 0.7,
            clearcoatRoughness: 0.22,
          }),
        );
      return surfaces.get(color);
    };
    const ball = (color, position, scale = [1, 1, 1]) => {
      const m = mesh(
        new SphereGeometry(1, 32, 20),
        surface(color),
        toy,
        position,
      );
      m.scale.set(...scale);
      return m;
    };
    const cylinder = (color, radius, height, position, top = radius) =>
      mesh(
        new CylinderGeometry(top, radius, height, 32),
        surface(color),
        toy,
        position,
      );
    const cone = (color, radius, height, position) =>
      mesh(new ConeGeometry(radius, height, 32), surface(color), toy, position);
    const ring = (color, radius, tube, position) =>
      mesh(
        new TorusGeometry(radius, tube, 12, 48),
        surface(color),
        toy,
        position,
      );
    const face = (y = 0.12, z = 0.8, space = 0.29) => {
      for (const side of [-1, 1]) {
        ball("#292740", [side * space, y, z], [0.085, 0.11, 0.07]);
        ball(
          "#fff9ed",
          [side * space - 0.025, y + 0.035, z + 0.055],
          [0.025, 0.025, 0.025],
        );
      }
    };
    const fur = {
      "🐱": "#e6ac59",
      "🐶": "#b28a6a",
      "🐷": "#f0adaf",
      "🐄": "#eee8df",
      "🦊": "#dc8551",
      "🐀": "#a3a6b9",
      "🦇": "#8e82b2",
    }[emoji];
    if (fur) {
      ball(fur, [0, 0, 0], [0.85, 0.78, 0.7]);
      for (const side of [-1, 1]) {
        if (["🐱", "🦊", "🦇"].includes(emoji)) {
          const ear = cone(fur, 0.31, 0.65, [side * 0.6, 0.67, 0]);
          ear.rotation.z = -side * 0.23;
          const inner = cone("#ecc0b6", 0.17, 0.37, [side * 0.6, 0.73, 0.19]);
          inner.rotation.z = ear.rotation.z;
        } else if (emoji === "🐶")
          ball("#785b48", [side * 0.78, 0.06, -0.08], [0.28, 0.61, 0.23]);
        else ball(fur, [side * 0.69, 0.54, -0.12], [0.35, 0.36, 0.17]);
        ball(
          emoji === "🐷" ? "#db929a" : "#fff5dc",
          [side * 0.23, -0.25, 0.64],
          [0.28, 0.2, 0.13],
        );
      }
      face(0.14, 0.67);
      ball(
        emoji === "🐷" ? "#df8999" : "#40313c",
        [0, -0.16, 0.78],
        [emoji === "🐷" ? 0.28 : 0.12, 0.14, 0.12],
      );
      if (emoji === "🐷")
        for (const side of [-1, 1])
          ball("#955c6c", [side * 0.1, -0.14, 0.885], [0.036, 0.048, 0.025]);
      if (emoji === "🐄") {
        ball("#4d4b55", [-0.43, 0.24, 0.45], [0.34, 0.32, 0.2]);
        face(0.14, 0.73);
        for (const side of [-1, 1])
          cone("#ddc8a3", 0.14, 0.45, [side * 0.55, 0.88, -0.1]);
      }
      const smile = mesh(
        new TorusGeometry(0.16, 0.025, 8, 24, Math.PI),
        surface("#5b3e47"),
        toy,
        [0, -0.28, 0.77],
      );
      smile.rotation.z = Math.PI;
    } else if (["☀️", "⚽", "🥚", "🌙"].includes(emoji)) {
      ball(
        emoji === "☀️" ? "#ffd260" : emoji === "🌙" ? "#dbd5be" : "#fff4dc",
        [0, 0, 0],
        emoji === "🥚" ? [0.65, 0.88, 0.65] : [0.8, 0.8, 0.8],
      );
      if (emoji === "☀️") {
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6;
          const ray = cone("#ffb649", 0.12, 0.35, [
            Math.sin(a),
            Math.cos(a),
            0,
          ]);
          ray.rotation.z = -a;
        }
        face(0.08, 0.76);
      } else if (emoji === "⚽" || emoji === "🌙") {
        for (const [x, y, z, s] of [
          [0, 0, 0.8, 0.21],
          [-0.55, 0.36, 0.5, 0.19],
          [0.5, 0.39, 0.48, 0.16],
          [0.45, -0.5, 0.45, 0.16],
          [-0.4, -0.55, 0.4, 0.17],
        ]) {
          const patch = ball(
            emoji === "⚽" ? "#344756" : "#ada997",
            [x, y, z],
            [s, s, 0.04],
          );
          patch.lookAt(x * 2, y * 2, z * 2);
        }
      }
    } else if (["🐸", "🐦", "🐔", "🐟", "🐝"].includes(emoji)) {
      const color = {
        "🐸": "#82be67",
        "🐦": "#75b6d0",
        "🐔": "#fff0d9",
        "🐟": "#76bcca",
        "🐝": "#ffd46d",
      }[emoji];
      ball(color, [0, 0, 0], [0.83, 0.66, 0.6]);
      if (emoji === "🐝") {
        for (const x of [-0.32, 0.15]) {
          const band = ring("#51403c", 0.6, 0.055, [x, 0, 0]);
          band.rotation.y = Math.PI / 2;
        }
        for (const side of [-1, 1])
          ball("#d9f4f3", [side * 0.32, 0.65, -0.12], [0.42, 0.48, 0.09]);
        face(0.08, 0.54, 0.24);
      } else if (emoji === "🐸") {
        for (const side of [-1, 1]) {
          ball(color, [side * 0.49, 0.47, 0.3], [0.31, 0.31, 0.28]);
          ball("#fff9ed", [side * 0.49, 0.51, 0.52], [0.22, 0.22, 0.12]);
        }
        face(0.5, 0.64, 0.49);
      } else if (emoji === "🐟") {
        const tail = cone(color, 0.48, 0.65, [-0.86, 0, 0]);
        tail.rotation.z = -Math.PI / 2;
        tail.scale.z = 0.32;
        ball("#f3faf3", [0.45, 0.13, 0.53], [0.2, 0.2, 0.09]);
        ball("#28414d", [0.47, 0.13, 0.62], [0.1, 0.1, 0.05]);
        cone("#5e9da9", 0.23, 0.4, [0, 0.6, 0]).scale.z = 0.35;
      } else {
        face(0.16, 0.56);
        const beak = cone("#e8af55", 0.18, 0.4, [0, -0.05, 0.76]);
        beak.rotation.x = Math.PI / 2;
        for (const side of [-1, 1])
          ball(color, [side * 0.7, -0.03, -0.02], [0.25, 0.43, 0.2]);
        if (emoji === "🐔")
          for (const x of [-0.2, 0, 0.2])
            ball("#d87a75", [x, 0.62, 0], [0.16, 0.28, 0.14]);
      }
    } else if (emoji === "🚌" || emoji === "📦") {
      const shape = new Shape();
      shape.moveTo(-0.9, -0.55);
      shape.lineTo(0.9, -0.55);
      shape.lineTo(0.9, 0.55);
      shape.lineTo(-0.9, 0.55);
      shape.closePath();
      mesh(
        new ExtrudeGeometry(shape, {
          depth: 0.7,
          bevelEnabled: true,
          bevelSize: 0.08,
          bevelThickness: 0.08,
          bevelSegments: 4,
        }),
        surface(emoji === "🚌" ? "#ffd26c" : "#cba575"),
        toy,
        [0, 0, -0.4],
      );
      if (emoji === "🚌") {
        for (const x of [-0.6, 0, 0.6])
          ball("#87bcc7", [x, 0.2, 0.37], [0.23, 0.2, 0.05]);
        for (const x of [-0.61, 0.61]) {
          const wheel = cylinder("#435064", 0.26, 0.18, [x, -0.48, 0.37]);
          wheel.rotation.x = Math.PI / 2;
          ball("#ecede7", [x, -0.48, 0.48], [0.12, 0.12, 0.03]);
        }
      } else {
        const tape = cylinder("#ecd5ad", 0.07, 1.15, [0, 0, 0.39]);
        tape.scale.z = 0.3;
      }
    } else if (emoji === "⭐") {
      const star = new Shape();
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5,
          r = i % 2 ? 0.45 : 1;
        const x = Math.sin(a) * r,
          y = Math.cos(a) * r;
        if (i) star.lineTo(x, y);
        else star.moveTo(x, y);
      }
      star.closePath();
      mesh(
        new ExtrudeGeometry(star, {
          depth: 0.25,
          bevelEnabled: true,
          bevelSize: 0.07,
          bevelThickness: 0.07,
          bevelSegments: 4,
        }),
        surface("#ffdc7d"),
        toy,
        [0, 0, -0.12],
      );
    } else if (["🎩", "🥛", "🍰", "🪵", "🖊️", "🌳"].includes(emoji)) {
      if (emoji === "🎩") {
        cylinder("#555177", 0.61, 0.95, [0, 0.12, 0], 0.52);
        cylinder("#555177", 0.92, 0.13, [0, -0.43, 0]);
        cylinder("#c19ad5", 0.615, 0.15, [0, -0.28, 0]);
      }
      if (emoji === "🥛") {
        cylinder("#9bd7df", 0.6, 1.1, [0, 0, 0], 0.7);
        cylinder("#fff9ec", 0.65, 0.025, [0, 0.56, 0]);
        const handle = ring("#9bd7df", 0.37, 0.11, [0.65, 0, 0]);
      }
      if (emoji === "🍰") {
        cylinder("#e7b278", 0.82, 0.7, [0, -0.12, 0]);
        cylinder("#fff0d5", 0.84, 0.14, [0, 0.3, 0]);
        cylinder("#c99bbb", 0.835, 0.13, [0, -0.13, 0]);
        ball("#d87975", [0, 0.56, 0], [0.25, 0.25, 0.25]);
      }
      if (emoji === "🪵") {
        const log = cylinder("#89674e", 0.47, 1.7, [0, 0, 0]);
        log.rotation.z = -0.7;
        const end = cylinder("#d1b388", 0.45, 0.02, [
          Math.sin(0.7) * 0.86,
          Math.cos(0.7) * 0.86,
          0,
        ]);
        end.rotation.z = -0.7;
      }
      if (emoji === "🖊️") {
        const pen = cylinder("#739ccc", 0.15, 1.55, [0, 0.08, 0]);
        const tip = cone("#e4d4b8", 0.15, 0.38, [0, -0.87, 0]);
        tip.rotation.z = Math.PI;
        toy.rotation.z = -0.35;
      }
      if (emoji === "🌳") {
        cylinder("#9d7754", 0.16, 1, [0, -0.43, 0]);
        for (const [x, y, s] of [
          [-0.44, 0.25, 0.55],
          [0.44, 0.25, 0.55],
          [0, 0.59, 0.63],
        ])
          ball("#77ab73", [x, y, 0], [s, s, s * 0.65]);
      }
    } else return null;
    const bounds = new Box3().setFromObject(toy),
      size = bounds.getSize(new Vector3()),
      center = bounds.getCenter(new Vector3());
    for (const child of toy.children) child.position.sub(center);
    toy.scale.setScalar(2.15 / Math.max(size.x, size.y, size.z));
    toy.position.z = 0.32;
    toy.rotation.y = -0.15;
    return toy;
  }
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = shadowCanvas.height = 128;
  const shadowContext = shadowCanvas.getContext("2d");
  const gradient = shadowContext.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "#67578550");
  gradient.addColorStop(1, "#67578500");
  shadowContext.fillStyle = gradient;
  shadowContext.fillRect(0, 0, 128, 128);
  const shadowTexture = new CanvasTexture(shadowCanvas);
  const shadowMaterial = new MeshBasicMaterial({
    map: shadowTexture,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const pictureShadow = mesh(
    new PlaneGeometry(3.1, 0.4),
    shadowMaterial,
    scene,
    [0, -1.65, -0.4],
  );
  mesh(new PlaneGeometry(1.6, 0.27), shadowMaterial, buddy, [0, -1.65, -0.4]);

  // The world and every letter block share one renderer. HTML keeps keyboard,
  // touch, drag rules, and screen-reader labels; these meshes supply the depth.
  const cosmos = new Group();
  scene.add(cosmos);
  const starGeometry = new BufferGeometry(),
    stars = [];
  for (let i = 0; i < 260; i++)
    stars.push(
      (Math.random() - 0.5) * 32,
      (Math.random() - 0.5) * 18,
      -6 - Math.random() * 6,
    );
  starGeometry.setAttribute("position", new Float32BufferAttribute(stars, 3));
  const starField = new Points(
    starGeometry,
    new PointsMaterial({
      color: 0xd7d0ff,
      size: 1.6,
      transparent: true,
      opacity: 0.65,
      sizeAttenuation: false,
    }),
  );
  cosmos.add(starField);
  const farPlanet = new Group(),
    nearPlanet = new Group();
  cosmos.add(farPlanet, nearPlanet);
  mesh(new SphereGeometry(1, 40, 24), material("#302160"), farPlanet);
  const farRing = mesh(
    new TorusGeometry(1.5, 0.095, 12, 80),
    material("#ad8bc7"),
    farPlanet,
  );
  farRing.rotation.set(1.15, -0.2, 0.25);
  mesh(new SphereGeometry(1, 40, 24), material("#2e8b93"), nearPlanet);
  const blockShape = new Shape();
  const bw = 0.46,
    bh = 0.46,
    br = 0.14;
  blockShape.moveTo(-bw + br, -bh);
  blockShape.lineTo(bw - br, -bh);
  blockShape.quadraticCurveTo(bw, -bh, bw, -bh + br);
  blockShape.lineTo(bw, bh - br);
  blockShape.quadraticCurveTo(bw, bh, bw - br, bh);
  blockShape.lineTo(-bw + br, bh);
  blockShape.quadraticCurveTo(-bw, bh, -bw, bh - br);
  blockShape.lineTo(-bw, -bh + br);
  blockShape.quadraticCurveTo(-bw, -bh, -bw + br, -bh);
  const blockGeometry = new ExtrudeGeometry(blockShape, {
    depth: 0.23,
    bevelEnabled: true,
    bevelSegments: 4,
    bevelSize: 0.045,
    bevelThickness: 0.05,
    curveSegments: 10,
  });
  const blocks = new Map();
  let unit = 0.01,
    pressedBlock = null,
    hoveredBlock = null,
    paused = false,
    ambientFrame = 0,
    lastAmbient = 0;
  const candy = [
    "#9466f2",
    "#27b7ce",
    "#ffab31",
    "#51c47a",
    "#fa718b",
    "#558cf0",
  ];
  function disposeBlock(block) {
    scene.remove(block);
    block.traverse((item) => {
      if (item.geometry && item.geometry !== blockGeometry)
        item.geometry.dispose();
      if (item.material) {
        item.material.map?.dispose();
        item.material.dispose();
      }
    });
  }
  function syncBlocks() {
    const elements = [
      ...document.querySelectorAll(
        "#choices .tile,#slots .slot,.drag-letter,.flying-letter",
      ),
    ];
    for (const [el, block] of blocks) {
      if (!elements.includes(el)) {
        disposeBlock(block);
        blocks.delete(el);
      }
    }
    elements.forEach((el, index) => {
      const signature = [el.textContent, el.className, el.disabled].join("|");
      let block = blocks.get(el);
      if (block?.userData.signature === signature) return;
      if (block) disposeBlock(block);
      block = new Group();
      scene.add(block);
      blocks.set(el, block);
      block.userData = { signature, element: el, index };
      const slot = el.classList.contains("slot"),
        filled = el.classList.contains("filled"),
        current = el.classList.contains("current");
      const disabled = el.disabled || el.classList.contains("dragging");
      const paletteIndex = [
        "#eeebfb",
        "#e5f3fb",
        "#fff0d9",
        "#e8f5ed",
        "#fbe8ed",
      ].indexOf(el.style.getPropertyValue("--tile-bg").trim());
      const color = slot
        ? filled
          ? "#90e4b1"
          : current
            ? "#d5b6ff"
            : "#50416d"
        : candy[(paletteIndex >= 0 ? paletteIndex : index) % candy.length];
      const surface = new MeshPhysicalMaterial({
        color,
        roughness: 0.28,
        metalness: 0.09,
        clearcoat: 1,
        clearcoatRoughness: 0.19,
        transparent: disabled || (!filled && slot),
        opacity: disabled ? 0.2 : !filled && slot ? 0.65 : 1,
      });
      // Slot rims remain visible; filled letters become solid toy blocks.
      mesh(blockGeometry, surface, block, [0, 0, -0.14]);
      const text = el.textContent.trim();
      if (text) {
        const letterSurface = new MeshStandardMaterial({
          color: "#25203b",
          roughness: 0.3,
          metalness: 0.05,
          transparent: disabled,
          opacity: disabled ? 0.2 : 1,
        });
        if (/^[A-Z]$/.test(text) && window.WordTrace) {
          for (const path of window.WordTrace.paths[text]) {
            const points = path.map(
              (p) =>
                new Vector3((p[0] - 50) * 0.009, (50 - p[1]) * 0.009, 0.19),
            );
            mesh(
              new TubeGeometry(
                new CatmullRomCurve3(points, false, "centripetal"),
                Math.min(70, path.length * 2),
                0.048,
                8,
                false,
              ),
              letterSurface,
              block,
            );
            for (const point of [points[0], points.at(-1)])
              mesh(
                new SphereGeometry(0.048, 8, 6),
                letterSurface,
                block,
                point.toArray(),
              );
          }
        } else {
          const label = document.createElement("canvas");
          label.width = 512;
          label.height = 256;
          const x = label.getContext("2d");
          x.textAlign = "center";
          x.textBaseline = "middle";
          const font = Math.min(176, 420 / (Math.max(1, text.length) * 0.62));
          x.font = `850 ${font}px system-ui`;
          x.fillStyle = "#25203b";
          x.fillText(text, 256, 137);
          const texture = new CanvasTexture(label);
          texture.colorSpace = SRGBColorSpace;
          mesh(
            new PlaneGeometry(0.83, 0.83),
            new MeshBasicMaterial({
              map: texture,
              transparent: true,
              toneMapped: false,
              opacity: disabled ? 0.2 : 1,
            }),
            block,
            [0, 0, 0.18],
          );
          letterSurface.dispose();
        }
      }
    });
    resize();
    requestAmbient();
  }
  function placeBlocks(now = performance.now()) {
    const height = innerHeight,
      width = innerWidth;
    for (const [el, block] of blocks) {
      const rect = el.getBoundingClientRect();
      block.visible =
        !!rect.width &&
        !!rect.height &&
        rect.bottom > 0 &&
        rect.top < height &&
        !(card.classList.contains("round-complete") && el.closest("#choices"));
      if (!block.visible) continue;
      const slot = el.classList.contains("slot"),
        moving =
          el.classList.contains("drag-letter") ||
          el.classList.contains("flying-letter");
      const drift =
        motion.matches || paused || slot || moving
          ? 0
          : Math.sin(now * 0.0015 + block.userData.index * 1.1) * 0.012;
      block.position.set(
        (rect.left + rect.width / 2 - width / 2) * unit,
        (height / 2 - rect.top - rect.height / 2) * unit + drift,
        moving ? 1 : 0.25,
      );
      const press = el === pressedBlock ? 0.96 : 1;
      block.scale.set(
        rect.width * unit * press,
        rect.height * unit * press,
        Math.min(rect.width, rect.height) * unit * press,
      );
      block.rotation.set(
        slot ? -0.04 : -0.13,
        slot ? -0.06 : el === hoveredBlock ? -0.19 : 0.19,
        slot ? 0 : block.userData.index % 2 ? -0.035 : 0.035,
      );
    }
  }
  function requestAmbient() {
    if (ambientFrame || motion.matches || paused || lost || document.hidden)
      return;
    ambientFrame = requestAnimationFrame(ambient);
  }
  function ambient(now) {
    ambientFrame = 0;
    if (motion.matches || paused || lost || document.hidden) return;
    if (now - lastAmbient > 30) {
      lastAmbient = now;
      placeBlocks(now);
      if (!animationFrame) {
        rocket.position.y = Math.sin(now * 0.0018) * 0.06;
        rocket.rotation.z = -0.17 + Math.sin(now * 0.001) * 0.035;
        flame.scale.y = 1 + Math.sin(now * 0.012) * 0.09;
      }
      farPlanet.rotation.y = now * 0.000025;
      render();
    }
    requestAmbient();
  }
  document.addEventListener("pointerdown", (event) => {
    const el = event.target.closest?.("#choices .tile");
    if (el && !el.disabled) {
      pressedBlock = el;
      placeBlocks();
      render();
    }
  });
  const release = () => {
    pressedBlock = null;
    placeBlocks();
    render();
  };
  document.addEventListener("pointerup", release);
  document.addEventListener("pointercancel", release);
  document
    .getElementById("choices")
    .addEventListener("pointerover", (event) => {
      hoveredBlock = event.target.closest(".tile");
      placeBlocks();
      render();
    });
  document.getElementById("choices").addEventListener("pointerout", () => {
    hoveredBlock = null;
    placeBlocks();
    render();
  });
  let syncPending = false;
  const scheduleSync = () => {
    if (syncPending) return;
    syncPending = true;
    queueMicrotask(() => {
      syncPending = false;
      syncBlocks();
    });
  };
  new MutationObserver(scheduleSync).observe(document.body, {
    childList: true,
    subtree: true,
  });
  for (const id of ["choices", "slots"])
    new MutationObserver(scheduleSync).observe(document.getElementById(id), {
      attributes: true,
      subtree: true,
      attributeFilter: ["class", "disabled"],
    });
  let animationFrame = 0,
    visible = true,
    lost = false,
    pictureRestY = 0,
    lastPicture = "",
    buddyBaseScale = 1,
    pictureBaseScale = 1;
  function sceneReady(ready) {
    button.classList.toggle("scene-ready", ready);
    stage.classList.toggle("scene-ready", ready);
    document.body.classList.toggle("universe-ready", ready);
  }
  const pose = () => {
    rocket.rotation.set(-0.06, -0.3, -0.17);
    rocket.position.y = 0;
    flame.scale.y = 1;
    picture.rotation.set(-0.06, -0.14, 0.045);
    picture.position.y = pictureRestY;
    buddy.scale.setScalar(buddyBaseScale);
    picture.scale.setScalar(pictureBaseScale);
  };
  function render() {
    if (lost || document.hidden) return;
    try {
      renderer.render(scene, camera);
    } catch (_) {
      lost = true;
      sceneReady(false);
    }
  }
  function stop() {
    cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    pose();
    placeBlocks();
    render();
  }
  function resize() {
    const rect = { left: 0, top: 0, width: innerWidth, height: innerHeight };
    if (!rect.width || !rect.height) return;
    renderer.setSize(rect.width, rect.height, false);
    const height = 8,
      aspect = rect.width / rect.height;
    camera.left = (-height * aspect) / 2;
    camera.right = (height * aspect) / 2;
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.updateProjectionMatrix();
    unit = height / rect.height;
    const place = (object, element) => {
      const bounds = element.getBoundingClientRect();
      object.position.x =
        (bounds.left + bounds.width / 2 - rect.left - rect.width / 2) * unit;
      object.position.y =
        (rect.top + rect.height / 2 - bounds.top - bounds.height / 2) * unit;
      return bounds;
    };
    const buddyBounds = place(buddy, button);
    buddyBaseScale = Math.min(
      (buddyBounds.width * unit) / 2.55,
      (buddyBounds.height * unit) / 3.65,
    );
    buddy.scale.setScalar(buddyBaseScale);
    buddy.visible = !!buddyBounds.width;
    const pictureBounds = place(picture, pictureButton);
    pictureRestY = picture.position.y;
    pictureBaseScale = Math.min(
      (pictureBounds.width * unit) / 3.05,
      (pictureBounds.height * unit) / 3.4,
    );
    picture.scale.setScalar(pictureBaseScale);
    picture.visible = !!pictureBounds.width;
    pictureShadow.position.set(
      picture.position.x,
      pictureRestY - picture.scale.y * 1.72,
      -0.4,
    );
    pictureShadow.scale.x = picture.scale.x;
    pictureShadow.visible = picture.visible;
    farPlanet.position.set(camera.right * 0.87, 2.7, -8);
    farPlanet.scale.setScalar(innerWidth < 760 ? 0.8 : 1.2);
    nearPlanet.position.set(camera.left - 0.15, -4, -7);
    nearPlanet.scale.setScalar(innerWidth < 760 ? 1.1 : 2.1);
    placeBlocks();
    render();
  }
  function react(kind = "wave") {
    stop();
    if (motion.matches || paused || !visible || document.hidden || lost) return;
    const start = performance.now(),
      duration = kind === "celebrate" ? 1100 : kind === "picture" ? 500 : 600;
    const frame = (now) => {
      if (!visible || document.hidden || lost) {
        stop();
        return;
      }
      const p = Math.min(1, (now - start) / duration),
        lift = Math.sin(p * Math.PI);
      rocket.position.y =
        lift * (kind === "celebrate" ? 0.26 : kind === "picture" ? 0 : 0.12);
      rocket.rotation.z = -0.17 + Math.sin(p * Math.PI * 4) * 0.15 * lift;
      rocket.rotation.y =
        -0.3 +
        (kind === "celebrate"
          ? p * Math.PI * 2
          : Math.sin(p * Math.PI * 2) * 0.25);
      flame.scale.y = 1 + lift * 0.7;
      picture.rotation.y =
        -0.14 + Math.sin(p * Math.PI * 2) * (kind === "picture" ? 0.25 : 0.12);
      picture.rotation.z = 0.045 + Math.sin(p * Math.PI * 2) * 0.045;
      picture.position.y = pictureRestY + lift * 0.1;
      render();
      if (p < 1) animationFrame = requestAnimationFrame(frame);
      else stop();
    };
    animationFrame = requestAnimationFrame(frame);
  }
  function setCrew(emoji) {
    const x = portraitCanvas.getContext("2d");
    x.clearRect(0, 0, 128, 128);
    x.font = "84px system-ui";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText(emoji || "★", 64, 69);
    portraitTexture.needsUpdate = true;
    render();
  }
  function setPicture(emoji) {
    if (emoji === lastPicture) return;
    lastPicture = emoji;
    if (clueModel) {
      picture.remove(clueModel);
      const geometry = new Set(),
        materials = new Set();
      clueModel.traverse((item) => {
        if (item.geometry) geometry.add(item.geometry);
        if (item.material) materials.add(item.material);
      });
      geometry.forEach((item) => item.dispose());
      materials.forEach((item) => item.dispose());
    }
    clueModel = makeClue(emoji);
    pictureLabel.visible = !clueModel;
    if (clueModel) picture.add(clueModel);
    const x = pictureCanvas.getContext("2d");
    x.clearRect(0, 0, 256, 256);
    x.font = `${emoji.length > 2 ? 103 : 182}px system-ui`;
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText(emoji, 128, 143);
    pictureTexture.needsUpdate = true;
    render();
  }
  button.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || animationFrame || motion.matches)
      return;
    const rect = button.getBoundingClientRect();
    rocket.rotation.y =
      -0.3 + ((event.clientX - rect.left) / rect.width - 0.5) * 0.4;
    rocket.rotation.x =
      -0.06 + ((event.clientY - rect.top) / rect.height - 0.5) * 0.15;
    render();
  });
  pictureButton.addEventListener("pointermove", (event) => {
    if (
      event.pointerType !== "mouse" ||
      animationFrame ||
      motion.matches ||
      lost
    )
      return;
    const rect = pictureButton.getBoundingClientRect();
    picture.rotation.y =
      -0.14 + ((event.clientX - rect.left) / rect.width - 0.5) * 0.35;
    picture.rotation.x =
      -0.06 + ((event.clientY - rect.top) / rect.height - 0.5) * 0.18;
    render();
  });
  pictureButton.addEventListener("pointerleave", () => {
    if (!animationFrame) {
      pose();
      render();
    }
  });
  for (const [element, object] of [
    [button, buddy],
    [pictureButton, picture],
  ]) {
    element.addEventListener("pointerdown", (event) => {
      if (!event.isPrimary || event.button !== 0 || motion.matches || lost)
        return;
      stop();
      object.scale.multiplyScalar(0.96);
      render();
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach((type) =>
      element.addEventListener(type, stop),
    );
  }
  button.addEventListener("pointerleave", () => {
    if (!animationFrame) {
      pose();
      render();
    }
  });
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    lost = true;
    cancelAnimationFrame(ambientFrame);
    ambientFrame = 0;
    stop();
    sceneReady(false);
  });
  canvas.addEventListener("webglcontextrestored", () => {
    lost = false;
    sceneReady(true);
    resize();
    requestAmbient();
  });
  new ResizeObserver(resize).observe(card);
  new ResizeObserver(resize).observe(stage);
  window.addEventListener("resize", resize);
  window.addEventListener("scroll", resize, { passive: true });
  new IntersectionObserver((entries) => {
    visible = entries.at(-1).isIntersecting; // A busy device hands over several at once: the newest counts.
    if (visible) resize();
    else stop();
  }).observe(stage);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stop();
      cancelAnimationFrame(ambientFrame);
      ambientFrame = 0;
    } else {
      resize();
      requestAmbient();
    }
  });
  motion.addEventListener("change", () => {
    stop();
    cancelAnimationFrame(ambientFrame);
    ambientFrame = 0;
    requestAmbient();
  });
  document.getElementById("pauseWorld")?.addEventListener("click", (event) => {
    paused = !paused;
    event.currentTarget.textContent = paused
      ? "▷ Resume motion"
      : "Ⅱ Pause motion";
    event.currentTarget.setAttribute("aria-pressed", String(paused));
    stop();
    cancelAnimationFrame(ambientFrame);
    ambientFrame = 0;
    requestAmbient();
  });
  window.WordRocketScene = {
    react,
    stop,
    resize,
    setCrew,
    setPicture,
    get blockCount() {
      return blocks.size;
    },
    get clueMeshes() {
      let count = 0;
      clueModel?.traverse((item) => {
        if (item.isMesh) count++;
      });
      return count;
    },
  };
  pose();
  setCrew();
  setPicture("🐱");
  sceneReady(!lost);
  resize();
  syncBlocks();
  requestAmbient();
})();
