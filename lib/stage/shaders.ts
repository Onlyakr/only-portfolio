// No colour space chunk: colours go out as the linear values they arrive in.
// Each fragment writes its final premultiplied colour with alpha 1, so the
// additive blend adds exactly colour x brightness x falloff.

const ease = /* glsl */ `
float easeInOutCubic(float t) {
  return t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0;
}
`;

export const bustVertex = /* glsl */ `
uniform float uTime;
uniform float uAssemble;
uniform float uSize;
uniform float uShine;
uniform vec2 uHead;
uniform vec3 uLight;
uniform vec3 uRingCenter;
uniform float uRingRadius;
uniform float uShift;
uniform float uScatter;
uniform float uDim;
// Half width and half height of the view at depth 0, and the camera distance.
uniform vec3 uRoom;

attribute float aRand;
attribute vec2 aShade;

varying float vBright;
varying float vAlpha;
varying float vShine;

${ease}

mat3 rotY(float a) {
  float c = cos(a), s = sin(a);
  return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c);
}

mat3 rotX(float a) {
  float c = cos(a), s = sin(a);
  return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c);
}

float hash(float x) {
  return fract(sin(x) * 43758.5453);
}

// Where the dot drifts when the bust disperses: anywhere in the visible room,
// at some depth, rising slowly like dust.
vec3 roomPosition(float seed) {
  float z = mix(-3.0, 1.6, hash(seed * 17.31 + 0.7));
  float spread = (uRoom.z - z) / uRoom.z * 1.12;
  float rise = fract(hash(seed * 29.17 + 3.1) + uTime * (0.006 + hash(seed * 7.7) * 0.01));
  return vec3(
    (hash(seed * 43.7 + 1.3) * 2.0 - 1.0) * uRoom.x * spread + sin(uTime * 0.2 + seed * 40.0) * 0.15,
    (rise * 2.0 - 1.0) * uRoom.y * spread - 0.15,
    z
  );
}

void main() {
  float r2 = hash(aRand * 91.7);

  // Head turn about the base of the neck; the shoulders follow at 25%.
  float head = smoothstep(-0.6, -0.1, position.y);
  mat3 turn = rotY(uHead.x * (0.25 + 0.75 * head)) * rotX(uHead.y * head);
  vec3 pivot = vec3(0.0, -0.45, 0.0);
  vec3 home = turn * (position - pivot) + pivot;
  vec3 n = normalize(turn * normal);
  home += n * sin(uTime * 1.4 + aRand * 60.0) * 0.006;
  vec3 turned = home;
  home.x += uShift;

  // Entrance: leave the loader ring in the order it filled, arc toward the camera.
  float t = clamp((uAssemble - aRand * 0.45) / 0.55, 0.0, 1.0);
  float e = easeInOutCubic(t);
  float angle = aRand * 6.28318530718;
  vec3 start = uRingCenter + vec3(sin(angle), cos(angle), 0.0) * uRingRadius * (1.0 + (r2 - 0.5) * 0.06);
  vec3 arc = vec3(sin(aRand * 40.0 + uTime * 0.3), cos(aRand * 31.0), 0.9 + r2 * 1.4);
  vec3 pos = mix(start, home, e) + arc * sin(e * 3.14159265) * 0.45;

  // Scatter: each dot leaves on its own delay.
  float s = easeInOutCubic(clamp((uScatter - hash(aRand * 13.3) * 0.4) / 0.6, 0.0, 1.0));
  pos = mix(pos, roomPosition(aRand), s);

  vec3 toLight = uLight - pos;
  float lit = max(dot(n, normalize(toLight)), 0.0) / (1.0 + dot(toLight, toLight) * 0.32);
  float key = max(dot(n, normalize(vec3(-0.5, 0.6, 0.7))), 0.0);
  float facing = normalize(normalMatrix * n).z;
  float rim = pow(1.0 - abs(facing), 3.0);

  float b = 0.3 + key * 0.22 + lit * 1.5 + rim * 0.14;
  b *= mix(0.55, 1.0, smoothstep(-0.3, 0.25, facing));
  float ridge = aShade.x;
  b *= ridge > 0.0 ? 1.0 + ridge * 0.7 : 1.0 + ridge * 0.5;
  b += aShade.y * (0.26 + key * 0.3);
  b *= 0.7 + r2 * 0.5;

  float band = turned.y - turned.x * 0.5 - uShine;
  float shine = exp(-band * band * 4.0);
  b += shine * 1.3;

  vBright = b * uDim;
  vShine = shine;
  vAlpha = mix(0.75, 1.0, e);

  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * (0.45 + r2 * r2 * 1.3) * (1.0 + shine * 0.6) / -mv.z;
}
`;

export const bustFragment = /* glsl */ `
uniform vec3 uInk;
uniform vec3 uCream;

varying float vBright;
varying float vAlpha;
varying float vShine;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r2 = dot(c, c);
  if (r2 > 0.25) discard;
  vec3 ink = mix(uInk, uCream, vShine * 0.6);
  gl_FragColor = vec4(ink * vBright * exp(-16.0 * r2) * vAlpha, 1.0);
}
`;

export const lightVertex = /* glsl */ `
uniform float uSize;
uniform float uOn;

void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * uOn / -mv.z;
}
`;

export const lightFragment = /* glsl */ `
uniform vec3 uCream;

void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  if (r > 1.0) discard;
  float glow = smoothstep(0.14, 0.08, r) + exp(-4.0 * r) * 0.45 + exp(-12.0 * r) * 0.7;
  gl_FragColor = vec4(uCream * glow, 1.0);
}
`;

export const dustVertex = /* glsl */ `
uniform float uTime;
uniform float uSize;
uniform float uOn;

attribute float aRand;

varying float vBright;

void main() {
  vec3 p = position;
  p.y = mod(p.y + 6.0 + uTime * (0.03 + aRand * 0.05), 12.0) - 6.0;
  p.x += sin(uTime * 0.2 + aRand * 40.0) * 0.15;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * (0.5 + aRand) / -mv.z;
  vBright = (0.1 + aRand * 0.18) * uOn;
}
`;

export const dustFragment = /* glsl */ `
uniform vec3 uInk;

varying float vBright;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r2 = dot(c, c);
  if (r2 > 0.25) discard;
  gl_FragColor = vec4(uInk * vBright * exp(-16.0 * r2), 1.0);
}
`;
