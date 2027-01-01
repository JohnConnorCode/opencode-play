// Build-only dependency: meshoptimizer 1.3.0. Browser uses standard, local GLB.
// node scripts/build-body-atlas.mjs /tmp/body-atlas-build /path/to/meshoptimizer/index.js
import fs from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { pathToFileURL } from "node:url";
const [input, optimizer] = process.argv.slice(2);
const { MeshoptSimplifier } = await import(pathToFileURL(optimizer));
await MeshoptSimplifier.ready;
const meta = JSON.parse(fs.readFileSync(path.join(input, "source.json")));
const budget = {
  brain: 125000,
  heart: 65000,
  lungs: 50000,
  liver: 35000,
  skin: 35000,
  bones: 145000,
  muscles: 155000,
  eyes: 12000,
  intestines: 55000,
  pancreas: 15000,
};
const totals = {};
for (const e of meta.entries)
  totals[e.part] = (totals[e.part] || 0) + e.triangles;
const buckets = new Map();
for (const [i, e] of meta.entries.entries()) {
  const pb = fs.readFileSync(path.join(input, `${i}.pos`)),
    ib = fs.readFileSync(path.join(input, `${i}.idx`));
  const positions = new Float32Array(pb.buffer, pb.byteOffset, pb.length / 4);
  let indices = new Uint32Array(ib.buffer, ib.byteOffset, ib.length / 4);
  // Cavities fill the view in the heart lesson. Keep their original detail;
  // all four together contain fewer than 7,000 triangles.
  const ratio =
    e.part === "heart" && e.role === "chamber"
      ? 1
      : Math.min(1, (budget[e.part] || 20000) / totals[e.part]);
  if (ratio < 1 && indices.length > 300)
    [indices] = MeshoptSimplifier.simplify(
      indices,
      positions,
      3,
      Math.max(300, Math.floor((indices.length * ratio) / 3) * 3),
      0.01,
      [],
    );
  const compactIndices = indices.slice();
  const [remap, count] = MeshoptSimplifier.compactMesh(compactIndices);
  const packed = new Float32Array(count * 3);
  for (let j = 0; j < remap.length; j++)
    if (remap[j] !== 0xffffffff)
      packed.set(positions.subarray(j * 3, j * 3 + 3), remap[j] * 3);
  // Preserve the four reference cavities individually so they can be explored.
  const structure =
    e.part === "heart" && e.role === "chamber" ? e.sourceId : "";
  const key = `${e.part}:${e.role}${structure ? `:${structure}` : ""}`;
  if (!buckets.has(key))
    buckets.set(key, {
      part: e.part,
      role: e.role,
      structure,
      chunks: [],
      sources: [],
    });
  buckets.get(key).chunks.push({ positions: packed, indices: compactIndices });
  buckets.get(key).sources.push({ id: e.sourceId, name: e.name });
}
const json = {
  asset: {
    version: "2.0",
    generator: "Aury Body atlas (licensed reference geometry)",
  },
  scene: 0,
  scenes: [{ nodes: [] }],
  nodes: [],
  meshes: [],
  buffers: [{ byteLength: 0 }],
  bufferViews: [],
  accessors: [],
};
const binary = [];
let offset = 0;
function attribute(array, type, componentType, extra = {}) {
  const data = Buffer.from(array.buffer, array.byteOffset, array.byteLength);
  const padding = (4 - (offset % 4)) % 4;
  if (padding) {
    binary.push(Buffer.alloc(padding));
    offset += padding;
  }
  const view =
    json.bufferViews.push({
      buffer: 0,
      byteOffset: offset,
      byteLength: data.length,
    }) - 1;
  binary.push(data);
  offset += data.length;
  return (
    json.accessors.push({
      bufferView: view,
      componentType,
      type,
      count: array.length / (type === "VEC3" ? 3 : 1),
      ...extra,
    }) - 1
  );
}
let triangles = 0;
for (const b of buckets.values()) {
  const count = b.chunks.reduce((n, c) => n + c.positions.length / 3, 0),
    faces = b.chunks.reduce((n, c) => n + c.indices.length, 0);
  const positions = new Float32Array(count * 3),
    indices = count > 65535 ? new Uint32Array(faces) : new Uint16Array(faces);
  let vi = 0,
    ii = 0;
  for (const c of b.chunks) {
    positions.set(c.positions, vi * 3);
    for (const index of c.indices) indices[ii++] = vi + index;
    vi += c.positions.length / 3;
  }
  const normals = new Float32Array(count * 3),
    lo = [Infinity, Infinity, Infinity],
    hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i++) {
    lo[i % 3] = Math.min(lo[i % 3], positions[i]);
    hi[i % 3] = Math.max(hi[i % 3], positions[i]);
  }
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] * 3,
      c = indices[i + 1] * 3,
      d = indices[i + 2] * 3;
    const ux = positions[c] - positions[a],
      uy = positions[c + 1] - positions[a + 1],
      uz = positions[c + 2] - positions[a + 2];
    const vx = positions[d] - positions[a],
      vy = positions[d + 1] - positions[a + 1],
      vz = positions[d + 2] - positions[a + 2];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    for (const p of [a, c, d])
      for (let k = 0; k < 3; k++) normals[p + k] += n[k];
  }
  const packedNormals = new Int8Array(count * 3);
  for (let i = 0; i < count; i++) {
    const n =
      Math.hypot(normals[i * 3], normals[i * 3 + 1], normals[i * 3 + 2]) || 1;
    for (let k = 0; k < 3; k++)
      packedNormals[i * 3 + k] = Math.round((normals[i * 3 + k] / n) * 127);
  }
  const primitive = {
    attributes: {
      POSITION: attribute(positions, "VEC3", 5126, { min: lo, max: hi }),
      NORMAL: attribute(packedNormals, "VEC3", 5120, { normalized: true }),
    },
    indices: attribute(indices, "SCALAR", count > 65535 ? 5125 : 5123),
  };
  const mesh =
    json.meshes.push({ name: `${b.part} ${b.role}`, primitives: [primitive] }) -
    1;
  const node =
    json.nodes.push({
      name: `${b.part}:${b.role}${b.structure ? `:${b.structure}` : ""}`,
      mesh,
      extras: {
        part: b.part,
        role: b.role,
        structure: b.structure,
        sources: b.sources,
      },
    }) - 1;
  json.scenes[0].nodes.push(node);
  triangles += indices.length / 3;
}
json.buffers[0].byteLength = offset;
let jb = Buffer.from(JSON.stringify(json));
jb = Buffer.concat([jb, Buffer.alloc((4 - (jb.length % 4)) % 4, 0x20)]);
let bin = Buffer.concat(binary);
bin = Buffer.concat([bin, Buffer.alloc((4 - (bin.length % 4)) % 4)]);
const header = Buffer.alloc(12);
header.writeUInt32LE(0x46546c67);
header.writeUInt32LE(2, 4);
header.writeUInt32LE(28 + jb.length + bin.length, 8);
const jh = Buffer.alloc(8);
jh.writeUInt32LE(jb.length);
jh.writeUInt32LE(0x4e4f534a, 4);
const bh = Buffer.alloc(8);
bh.writeUInt32LE(bin.length);
bh.writeUInt32LE(0x004e4942, 4);
fs.mkdirSync("models", { recursive: true });
fs.writeFileSync(
  "models/body-atlas.glb",
  Buffer.concat([header, jh, jb, bh, bin]),
);
fs.writeFileSync(
  "models/body-atlas.glb.gz",
  gzipSync(fs.readFileSync("models/body-atlas.glb"), { level: 9 }),
);
meta.triangles = triangles;
meta.drawCalls = buckets.size;
delete meta.entries;
fs.writeFileSync("models/body-atlas.json", JSON.stringify(meta));
console.log(
  `${triangles.toLocaleString()} triangles, ${buckets.size} draw calls, ${(fs.statSync("models/body-atlas.glb").size / 1e6).toFixed(1)} MB GLB`,
);
