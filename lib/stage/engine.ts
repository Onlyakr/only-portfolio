import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
  type IUniform,
} from "three";

import {
  type Formation,
  formationAt,
  readChapterProgress,
} from "@/lib/chapters";

import { BUST_SOURCE } from "./bust-source";
import { DOT_COUNT, RING } from "./constants";
import { loadBust } from "./load-bust";
import { type DotCloud, sampleDots } from "./sample-dots";
import {
  bustFragment,
  bustVertex,
  dustFragment,
  dustVertex,
  lightFragment,
  lightVertex,
} from "./shaders";

export type StageOptions = {
  reducedMotion: boolean;
  onProgress: (progress: number) => void;
  // The bust is far enough along for the page text to show.
  onReady: () => void;
  onFail: (error: unknown) => void;
};

// Model units to world. Puts the top of the hair near the top of a 1440 x 900
// view and lets the bottom edge crop the shoulders.
const PLACEMENT = { scale: 2.8, y: -0.68 };
const TARGET = new Vector3(0, -0.15, 0);
const TAN_HALF_FOV = Math.tan((15 * Math.PI) / 180);
// The cursor light moves on this plane, in front of the bust.
const LIGHT_PLANE_Z = 2.6;
const DUST_COUNT = 900;

// One clock, in seconds from the first frame, drives the entrance.
const TIMELINE = {
  hold: 0.38, // at 100 before the first frame
  assemble: { start: 0, end: 2.6 },
  reveal: 0.55, // assemble progress at which the page text shows
  shine: { start: 2.34, end: 4.54 },
};

const entranceAt = (clock: number, reducedMotion: boolean) => {
  if (reducedMotion) return { assemble: 1, shine: 99 };
  const { assemble, shine } = TIMELINE;
  const s = (clock - shine.start) / (shine.end - shine.start);
  return {
    assemble: Math.min(
      1,
      (clock - assemble.start) / (assemble.end - assemble.start),
    ),
    // One diagonal band sweeps down the bust, easing out. 99 is off.
    shine: s >= 0 && s <= 1 ? 2.8 - (1 - (1 - s) ** 2) * 7.4 : 99,
  };
};

type Pointer =
  | { kind: "none" }
  | { kind: "mouse"; ndc: Vector2 }
  // A touch steers the light until shortly after the finger lifts.
  | { kind: "touch"; ndc: Vector2; until: number };

const approach = (value: number, target: number, rate: number, dt: number) =>
  value + (target - value) * (1 - Math.exp(-dt * rate));

const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

// A narrow screen has no room beside the bust, so a chapter that moves it
// aside scatters and dims it instead.
const fitFormation = (formation: Formation, aspect: number): Formation => {
  const narrow = 1 - smoothstep(0.9, 1.3, aspect);
  const lost = (narrow * Math.abs(formation.shift)) / 0.24;
  return {
    shift: formation.shift * (1 - narrow),
    scatter: Math.max(formation.scatter, 0.5 * lost),
    dim: formation.dim * (1 - 0.6 * lost),
  };
};

// CSS colour tokens are oklch(); painting one pixel converts them to sRGB.
// The result is a three Color, which holds linear values. The shaders write
// those out unconverted, the way the reference page treats its colours, so
// the dots sit darker than the token itself.
const readColor = (token: string, scale = 1) => {
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(token)
    .trim();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!value || !context) return null;
  context.fillStyle = value;
  context.fillRect(0, 0, 1, 1);
  const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
  return new Color().setRGB(
    (r / 255) * scale,
    (g / 255) * scale,
    (b / 255) * scale,
    SRGBColorSpace,
  );
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const createStage = (container: HTMLElement, options: StageOptions) => {
  // Probe first: three logs an error of its own when it cannot get a context.
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", {
    antialias: false,
    powerPreference: "high-performance",
  });
  if (!context) {
    options.onFail(new Error("WebGL2 is unavailable"));
    return { dispose() {} };
  }
  const renderer = new WebGLRenderer({ canvas, context });

  let disposed = false;
  let stop = () => {};
  const boot = async () => {
    const geometry = await loadBust(BUST_SOURCE, options.onProgress);
    if (disposed) return geometry.dispose();
    const cloud = sampleDots(geometry, DOT_COUNT);
    geometry.dispose();
    options.onProgress(1);
    if (!options.reducedMotion) await wait(TIMELINE.hold * 1000);
    if (disposed) return;
    stop = run(renderer, container, cloud, options);
  };
  boot().catch((error) => {
    if (!disposed) options.onFail(error);
  });

  return {
    dispose() {
      disposed = true;
      stop();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
};

const pointsMaterial = (
  uniforms: Record<string, IUniform>,
  vertexShader: string,
  fragmentShader: string,
) =>
  new ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });

const points = (geometry: BufferGeometry, material: ShaderMaterial) => {
  const object = new Points(geometry, material);
  object.frustumCulled = false;
  return object;
};

const bustGeometry = (cloud: DotCloud) => {
  const world = new Float32Array(cloud.count * 3);
  for (let i = 0; i < cloud.count; i++) {
    world[i * 3] = cloud.positions[i * 3] * PLACEMENT.scale;
    world[i * 3 + 1] =
      cloud.positions[i * 3 + 1] * PLACEMENT.scale + PLACEMENT.y;
    world[i * 3 + 2] = cloud.positions[i * 3 + 2] * PLACEMENT.scale;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(world, 3));
  geometry.setAttribute("normal", new BufferAttribute(cloud.normals, 3));
  geometry.setAttribute("aRand", new BufferAttribute(cloud.rand, 1));
  geometry.setAttribute("aShade", new BufferAttribute(cloud.shade, 2));
  return geometry;
};

const dustGeometry = () => {
  const position = new Float32Array(DUST_COUNT * 3);
  const rand = new Float32Array(DUST_COUNT);
  for (let i = 0; i < DUST_COUNT; i++) {
    position[i * 3] = (Math.random() * 2 - 1) * 9;
    position[i * 3 + 1] = (Math.random() * 2 - 1) * 6;
    position[i * 3 + 2] = -6 + Math.random() * 8;
    rand[i] = Math.random();
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(position, 3));
  geometry.setAttribute("aRand", new BufferAttribute(rand, 1));
  return geometry;
};

const run = (
  renderer: WebGLRenderer,
  container: HTMLElement,
  cloud: DotCloud,
  { reducedMotion, onReady }: StageOptions,
) => {
  renderer.setClearColor(readColor("--background") ?? new Color("#000"));
  const cream = readColor("--foreground") ?? new Color("#fff");
  const ink = readColor("--foreground", 0.84) ?? new Color("#d6d6d6");
  const canvas = renderer.domElement;
  canvas.className = "block size-full";
  canvas.setAttribute("aria-hidden", "true");
  container.appendChild(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 100);

  const bustUniforms = {
    uTime: { value: 0 },
    uAssemble: { value: 0 },
    uSize: { value: 26 },
    uShine: { value: 99 },
    uHead: { value: new Vector2() },
    uLight: { value: new Vector3(-1.4, 1.2, 1.6) },
    uRingCenter: { value: TARGET.clone() },
    uRingRadius: { value: 1 },
    uShift: { value: 0 },
    uScatter: { value: 0 },
    uDim: { value: 1 },
    uRoom: { value: new Vector3() },
    uInk: { value: ink },
    uCream: { value: cream },
  };
  const lightUniforms = {
    uSize: { value: 240 },
    uOn: { value: 0 },
    uCream: { value: cream },
  };
  const dustUniforms = {
    uTime: { value: 0 },
    uSize: { value: 22 },
    uOn: { value: 0 },
    uInk: { value: ink },
  };

  const bust = points(
    bustGeometry(cloud),
    pointsMaterial(bustUniforms, bustVertex, bustFragment),
  );
  const lightGeometry = new BufferGeometry();
  lightGeometry.setAttribute(
    "position",
    new BufferAttribute(new Float32Array(3), 3),
  );
  const light = points(
    lightGeometry,
    pointsMaterial(lightUniforms, lightVertex, lightFragment),
  );
  const dust = points(
    dustGeometry(),
    pointsMaterial(dustUniforms, dustVertex, dustFragment),
  );
  scene.add(dust, bust, light);

  let aspect = 1;
  let viewWidth = 1;
  const resize = () => {
    const width = container.clientWidth;
    const height = container.clientHeight;
    const dpr = Math.min(window.devicePixelRatio, 2);
    aspect = width / height;
    // The view is 4.7 units tall, or taller when the screen is too narrow
    // for the shoulders.
    const distance = Math.max(
      2.35 / TAN_HALF_FOV,
      1.7 / (TAN_HALF_FOV * aspect),
    );
    const viewHeight = 2 * distance * TAN_HALF_FOV;
    viewWidth = viewHeight * aspect;
    camera.aspect = aspect;
    camera.position.set(0, TARGET.y, distance);
    camera.lookAt(TARGET);
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    bustUniforms.uRingRadius.value = (RING.radius * viewHeight) / height;
    bustUniforms.uRoom.value.set(viewWidth / 2, viewHeight / 2, distance);
    bustUniforms.uSize.value = 26 * dpr;
    lightUniforms.uSize.value = 240 * dpr;
    dustUniforms.uSize.value = 22 * dpr;
  };
  resize();

  let pointer: Pointer = { kind: "none" };
  const onPointer = (event: PointerEvent) => {
    const ndc = new Vector2(
      (event.clientX / container.clientWidth) * 2 - 1,
      -(event.clientY / container.clientHeight) * 2 + 1,
    );
    pointer =
      event.pointerType === "touch"
        ? { kind: "touch", ndc, until: performance.now() / 1000 + 1.5 }
        : { kind: "mouse", ndc };
  };
  const onLeave = () => {
    pointer = { kind: "none" };
  };

  const formation = fitFormation(formationAt(readChapterProgress()), aspect);
  const head = new Vector2();
  const aim = new Vector3();
  const lightTarget = new Vector3();
  let lightOn = reducedMotion ? 1 : 0;
  let dustOn = reducedMotion ? 1 : 0;
  let revealed = false;
  let clock = 0;
  let last = performance.now();
  let frame = 0;

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    clock += dt;
    const time = reducedMotion ? 0 : clock;
    const entrance = entranceAt(clock, reducedMotion);
    if (!revealed && entrance.assemble > TIMELINE.reveal) {
      revealed = true;
      onReady();
    }

    const steer =
      pointer.kind === "mouse" ||
      (pointer.kind === "touch" && now / 1000 < pointer.until)
        ? pointer.ndc
        : null;
    let headRate = 1.5;
    const headTarget = {
      x: 0.35 * Math.sin(0.45 * time),
      y: 0.12 * Math.cos(0.33 * time),
    };
    if (steer) {
      aim
        .set(steer.x, steer.y, 0.5)
        .unproject(camera)
        .sub(camera.position)
        .normalize();
      lightTarget
        .copy(camera.position)
        .addScaledVector(aim, (LIGHT_PLANE_Z - camera.position.z) / aim.z);
      headTarget.x = 0.5 * steer.x;
      headTarget.y = 0.18 * steer.y;
      headRate = 3;
    } else {
      lightTarget.set(
        1.9 * Math.sin(0.45 * time),
        0.5 + 0.8 * Math.cos(0.33 * time),
        LIGHT_PLANE_Z,
      );
    }
    const lightPosition = bustUniforms.uLight.value;
    if (reducedMotion) {
      lightPosition.copy(lightTarget);
    } else {
      lightPosition.lerp(lightTarget, 1 - Math.exp(-dt * 5));
      head.x = approach(head.x, headTarget.x, headRate, dt);
      head.y = approach(head.y, headTarget.y, headRate, dt);
    }
    light.position.copy(lightPosition);

    const target = fitFormation(formationAt(readChapterProgress()), aspect);
    if (reducedMotion) {
      Object.assign(formation, target);
    } else {
      formation.shift = approach(formation.shift, target.shift, 3, dt);
      formation.scatter = approach(formation.scatter, target.scatter, 3, dt);
      formation.dim = approach(formation.dim, target.dim, 3, dt);
    }

    if (!reducedMotion) {
      lightOn = approach(lightOn, Math.min(1, 1.6 * entrance.assemble), 4, dt);
      dustOn = approach(dustOn, 1, 0.8, dt);
    }

    bustUniforms.uTime.value = time;
    bustUniforms.uAssemble.value = entrance.assemble;
    bustUniforms.uShine.value = entrance.shine;
    bustUniforms.uHead.value.set(head.x, -head.y);
    bustUniforms.uShift.value = formation.shift * viewWidth;
    bustUniforms.uScatter.value = formation.scatter;
    bustUniforms.uDim.value = formation.dim;
    lightUniforms.uOn.value = lightOn;
    dustUniforms.uTime.value = time;
    dustUniforms.uOn.value = dustOn;

    renderer.render(scene, camera);
  };

  // Paused while the tab is hidden; the clock resumes where it stopped.
  const onVisibility = () => {
    cancelAnimationFrame(frame);
    if (document.hidden) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", onPointer, { passive: true });
  window.addEventListener("pointerdown", onPointer, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);
  document.addEventListener("visibilitychange", onVisibility);
  onVisibility();

  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", resize);
    window.removeEventListener("pointermove", onPointer);
    window.removeEventListener("pointerdown", onPointer);
    document.documentElement.removeEventListener("pointerleave", onLeave);
    document.removeEventListener("visibilitychange", onVisibility);
    for (const object of [bust, light, dust]) {
      object.geometry.dispose();
      (object.material as ShaderMaterial).dispose();
    }
  };
};
