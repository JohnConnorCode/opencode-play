/* Retina card art rendered from local geometry and the licensed body atlas. */
const fs = require("node:fs");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
(async () => {
  const origin = process.argv[2] || "http://127.0.0.1:8088";
  const browser = await chromium.launch({
    headless: true,
    args: ["--single-process", "--no-zygote", "--disable-gpu"],
  });
  const context = await browser.newContext({
    viewport: { width: 1100, height: 850 },
    deviceScaleFactor: 2,
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  const save = (name, data) => {
    fs.writeFileSync(
      `models/previews/home-${name}.png`,
      Buffer.from(data.split(",")[1], "base64"),
    );
    console.log("Rendered", name);
  };
  try {
    await page.route(origin + "/preview-art", (route) =>
      route.fulfill({
        contentType: "text/html",
        body: "<!doctype html><title>Card art</title>",
      }),
    );
    await page.goto(origin + "/preview-art");
    await page.addScriptTag({ url: origin + "/vendor/three-r128.min.js" });
    for (const kind of ["words", "math", "solar", "earth", "nebula"]) {
      const data = await page.evaluate(async (kind) => {
        const T = window.THREE;
        const scene = new T.Scene();
        const camera = new T.PerspectiveCamera(36, 512 / 320, 0.1, 50);
        camera.position.set(0, 0.8, 7.6);
        camera.lookAt(0, 0, 0);
        const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setSize(512, 320);
        renderer.setPixelRatio(2);
        renderer.outputEncoding = T.sRGBEncoding;
        renderer.toneMapping = T.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.05;
        scene.add(new T.HemisphereLight(0xddefff, 0x202c52, 0.65));
        const key = new T.DirectionalLight(0xfff0df, 1.25);
        key.position.set(-3, 5, 5);
        scene.add(key);
        const rim = new T.DirectionalLight(0x8fcfff, 0.65);
        rim.position.set(4, 1, -2);
        scene.add(rim);
        const material = (color) =>
          new T.MeshStandardMaterial({
            color: new T.Color(color).convertSRGBToLinear(),
            roughness: 0.35,
            metalness: 0.1,
          });
        const sphere = (radius, color, x, y, z = 0) => {
          const mesh = new T.Mesh(
            new T.SphereGeometry(radius, 80, 48),
            material(color),
          );
          mesh.position.set(x, y, z);
          scene.add(mesh);
          return mesh;
        };
        function label(text, color = "#ffffff") {
          const canvas = document.createElement("canvas");
          canvas.width = canvas.height = 256;
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = color;
          ctx.font = "800 175px 'Avenir Next', sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(text, 128, 140);
          const texture = new T.CanvasTexture(canvas);
          texture.encoding = T.sRGBEncoding;
          return new T.MeshBasicMaterial({
            map: texture,
            transparent: true,
            depthWrite: false,
          });
        }
        if (kind === "words") {
          camera.position.set(0, 0.8, 6.4);
          camera.lookAt(0, 0, 0);
          const shape = new T.Shape(),
            w = 0.92,
            h = 1.05,
            r = 0.12;
          shape.moveTo(-w / 2 + r, -h / 2);
          shape.lineTo(w / 2 - r, -h / 2);
          shape.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
          shape.lineTo(w / 2, h / 2 - r);
          shape.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
          shape.lineTo(-w / 2 + r, h / 2);
          shape.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
          shape.lineTo(-w / 2, -h / 2 + r);
          shape.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
          const geometry = new T.ExtrudeGeometry(shape, {
            depth: 0.38,
            bevelEnabled: true,
            bevelSize: 0.055,
            bevelThickness: 0.055,
            bevelSegments: 5,
            steps: 1,
            curveSegments: 10,
          });
          ["A", "B", "C"].forEach((text, i) => {
            const group = new T.Group();
            group.position.set((i - 1) * 1.19, i === 1 ? 0.2 : -0.1, 0);
            group.rotation.set(-0.1, -0.25 + i * 0.2, (i - 1) * -0.13);
            group.add(
              new T.Mesh(geometry, material([0x55beee, 0xffbb59, 0xf185a2][i])),
            );
            const face = new T.Mesh(
              new T.PlaneGeometry(0.82, 0.92),
              label(text),
            );
            face.position.z = 0.441;
            group.add(face);
            scene.add(group);
          });
        } else if (kind === "math") {
          camera.position.set(0, 0.5, 6.8);
          camera.lookAt(0, 0, 0);
          [0x75d5b2, 0xffc97d, 0x9da9f7].forEach((color, i) => {
            const ball = sphere(
              0.61,
              color,
              (i - 1) * 1.28,
              i === 1 ? 0.3 : -0.12,
              i === 1 ? 0.08 : 0,
            );
            const digit = new T.Mesh(
              new T.PlaneGeometry(0.78, 0.78),
              label(String(i + 1), "#183e48"),
            );
            digit.position.z = 0.62;
            ball.add(digit);
          });
          for (let i = 0; i < 5; i++)
            sphere(0.11, 0xade9c8, (i - 2) * 0.35, -0.96, 0.2);
        } else if (kind === "earth") {
          const texture = await new T.TextureLoader().loadAsync(
            "/textures/earth-day-hires.jpg",
          );
          texture.encoding = T.sRGBEncoding;
          const earth = new T.Mesh(
            new T.SphereGeometry(1.27, 128, 80),
            new T.MeshStandardMaterial({
              map: texture,
              roughness: 0.7,
              metalness: 0,
            }),
          );
          earth.rotation.y = -1.7;
          earth.rotation.z = 0.15;
          scene.add(earth);
          key.intensity = 2;
          camera.position.set(0, 0.1, 7.4);
          camera.lookAt(0, 0, 0);
          const clouds = await new T.TextureLoader().loadAsync(
            "/textures/earth-clouds.png",
          );
          earth.add(
            new T.Mesh(
              new T.SphereGeometry(1.285, 96, 64),
              new T.MeshStandardMaterial({
                map: clouds,
                transparent: true,
                opacity: 0.38,
                depthWrite: false,
              }),
            ),
          );
        } else if (kind === "solar") {
          const canvas = document.createElement("canvas");
          canvas.width = 512;
          canvas.height = 256;
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#d9b385";
          ctx.fillRect(0, 0, 512, 256);
          for (let y = 0; y < 256; y += 2) {
            ctx.fillStyle = `rgba(${Math.sin(y * 0.22) > 0 ? "133,90,60" : "255,224,185"},${0.05 + Math.abs(Math.sin(y * 0.71)) * 0.14})`;
            ctx.fillRect(0, y, 512, 2);
          }
          const texture = new T.CanvasTexture(canvas);
          texture.encoding = T.sRGBEncoding;
          const saturn = sphere(0.91, 0xffffff, 0.36, -0.1);
          saturn.material.map = texture;
          const ring = new T.Mesh(
            new T.RingGeometry(1.2, 1.84, 128),
            new T.MeshStandardMaterial({
              color: 0xeccda8,
              side: T.DoubleSide,
              roughness: 0.8,
              metalness: 0.08,
            }),
          );
          ring.rotation.x = Math.PI * 0.4;
          ring.rotation.y = -0.32;
          ring.rotation.z = 0.16;
          saturn.add(ring);
          sphere(0.4, 0xffac42, -1.63, 0.74, -0.7);
          sphere(0.19, 0x80bad8, 1.65, 0.83, -0.6);
          camera.position.set(0, 0.65, 8.1);
          camera.lookAt(0, 0, 0);
        } else {
          const core = sphere(0.92, 0x4bd6e6, 0, 0);
          core.material.emissive.setHex(0x164878);
          core.material.metalness = 0.6;
          const wire = new T.Mesh(
            new T.SphereGeometry(0.95, 20, 14),
            new T.MeshBasicMaterial({
              color: 0xafefff,
              wireframe: true,
              transparent: true,
              opacity: 0.18,
            }),
          );
          scene.add(wire);
          [1.4, 1.73].forEach((r, i) => {
            const ring = new T.Mesh(
              new T.TorusGeometry(r, 0.038, 12, 140),
              new T.MeshStandardMaterial({
                color: i ? 0xd696ff : 0x88f5ee,
                emissive: i ? 0x512891 : 0x277f86,
                emissiveIntensity: 0.6,
                metalness: 0.4,
                roughness: 0.3,
              }),
            );
            ring.rotation.set(0.65 + i * 0.9, 0.32, -0.25);
            scene.add(ring);
          });
          sphere(0.13, 0xffd485, -1.4, 0.75, 0.3);
          sphere(0.1, 0xdab8ff, 1.57, -0.73, 0.3);
        }
        renderer.render(scene, camera);
        const data = renderer.domElement.toDataURL("image/png");
        scene.traverse((object) => {
          object.geometry?.dispose();
          if (object.material) {
            for (const m of [object.material].flat()) {
              m.map?.dispose();
              m.dispose();
            }
          }
        });
        renderer.dispose();
        renderer.forceContextLoss();
        return data;
      }, kind);
      save(kind, data);
    }
    await page.goto(origin + "/body.html");
    await page.waitForFunction(
      () => window.BodyExplorer?.scene.ready,
      {},
      { timeout: 90000 },
    );
    await page.addStyleTag({
      content:
        "#modelArea{width:512px!important;height:320px!important}.body-stage{width:512px!important}",
    });
    await page.waitForTimeout(200);
    save(
      "body",
      await page.evaluate(() => {
        BodyExplorer.setSystem("all");
        const camera = BodyExplorer.scene.camera;
        camera.position.set(0, 2.2, 7.5);
        camera.lookAt(0, 2.2, 0);
        camera.updateMatrixWorld();
        BodyExplorer.scene.render();
        return document.getElementById("bodyCanvas").toDataURL("image/png");
      }),
    );
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
