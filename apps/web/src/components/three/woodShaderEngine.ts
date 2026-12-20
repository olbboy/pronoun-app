import * as THREE from 'three';

/**
 * MengTo-grade Procedural Carved Wood, Lighting, Volumetric Sunbeams & Retina Engine
 * Synthesizes patterns from:
 * - 3d-wood-lighting-scorecard (periodic noise field, fwidth anti-shimmer grain/pores, PMREM studio window, height-faded shafts, bokeh dust, contact pools)
 * - 3d-high-resolution-textures (linear/sRGB discipline, mipmapped repeat field, anisotropy cap)
 * - 3d-retina-resolution (ResizeObserver, DPR cap 2 / fixed 200%, IntersectionObserver + hidden auto-pause, reduced-motion still frame)
 */

export type WoodPaletteId = 'hinoki' | 'coral' | 'ocean' | 'amber' | 'jade' | 'walnut';
export type LightingMood = 'sunlit' | 'lantern';

interface WoodPaletteSpec {
  pale: number;
  dark: number;
  rough: number;
  sheen: number;
  coat: number;
  rays: number;
}

const WOOD_PALETTES: Record<WoodPaletteId, WoodPaletteSpec> = {
  hinoki: { pale: 0xe6c89a, dark: 0x9b6b3a, rough: 0.56, sheen: 0.25, coat: 0.16, rays: 0.35 },
  walnut: { pale: 0x8e6642, dark: 0x452b17, rough: 0.66, sheen: 0.18, coat: 0.12, rays: 0.45 },
  coral: { pale: 0xf4a892, dark: 0xb94a36, rough: 0.50, sheen: 0.30, coat: 0.22, rays: 0.20 },
  ocean: { pale: 0x9ac8e6, dark: 0x2c6896, rough: 0.50, sheen: 0.30, coat: 0.22, rays: 0.20 },
  amber: { pale: 0xf7d07a, dark: 0xb8761c, rough: 0.44, sheen: 0.36, coat: 0.28, rays: 0.25 },
  jade: { pale: 0x8ad0b6, dark: 0x246e59, rough: 0.48, sheen: 0.32, coat: 0.24, rays: 0.22 },
};

/* ---------------- Shared Periodic 3-Octave Wood Noise Field (Baked Once) ---------------- */
let cachedWoodField: THREE.DataTexture | null = null;
let woodSerial = 0;

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makePeriodicGrid(cells: number, seed: number): Float32Array {
  const r = seededRand(seed);
  const g = new Float32Array(cells * cells);
  for (let i = 0; i < g.length; i++) g[i] = r();
  return g;
}

function samplePeriodic(grid: Float32Array, cells: number, x: number, y: number): number {
  const gx = ((x % cells) + cells) % cells;
  const gy = ((y % cells) + cells) % cells;
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const x1 = (x0 + 1) % cells;
  const y1 = (y0 + 1) % cells;
  const fx = gx - x0;
  const fy = gy - y0;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = grid[y0 * cells + x0]!;
  const b = grid[y0 * cells + x1]!;
  const c = grid[y1 * cells + x0]!;
  const d = grid[y1 * cells + x1]!;
  return (a * (1 - ux) + b * ux) * (1 - uy) + (c * (1 - ux) + d * ux) * uy;
}

export function getSharedWoodFieldTexture(): THREE.DataTexture {
  if (cachedWoodField) return cachedWoodField;
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  const g1 = makePeriodicGrid(16, 1031);
  const g2 = makePeriodicGrid(32, 2089);
  const g3 = makePeriodicGrid(64, 4127);
  const g4 = makePeriodicGrid(24, 7919);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const n1 = samplePeriodic(g1, 16, u * 16, v * 16);
      const n2 = samplePeriodic(g2, 32, u * 32, v * 32);
      const n3 = samplePeriodic(g3, 64, u * 64, v * 64);
      const fbm = n1 * 0.56 + n2 * 0.29 + n3 * 0.15;
      const fine = samplePeriodic(g4, 24, u * 24, v * 24);
      const idx = (y * size + x) * 4;
      data[idx] = Math.round(n2 * 255);
      data[idx + 1] = Math.round(fbm * 255);
      data[idx + 2] = Math.round(fine * 255);
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  cachedWoodField = tex;
  return tex;
}

/* ---------------- Procedural Carved Wood GLSL (fwidth Anti-Shimmer) ---------------- */
const WOOD_FRAGMENT_HELPERS = /* glsl */ `
vec3 vvTimberField(vec2 p) {
  return texture2D(uWoodField, p * 0.0625).rgb;
}
float vvTimberN(vec2 p) {
  return texture2D(uWoodField, p * 0.0625).r;
}
struct VvWood { vec3 col; float rough; float h; };

VvWood vvWoodSample(vec3 op) {
  vec3 p = op * uGrainScale;
  vec2 seed = vec2(uWoodSeed, uWoodSeed * 1.37);
  float along = uAxis < 0.5 ? p.x : (uAxis < 1.5 ? p.y : p.z);
  vec2 cross2 = uAxis < 0.5 ? p.yz : (uAxis < 1.5 ? p.xz : p.xy);
  float across = cross2.x + cross2.y * 0.35;
  vec3 an = abs(vWoodNormal);
  float endgrain = uAxis < 0.5 ? an.x : (uAxis < 1.5 ? an.y : an.z);

  vec3 broad = vvTimberField(vec2(along * 0.45, across * 1.2) + seed);
  float drift = (broad.g - 0.5) * 0.55;
  float rCoord = length(cross2 + vec2(0.45, -0.35) + drift * 0.4) * uRingFreq + drift * 1.6;
  float ringPx = max(length(dFdx(rCoord)), length(dFdy(rCoord)));
  float ringWave = fract(rCoord);
  float late = smoothstep(0.55, 0.82, ringWave) * (1.0 - smoothstep(0.86, 0.99, ringWave));
  late *= 1.0 - smoothstep(0.28, 0.90, ringPx);

  vec2 vesselP = mix(vec2(across * 46.0, along * 5.0), cross2 * 44.0, endgrain);
  vec3 vessels = vvTimberField(vesselP + seed);
  float vesselPx = max(length(dFdx(vesselP)), length(dFdy(vesselP)));
  float pores = smoothstep(0.60, 0.78, vessels.r) * smoothstep(0.42, 0.68, vessels.b);
  pores *= 1.0 - smoothstep(0.22, 0.88, vesselPx);

  vec2 fibreP = vec2(across * 95.0, along * 2.0) + seed;
  float fibrePx = max(length(dFdx(fibreP)), length(dFdy(fibreP)));
  float fibres = (vvTimberN(fibreP) - 0.5) * (1.0 - endgrain * 0.7);
  fibres *= 1.0 - smoothstep(0.18, 0.85, fibrePx);

  vec2 rayP = vec2(across * 10.0, along * 58.0) + seed + 17.0;
  vec3 rayField = vvTimberField(rayP);
  float rayPx = max(length(dFdx(rayP)), length(dFdy(rayP)));
  float rays = smoothstep(0.64, 0.78, rayField.r) * uRays * (1.0 - smoothstep(0.16, 0.65, rayPx));

  float tone = 0.14 + late * 0.42 + pores * 0.22 - fibres * 0.14 + (broad.g - 0.5) * 0.24;
  VvWood w;
  w.col = mix(uPale, uDark, clamp(tone, 0.04, 0.84));
  w.col = mix(w.col, uPale * 1.05, rays * 0.22);
  w.col *= 1.0 - endgrain * (0.04 + pores * 0.08);
  w.rough = 0.90 + late * 0.12 + pores * 0.16 + (broad.b - 0.5) * 0.16 - rays * 0.06;
  float ringRelief = 1.0 - smoothstep(0.08, 0.26, ringPx);
  float poreRelief = 1.0 - smoothstep(0.05, 0.20, vesselPx);
  w.h = late * 0.22 * ringRelief - pores * 0.36 * poreRelief + fibres * 0.08 + rays * 0.05;
  return w;
}

vec3 vvBumpNormal(vec3 posVS, vec3 nrm, float h, float scale) {
  vec3 sx = dFdx(posVS);
  vec3 sy = dFdy(posVS);
  vec3 R1 = cross(sy, nrm);
  vec3 R2 = cross(nrm, sx);
  float det = dot(sx, R1);
  vec2 dH = vec2(dFdx(h), dFdy(h)) * scale;
  vec3 grad = sign(det) * (dH.x * R1 + dH.y * R2);
  float lim = abs(det) * 0.35;
  grad *= min(1.0, lim / max(length(grad), 1e-20));
  return normalize(abs(det) * nrm - grad);
}
`;

export interface CarvedWoodOptions {
  palette: WoodPaletteId;
  envMap?: THREE.Texture | null;
  axis?: 0 | 1 | 2;
  grainScale?: number;
  ringFreq?: number;
  bump?: number;
  envMapIntensity?: number;
  fog?: boolean;
}

export function createCarvedWoodMaterial(opts: CarvedWoodOptions): THREE.MeshPhysicalMaterial {
  const spec = WOOD_PALETTES[opts.palette];
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: spec.rough,
    metalness: 0.0,
    ior: 1.43,
    specularIntensity: 0.72,
    clearcoat: spec.coat,
    clearcoatRoughness: 0.34,
    sheen: spec.sheen,
    sheenRoughness: 0.48,
    sheenColor: new THREE.Color(spec.pale).multiplyScalar(0.65),
    envMap: opts.envMap ?? null,
    envMapIntensity: opts.envMapIntensity ?? 0.42,
    fog: opts.fog ?? true,
  });

  const uniforms = {
    uPale: { value: new THREE.Color(spec.pale) },
    uDark: { value: new THREE.Color(spec.dark) },
    uGrainScale: { value: opts.grainScale ?? 1.6 },
    uAxis: { value: opts.axis ?? 0 },
    uRingFreq: { value: opts.ringFreq ?? 5.4 },
    uBump: { value: (opts.bump ?? 0.45) * 0.018 },
    uRays: { value: spec.rays },
    uWoodSeed: { value: (++woodSerial) * 7.113 },
    uWoodField: { value: getSharedWoodFieldTexture() },
  };

  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vVvOP;\nvarying vec3 vWoodNormal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvVvOP = position; vWoodNormal = normal;');

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vVvOP;
        varying vec3 vWoodNormal;
        uniform vec3 uPale;
        uniform vec3 uDark;
        uniform float uGrainScale, uAxis, uRingFreq, uBump, uRays, uWoodSeed;
        uniform sampler2D uWoodField;
        ${WOOD_FRAGMENT_HELPERS}`
      )
      .replace('#include <map_fragment>', '#include <map_fragment>\nVvWood vvW = vvWoodSample(vVvOP);\ndiffuseColor.rgb *= vvW.col;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(roughness * vvW.rough, 0.34, 1.0);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = vvBumpNormal(-vViewPosition, normal, vvW.h, uBump);');
  };
  mat.customProgramCacheKey = () => 'vv-carved-wood-v1';
  return mat;
}

/* ---------------- Linear-HDR Studio Window PMREM Environment ---------------- */
export function createStudioEnvironment(renderer: THREE.WebGLRenderer, mood: LightingMood): THREE.Texture {
  const studio = new THREE.Scene();
  studio.background = mood === 'sunlit'
    ? new THREE.Color(0.62, 0.56, 0.48)
    : new THREE.Color(0.055, 0.050, 0.048);

  const disposables: Array<{ geometry: THREE.BufferGeometry; material: THREE.Material }> = [];
  const addCard = (w: number, h: number, pos: [number, number, number], col: [number, number, number]) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(col[0], col[1], col[2]),
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(pos[0], pos[1], pos[2]);
    m.lookAt(0, 0, 0);
    studio.add(m);
    disposables.push({ geometry: geo, material: mat });
  };

  // Multi-pane wooden window behind-left matching key light direction
  const windowBoost = mood === 'sunlit' ? 1.15 : 1.0;
  const winGroup = new THREE.Group();
  winGroup.position.set(-2.4, 4.1, -3.0);
  winGroup.lookAt(0, 0, 0);
  winGroup.scale.setScalar(0.5);
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      const geo = new THREE.PlaneGeometry(1.3, 1.45);
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(3.6 * windowBoost, 3.25 * windowBoost, 2.7 * windowBoost),
        side: THREE.DoubleSide,
        toneMapped: false,
      });
      const pane = new THREE.Mesh(geo, mat);
      pane.position.set((c - 1) * 1.42, (r - 0.5) * 1.56, 0);
      winGroup.add(pane);
      disposables.push({ geometry: geo, material: mat });
    }
  }
  studio.add(winGroup);

  // Cool sky fill card, warm rim card, warm floor bounce
  addCard(3.4, 5.0, [5.6, 1.8, 2.4], mood === 'sunlit' ? [0.95, 1.12, 1.32] : [0.52, 0.68, 0.90]);
  addCard(2.4, 4.4, [2.2, 2.4, -5.2], [1.65, 1.30, 0.92]);
  addCard(9.0, 9.0, [0, -4.0, 0], mood === 'sunlit' ? [0.65, 0.52, 0.38] : [0.18, 0.12, 0.07]);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(studio, 0.03, 0.1, 40);
  pmrem.dispose();
  for (const d of disposables) {
    d.geometry.dispose();
    d.material.dispose();
  }
  return rt.texture;
}

/* ---------------- Dual Lighting Mood Rig (Sunlit Montessori + Cozy Kibori Lantern) ---------------- */
export interface AtelierLightingRig {
  key: THREE.DirectionalLight;
  fill: THREE.DirectionalLight;
  rim: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  handLamp: THREE.PointLight;
  shaftGroup: THREE.Group;
  shaftMat: THREE.ShaderMaterial;
  dustPoints: THREE.Points;
  dustMat: THREE.ShaderMaterial;
  dispose: () => void;
}

const SHAFT_FRAG = /* glsl */ `
varying vec2 vUv;
varying float vY;
uniform float uTime;
uniform float uGain;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float vNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}
void main() {
  float across = clamp(abs(vUv.x - 0.5) * 2.0, 0.0, 1.0);
  float a = pow(max(0.0, 1.0 - across), 2.2) * smoothstep(0.0, 0.24, vUv.y) * smoothstep(1.0, 0.40, vUv.y);
  float f = vNoise(vec2(vUv.x * 3.4, vUv.y * 1.5 - uTime * 0.025)) * 0.65
          + vNoise(vec2(vUv.x * 6.8, vUv.y * 3.0 - uTime * 0.045)) * 0.35;
  a *= 0.58 + 0.42 * f;
  a *= smoothstep(0.04, 0.42, vY);
  gl_FragColor = vec4(vec3(1.0, 0.86, 0.60) * max(a, 0.0) * uGain, 1.0);
}
`;

export function createAtelierLightingRig(
  scene: THREE.Scene,
  mood: LightingMood,
  shadowSize = 2048
): AtelierLightingRig {
  const key = new THREE.DirectionalLight(0xfff2dc, mood === 'sunlit' ? 2.15 : 2.35);
  key.position.set(-3.2, 5.4, 2.6);
  key.castShadow = true;
  key.shadow.mapSize.set(shadowSize, shadowSize);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 18;
  key.shadow.camera.left = -4.2;
  key.shadow.camera.right = 4.2;
  key.shadow.camera.top = 3.2;
  key.shadow.camera.bottom = -2.8;
  key.shadow.bias = -0.00025;
  key.shadow.normalBias = shadowSize > 2048 ? 0.0045 : 0.0075;
  key.shadow.radius = 2.5;
  scene.add(key, key.target);

  const fill = new THREE.DirectionalLight(0xc2dbf2, mood === 'sunlit' ? 0.85 : 0.58);
  fill.position.set(4.5, 2.2, 3.8);
  scene.add(fill);

  const rim = new THREE.DirectionalLight(0xffdfb0, mood === 'sunlit' ? 0.72 : 0.82);
  rim.position.set(2.8, 2.2, -5.0);
  scene.add(rim);

  const hemi = new THREE.HemisphereLight(
    mood === 'sunlit' ? 0xfff8ec : 0xb5c5d7,
    mood === 'sunlit' ? 0x8b6743 : 0x35281c,
    mood === 'sunlit' ? 0.58 : 0.22
  );
  scene.add(hemi);

  // Enable layer 1 on all lights so lifted-in-hand objects stay richly lit!
  [key, fill, rim, hemi].forEach((l) => l.layers.enable(1));

  // Warm lamp that turns on ONLY for layer 1 (in-hand inspection)
  const handLamp = new THREE.PointLight(0xffbe74, 0, 8, 2);
  handLamp.layers.set(1);
  scene.add(handLamp);

  // Volumetric sunbeam shafts (alpha-safe CustomBlending)
  const shaftMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uGain: { value: mood === 'sunlit' ? 0.065 : 0.145 } },
    vertexShader: `
      varying vec2 vUv;
      varying float vY;
      void main() {
        vUv = uv;
        vY = (modelMatrix * vec4(position, 1.0)).y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: SHAFT_FRAG,
    transparent: true,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
    depthWrite: false,
    depthTest: true,
    side: THREE.DoubleSide,
  });

  const shaftGroup = new THREE.Group();
  const shaftGeos: THREE.PlaneGeometry[] = [];
  const beamConfigs: Array<[number, number, number]> = [
    [-1.4, 0.72, -1.6],
    [-0.55, 0.82, -1.5],
    [0.25, 0.92, -1.45],
    [1.1, 0.72, -1.55],
  ];
  for (const [bx, bw, bz] of beamConfigs) {
    const geo = new THREE.PlaneGeometry(bw, 4.4);
    shaftGeos.push(geo);
    const mesh = new THREE.Mesh(geo, shaftMat);
    mesh.position.set(bx, 1.75, bz);
    mesh.rotation.z = -0.34;
    mesh.rotation.y = 0.14;
    mesh.renderOrder = 18;
    mesh.frustumCulled = false;
    shaftGroup.add(mesh);
  }
  scene.add(shaftGroup);

  // Golden floating dust motes (bokeh points)
  const count = 420;
  const positions = new Float32Array(count * 3);
  const aux = new Float32Array(count * 2);
  const rand = seededRand(20261220);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = -3.0 + rand() * 6.0;
    positions[i * 3 + 1] = 0.1 + rand() * 3.0;
    positions[i * 3 + 2] = -2.2 + rand() * 3.8;
    aux[i * 2] = 0.45 + rand() * 1.1;
    aux[i * 2 + 1] = rand() * Math.PI * 2;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  dustGeo.setAttribute('aAux', new THREE.Float32BufferAttribute(aux, 2));

  const dustMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uDpr: { value: 1 },
      uGain: { value: mood === 'sunlit' ? 0.55 : 1.0 },
    },
    vertexShader: `
      attribute vec2 aAux;
      varying float vAlpha;
      uniform float uTime, uDpr, uGain;
      void main() {
        vec3 p = position;
        p.y = mod(p.y + uTime * 0.035, 3.0) + 0.08;
        p.x += cos(uTime * 0.18 + aAux.y) * 0.12;
        p.z += sin(uTime * 0.14 + aAux.y * 1.3) * 0.09;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float d = max(0.8, -mv.z);
        float sz = aAux.x * (16.0 / d);
        vAlpha = (0.32 + 0.28 * sin(uTime * 0.5 + aAux.y)) * smoothstep(9.0, 2.0, d) * uGain;
        gl_PointSize = clamp(sz * uDpr, 3.0 * uDpr, 24.0 * uDpr);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying float vAlpha;
      void main() {
        float r = length(gl_PointCoord - 0.5);
        float a = exp(-r * r * 14.0) * (1.0 - smoothstep(0.35, 0.5, r));
        gl_FragColor = vec4(vec3(1.0, 0.87, 0.62) * a * vAlpha * 1.9, 1.0);
      }
    `,
    transparent: true,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
    depthWrite: false,
    depthTest: true,
  });

  const dustPoints = new THREE.Points(dustGeo, dustMat);
  dustPoints.frustumCulled = false;
  dustPoints.renderOrder = 20;
  scene.add(dustPoints);

  return {
    key,
    fill,
    rim,
    hemi,
    handLamp,
    shaftGroup,
    shaftMat,
    dustPoints,
    dustMat,
    dispose: () => {
      shaftMat.dispose();
      shaftGeos.forEach((g) => g.dispose());
      dustGeo.dispose();
      dustMat.dispose();
    },
  };
}

export function applyAtelierMoodAndSun(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  rig: AtelierLightingRig,
  mood: LightingMood,
  sunAngle: number
) {
  const clearHex = mood === 'sunlit' ? 0xf6efe2 : 0x1a120c;
  renderer.setClearColor(clearHex, 1);
  if (scene.fog instanceof THREE.FogExp2) {
    scene.fog.color.setHex(clearHex);
    scene.fog.density = mood === 'sunlit' ? 0.055 : 0.13;
  }

  // Sweep key light and sunbeam tilt across [-1, 1]
  const clamped = Math.max(-1, Math.min(1, sunAngle));
  const az = -0.62 + clamped * 0.85;
  rig.key.position.set(Math.sin(az) * 5.8, 4.8 - Math.abs(clamped) * 0.6, Math.cos(az) * 4.2);
  rig.key.intensity = mood === 'sunlit' ? 2.15 : 2.45;
  rig.fill.intensity = mood === 'sunlit' ? 0.85 : 0.56;
  rig.rim.intensity = mood === 'sunlit' ? 0.72 : 0.84;
  rig.hemi.color.setHex(mood === 'sunlit' ? 0xfff8ec : 0xb5c5d7);
  rig.hemi.groundColor.setHex(mood === 'sunlit' ? 0x8b6743 : 0x35281c);
  rig.hemi.intensity = mood === 'sunlit' ? 0.58 : 0.22;

  rig.shaftMat.uniforms.uGain!.value = mood === 'sunlit' ? 0.065 : 0.145;
  rig.dustMat.uniforms.uGain!.value = mood === 'sunlit' ? 0.55 : 1.0;
  rig.shaftGroup.rotation.z = -clamped * 0.22;
  rig.shaftGroup.position.x = clamped * 0.75;
}

/* ---------------- Soft Grounded Contact Shadow Pool (Zero Peter-Panning) ---------------- */
export function createContactShadowPool(width: number, depth: number, opacity = 0.52): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uOpacity: { value: opacity } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uOpacity;
      void main() {
        vec2 d = (vUv - 0.5) * 2.0;
        float r = length(d);
        float a = pow(1.0 - smoothstep(0.28, 1.0, r), 1.65);
        gl_FragColor = vec4(0.14, 0.08, 0.04, a * uOpacity);
      }
    `,
  });
  const geo = new THREE.PlaneGeometry(width, depth);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.002;
  mesh.renderOrder = 2;
  return mesh;
}

export function isWebGL2Available(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}
