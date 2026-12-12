import { Box3, type BufferGeometry, type Mesh } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

import type { BustSource } from "./bust-source";
import { buildProceduralBust } from "./procedural-bust";

// Model units: faces +Z, Y up, y from -0.95 to 0.95, centred in x and z.
const MODEL_HEIGHT = 1.9;
// Progress guess when the server sends no Content-Length.
const UNKNOWN_SIZE = 1.5e6;

export const loadBust = async (
  source: BustSource,
  onProgress: (progress: number) => void,
): Promise<BufferGeometry> => {
  const geometry =
    source.kind === "glb"
      ? await loadGlb(source.url, onProgress)
      : await buildProceduralBust(onProgress);
  return fitToModelUnits(geometry);
};

const loadGlb = async (url: string, onProgress: (progress: number) => void) => {
  const response = await fetch(url);
  if (!response.ok || !response.body) {
    throw new Error(`Bust request failed: ${response.status} ${url}`);
  }
  const total = Number(response.headers.get("Content-Length")) || 0;
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;
    onProgress(
      total ? received / total : Math.min(0.95, received / UNKNOWN_SIZE),
    );
  }
  const bytes = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }

  const gltf = await new GLTFLoader().parseAsync(bytes.buffer, "");
  gltf.scene.updateMatrixWorld(true);
  let mesh: Mesh | undefined;
  gltf.scene.traverse((object) => {
    if (!mesh && (object as Mesh).isMesh) mesh = object as Mesh;
  });
  if (!mesh) throw new Error(`No mesh in ${url}`);

  const geometry = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
  if (!geometry.getAttribute("normal")) geometry.computeVertexNormals();
  return geometry;
};

const fitToModelUnits = (geometry: BufferGeometry) => {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox ?? new Box3();
  const scale = MODEL_HEIGHT / (box.max.y - box.min.y);
  geometry.translate(
    -(box.min.x + box.max.x) / 2,
    -(box.min.y + box.max.y) / 2,
    -(box.min.z + box.max.z) / 2,
  );
  geometry.scale(scale, scale, scale);
  return geometry;
};
