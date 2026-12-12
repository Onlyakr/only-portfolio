import { type BufferGeometry, Mesh, Vector3 } from "three";
import { MeshSurfaceSampler } from "three/addons/math/MeshSurfaceSampler.js";

// Every array is indexed by dot, in model units.
export type DotCloud = {
  count: number;
  positions: Float32Array; // xyz
  normals: Float32Array; // xyz
  rand: Float32Array; // one uniform 0..1 seed
  shade: Float32Array; // ridge -1..1, thin 0..1
};

const CANDIDATES_PER_DOT = 5;
// Even density: cap the candidates per voxel so the hair cannot swallow every
// dot, with headroom so the hair keeps some extra texture.
const VOXEL = 0.022;
const HEADROOM = 1.8;
// Depth values look at the candidates within this radius.
const NEIGHBOUR_RADIUS = 0.03;

// Packs a 3D cell index into one number. Model units stay within ±1, so
// 1024 cells per axis around the origin is plenty.
const cellKey = (x: number, y: number, z: number, size: number) =>
  Math.floor(x / size) +
  512 +
  (Math.floor(y / size) + 512) * 1024 +
  (Math.floor(z / size) + 512) * 1048576;

export const sampleDots = (
  geometry: BufferGeometry,
  count: number,
): DotCloud => {
  const sampler = new MeshSurfaceSampler(new Mesh(geometry)).build();

  const total = count * CANDIDATES_PER_DOT;
  const candidates = new Float32Array(total * 3);
  const candidateNormals = new Float32Array(total * 3);
  const position = new Vector3();
  const normal = new Vector3();
  for (let i = 0; i < total; i++) {
    sampler.sample(position, normal);
    position.toArray(candidates, i * 3);
    normal.toArray(candidateNormals, i * 3);
  }

  const chosen = evenlyThinned(candidates, count);

  const cloud: DotCloud = {
    count,
    positions: new Float32Array(count * 3),
    normals: new Float32Array(count * 3),
    rand: new Float32Array(count),
    shade: new Float32Array(count * 2),
  };
  chosen.forEach((candidate, dot) => {
    for (let axis = 0; axis < 3; axis++) {
      cloud.positions[dot * 3 + axis] = candidates[candidate * 3 + axis];
      cloud.normals[dot * 3 + axis] = candidateNormals[candidate * 3 + axis];
    }
    cloud.rand[dot] = Math.random();
  });
  writeShade(cloud, candidates.subarray(0, (total >> 1) * 3));
  return cloud;
};

// Picks `count` candidates with a per-voxel cap, so dense areas thin out.
const evenlyThinned = (candidates: Float32Array, count: number) => {
  const total = candidates.length / 3;
  const voxelOf = new Float64Array(total);
  const perVoxel = new Map<number, number>();
  for (let i = 0; i < total; i++) {
    const key = cellKey(
      candidates[i * 3],
      candidates[i * 3 + 1],
      candidates[i * 3 + 2],
      VOXEL,
    );
    voxelOf[i] = key;
    perVoxel.set(key, (perVoxel.get(key) ?? 0) + 1);
  }

  // The smallest cap whose capped total reaches the headroom target.
  const counts = [...perVoxel.values()];
  const kept = (cap: number) =>
    counts.reduce((sum, n) => sum + Math.min(n, cap), 0);
  const target = Math.min(total, Math.ceil(count * HEADROOM));
  let low = 1;
  let high = counts.reduce((max, n) => Math.max(max, n), 1);
  while (low < high) {
    const mid = (low + high) >> 1;
    if (kept(mid) >= target) high = mid;
    else low = mid + 1;
  }

  const taken = new Map<number, number>();
  const pool: number[] = [];
  for (let i = 0; i < total; i++) {
    const n = taken.get(voxelOf[i]) ?? 0;
    if (n >= low) continue;
    taken.set(voxelOf[i], n + 1);
    pool.push(i);
  }
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
};

// Ridge: how far a dot stands proud of its neighbours along its normal.
// Thin: how sparse its neighbourhood is, high on loose edges.
const writeShade = (cloud: DotCloud, reference: Float32Array) => {
  const R = NEIGHBOUR_RADIUS;
  const grid = new Map<number, number[]>();
  for (let i = 0; i < reference.length / 3; i++) {
    const key = cellKey(
      reference[i * 3],
      reference[i * 3 + 1],
      reference[i * 3 + 2],
      R,
    );
    const cell = grid.get(key);
    if (cell) cell.push(i);
    else grid.set(key, [i]);
  }

  const ridge = new Float32Array(cloud.count);
  const neighbours = new Float32Array(cloud.count);
  for (let dot = 0; dot < cloud.count; dot++) {
    const px = cloud.positions[dot * 3];
    const py = cloud.positions[dot * 3 + 1];
    const pz = cloud.positions[dot * 3 + 2];
    let sx = 0;
    let sy = 0;
    let sz = 0;
    let n = 0;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dz = -1; dz <= 1; dz++) {
          const cell = grid.get(
            cellKey(px + dx * R, py + dy * R, pz + dz * R, R),
          );
          if (!cell) continue;
          for (const i of cell) {
            const ox = reference[i * 3] - px;
            const oy = reference[i * 3 + 1] - py;
            const oz = reference[i * 3 + 2] - pz;
            if (ox * ox + oy * oy + oz * oz > R * R) continue;
            sx += ox;
            sy += oy;
            sz += oz;
            n++;
          }
        }
      }
    }
    neighbours[dot] = n;
    ridge[dot] = n
      ? -(
          sx * cloud.normals[dot * 3] +
          sy * cloud.normals[dot * 3 + 1] +
          sz * cloud.normals[dot * 3 + 2]
        ) /
        n /
        R
      : 0;
  }

  const ridgeScale = quantile(ridge.map(Math.abs), 0.9) || 1;
  const medianCount = quantile(neighbours, 0.5) || 1;
  for (let dot = 0; dot < cloud.count; dot++) {
    cloud.shade[dot * 2] = Math.min(1, Math.max(-1, ridge[dot] / ridgeScale));
    cloud.shade[dot * 2 + 1] = Math.min(
      1,
      Math.max(0, 1 - neighbours[dot] / (0.55 * medianCount)),
    );
  }
};

const quantile = (values: Float32Array, q: number) => {
  const sorted = values.slice().sort();
  return sorted[Math.floor(q * (sorted.length - 1))];
};
