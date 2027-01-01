/* Draws a robot, a place or a thing without a browser: node scripts/look.mjs out.png [size] < views.json
   views: [{ robot: "gus", all: 0…1, t: { legs: 1 }, pose: { shoulderL: [x, y, z] }, yaw, pitch, far, at: [x, y, z], lens, shade }] or { file: "a-try.mjs" } whose default export gives a Group. COLS=2 for two in a row. */
import fs from "node:fs";
import path from "node:path";
import { draw, png, turn } from "./draw.mjs";
import { Euler, PerspectiveCamera, Scene, Vector3 } from "../next/engine/three.js";
import { Robot } from "../next/engine/robot.js";
const [out = "look.png", size = "480"] = process.argv.slice(2), S = +size, views = JSON.parse(fs.readFileSync(0, "utf8"));
await turn();
const t0 = Date.now(), pics = [];
for (const v of views) {
  const scene = new Scene();
  if (v.robot) {
    const spec = (await import(`../next/robots/${v.robot}.js`)).default, r = new Robot(spec);
    Object.assign(r.t, v.all === undefined ? {} : Object.fromEntries(spec.pulls.map((p) => [p, v.all])), v.t);
    for (const [n, a] of Object.entries(v.pose || {})) r.nodes[n].pose.setFromEuler(new Euler(...a.map((x) => (x * Math.PI) / 180)));
    r.shape(); scene.add(r.group);
  }
  if (v.file) scene.add(await (await import(path.resolve(v.file))).default(v));
  const cam = new PerspectiveCamera(v.lens || 30, 1, 0.1, 200), at = new Vector3(...(v.at || [0, 1.2, 0])), yaw = ((v.yaw ?? 30) * Math.PI) / 180, pit = ((v.pitch ?? 12) * Math.PI) / 180, far = v.far || 9;
  cam.position.set(at.x + Math.sin(yaw) * Math.cos(pit) * far, at.y + Math.sin(pit) * far, at.z + Math.cos(yaw) * Math.cos(pit) * far); cam.lookAt(at); cam.updateMatrixWorld(true);
  pics.push(draw(scene, cam, { w: S, h: S, at, half: v.shade || 5, light: v.light || {} }));
}
png(out, pics, +process.env.COLS || 4);
console.log(`${out}: ${pics.map((p) => `${Math.round(p.faces / 1000)}k triangles in ${p.draws} parts`).join(", ")}; ${Date.now() - t0} ms`);
process.exit(0);
