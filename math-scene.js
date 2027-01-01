/* Real 3D teaching objects. Motion runs only around a gesture, then the meadow rests. */
(function () {
  "use strict";
  window.MathMeadowScene = { create };
  function create(container, callbacks) {
    const THREE = window.THREE;
    if (!THREE) throw new Error("3D library unavailable");
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#8dbeb9");
    scene.fog = new THREE.Fog("#8dbeb9", 17, 38);
    const camera = new THREE.OrthographicCamera(-6.3, 6.3, 3, -3, 0.1, 60);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.replaceChildren(renderer.domElement);
    const canvas = renderer.domElement;
    scene.add(new THREE.HemisphereLight(0xe8fff8, 0x45756d, 1.1));
    const sunlight = new THREE.DirectionalLight(0xffe8c5, 1.4);
    sunlight.position.set(-3, 8, 5);
    sunlight.castShadow = true;
    sunlight.shadow.mapSize.set(1024, 1024);
    Object.assign(sunlight.shadow.camera, {
      left: -8,
      right: 8,
      top: 8,
      bottom: -8,
      near: 0.1,
      far: 25,
    });
    sunlight.shadow.normalBias = 0.03;
    scene.add(sunlight);
    const fill = new THREE.DirectionalLight(0xaddfff, 0.6);
    fill.position.set(5, 3, -1);
    scene.add(fill);
    const resources = new Set();
    function own(value) {
      resources.add(value);
      return value;
    }
    function material(color, extra = {}) {
      return own(
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(color).convertSRGBToLinear(),
          roughness: 0.55,
          ...extra,
        }),
      );
    }
    function mesh(geometry, mat, parent = scene) {
      const m = new THREE.Mesh(geometry, mat);
      parent.add(m);
      return m;
    }
    function radialTex(inner) {
      const c = document.createElement("canvas");
      c.width = c.height = 64;
      const x = c.getContext("2d"),
        g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(0.25, inner);
      g.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = g;
      x.fillRect(0, 0, 64, 64);
      return own(new THREE.CanvasTexture(c));
    }
    const island = mesh(
      own(new THREE.CylinderGeometry(7, 6.6, 0.65, 64)),
      material("#5d9f83"),
    );
    island.position.y = -0.63;
    island.receiveShadow = true;
    const rim = mesh(
      own(new THREE.TorusGeometry(6.72, 0.13, 8, 80)),
      material("#a3c89a"),
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = -0.28;
    const hillGeometry = own(new THREE.SphereGeometry(1, 20, 12));
    const hillMat = material("#82b5a0");
    for (const [x, z, s] of [
      [-9, -10, 5],
      [1, -15, 7],
      [11, -10, 5],
      [-14, -15, 6],
    ]) {
      const hill = mesh(hillGeometry, hillMat);
      hill.position.set(x, -2, z);
      hill.scale.set(s, s * 0.7, s);
    }
    const grassMat = material("#367e63"),
      flowerMat = material("#ffdf9a");
    const bladeGeometry = own(new THREE.ConeGeometry(0.07, 0.45, 4));
    const flowerGeometry = own(new THREE.SphereGeometry(0.09, 8, 6));
    for (let i = 0; i < 26; i++) {
      const angle = i * 2.399,
        r = 5.1 + (i % 3) * 0.25;
      const blade = mesh(bladeGeometry, grassMat);
      blade.position.set(Math.cos(angle) * r, -0.09, Math.sin(angle) * r);
      blade.rotation.z = Math.sin(angle) * 0.25;
      if (i % 3 === 0) {
        const flower = mesh(flowerGeometry, flowerMat);
        flower.position.copy(blade.position);
        flower.position.y = 0.15;
      }
    }
    const glowTexture = radialTex("rgba(255,232,135,.7)");
    const lights = new THREE.Group();
    scene.add(lights);
    const glowMaterial = own(
      new THREE.SpriteMaterial({
        map: glowTexture,
        color: 0xffd77c,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    for (let i = 0; i < 10; i++) {
      const dot = new THREE.Sprite(glowMaterial);
      dot.position.set(
        Math.sin(i * 2.1) * 5,
        0.6 + (i % 4) * 0.55,
        -2.5 + Math.cos(i * 2.1) * 2.6,
      );
      dot.scale.setScalar(0.14);
      dot.userData.home = dot.position.clone();
      lights.add(dot);
    }
    var buddy = new THREE.Group();
    buddy.position.set(-4.7, 1.15, -1.3);
    scene.add(buddy);
    var bWhite = new THREE.MeshStandardMaterial({
      color: 0xe8f4f4,
      roughness: 0.35,
      metalness: 0.25,
    });
    var bRed = new THREE.MeshStandardMaterial({
      color: 0xff7a59,
      roughness: 0.45,
      metalness: 0.1,
    });
    var bBody = new THREE.Mesh(new THREE.SphereGeometry(0.75, 32, 32), bWhite);
    bBody.scale.set(1, 0.85, 0.9);
    buddy.add(bBody);
    var bBelt = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.08, 16, 48),
      bRed,
    );
    bBelt.rotation.x = Math.PI / 2;
    bBelt.position.y = -0.05;
    buddy.add(bBelt);
    var bHead = new THREE.Mesh(new THREE.SphereGeometry(0.55, 32, 32), bWhite);
    bHead.position.y = 1.05;
    buddy.add(bHead);
    var bVisor = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 24, 24),
      new THREE.MeshBasicMaterial({ color: 0x0b2038 }),
    );
    bVisor.scale.set(1.25, 0.8, 0.5);
    bVisor.position.set(0, 1.12, 0.4);
    buddy.add(bVisor);
    var bSmile = new THREE.Mesh(
      new THREE.TorusGeometry(0.11, 0.022, 10, 24, Math.PI),
      new THREE.MeshBasicMaterial({ color: 0x0b2038 }),
    );
    bSmile.position.set(0, 1.0, 0.5);
    bSmile.rotation.z = Math.PI;
    buddy.add(bSmile);
    var bCheekMat = new THREE.MeshBasicMaterial({ color: 0xff9a7a });
    var bCheekL = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 12, 12),
      bCheekMat,
    );
    bCheekL.position.set(-0.33, 1.02, 0.44);
    buddy.add(bCheekL);
    var bCheekR = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 12, 12),
      bCheekMat,
    );
    bCheekR.position.set(0.33, 1.02, 0.44);
    buddy.add(bCheekR);
    var bEarL = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), bRed);
    bEarL.position.set(-0.56, 1.05, 0);
    buddy.add(bEarL);
    var bEarR = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), bRed);
    bEarR.position.set(0.56, 1.05, 0);
    buddy.add(bEarR);
    var bArmL = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.11, 0.55, 16),
      bWhite,
    );
    bArmL.position.set(-0.72, 0.15, 0);
    bArmL.rotation.z = 0.35;
    buddy.add(bArmL);
    var bArmR = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.11, 0.55, 16),
      bWhite,
    );
    bArmR.position.set(0.72, 0.15, 0);
    bArmR.rotation.z = -0.35;
    buddy.add(bArmR);
    var bHandL = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), bRed);
    bHandL.position.set(-0.85, -0.15, 0);
    buddy.add(bHandL);
    var bHandR = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), bRed);
    bHandR.position.set(0.85, -0.15, 0);
    buddy.add(bHandR);
    var bFlame = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: radialTex("rgba(150,230,255,0.9)"),
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    bFlame.position.set(0, -0.95, 0);
    bFlame.scale.set(1.3, 0.7, 1);
    buddy.add(bFlame);
    var bAnt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8),
      bRed,
    );
    bAnt.position.y = 1.85;
    buddy.add(bAnt);
    var bStar = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: radialTex("rgba(255,240,150,1)"),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    bStar.position.y = 2.15;
    bStar.scale.set(0.5, 0.5, 1);
    buddy.add(bStar);
    var eyeWhite = new THREE.MeshBasicMaterial({ color: 0xffffff });
    var eyeDark = new THREE.MeshBasicMaterial({ color: 0x10203a });
    function makeEye(ex) {
      var g = new THREE.Group();
      g.position.set(ex, 1.12, 0.5);
      g.add(new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 16), eyeWhite));
      var pup = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), eyeDark);
      pup.position.z = 0.12;
      g.add(pup);
      buddy.add(g);
      return { group: g, pupil: pup };
    }
    makeEye(-0.22);
    makeEye(0.22);
    buddy.traverse((object) => {
      if (object.geometry) {
        own(object.geometry);
        object.castShadow = true;
      }
      if (object.material) own(object.material);
    });
    const appleGeometry = own(new THREE.SphereGeometry(0.38, 20, 14));
    const stemGeometry = own(new THREE.CylinderGeometry(0.035, 0.045, 0.19, 8));
    const leafGeometry = own(new THREE.SphereGeometry(0.14, 12, 8));
    const stemMat = material("#806044"),
      leafMat = material("#346f45");
    const coral = material("#f4775b", { roughness: 0.3 }),
      blue = material("#65b3cc", { roughness: 0.3 });
    const trayGeometry = own(new THREE.CylinderGeometry(1, 1, 0.1, 48));
    const trayMats = [material("#e8b78c"), material("#87bfc2")];
    const trays = [
      mesh(trayGeometry, trayMats[0]),
      mesh(trayGeometry, trayMats[1]),
    ];
    trays.forEach((tray) => (tray.receiveShadow = true));
    const cubeShape = new THREE.Shape();
    const h = 0.105,
      r = 0.025;
    cubeShape.moveTo(-h + r, -h);
    cubeShape.lineTo(h - r, -h);
    cubeShape.quadraticCurveTo(h, -h, h, -h + r);
    cubeShape.lineTo(h, h - r);
    cubeShape.quadraticCurveTo(h, h, h - r, h);
    cubeShape.lineTo(-h + r, h);
    cubeShape.quadraticCurveTo(-h, h, -h, h - r);
    cubeShape.lineTo(-h, -h + r);
    cubeShape.quadraticCurveTo(-h, -h, -h + r, -h);
    const unitGeometry = own(
      new THREE.ExtrudeGeometry(cubeShape, {
        depth: 0.21,
        bevelEnabled: true,
        bevelSize: 0.025,
        bevelThickness: 0.025,
        bevelSegments: 3,
        steps: 1,
        curveSegments: 4,
      }),
    );
    unitGeometry.translate(0, 0, -0.105);
    const tenMaterials = [
      material("#edb346", { roughness: 0.3, metalness: 0.12 }),
      material("#53a8ca", { roughness: 0.3, metalness: 0.12 }),
    ];
    const oneMaterials = [
      material("#fff0ba", { roughness: 0.28 }),
      material("#b8eff1", { roughness: 0.28 }),
    ];
    const ghostMaterial = material("#627f83", {
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    const roundGroup = new THREE.Group();
    scene.add(roundGroup);
    let objects = [],
      roundResources = [],
      round = null,
      width = 0,
      height = 0,
      raf = 0,
      deadline = 0,
      lastFrame = 0,
      motion = true,
      lost = false,
      disposed = false,
      waveStart = -Infinity,
      transitionStart = -Infinity;
    const ray = new THREE.Raycaster(),
      pointer = new THREE.Vector2(),
      position = new THREE.Vector3();
    let press = null,
      orbit = -0.28;
    function clearRound() {
      roundGroup.clear();
      objects = [];
      roundResources.forEach((r) => r.dispose());
      roundResources = [];
    }
    function numberTexture(number, color) {
      const c = document.createElement("canvas");
      c.width = c.height = 256;
      const ctx = c.getContext("2d");
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 256, 256);
      const gradient = ctx.createLinearGradient(0, 0, 0, 256);
      gradient.addColorStop(0, "#ffffff60");
      gradient.addColorStop(1, "#ffffff00");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = "#ffffffa0";
      ctx.lineWidth = 6;
      ctx.strokeRect(13, 13, 230, 230);
      ctx.font = "800 170px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#143d40";
      ctx.fillText(number, 128, 143);
      const texture = new THREE.CanvasTexture(c);
      texture.encoding = THREE.sRGBEncoding;
      roundResources.push(texture);
      return texture;
    }
    function setRound(next) {
      const previous = new Map();
      if (next.mode === "build" && round === next)
        for (const object of objects) {
          if (object.mesh.userData.unitIndex !== undefined)
            previous.set(
              object.mesh.userData.unitIndex,
              object.mesh.position.clone(),
            );
        }
      clearRound();
      transitionStart = performance.now();
      round = next;
      waveStart = -Infinity;
      if (next.tiles) {
        next.choices.forEach((number, index) => {
          const palette = ["#e4f1df", "#ffe2a0", "#f8bda5"];
          const sides = new THREE.MeshStandardMaterial({
            color: new THREE.Color(palette[index]).convertSRGBToLinear(),
            roughness: 0.4,
          });
          const front = new THREE.MeshStandardMaterial({
            map: numberTexture(number, palette[index]),
            roughness: 0.45,
          });
          const geometry = new THREE.BoxGeometry(1.2, 1.3, 0.55);
          roundResources.push(sides, front, geometry);
          const block = new THREE.Mesh(geometry, [
            sides,
            sides,
            sides,
            sides,
            front,
            sides,
          ]);
          block.position.set((index - 1) * 1.65, 0.58, 0.25);
          block.rotation.y = -0.1 * (index - 1);
          block.castShadow = true;
          block.userData.id = "answer:" + number;
          roundGroup.add(block);
          objects.push({
            id: block.userData.id,
            mesh: block,
            home: block.position.clone(),
            index,
            group: 0,
          });
        });
      } else if (next.blocks || next.mode === "build") {
        const quantities =
          next.mode === "build"
            ? [{ value: next.built, group: 0 }]
            : next.mode === "sub"
              ? [
                  { value: next.answer, group: 0 },
                  { value: next.b, group: 1, ghost: true },
                ]
              : next.grouped
                ? [
                    { value: next.a, group: 0 },
                    { value: next.b, group: 1 },
                  ]
                : [{ value: next.answer, group: 0 }];
        const paired = quantities.length === 2;
        quantities.forEach((q) => {
          const offset = paired ? (q.group === 0 ? -1.75 : 1.75) : 0;
          const tens = Math.floor(q.value / 10),
            ones = q.value % 10;
          function cube(x, z, kind, index) {
            const unit = mesh(
              unitGeometry,
              q.ghost
                ? ghostMaterial
                : kind === "ten"
                  ? tenMaterials[q.group]
                  : oneMaterials[q.group],
              roundGroup,
            );
            unit.position.set(offset + x, 0.05, z);
            unit.castShadow = !q.ghost;
            const unitIndex = kind === "ten" ? index : tens * 10 + index;
            unit.userData.unitIndex = unitIndex;
            unit.userData.quantity = { group: q.group, kind, ghost: !!q.ghost };
            objects.push({
              id: `block:${q.group}:${kind}:${index}`,
              from:
                next.mode === "build"
                  ? previous.get(unitIndex) ||
                    unit.position.clone().add(new THREE.Vector3(0, 0.7, 0))
                  : null,
              mesh: unit,
              home: unit.position.clone(),
              index,
              group: q.group,
            });
          }
          for (let t = 0; t < tens; t++)
            for (let n = 0; n < 10; n++)
              cube(
                (n - 4.5) * 0.28,
                (t - (Math.max(1, tens) - 1) / 2) * 0.4 - 0.5,
                "ten",
                t * 10 + n,
              );
          for (let n = 0; n < ones; n++)
            cube(
              ((n % 5) - 2) * 0.34,
              1.5 + Math.floor(n / 5) * 0.36,
              "one",
              n,
            );
        });
      } else {
        const groups = next.grouped
          ? [
              next.items.filter((i) => i.group === 0),
              next.items.filter((i) => i.group === 1),
            ]
          : [next.items];
        groups.forEach((items, side) => {
          const columns = next.grouped
            ? 2
            : Math.min(5, items.length > 5 ? 5 : 3);
          const rows = Math.ceil(items.length / columns);
          items.forEach((item, index) => {
            const apple = new THREE.Group(),
              body = mesh(
                appleGeometry,
                item.group === 1 ? blue : coral,
                apple,
              );
            body.scale.set(1, 0.9, 1);
            body.castShadow = true;
            const stem = mesh(stemGeometry, stemMat, apple);
            stem.position.set(0, 0.38, 0);
            stem.rotation.z = -0.15;
            const leaf = mesh(leafGeometry, leafMat, apple);
            leaf.position.set(0.12, 0.38, 0);
            leaf.scale.set(1.35, 0.28, 0.6);
            leaf.rotation.z = 0.3;
            const row = Math.floor(index / columns),
              col = index % columns,
              lastCount = Math.min(columns, items.length - row * columns);
            const x =
              (next.grouped ? (side === 0 ? -1.65 : 1.65) : 0) +
              (col - (lastCount - 1) / 2) * (next.grouped ? 1.3 : 1.22);
            const z =
              (row - (rows - 1) / 2) * (next.grouped ? 2.2 : 2.1) + 0.55;
            apple.position.set(x, 0.2, z);
            apple.rotation.y = index * 0.4;
            apple.userData.id = item.id;
            roundGroup.add(apple);
            objects.push({
              id: item.id,
              mesh: apple,
              home: apple.position.clone(),
              index,
              group: item.group,
              item,
            });
          });
        });
      }
      update(next);
    }
    function update(next) {
      round = next;
      for (const object of objects) {
        const item = next.items.find((i) => i.id === object.id);
        if (item) {
          object.item = item;
          object.mesh.visible = !item.removed;
          object.mesh.scale.setScalar(item.counted ? 1.08 : 1);
        }
      }
      layout(false);
      kick(650);
    }
    function pose(now = performance.now()) {
      const narrow = width < 600;
      buddy.position.set(
        narrow
          ? round?.grouped || (!round?.tiles && round?.items.length > 5)
            ? 0
            : 2.3
          : -4.7,
        0.55,
        narrow ? -2.1 : -0.25,
      );
      if (
        narrow &&
        height < 200 &&
        (round?.blocks || round?.mode === "build")
      ) {
        const paired = round?.grouped || round?.mode === "sub";
        buddy.position.set(paired ? 0 : 2.2, 0.1, paired ? -1.7 : -0.65);
      }
      buddy.scale.setScalar(
        narrow
          ? height < 200 && (round?.blocks || round?.mode === "build")
            ? 0.35
            : 0.58
          : 0.86,
      );
      const waving = motion && !lost && now - waveStart < 900;
      const w = waving ? Math.sin(((now - waveStart) / 900) * Math.PI) : 0;
      buddy.rotation.set(
        0,
        narrow ? -0.25 : 0.22,
        waving ? Math.sin((now - waveStart) / 90) * 0.12 * w : 0,
      );
      bArmR.rotation.z = -0.35 - 1.9 * w;
      bHandR.position.set(0.85 - 0.65 * w, -0.15 + 1.05 * w, 0);
      const target = new THREE.Vector3(0, 0.15, 0.1);
      let viewWidth = narrow
        ? round?.blocks && (round?.grouped || round?.mode === "sub")
          ? 8.4
          : 7.2
        : 12.6;
      if (round?.blocks || round?.mode === "build")
        viewWidth = Math.max(
          viewWidth,
          ((round?.grouped || round?.mode === "sub" ? 5.2 : 4.6) * width) /
            height,
        );
      const viewHeight = viewWidth / (width / height);
      camera.left = -viewWidth / 2;
      camera.right = viewWidth / 2;
      camera.top = viewHeight / 2;
      camera.bottom = -viewHeight / 2;
      camera.updateProjectionMatrix();
      const distance = 12;
      const teachingBlocks = round?.blocks || round?.mode === "build";
      const elevation = teachingBlocks ? 0.68 : 0.61;
      const azimuth = teachingBlocks ? orbit : 0;
      camera.position
        .set(
          Math.sin(azimuth) * Math.cos(elevation) * distance,
          Math.sin(elevation) * distance,
          Math.cos(azimuth) * Math.cos(elevation) * distance,
        )
        .add(target);
      camera.lookAt(target);
      const blocks = round?.blocks || round?.mode === "build";
      const paired = round?.grouped || (blocks && round?.mode === "sub");
      trays.forEach((tray, index) => {
        tray.visible = !round?.tiles && (paired || index === 0);
        tray.position.set(
          paired ? (index === 0 ? -1.75 : 1.75) : 0,
          -0.23,
          0.55,
        );
        tray.scale.set(
          paired ? 1.55 : 3.3,
          1,
          blocks
            ? 2.6
            : round?.grouped
              ? Math.max(
                  2.3,
                  (Math.ceil(Math.max(round.a, round.b) / 2) - 1) * 1.1 + 0.8,
                )
              : 2.1,
        );
      });
      objects.forEach((object) => {
        const time = motion
          ? Math.max(0, Math.min(1, (now - transitionStart) / 420))
          : 1;
        const eased = 1 - Math.pow(1 - time, 3);
        if (object.from)
          object.mesh.position.lerpVectors(object.from, object.home, eased);
        else object.mesh.position.copy(object.home);
        const progress = motion
          ? Math.max(0, Math.min(1, (deadline - now) / 650))
          : 0;
        if (object.item?.counted && !object.item.removed)
          object.mesh.position.y += Math.sin(progress * Math.PI) * 0.13;
      });
      lights.children.forEach((dot, index) => {
        dot.position.copy(dot.userData.home);
        if (motion) dot.position.y += Math.sin(now / 600 + index) * 0.08;
      });
    }
    function project() {
      const points = objects
        .filter((o) => o.mesh.visible)
        .map((o) => {
          o.mesh.getWorldPosition(position);
          position.project(camera);
          return {
            id: o.id,
            x: ((position.x + 1) * width) / 2,
            y: ((1 - position.y) * height) / 2,
          };
        });
      callbacks.onLayout(points);
    }
    function paint(now = performance.now()) {
      if (disposed || lost || document.hidden) return;
      pose(now);
      scene.updateMatrixWorld(true);
      camera.updateMatrixWorld();
      renderer.render(scene, camera);
      project();
    }
    function frame(now) {
      raf = 0;
      if (disposed || lost || document.hidden) return;
      if (now - lastFrame >= 1000 / 30) {
        lastFrame = now;
        paint(now);
      }
      if (motion && now < deadline) raf = requestAnimationFrame(frame);
    }
    function kick(duration = 0) {
      if (disposed || lost || document.hidden) return;
      deadline = Math.max(
        deadline,
        performance.now() + (motion ? duration : 0),
      );
      paint();
      if (motion && duration && !raf) raf = requestAnimationFrame(frame);
    }
    function suspend() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      deadline = 0;
      waveStart = -Infinity;
      transitionStart = -Infinity;
      press = null;
    }
    function layout(renderNow = true) {
      const box = container.getBoundingClientRect();
      const nextWidth = Math.max(1, box.width),
        nextHeight = Math.max(1, box.height);
      if (nextWidth !== width || nextHeight !== height) {
        width = nextWidth;
        height = nextHeight;
        renderer.setSize(width, height, false);
      }
      if (renderNow) paint();
    }
    // The thing under his finger, by its shape; just beside it, the one within 10 points.
    const thingAt = (event) => {
      const rect = canvas.getBoundingClientRect();
      for (const [dx, dy] of [[0, 0], [10, 0], [-10, 0], [0, 10], [0, -10], [7, 7], [-7, 7], [7, -7], [-7, -7]]) {
        pointer.set(((event.clientX + dx - rect.left) / rect.width) * 2 - 1, (-(event.clientY + dy - rect.top) / rect.height) * 2 + 1);
        ray.setFromCamera(pointer, camera);
        let object = ray.intersectObjects(roundGroup.children, true)[0]?.object;
        while (object && !object.userData.id && object.parent !== roundGroup) object = object.parent;
        if (object?.userData.id) return object.userData.id;
      }
      return null;
    };
    canvas.style.touchAction = "none"; // A finger on the scene never scrolls the page.
    globalThis.Pull?.quiet(canvas); // Nor zooms it or leads back. Only the scene: the page itself may still be long.
    canvas.addEventListener("pointerdown", (event) => {
      // A thumb that only lies there does not keep his other finger from anything.
      if (event.button !== 0 || (press && (press.moved || !(event.timeStamp - press.since >= 300))) || (event.pointerType === "touch" && Math.max(event.width, event.height) > 110)) return;
      press = {
        since: event.timeStamp,
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        orbit,
        held: !!thingAt(event), // A finger on a block or a fruit is that thing's: only a pull at the room turns the room.
      };
      if (round?.blocks || round?.mode === "build")
        canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener("pointermove", (event) => {
      if (press?.id === event.pointerId) press.moved ||= Math.hypot(event.clientX - press.x, event.clientY - press.y) >= 9;
      if (
        !press ||
        press.id !== event.pointerId ||
        press.held ||
        lost ||
        !(round?.blocks || round?.mode === "build")
      )
        return;
      orbit = Math.max(
        -0.5,
        Math.min(0.5, press.orbit + (event.clientX - press.x) * 0.004),
      );
      kick();
    });
    canvas.addEventListener("pointerup", (event) => {
      if (!press || press.id !== event.pointerId) return;
      const distance = Math.hypot(
        event.clientX - press.x,
        event.clientY - press.y,
      );
      press = null;
      if (distance > 14 || lost) return;
      const id = thingAt(event);
      if (id) return callbacks.onTap(id);
      if (ray.intersectObjects(buddy.children, true).length) wave();
    });
    const gone = (event) => press?.id === event.pointerId && (press = null);
    canvas.addEventListener("pointercancel", gone);
    canvas.addEventListener("lostpointercapture", gone);
    canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      if (disposed) return;
      lost = true;
      suspend();
      callbacks.onStatus(
        "fallback",
        "The meadow is resting. Keep playing below.",
      );
    });
    canvas.addEventListener("webglcontextrestored", () => {
      if (disposed) return;
      lost = false;
      callbacks.onStatus("ready");
      update(round);
    });
    function wave() {
      waveStart = performance.now();
      kick(900);
    }
    const resize = new ResizeObserver(layout);
    resize.observe(container);
    const visibility = () => {
      if (document.hidden) suspend();
      else kick();
    };
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("blur", suspend);
    layout();
    callbacks.onStatus("ready");
    return {
      setRound,
      update,
      resetView() {
        orbit = -0.28;
        suspend();
        kick();
      },
      get stats() {
        const units = objects.filter((o) => o.mesh.userData.quantity);
        return {
          units: units.length,
          tens:
            units.filter((o) => o.mesh.userData.quantity.kind === "ten")
              .length / 10,
          ones: units.filter((o) => o.mesh.userData.quantity.kind === "one")
            .length,
          orbit,
          framePending: !!raf,
        };
      },
      wave,
      setMotion(value) {
        motion = value;
        suspend();
        kick();
      },
      paint(index) {
        const palettes = [
          ["#e8f4f4", "#ff7a59"],
          ["#d8ecf5", "#2e9fc3"],
          ["#e6ddf5", "#8a5fd0"],
          ["#fdf3d8", "#e8a13a"],
        ];
        const colors = palettes[index] || palettes[0];
        bWhite.color.set(colors[0]).convertSRGBToLinear();
        bRed.color.set(colors[1]).convertSRGBToLinear();
        kick(500);
      },
      get lost() {
        return lost;
      },
      dispose() {
        disposed = true;
        suspend();
        resize.disconnect();
        document.removeEventListener("visibilitychange", visibility);
        window.removeEventListener("blur", suspend);
        clearRound();
        resources.forEach((r) => r.dispose());
        sunlight.shadow.map?.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
        canvas.remove();
      },
    };
  }
})();
