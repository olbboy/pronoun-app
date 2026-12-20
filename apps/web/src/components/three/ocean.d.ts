import type * as THREE from 'three';

export interface OceanWavesHandle {
  count: number;
  windX: number;
  windZ: number;
  uPhase: Float32Array;
  time: number;
  offX: number;
  offZ: number;
  amplitude: number;
  steepness: number;
  setSeaState: (scale: number) => void;
  update: (dt: number) => void;
  height: (x: number, z: number) => number;
}

export interface PlanarReflectionHandle {
  target: THREE.WebGLRenderTarget;
  texture: THREE.Texture;
  matrix: THREE.Matrix4;
  camera: THREE.PerspectiveCamera;
  setSize: (width: number, height: number) => void;
  render: (scene: THREE.Scene, viewCamera: THREE.PerspectiveCamera) => void;
  dispose: () => void;
}

export interface OceanHandle {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  uniforms: Record<string, { value: unknown }>;
  setReflection: (reflection: PlanarReflectionHandle | null) => void;
  update: (opts: {
    time: number;
    camera: THREE.PerspectiveCamera;
    ship?: { x: number; z: number; fx: number; fz: number };
  }) => void;
  dispose: () => void;
}

export function createWaves(opts?: {
  direction?: number;
  gravity?: number;
}): OceanWavesHandle;

export function bakeOceanDetail(
  threeNs: typeof THREE,
  renderer: THREE.WebGLRenderer,
  opts?: { size?: number },
): THREE.Texture;

export function createOceanGeometry(
  threeNs: typeof THREE,
  opts?: { rings?: number; segments?: number },
): THREE.BufferGeometry;

export function createOcean(
  threeNs: typeof THREE,
  opts: {
    waves: OceanWavesHandle;
    detailTexture: THREE.Texture;
    skyCube: THREE.CubeTexture;
    sunDirection: THREE.Vector3;
    hazeGLSL?: string;
    hazeUniforms?: Record<string, { value: unknown }>;
    rings?: number;
    segments?: number;
    fogDensity?: number;
  },
): OceanHandle;

export function createPlanarReflection(
  threeNs: typeof THREE,
  renderer: THREE.WebGLRenderer,
  opts?: { layer?: number; clipBias?: number; resolutionScale?: number },
): PlanarReflectionHandle;
