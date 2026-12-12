import {
  BufferGeometry,
  CatmullRomCurve3,
  Float32BufferAttribute,
  SplineCurve,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import { ParametricGeometry } from "three/addons/geometries/ParametricGeometry.js";
import { ImprovedNoise } from "three/addons/math/ImprovedNoise.js";

// A placeholder bust of a young man with medium wavy hair, built from solid
// parts. Units are roughly model units; loadBust fits the result exactly.
// The face stays featureless: the likeness lives in the silhouette and hair.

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

const HEAD = { y: 0.48, rx: 0.29, ry: 0.41, rz: 0.32 };

const jaw = (sy: number) => smoothstep(-0.1, -1, sy);
const headWidth = (sy: number) => 1 - 0.28 * jaw(sy);
const headDepth = (sy: number, sz: number) =>
  1 - (sz < 0 ? 0.3 : 0.08) * jaw(sy);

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
        out.set(
          d.x * HEAD.rx * headWidth(d.y),
          HEAD.y + d.y * HEAD.ry,
          d.z * HEAD.rz * headDepth(d.y, d.z),
        );
      },
      160,
      120,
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

// --- Hair: a thick shell over the untapered head, so the sides hang straight
// past the narrowing jaw. A middle part, volume at the sides, and wavy strands
// carved in with noise.

// Lowest normalised height the hair reaches, by azimuth from the front. The
// part sits high at the centre, curtain bangs sweep down to the temples, and
// the sides fall to the jaw.
const HAIRLINE = [
  [0, 0.42],
  [0.06, 0.3],
  [0.18, 0.08],
  [0.35, -0.08],
  [0.55, -0.16],
  [0.75, -0.24],
  [0.9, -0.45],
  [1.1, -0.62],
  [1.57, -0.66],
  [2.2, -0.72],
  [Math.PI, -0.8],
] as const;

const hairlineAt = (azimuth: number) => {
  const a = Math.abs(azimuth);
  const ragged = 0.1 * noise.noise(a * 9, 0.5, 0.5) * smoothstep(0.7, 1.1, a);
  return lerpTable(HAIRLINE, a) + ragged;
};

const hairCovers = (d: Vector3) => d.y > hairlineAt(Math.atan2(d.x, d.z));

const hairThickness = (d: Vector3) => {
  const top = 0.12 * smoothstep(0.1, 1, d.y);
  const sides = 0.32 * d.x * d.x * Math.exp(-(((d.y + 0.05) / 0.55) ** 2));
  const flare = 0.12 * Math.abs(d.x) * smoothstep(-0.1, -0.65, d.y);
  const back = 0.05 * smoothstep(0, -0.8, d.z);
  const part =
    0.05 *
    Math.exp(-((d.x / 0.05) ** 2)) *
    smoothstep(0.1, 0.5, d.y) *
    smoothstep(-0.4, 0.3, d.z);
  const clumps =
    0.08 * noise.noise(d.x * 2.5 + 5, d.y * 2.5, d.z * 2.5) +
    0.035 * noise.noise(d.x * 6, d.y * 6 + 3, d.z * 6);
  // Strands run from the part toward the ears on top, and straight down at
  // the sides. Each region carves grooves across its own flow.
  const warp = 3 * noise.noise(d.x * 4, d.y * 4, d.z * 4 + 9);
  const overTop = Math.atan2(d.z, d.y);
  const aroundSide = Math.atan2(d.x, d.z);
  const onTop = smoothstep(0, 0.5, d.y);
  const strands =
    0.028 *
    (onTop * Math.sin(overTop * 26 + warp) +
      (1 - onTop) * Math.sin(aroundSide * 22 + warp));
  const waves = 0.012 * Math.sin(Math.abs(d.x) * 22 + overTop * 4);
  return 0.06 + top + sides + flare + back - part + clumps + strands + waves;
};

const hair = (): Part => {
  const q = new Vector3();
  const d = new Vector3();
  const shell = surface(
    (u, v, out) => {
      sphereDirection(u, v, d);
      fromHead(q.copy(d).multiplyScalar(1 + hairThickness(d)), out);
    },
    240,
    180,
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
      const r = 0.95 + (hairThickness(d) + 0.05) * v;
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
      return hairCovers(d) && length < 1 + hairThickness(d);
    },
  };
};

// Loose wavy strands hanging off the hair's edge. Few neighbours make them
// glow softly through the thin shade value.
const STRANDS = 40;

const looseStrands = (): Part => {
  const q = new Vector3();
  const d = new Vector3();
  const surfaces = Array.from({ length: STRANDS }, (_, i) => {
    const hash = (k: number) =>
      (((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1) + 1) % 1;
    const azimuth = (i % 2 ? 1 : -1) * (0.3 + hash(1) * 2.5);
    const y = hairlineAt(azimuth) + 0.04;
    const ring = Math.sqrt(1 - y * y);
    d.set(ring * Math.sin(azimuth), y, ring * Math.cos(azimuth));
    const root = fromHead(
      q.copy(d).multiplyScalar(1 + hairThickness(d) * 0.85),
      new Vector3(),
    );
    const outward = new Vector3(Math.sin(azimuth), 0, Math.cos(azimuth));
    const length = 0.07 + hash(2) * 0.1;
    const phase = hash(3) * TAU;
    const points = Array.from({ length: 7 }, (_, k) => {
      const t = k / 6;
      return root
        .clone()
        .add(new Vector3(0, -length * t, 0))
        .addScaledVector(
          outward,
          0.035 * t * t + 0.012 * Math.sin(t * 6 + phase),
        );
    });
    const tube = new TubeGeometry(new CatmullRomCurve3(points), 24, 0.005, 5);
    tube.deleteAttribute("uv");
    return tube.toNonIndexed();
  });
  return { surfaces, contains: () => false };
};

// --- Neck.

const NECK = { z: -0.04, rx: 0.18, rz: 0.155, top: 0.32, bottom: -0.4 };

const neck = (): Part => ({
  surfaces: [
    surface(
      (u, v, out) =>
        out.set(
          NECK.rx * Math.sin(TAU * u),
          NECK.top + (NECK.bottom - NECK.top) * v,
          NECK.z + NECK.rz * Math.cos(TAU * u),
        ),
      64,
      48,
      new Vector3(0, 0, NECK.z),
    ),
  ],
  contains: (p) => {
    if (p.y > NECK.top || p.y < NECK.bottom) return false;
    const qx = p.x / NECK.rx;
    const qz = (p.z - NECK.z) / NECK.rz;
    return qx * qx + qz * qz < 1;
  },
});

// --- Shoulders and upper chest: superellipse cross sections swept down a
// shoulder profile. The bottom edge of the view crops them.

const TORSO_Z = -0.05;
const SHOULDER = new SplineCurve(
  [
    [0.185, -0.1],
    [0.205, -0.15],
    [0.29, -0.2],
    [0.41, -0.26],
    [0.54, -0.32],
    [0.63, -0.38],
    [0.69, -0.47],
    [0.72, -0.6],
    [0.735, -0.78],
    [0.74, -0.97],
  ].map(([x, y]) => new Vector2(x, y)),
);
const SHOULDER_POINTS = SHOULDER.getSpacedPoints(400);
const SHOULDER_TOP = SHOULDER_POINTS[0].y;
const SHOULDER_BOTTOM = SHOULDER_POINTS[SHOULDER_POINTS.length - 1].y;

const torsoDepth = (a: number) => 0.27 * Math.tanh(a / 0.22);
const torsoPower = (a: number) => 2 + 0.8 * smoothstep(0.15, 0.6, a);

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
  return TORSO_Z + torsoDepth(a) * (1 - Math.abs(x / a) ** n) ** (1 / n);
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
          out.set(
            a * signedPow(Math.sin(angle), 2 / n),
            point.y,
            TORSO_Z + torsoDepth(a) * signedPow(Math.cos(angle), 2 / n),
          );
        },
        200,
        140,
        new Vector3(0, -0.5, TORSO_Z),
      ),
    ],
    contains: (p) => {
      if (p.y > SHOULDER_TOP || p.y < SHOULDER_BOTTOM) return false;
      const a = torsoWidth(p.y);
      const n = torsoPower(a);
      return (
        Math.abs(p.x / a) ** n +
          Math.abs((p.z - TORSO_Z) / torsoDepth(a)) ** n <
        1
      );
    },
  };
};

// --- Shirt collar: a band around the neck, open at the throat and higher at
// the back, with two pointed flaps folded down over the chest.

const COLLAR = { z: NECK.z, rx: 0.21, rz: 0.19, gap: 0.6, bottom: -0.17 };
const collarTop = (angle: number) => -0.1 + 0.07 * (1 - Math.cos(angle)) * 0.5;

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
        new Vector3(0, -0.05, COLLAR.z),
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
        new Vector3(0, -1, COLLAR.z),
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

// One flap as a kite in the front view, right side. The tip is the collar
// point.
const FLAP = {
  top: new Vector2(0.09, -0.1),
  outer: new Vector2(0.205, -0.12),
  tip: new Vector2(0.14, -0.39),
  throat: new Vector2(0.012, -0.2),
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
    // The flap stands proud where it rolls over the band, flatter at the tip.
    const lift = 0.02 + 0.045 * (1 - v);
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
      new Vector3(0, -0.15, -0.5),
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
      new Vector3(side * 0.1, -0.21, 0.15),
    );
  return {
    surfaces: [flap(1), flap(-1), wall(1), wall(-1)],
    contains: (p) => {
      const x = Math.abs(p.x);
      if (!insideOutline(x, p.y)) return false;
      const base = underFlap(x, p.y);
      return p.z > base - 0.05 && p.z < base + 0.01;
    },
  };
};

// Hands the frame back so the loader ring can paint between build steps.
const nextFrame = () =>
  new Promise<void>((resolve) =>
    requestAnimationFrame(() => setTimeout(resolve, 0)),
  );

const PARTS = [head, hair, looseStrands, neck, torso, collarBand, collarFlaps];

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
