/* Local geometry and materials. The experiment controller owns motion and time. */
(function () {
  "use strict";
  window.RollingScene = function (container, onGraphics) {
    if (!window.THREE || !window.RollingPhysics)
      throw new Error("3D is unavailable");
    const T = window.THREE,
      P = window.RollingPhysics,
      floor = 0.16;
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);
    container.replaceChildren(renderer.domElement);
    const scene = new T.Scene(),
      camera = new T.OrthographicCamera(-4, 4, 3, -3, 0.1, 50);
    scene.add(new T.HemisphereLight(0xfffdf3, 0x85755e, 0.7));
    const sun = new T.DirectionalLight(0xfff4dc, 1.05);
    sun.position.set(-2.5, 7, 4);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, {
      left: -5,
      right: 5,
      top: 4,
      bottom: -4,
      near: 0.5,
      far: 18,
    });
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.018;
    scene.add(sun);
    const fill = new T.DirectionalLight(0xdceaf1, 0.35);
    fill.position.set(4, 3, -5);
    scene.add(fill);
    function texture(felt) {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 256;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = felt ? "#83917e" : "#ddbf97";
      ctx.fillRect(0, 0, 256, 256);
      let seed = 81;
      const random = () => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
      };
      if (felt) {
        for (let i = 0; i < 8000; i++) {
          ctx.fillStyle = random() > 0.5 ? "#ffffff22" : "#344f3822";
          ctx.fillRect(random() * 256, random() * 256, 1.3, 1.3);
        }
      } else {
        for (let i = 0; i < 90; i++) {
          const y = random() * 256;
          ctx.strokeStyle = i % 3 ? "#9a734222" : "#ffedca60";
          ctx.lineWidth = 0.6 + random() * 1.1;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.bezierCurveTo(
            80,
            y + random() * 9,
            170,
            y - random() * 8,
            256,
            y + random() * 4,
          );
          ctx.stroke();
        }
      }
      const map = new T.CanvasTexture(canvas);
      map.encoding = T.sRGBEncoding;
      map.wrapS = map.wrapT = T.RepeatWrapping;
      map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      return map;
    }
    const woodMap = texture(false),
      feltMap = texture(true);
    const wood = new T.MeshStandardMaterial({
      map: woodMap,
      roughness: 0.55,
      color: 0xffedcf,
    });
    const side = new T.MeshStandardMaterial({
      map: woodMap,
      roughness: 0.68,
      color: 0xd3ad7c,
    });
    const felt = new T.MeshStandardMaterial({
      map: feltMap,
      roughness: 1,
      color: 0xa7b59d,
    });
    const railMaterial = new T.MeshStandardMaterial({
      color: 0xcfac7d,
      roughness: 0.55,
    });
    function mesh(geometry, material, parent = scene) {
      const item = new T.Mesh(geometry, material);
      item.castShadow = item.receiveShadow = true;
      parent.add(item);
      return item;
    }
    function box(w, h, d, material, x, y, z, parent) {
      const item = mesh(new T.BoxGeometry(w, h, d), material, parent);
      item.position.set(x, y, z);
      return item;
    }
    const platform = box(6.25, 0.22, 2.38, side, 0.28, 0.05, 0);
    const top = box(6.25, 0.025, 2.38, wood, 0.28, 0.148, 0);
    const landing = box(
      2.65,
      0.018,
      2.18,
      felt,
      P.mat + 1.325,
      floor + 0.009,
      0,
    );
    const shadow = mesh(
      new T.PlaneGeometry(20, 20),
      new T.ShadowMaterial({ opacity: 0.13 }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -0.08;
    shadow.castShadow = false;
    const lineMaterial = new T.MeshStandardMaterial({
      color: 0xfdf8ec,
      roughness: 0.8,
    });
    const line = box(
      0.055,
      0.015,
      2.18,
      lineMaterial,
      P.line,
      floor + 0.008,
      0,
    );
    line.castShadow = false;
    for (let i = 0; i < 12; i++) {
      const mark = box(
        0.055,
        0.017,
        0.09,
        railMaterial,
        P.line,
        floor + 0.01,
        -1.01 + i * 0.18,
      );
      mark.castShadow = false;
    }
    const positions = [-0.61, 0.61],
      ramps = new T.Group();
    scene.add(ramps);
    const balls = [0x3185b0, 0xe58c48].map((color, index) => {
      const group = new T.Group();
      scene.add(group);
      mesh(
        new T.SphereGeometry(P.radius, 56, 36),
        new T.MeshPhysicalMaterial({
          color: new T.Color(color).convertSRGBToLinear(),
          roughness: 0.22,
          metalness: 0.04,
          clearcoat: 0.9,
          clearcoatRoughness: 0.18,
        }),
        group,
      );
      const ring = mesh(
        new T.TorusGeometry(P.radius + 0.0006, 0.006, 8, 72),
        new T.MeshStandardMaterial({ color: 0xffefd1, roughness: 0.4 }),
        group,
      );
      ring.rotation.y = Math.PI / 2;
      group.position.z = positions[index];
      return group;
    });
    function label(text, color, z) {
      const canvas = document.createElement("canvas");
      canvas.width = 256;
      canvas.height = 96;
      const ctx = canvas.getContext("2d");
      ctx.font = "700 44px system-ui";
      ctx.fillStyle = color;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, 128, 48);
      const map = new T.CanvasTexture(canvas);
      map.encoding = T.sRGBEncoding;
      const item = new T.Sprite(
        new T.SpriteMaterial({ map, transparent: true, depthTest: false }),
      );
      item.scale.set(0.72, 0.27, 1);
      item.position.set(-2.69, 0.23, z);
      scene.add(item);
    }
    label("Blue", "#2d6c8f", -0.93);
    label("Orange", "#af5d33", 0.95);
    let experiment,
      time = 0,
      above = false,
      lost = false,
      destroyed = false;
    function render() {
      if (!lost && !destroyed && !document.hidden)
        renderer.render(scene, camera);
    }
    function resize() {
      if (destroyed) return;
      const width = Math.max(1, container.clientWidth),
        height = Math.max(1, container.clientHeight),
        aspect = width / height;
      const half = Math.max(2.1, 3.7 / aspect);
      camera.left = -half * aspect;
      camera.right = half * aspect;
      camera.top = half;
      camera.bottom = -half;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      render();
    }
    function view(value) {
      above = value;
      camera.position.set(above ? 0.25 : 2.2, above ? 9 : 5, above ? 3.3 : 7.7);
      camera.lookAt(0.2, 0.33, 0);
      render();
    }
    function configure(next) {
      experiment = next;
      while (ramps.children.length) {
        const item = ramps.children[0];
        item.geometry.dispose();
        ramps.remove(item);
      }
      next.tracks.forEach((lane, index) => {
        const z = positions[index],
          shape = new T.Shape();
        shape.moveTo(-P.run, 0);
        shape.lineTo(0, 0);
        shape.lineTo(-P.run, lane.height);
        shape.closePath();
        const wedge = mesh(
          new T.ExtrudeGeometry(shape, {
            depth: 0.55,
            bevelEnabled: true,
            bevelSize: 0.007,
            bevelThickness: 0.007,
            bevelSegments: 2,
            steps: 1,
          }),
          side,
          ramps,
        );
        wedge.position.set(0, floor, z - 0.275);
        const surface = mesh(
          new T.PlaneGeometry(lane.length, 0.55),
          lane.surface === "felt" ? felt : wood,
          ramps,
        );
        surface.rotation.set(-Math.PI / 2, 0, -lane.angle, "ZYX");
        surface.position.set(-P.run / 2, floor + lane.height / 2 + 0.009, z);
        surface.receiveShadow = true;
        for (const edge of [-0.29, 0.29]) {
          const rail = box(
            lane.length,
            0.04,
            0.035,
            railMaterial,
            -P.run / 2,
            floor + lane.height / 2 + 0.025,
            z + edge,
            ramps,
          );
          rail.rotation.z = -lane.angle;
        }
      });
      paint(time);
    }
    function paint(nextTime) {
      time = nextTime;
      experiment?.tracks.forEach((lane, index) => {
        const point = P.sample(lane, time);
        balls[index].position.set(
          point.x,
          floor +
            point.y +
            (point.x < 0
              ? (0.009 + P.radius * (1 / Math.cos(lane.angle) - 1)) *
                Math.min(1, -point.x / 0.15)
              : 0.018 * Math.max(0, Math.min(1, (point.x - P.mat) / 0.1))),
          positions[index],
        );
        balls[index].rotation.z = point.angle;
      });
      render();
    }
    const canvas = renderer.domElement;
    canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      lost = true;
      onGraphics("unavailable");
    });
    canvas.addEventListener("webglcontextrestored", () => {
      lost = false;
      resize();
      paint(time);
      onGraphics("ready");
    });
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    view(false);
    resize();
    onGraphics("ready");
    return {
      configure,
      paint,
      view,
      get renderer() {
        return renderer;
      },
      get world() {
        return scene;
      },
      get camera() {
        return camera;
      },
      destroy() {
        destroyed = true;
        observer.disconnect();
        scene.traverse((object) => {
          object.geometry?.dispose();
          if (object.material) {
            const materials = Array.isArray(object.material)
              ? object.material
              : [object.material];
            materials.forEach((material) => {
              material.map?.dispose();
              material.dispose();
            });
          }
        });
        renderer.dispose();
        canvas.remove();
      },
    };
  };
})();
