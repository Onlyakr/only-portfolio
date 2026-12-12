import {
  BufferGeometry,
  Float32BufferAttribute,
  SplineCurve,
  Vector2,
  Vector3,
} from "three";
import { ParametricGeometry } from "three/addons/geometries/ParametricGeometry.js";
import { ImprovedNoise } from "three/addons/math/ImprovedNoise.js";

// A placeholder bust of a young man with medium wavy hair, built from solid
// parts. The face stays smooth: the likeness lives in the silhouette and hair.

// --- Proportions. Every length is a multiple of H, the head's height from
// chin to crown without hair, and the chin sits at y = 0. loadBust scales the
// whole mesh to a fixed height, so the torso's length sets how large the head
// appears on screen.

const H = 1;

const HEAD = { y: 0.5 * H, rx: 0.35 * H, ry: 0.5 * H, rz: 0.42 * H };
// Smooth relief on the face, so the cursor light finds a face but no features.
const FACE = { nose: 0.06 * H, brow: 0.018 * H, chin: 0.03 * H };

// Outward depth of the hair over the skull.
const HAIR = {
  base: 0.025 * H,
  crown: 0.075 * H,
  sides: 0.1 * H,
  ends: 0.1 * H,
  back: 0.03 * H,
  part: 0.02 * H,
  // Curtain bangs stand off the forehead, so their cut edge draws a line.
  bangs: 0.08 * H,
  clumps: 0.045 * H,
  strands: 0.032 * H,
};

const NECK = { z: -0.06 * H, rx: 0.19 * H, rz: 0.2 * H, top: 0.2 * H };

// Front view half-width of the shoulders, from the base of the neck down past
// the bottom edge of the view.
const SHOULDER_PROFILE = [
  [0.195, -0.12],
  [0.22, -0.2],
  [0.3, -0.27],
  [0.45, -0.33],
  [0.65, -0.38],
  [0.85, -0.42],
  [1.0, -0.46],
  [1.12, -0.52],
  [1.2, -0.6],
  [1.25, -0.74],
  [1.27, -1.0],
  [1.27, -1.4],
  [1.26, -1.95],
] as const;
const TORSO_Z = -0.05 * H;
// Half-depth of the torso in front of and behind TORSO_Z, by height. Thin at
// the collarbones, fuller over the chest and upper back.
const TORSO_FRONT = [
  [-2.2, 0.38],
  [-0.9, 0.38],
  [-0.55, 0.31],
  [-0.34, 0.22],
  [-0.2, 0.17],
] as const;
const TORSO_BACK = [
  [-2.2, 0.4],
  [-0.8, 0.4],
  [-0.45, 0.33],
  [-0.26, 0.24],
  [-0.2, 0.2],
] as const;

// A short stand around the base of the neck, lower at the throat.
const COLLAR = {
  z: NECK.z,
  rx: NECK.rx + 0.04 * H,
  rz: NECK.rz + 0.04 * H,
  gap: 0.6,
  bottom: -0.4 * H,
  front: -0.27 * H,
  back: -0.17 * H,
};

// --- Helpers.

// A solid piece of the bust: its outer surfaces, and a test for points inside
// it. A surface triangle inside another part is hidden, so it gets dropped and
// cannot glow through.
type Part = {
  surfaces: BufferGeometry[];
  contains: (p: Vector3) => boolean;
};

type SurfaceFn = (u: number, v: number, out: Vector3) => void;

const TAU = Math.PI * 2;
const noise = new ImprovedNoise();

const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

const lerpTable = (
  table: readonly (readonly [number, number])[],
  x: number,
) => {
  for (let i = 1; i < table.length; i++) {
    const [x1, y1] = table[i];
    if (x <= x1) {
      const [x0, y0] = table[i - 1];
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
  }
  return table[table.length - 1][1];
};

// A parametric surface with normals turned away from `core`, a point inside.
const surface = (
  fn: SurfaceFn,
  slices: number,
  stacks: number,
  core: Vector3,
) => {
  const geometry = new ParametricGeometry(fn, slices, stacks).toNonIndexed();
  geometry.deleteAttribute("uv");
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  let facing = 0;
  for (let i = 0; i < position.count; i++) {
    facing +=
      normal.getX(i) * (position.getX(i) - core.x) +
      normal.getY(i) * (position.getY(i) - core.y) +
      normal.getZ(i) * (position.getZ(i) - core.z);
  }
  if (facing < 0) {
    const array = normal.array as Float32Array;
    for (let i = 0; i < array.length; i++) array[i] = -array[i];
  }
  return geometry;
};

const keepTriangles = (
  geometry: BufferGeometry,
  keep: (centroid: Vector3) => boolean,
) => {
  const position = geometry.getAttribute("position").array as Float32Array;
  const normal = geometry.getAttribute("normal").array as Float32Array;
  const positions: number[] = [];
  const normals: number[] = [];
  const centroid = new Vector3();
  for (let i = 0; i < position.length; i += 9) {
    centroid.set(
      (position[i] + position[i + 3] + position[i + 6]) / 3,
      (position[i + 1] + position[i + 4] + position[i + 7]) / 3,
      (position[i + 2] + position[i + 5] + position[i + 8]) / 3,
    );
    if (!keep(centroid)) continue;
    for (let j = i; j < i + 9; j++) {
      positions.push(position[j]);
      normals.push(normal[j]);
    }
  }
  return withAttributes(positions, normals);
};

const withAttributes = (
  positions: ArrayLike<number>,
  normals: ArrayLike<number>,
) => {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  return geometry;
};

// u runs around the vertical axis starting at the front (+z), v from top to
// bottom. The poles are nudged off so no triangle degenerates.
const sphereDirection = (u: number, v: number, out: Vector3) => {
  const polar = Math.PI * (0.004 + 0.992 * v);
  const azimuth = TAU * u;
  return out.set(
    Math.sin(polar) * Math.sin(azimuth),
    Math.cos(polar),
    Math.sin(polar) * Math.cos(azimuth),
  );
};

// --- Head: an ellipsoid whose lower half tapers into a jaw and chin.

const jaw = (sy: number) => smoothstep(-0.1, -1, sy);
const headWidth = (sy: number) => 1 - 0.2 * jaw(sy);
// The back of the lower head recedes into the neck; the chin comes forward.
const headDepth = (sy: number, sz: number) =>
  sz < 0 ? 1 - 0.45 * jaw(sy) : 1 + 0.2 * jaw(sy);

// Nose protrusion by normalised height: a low bridge rising to the tip.
const NOSE = [
  [-1, 0],
  [-0.42, 0],
  [-0.36, 0.6],
  [-0.3, 1],
  [0.05, 0.35],
  [0.16, 0],
  [1, 0],
] as const;

const faceRelief = (x: number, sy: number) => {
  const noseWidth = 0.035 * H + 0.03 * H * smoothstep(0, -0.35, sy);
  const nose =
    FACE.nose * lerpTable(NOSE, sy) * Math.exp(-((x / noseWidth) ** 2));
  const brow =
    FACE.brow *
    Math.exp(-(((sy - 0.14) / 0.07) ** 2)) *
    Math.exp(-((x / (0.22 * H)) ** 4));
  const chin =
    FACE.chin *
    Math.exp(-(((sy + 0.86) / 0.09) ** 2)) *
    Math.exp(-((x / (0.09 * H)) ** 2));
  return nose + brow + chin;
};

// Head-normalised coordinates: the head before the jaw taper is a unit sphere.
const toHead = (p: Vector3, out: Vector3) =>
  out.set(p.x / HEAD.rx, (p.y - HEAD.y) / HEAD.ry, p.z / HEAD.rz);
const fromHead = (q: Vector3, out: Vector3) =>
  out.set(q.x * HEAD.rx, HEAD.y + q.y * HEAD.ry, q.z * HEAD.rz);

const head = (): Part => ({
  surfaces: [
    surface(
      (u, v, out) => {
        const d = sphereDirection(u, v, out);
        const front = smoothstep(0.2, 0.7, d.z);
        const x = d.x * HEAD.rx * headWidth(d.y);
        out.set(
          x,
          HEAD.y + d.y * HEAD.ry,
          d.z * HEAD.rz * headDepth(d.y, d.z) + front * faceRelief(x, d.y),
        );
      },
      200,
      160,
      new Vector3(0, HEAD.y, 0),
    ),
  ],
  contains: (p) => {
    const sy = (p.y - HEAD.y) / HEAD.ry;
    if (Math.abs(sy) >= 1) return false;
    const qx = p.x / (HEAD.rx * headWidth(sy));
    const qz = p.z / (HEAD.rz * headDepth(sy, p.z));
    return qx * qx + sy * sy + qz * qz < 1;
  },
});

// --- Hair: a shell over the untapered head, so the sides hang straight past
// the narrowing jaw. A middle part, curtain bangs, and wavy strands carved in
// with noise.

// Lowest normalised height the hair reaches, by azimuth from the front. The
// part sits high at the centre, the bangs sweep down to the temples, and the
// sides cover the ears and end near the jaw.
const HAIRLINE = [
  [0, 0.6],
  [0.12, 0.5],
  [0.3, 0.38],
  [0.55, 0.24],
  [0.8, 0.12],
  [1.0, 0.03],
  [1.2, -0.12],
  [1.38, -0.45],
  [1.57, -0.52],
  [2.2, -0.8],
  [Math.PI, -0.95],
] as const;

const hairlineAt = (azimuth: number) => {
  const a = Math.abs(azimuth);
  const ragged = 0.12 * noise.noise(a * 9, 0.5, 0.5) * smoothstep(1.1, 1.4, a);
  return lerpTable(HAIRLINE, a) + ragged;
};

const hairCovers = (d: Vector3) => d.y > hairlineAt(Math.atan2(d.x, d.z));

// Depth of hair above the skull along d, in H.
const hairThickness = (d: Vector3) => {
  const crown = HAIR.crown * smoothstep(0.1, 1, d.y);
  const sides = HAIR.sides * d.x * d.x * Math.exp(-(((d.y - 0.15) / 0.6) ** 2));
  const ends = HAIR.ends * Math.abs(d.x) * smoothstep(-0.2, -0.6, d.y);
  const back = HAIR.back * smoothstep(0, -0.8, d.z);
  const part =
    HAIR.part *
    Math.exp(-((d.x / 0.06) ** 2)) *
    smoothstep(0.2, 0.6, d.y) *
    smoothstep(-0.4, 0.3, d.z);
  const azimuth = Math.abs(Math.atan2(d.x, d.z));
  const bangs =
    HAIR.bangs *
    smoothstep(0.05, 0.5, azimuth) *
    smoothstep(1.25, 0.95, azimuth) *
    Math.exp(-(((d.y - lerpTable(HAIRLINE, azimuth)) / 0.3) ** 2));
  const clumps =
    HAIR.clumps * noise.noise(d.x * 2.5 + 5, d.y * 2.5, d.z * 2.5) +
    0.3 * HAIR.clumps * noise.noise(d.x * 6, d.y * 6 + 3, d.z * 6);
  // Strands run from the part toward the ears on top, and straight down at
  // the sides. Each region carves grooves across its own flow.
  const warp = 3 * noise.noise(d.x * 4, d.y * 4, d.z * 4 + 9);
  const overTop = Math.atan2(d.z, d.y);
  const aroundSide = Math.atan2(d.x, d.z);
  const onTop = smoothstep(0, 0.5, d.y);
  const strands =
    HAIR.strands *
    (onTop * Math.sin(overTop * 26 + warp) +
      (1 - onTop) * Math.sin(aroundSide * 22 + warp));
  const waves = 0.005 * H * Math.sin(Math.abs(d.x) * 22 + overTop * 4);
  return (
    HAIR.base +
    crown +
    sides +
    ends +
    back +
    bangs -
    part +
    clumps +
    strands +
    waves
  );
};

// The hair's outer surface along unit direction d, as a multiple of d in
// head-normalised coordinates.
const hairRadius = (d: Vector3) => {
  const skull = Math.hypot(d.x * HEAD.rx, d.y * HEAD.ry, d.z * HEAD.rz);
  return 1 + hairThickness(d) / skull;
};

const hair = (): Part => {
  const q = new Vector3();
  const d = new Vector3();
  const shell = surface(
    (u, v, out) => {
      sphereDirection(u, v, d);
      fromHead(q.copy(d).multiplyScalar(hairRadius(d)), out);
    },
    260,
    200,
    new Vector3(0, HEAD.y, 0),
  );
  // The cut edge of the shell, closed back to the head. Seen edge-on, it
  // draws the line of the bangs and the hanging ends.
  const edge = surface(
    (u, v, out) => {
      const azimuth = Math.PI * (2 * u - 1);
      const y = hairlineAt(azimuth);
      const ring = Math.sqrt(1 - y * y);
      d.set(ring * Math.sin(azimuth), y, ring * Math.cos(azimuth));
      const r = 0.97 + (hairRadius(d) + 0.01 - 0.97) * v;
      fromHead(q.copy(d).multiplyScalar(r), out);
    },
    480,
    6,
    new Vector3(0, 5, 0),
  );
  return {
    surfaces: [
      keepTriangles(shell, (c) => hairCovers(toHead(c, q).normalize())),
      edge,
    ],
    contains: (p) => {
      toHead(p, q);
      const length = q.length();
      d.copy(q).divideScalar(length);
      return hairCovers(d) && length < hairRadius(d);
    },
  };
};

// --- Neck: a column from inside the head down into the torso.

const NECK_BOTTOM = -0.5 * H;

const neck = (): Part => ({
  surfaces: [
    surface(
      (u, v, out) =>
        out.set(
          NECK.rx * Math.sin(TAU * u),
          NECK.top + (NECK_BOTTOM - NECK.top) * v,
          NECK.z + NECK.rz * Math.cos(TAU * u),
        ),
      64,
      48,
      new Vector3(0, 0, NECK.z),
    ),
  ],
  contains: (p) => {
    if (p.y > NECK.top || p.y < NECK_BOTTOM) return false;
    const qx = p.x / NECK.rx;
    const qz = (p.z - NECK.z) / NECK.rz;
    return qx * qx + qz * qz < 1;
  },
});

// --- Shoulders and upper chest: superellipse cross sections swept down the
// shoulder profile. The bottom edge of the view crops them.

const SHOULDER = new SplineCurve(
  SHOULDER_PROFILE.map(([x, y]) => new Vector2(x * H, y * H)),
);
const SHOULDER_POINTS = SHOULDER.getSpacedPoints(400);
const SHOULDER_TOP = SHOULDER_POINTS[0].y;
const SHOULDER_BOTTOM = SHOULDER_POINTS[SHOULDER_POINTS.length - 1].y;

const torsoFrontDepth = (y: number) => lerpTable(TORSO_FRONT, y / H) * H;
const torsoBackDepth = (y: number) => lerpTable(TORSO_BACK, y / H) * H;
const torsoPower = (a: number) => 2 + 0.8 * smoothstep(0.25 * H, 0.8 * H, a);

// Half-width of the torso at height y. The profile only descends, so y
// identifies one point on it.
const torsoWidth = (y: number) => {
  for (let i = 1; i < SHOULDER_POINTS.length; i++) {
    const b = SHOULDER_POINTS[i];
    if (y >= b.y) {
      const a = SHOULDER_POINTS[i - 1];
      return a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y);
    }
  }
  return SHOULDER_POINTS[SHOULDER_POINTS.length - 1].x;
};

// The front surface of the chest at (x, y), or -Infinity off the torso.
const torsoFront = (x: number, y: number) => {
  if (y > SHOULDER_TOP || y < SHOULDER_BOTTOM) return -Infinity;
  const a = torsoWidth(y);
  if (Math.abs(x) >= a) return -Infinity;
  const n = torsoPower(a);
  return TORSO_Z + torsoFrontDepth(y) * (1 - Math.abs(x / a) ** n) ** (1 / n);
};

const signedPow = (x: number, power: number) =>
  Math.sign(x) * Math.abs(x) ** power;

const torso = (): Part => {
  const point = new Vector2();
  return {
    surfaces: [
      surface(
        (u, v, out) => {
          SHOULDER.getPointAt(v, point);
          const a = point.x;
          const n = torsoPower(a);
          const angle = TAU * u;
          const cos = Math.cos(angle);
          const depth =
            cos > 0 ? torsoFrontDepth(point.y) : torsoBackDepth(point.y);
          out.set(
            a * signedPow(Math.sin(angle), 2 / n),
            point.y,
            TORSO_Z + depth * signedPow(cos, 2 / n),
          );
        },
        220,
        160,
        new Vector3(0, -H, TORSO_Z),
      ),
    ],
    contains: (p) => {
      if (p.y > SHOULDER_TOP || p.y < SHOULDER_BOTTOM) return false;
      const a = torsoWidth(p.y);
      const n = torsoPower(a);
      const depth = p.z > TORSO_Z ? torsoFrontDepth(p.y) : torsoBackDepth(p.y);
      return (
        Math.abs(p.x / a) ** n + Math.abs((p.z - TORSO_Z) / depth) ** n < 1
      );
    },
  };
};

// --- Shirt collar: a short stand around the neck, open at the throat, with
// two pointed flaps lying flat over the collarbones.

const collarTop = (angle: number) =>
  COLLAR.front + ((COLLAR.back - COLLAR.front) * (1 - Math.cos(angle))) / 2;

const collarFront = (x: number) =>
  Math.abs(x) < COLLAR.rx
    ? COLLAR.z + COLLAR.rz * Math.sqrt(1 - (x / COLLAR.rx) ** 2)
    : -Infinity;

const collarBand = (): Part => {
  const around = (u: number) => COLLAR.gap + (TAU - 2 * COLLAR.gap) * u;
  return {
    surfaces: [
      surface(
        (u, v, out) => {
          const angle = around(u);
          out.set(
            COLLAR.rx * Math.sin(angle),
            COLLAR.bottom + (collarTop(angle) - COLLAR.bottom) * v,
            COLLAR.z + COLLAR.rz * Math.cos(angle),
          );
        },
        160,
        14,
        new Vector3(0, COLLAR.front, COLLAR.z),
      ),
      // The rim, so the band reads as cloth with thickness.
      surface(
        (u, v, out) => {
          const angle = around(u);
          const r = 1 - 0.14 * v;
          out.set(
            r * COLLAR.rx * Math.sin(angle),
            collarTop(angle),
            COLLAR.z + r * COLLAR.rz * Math.cos(angle),
          );
        },
        160,
        4,
        new Vector3(0, -2 * H, COLLAR.z),
      ),
    ],
    contains: (p) => {
      const qx = p.x / COLLAR.rx;
      const qz = (p.z - COLLAR.z) / COLLAR.rz;
      const angle = Math.abs(Math.atan2(qx, qz));
      return (
        angle > COLLAR.gap &&
        qx * qx + qz * qz < 1 &&
        p.y > COLLAR.bottom &&
        p.y < collarTop(angle)
      );
    },
  };
};

// One flap as a kite in the front view, right side. It starts where the stand
// opens at the throat, lies out over the shoulder, and comes to the collar
// point on the chest. The inner edges of the two flaps make the open V.
const FLAP = {
  top: new Vector2(COLLAR.rx * Math.sin(COLLAR.gap), COLLAR.front),
  outer: new Vector2(0.4 * H, -0.37 * H),
  tip: new Vector2(0.26 * H, -0.7 * H),
  throat: new Vector2(0.025 * H, -0.54 * H),
};
const FLAP_OUTLINE = [FLAP.top, FLAP.outer, FLAP.tip, FLAP.throat];

const underFlap = (x: number, y: number) =>
  Math.max(torsoFront(x, y), collarFront(x), NECK.z);

const insideOutline = (x: number, y: number) => {
  let inside = false;
  for (
    let i = 0, j = FLAP_OUTLINE.length - 1;
    i < FLAP_OUTLINE.length;
    j = i++
  ) {
    const a = FLAP_OUTLINE[i];
    const b = FLAP_OUTLINE[j];
    if (
      a.y > y !== b.y > y &&
      x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x
    ) {
      inside = !inside;
    }
  }
  return inside;
};

const collarFlaps = (): Part => {
  const upper = new Vector2();
  const lower = new Vector2();
  // A point on the flap at (u, v), lowered by `drop` of its lift.
  const onFlap = (
    side: number,
    u: number,
    v: number,
    drop: number,
    out: Vector3,
  ) => {
    upper.lerpVectors(FLAP.top, FLAP.outer, u);
    lower.lerpVectors(FLAP.throat, FLAP.tip, u);
    upper.lerp(lower, v);
    // The flap stands proud where it rolls over the stand, flatter at the tip.
    const lift = (0.04 + 0.06 * (1 - v)) * H;
    return out.set(
      side * upper.x,
      upper.y,
      underFlap(upper.x, upper.y) + lift * (1 - drop),
    );
  };
  // The free edges, outer to tip to throat to top, as (u, v) corners.
  const EDGE = [
    [1, 0],
    [1, 1],
    [0, 1],
    [0, 0],
  ];
  const alongEdge = (s: number) => {
    const t = Math.min(2.999, s * 3);
    const [u0, v0] = EDGE[Math.floor(t)];
    const [u1, v1] = EDGE[Math.floor(t) + 1];
    const f = t - Math.floor(t);
    return [u0 + (u1 - u0) * f, v0 + (v1 - v0) * f];
  };
  const flap = (side: number) =>
    surface(
      (u, v, out) => onFlap(side, u, v, 0, out),
      28,
      40,
      new Vector3(0, -0.4 * H, -H),
    );
  // Seen edge-on, the walls draw the outline of the collar points.
  const wall = (side: number) =>
    surface(
      (s, w, out) => {
        const [u, v] = alongEdge(s);
        return onFlap(side, u, v, w, out);
      },
      120,
      4,
      new Vector3(side * 0.19 * H, -0.43 * H, 0.2 * H),
    );
  return {
    surfaces: [flap(1), flap(-1), wall(1), wall(-1)],
    contains: (p) => {
      const x = Math.abs(p.x);
      if (!insideOutline(x, p.y)) return false;
      const base = underFlap(x, p.y);
      return p.z > base - 0.05 * H && p.z < base + 0.01 * H;
    },
  };
};

// Hands the frame back so the loader ring can paint between build steps.
const nextFrame = () =>
  new Promise<void>((resolve) =>
    requestAnimationFrame(() => setTimeout(resolve, 0)),
  );

const PARTS = [head, hair, neck, torso, collarBand, collarFlaps];

export const buildProceduralBust = async (
  onProgress: (progress: number) => void,
) => {
  const steps = PARTS.length + 1;
  const parts: Part[] = [];
  for (const build of PARTS) {
    parts.push(build());
    onProgress(parts.length / steps);
    await nextFrame();
  }

  const visible = parts.flatMap((part) => {
    const others = parts.filter((other) => other !== part);
    return part.surfaces.map((geometry) => {
      const kept = keepTriangles(geometry, (c) =>
        others.every((other) => !other.contains(c)),
      );
      geometry.dispose();
      return kept;
    });
  });
  const merged = withAttributes(
    concat(visible, "position"),
    concat(visible, "normal"),
  );
  for (const geometry of visible) geometry.dispose();
  onProgress(1);
  await nextFrame();
  return merged;
};

const concat = (geometries: BufferGeometry[], name: string) => {
  const arrays = geometries.map(
    (geometry) => geometry.getAttribute(name).array as Float32Array,
  );
  const out = new Float32Array(arrays.reduce((sum, a) => sum + a.length, 0));
  let offset = 0;
  for (const array of arrays) {
    out.set(array, offset);
    offset += array.length;
  }
  return out;
};
