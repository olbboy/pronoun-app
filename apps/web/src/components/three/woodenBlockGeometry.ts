import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { ToneId } from '@vanvui/phonics-engine';
import { createCarvedWoodMaterial, type WoodPaletteId } from './woodShaderEngine';

/**
 * MengTo-grade High-Poly Beveled Wooden Phonics Blocks, 3D Sculpted Vietnamese Tones,
 * Wireframe-to-Solid Construction Sequence, and Celebratory Spark Burst System.
 */

export interface WoodBlockConfig {
  text: string;
  subText?: string;
  backText?: string;
  topText?: string;
  palette: WoodPaletteId;
  width: number;
  height: number;
  depth: number;
  envMap?: THREE.Texture | null;
  maxAnisotropy?: number;
}

export interface WoodBlockAssembly {
  group: THREE.Group;
  solidGroup: THREE.Group;
  wireframe: THREE.LineSegments;
  wireMat: THREE.LineBasicMaterial;
  dispose: () => void;
}

interface FaceColors {
  bg: string;
  border: string;
  ink: string;
  subInk: string;
  dot: string;
}

const FACE_THEME: Record<WoodPaletteId, FaceColors> = {
  hinoki: { bg: '#faf1df', border: '#cfa972', ink: '#3a2414', subInk: '#805734', dot: '#d99848' },
  walnut: { bg: '#f2e4ce', border: '#9c7148', ink: '#342012', subInk: '#6e4a2b', dot: '#b67d46' },
  coral: { bg: '#fff3ee', border: '#e5876e', ink: '#9f2f1e', subInk: '#b95846', dot: '#e05b42' },
  ocean: { bg: '#eef7fd', border: '#75b2db', ink: '#174e78', subInk: '#3d749c', dot: '#2d7fb8' },
  amber: { bg: '#fff8e2', border: '#e4b34a', ink: '#7d4a08', subInk: '#9c681c', dot: '#e5a024' },
  jade: { bg: '#ecf9f3', border: '#65b89a', ink: '#145845', subInk: '#2f7a64', dot: '#289472' },
};

function createEngravedFaceTexture(
  label: string,
  subLabel: string | undefined,
  palette: WoodPaletteId,
  maxAnisotropy: number,
  isSubtleTop = false
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const theme = FACE_THEME[palette];

  // Warm parchment-wood inlay background with subtle horizontal grain lines
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(130, 88, 46, 0.06)';
  ctx.lineWidth = 2;
  for (let y = 10; y < size; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(size * 0.33, y + 3, size * 0.66, y - 3, size, y);
    ctx.stroke();
  }

  // Carved inner bevel frame
  const pad = 28;
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(pad, pad, size - pad * 2, size - pad * 2, 42);
  ctx.stroke();

  // Inner subtle highlight groove
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(pad + 8, pad + 8, size - (pad + 8) * 2, size - (pad + 8) * 2, 34);
  ctx.stroke();

  // Corner wooden peg accent dot
  ctx.fillStyle = theme.dot;
  ctx.beginPath();
  ctx.arc(size - 64, 64, 12, 0, Math.PI * 2);
  ctx.fill();

  // Adaptive font size for crisp Vietnamese diacritics (including stacked â + sắc / ư + hỏi!)
  const charCount = [...label].length;
  const fontSize = isSubtleTop
    ? charCount > 10
      ? 42
      : 54
    : charCount <= 1
      ? 248
      : charCount === 2
        ? 198
        : charCount === 3
          ? 152
          : charCount <= 5
            ? 112
            : 84;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${fontSize}px "Playpen Sans", "Andika", system-ui, sans-serif`;

  const cy = subLabel ? size * 0.45 : size * 0.52;

  // Engraved recessed highlight + warm ink body (clamped with maxWidth so text never clips)
  const maxTextW = size - 96;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.fillText(label, size / 2, cy + 4, maxTextW);
  ctx.fillStyle = theme.ink;
  ctx.fillText(label, size / 2, cy, maxTextW);

  if (subLabel) {
    const subFont = subLabel.length > 18 ? 34 : 42;
    ctx.font = `700 ${subFont}px "Andika", system-ui, sans-serif`;
    ctx.fillStyle = theme.subInk;
    ctx.fillText(subLabel, size / 2, size * 0.80, size - 96);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

export function createBeveledWoodBlock(cfg: WoodBlockConfig): WoodBlockAssembly {
  const group = new THREE.Group();
  const solidGroup = new THREE.Group();
  group.add(solidGroup);

  const aniso = cfg.maxAnisotropy ?? 4;
  const radius = Math.min(cfg.width, cfg.height, cfg.depth) * 0.10;
  const bodyGeo = new RoundedBoxGeometry(cfg.width, cfg.height, cfg.depth, 4, radius);
  const bodyMat = createCarvedWoodMaterial({
    palette: cfg.palette,
    envMap: cfg.envMap,
    axis: 0,
    grainScale: 1.9,
    ringFreq: 6.0,
    bump: 0.42,
    envMapIntensity: 0.45,
    fog: false,
  });

  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  solidGroup.add(bodyMesh);

  const disposables: Array<{ dispose: () => void }> = [bodyGeo, bodyMat];

  // Recessed front medallion face
  const faceW = cfg.width * 0.84;
  const faceH = cfg.height * 0.84;
  const faceGeo = new THREE.PlaneGeometry(faceW, faceH);
  disposables.push(faceGeo);

  const frontTex = createEngravedFaceTexture(cfg.text, cfg.subText, cfg.palette, aniso);
  const frontMat = new THREE.MeshPhysicalMaterial({
    map: frontTex,
    roughness: 0.42,
    metalness: 0,
    clearcoat: 0.16,
    clearcoatRoughness: 0.35,
    envMap: cfg.envMap ?? null,
    envMapIntensity: 0.32,
    fog: false,
  });
  const frontMesh = new THREE.Mesh(faceGeo, frontMat);
  frontMesh.position.z = cfg.depth / 2 + 0.002;
  frontMesh.receiveShadow = true;
  solidGroup.add(frontMesh);
  disposables.push(frontTex, frontMat);

  // Back face (shows uppercase or alternate glyph when spun 360° in hand!)
  const backLabel = cfg.backText ?? cfg.text.toUpperCase();
  const backTex = createEngravedFaceTexture(backLabel, cfg.subText, cfg.palette, aniso);
  const backMat = new THREE.MeshPhysicalMaterial({
    map: backTex,
    roughness: 0.44,
    metalness: 0,
    clearcoat: 0.14,
    clearcoatRoughness: 0.38,
    envMap: cfg.envMap ?? null,
    envMapIntensity: 0.32,
    fog: false,
  });
  const backMesh = new THREE.Mesh(faceGeo, backMat);
  backMesh.position.z = -(cfg.depth / 2 + 0.002);
  backMesh.rotation.y = Math.PI;
  solidGroup.add(backMesh);
  disposables.push(backTex, backMat);

  // Optional engraved top face (e.g. spelling hint or small mark)
  if (cfg.topText) {
    const topGeo = new THREE.PlaneGeometry(cfg.width * 0.80, cfg.depth * 0.80);
    const topTex = createEngravedFaceTexture(cfg.topText, undefined, cfg.palette, aniso, true);
    const topMat = new THREE.MeshStandardMaterial({
      map: topTex,
      roughness: 0.52,
      metalness: 0,
      fog: false,
    });
    const topMesh = new THREE.Mesh(topGeo, topMat);
    topMesh.position.y = cfg.height / 2 + 0.002;
    topMesh.rotation.x = -Math.PI / 2;
    solidGroup.add(topMesh);
    disposables.push(topGeo, topTex, topMat);
  }

  // Architectural golden wireframe shell for MengTo 3d-construction-sequence
  const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(cfg.width * 1.01, cfg.height * 1.01, cfg.depth * 1.01));
  const wireMat = new THREE.LineBasicMaterial({
    color: 0xe6a83a,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const wireframe = new THREE.LineSegments(edgeGeo, wireMat);
  group.add(wireframe);
  disposables.push(edgeGeo, wireMat);

  return {
    group,
    solidGroup,
    wireframe,
    wireMat,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

/* ---------------- 6 Sculpted 3D Vietnamese Tone Glyphs ---------------- */
export function createToneSculpture3D(
  tone: ToneId,
  envMap?: THREE.Texture | null
): WoodBlockAssembly {
  const group = new THREE.Group();
  const solidGroup = new THREE.Group();
  group.add(solidGroup);

  const mat = createCarvedWoodMaterial({
    palette: 'amber',
    envMap,
    axis: 0,
    grainScale: 3.0,
    ringFreq: 7.0,
    bump: 0.35,
    envMapIntensity: 0.55,
    fog: false,
  });

  let geo: THREE.BufferGeometry;
  if (tone === 'ngang') {
    geo = new RoundedBoxGeometry(0.46, 0.085, 0.11, 3, 0.032);
  } else if (tone === 'huyen') {
    geo = new RoundedBoxGeometry(0.44, 0.095, 0.11, 3, 0.032);
    geo.rotateZ(-0.56);
  } else if (tone === 'sac') {
    geo = new RoundedBoxGeometry(0.44, 0.095, 0.11, 3, 0.032);
    geo.rotateZ(0.56);
  } else if (tone === 'hoi') {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.12, 0.12, 0),
      new THREE.Vector3(0.0, 0.19, 0),
      new THREE.Vector3(0.11, 0.10, 0),
      new THREE.Vector3(0.02, -0.02, 0),
      new THREE.Vector3(-0.02, -0.15, 0),
    ]);
    geo = new THREE.TubeGeometry(curve, 24, 0.048, 12, false);
  } else if (tone === 'nga') {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.22, -0.03, 0),
      new THREE.Vector3(-0.09, 0.09, 0),
      new THREE.Vector3(0.09, -0.07, 0),
      new THREE.Vector3(0.22, 0.05, 0),
    ]);
    geo = new THREE.TubeGeometry(curve, 24, 0.048, 12, false);
  } else {
    // nặng — turned amber wooden sphere
    geo = new THREE.SphereGeometry(0.095, 24, 24);
  }

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  solidGroup.add(mesh);

  const edgeGeo = new THREE.EdgesGeometry(geo, 22);
  const wireMat = new THREE.LineBasicMaterial({
    color: 0xf0b541,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const wireframe = new THREE.LineSegments(edgeGeo, wireMat);
  group.add(wireframe);

  return {
    group,
    solidGroup,
    wireframe,
    wireMat,
    dispose: () => {
      geo.dispose();
      mat.dispose();
      edgeGeo.dispose();
      wireMat.dispose();
    },
  };
}

/* ---------------- MengTo 3d-construction-sequence Rigid Assembly ---------------- */
export interface ConstructionPart {
  assembly: WoodBlockAssembly;
  finalPos: THREE.Vector3;
  travel: THREE.Vector3;
  start: number; // normalized 0..0.55
}

const smoothstep = (a: number, b: number, x: number): number => {
  const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

export function updateConstructionPhase(parts: readonly ConstructionPart[], phase: number) {
  const clamped = Math.max(0, Math.min(1, phase));
  for (const part of parts) {
    const wire = (clamped - part.start) / 0.24;
    const solid = (clamped - part.start - 0.08) / 0.28;
    const remaining = 1 - Math.max(0, Math.min(1, solid));
    const offset = remaining * remaining;

    part.assembly.group.position
      .copy(part.finalPos)
      .addScaledVector(part.travel, offset);

    const wireAlpha = smoothstep(0, 0.28, wire) * (1 - smoothstep(0.56, 1.15, solid));
    part.assembly.wireMat.opacity = clamped >= 1 ? 0 : wireAlpha * 0.92;
    part.assembly.wireframe.visible = part.assembly.wireMat.opacity > 0.01;

    const showSolid = solid > 0.01 || clamped >= 1;
    part.assembly.solidGroup.visible = showSolid;
    const settleScale = clamped >= 1 ? 1 : 0.86 + 0.14 * smoothstep(0, 1, solid);
    part.assembly.solidGroup.scale.setScalar(settleScale);
  }
}

/* ---------------- Celebratory Golden Spark Burst ---------------- */
export interface SparkBurstSystem {
  points: THREE.Points;
  trigger: (origin: THREE.Vector3) => void;
  update: (dt: number) => boolean;
  dispose: () => void;
}

export function createSparkBurstSystem(count = 44): SparkBurstSystem {
  const positions = new Float32Array(count * 3);
  const velocities = new Float32Array(count * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const mat = new THREE.PointsMaterial({
    color: 0xffc857,
    size: 0.08,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geo, mat);
  points.visible = false;
  points.frustumCulled = false;

  let life = 0;
  const maxLife = 0.85;

  return {
    points,
    trigger: (origin: THREE.Vector3) => {
      life = maxLife;
      points.visible = true;
      for (let i = 0; i < count; i++) {
        positions[i * 3] = origin.x;
        positions[i * 3 + 1] = origin.y;
        positions[i * 3 + 2] = origin.z;
        const theta = (i / count) * Math.PI * 2 + (i % 5) * 0.2;
        const spd = 0.7 + ((i * 37) % 10) * 0.14;
        velocities[i * 3] = Math.cos(theta) * spd;
        velocities[i * 3 + 1] = 1.1 + ((i * 19) % 7) * 0.25;
        velocities[i * 3 + 2] = Math.sin(theta) * spd;
      }
      geo.attributes.position!.needsUpdate = true;
    },
    update: (dt: number) => {
      if (life <= 0) return false;
      life = Math.max(0, life - dt);
      const t = life / maxLife;
      mat.opacity = t * 0.95;
      for (let i = 0; i < count; i++) {
        const idx = i * 3;
        velocities[idx + 1] = (velocities[idx + 1] ?? 0) - 3.2 * dt;
        positions[idx] = (positions[idx] ?? 0) + (velocities[idx] ?? 0) * dt;
        positions[idx + 1] = (positions[idx + 1] ?? 0) + (velocities[idx + 1] ?? 0) * dt;
        positions[idx + 2] = (positions[idx + 2] ?? 0) + (velocities[idx + 2] ?? 0) * dt;
      }
      geo.attributes.position!.needsUpdate = true;
      if (life <= 0) points.visible = false;
      return true;
    },
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}
