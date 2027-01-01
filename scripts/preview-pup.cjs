/* Draws the pup's (or the robot's) poses into a picture without a browser: node scripts/preview-pup.cjs out.ppm [robot]
   Plain shading, no shadows. For judging the modelling; the real light is in lesson.js. */
const fs = require("node:fs"), path = require("node:path");
global.window = undefined;
const T = require("../vendor/three-r128.min.js");
global.THREE = T;
new Function("window", fs.readFileSync(path.join(__dirname, "../data/letter-shapes.js"), "utf8"))(globalThis);
const robot = process.argv[3] === "robot", S = require(robot ? "../lesson-robot.js" : "../lesson-scene.js"), W = 460, H = 460, views = robot ? Object.keys(S.robot.POSES) : ["stand", "sit", "nap", "sip", "tap", "letters"], out = Buffer.alloc(W * views.length * H * 3);
const sun = new T.Vector3(-0.45, 0.8, 0.65).normalize(), rim = new T.Vector3(0.8, 0.3, -0.5).normalize();
let faces = 0;
views.forEach((view, n) => {
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, W / H, 0.1, 50), z = new Float32Array(W * H).fill(1e9), px = new Float32Array(W * H * 3);
  const from = S.col("#f6e4c8");
  for (let i = 0; i < W * H; i++) [px[i * 3], px[i * 3 + 1], px[i * 3 + 2]] = [from.r, from.g, from.b];
  if (view === "letters") {
    [..."satpin"].forEach((c, i) => { const l = S.letter(c); l.group.position.set(-1.35 + (i % 3) * 1.35, i < 3 ? 1.75 : 0.45, 0); scene.add(l.group); });
    cam.position.set(0, 2, 8.6);
    cam.lookAt(0, 1.45, 0);
  } else {
    const p = robot ? S.robot() : S.pup();
    p.snap(view);
    if (robot) p.parts = n; // One more part in every picture.
    for (let i = 0; i < 48; i++) p.step(1 / 60);
    p.group.rotation.y = -0.6;
    scene.add(p.group);
    cam.position.set(0, 1.9, 6.6);
    cam.lookAt(0, 0.92, 0);
  }
  scene.updateMatrixWorld(true);
  cam.updateMatrixWorld(true);
  const vp = new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  scene.traverseVisible((m) => {
    if (!m.isMesh) return;
    const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, C = m.material.vertexColors && g.attributes.color, I = g.index, count = I ? I.count : P.count, nm = new T.Matrix3().getNormalMatrix(m.matrixWorld), base = m.material.color, pts = [];
    faces += count / 3;
    for (let i = 0; i < P.count; i++) {
      const v = new T.Vector4(P.getX(i), P.getY(i), P.getZ(i), 1).applyMatrix4(m.matrixWorld).applyMatrix4(vp), q = new T.Vector3(N.getX(i), N.getY(i), N.getZ(i)).applyMatrix3(nm).normalize(), l = 0.42 + 0.16 * q.y + 0.75 * Math.max(0, q.dot(sun)) + 0.2 * Math.max(0, q.dot(rim));
      const c = C ? [C.getX(i), C.getY(i), C.getZ(i)] : [base.r, base.g, base.b];
      pts.push([(v.x / v.w * 0.5 + 0.5) * W, (0.5 - v.y / v.w * 0.5) * H, v.w, c[0] * l, c[1] * l, c[2] * l]);
    }
    for (let i = 0; i < count; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => pts[I ? I.getX(i + k) : i + k]), area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      if (area >= 0) continue; // Seen from behind.
      for (let y = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]))); y <= Math.min(H - 1, Math.max(a[1], b[1], c[1])); y++) for (let x = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]))); x <= Math.min(W - 1, Math.max(a[0], b[0], c[0])); x++) {
        const u = ((b[0] - x) * (c[1] - y) - (b[1] - y) * (c[0] - x)) / area, v = ((c[0] - x) * (a[1] - y) - (c[1] - y) * (a[0] - x)) / area, w = 1 - u - v;
        if (u < 0 || v < 0 || w < 0) continue;
        const d = u * a[2] + v * b[2] + w * c[2], o = y * W + x;
        if (d >= z[o]) continue;
        z[o] = d;
        for (let k = 0; k < 3; k++) px[o * 3 + k] = u * a[3 + k] + v * b[3 + k] + w * c[3 + k];
      }
    }
  });
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let k = 0; k < 3; k++) out[(y * W * views.length + n * W + x) * 3 + k] = Math.max(0, Math.min(255, 255 * Math.pow(Math.max(0, px[(y * W + x) * 3 + k]), 1 / 2.2)));
});
fs.writeFileSync(process.argv[2], Buffer.concat([Buffer.from(`P6\n${W * views.length} ${H}\n255\n`), out]));
console.log("triangles in all", faces);
