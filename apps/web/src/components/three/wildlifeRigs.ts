import * as THREE from 'three';

export interface ProceduralBirdRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  pose: (t: number, flight?: number) => void;
}

export interface PerchingButterflyRig {
  root: THREE.Group;
  perchPosition: THREE.Vector3;
  restQuaternion: THREE.Quaternion;
  isFlying: () => boolean;
  triggerFlight: () => boolean;
  update: (t: number, dt: number, reducedMotion: boolean) => void;
}

/**
 * Procedural feathered songbird rig inspired by MengTo's `animate-procedural-birds`.
 * Built from curved custom-buffer feather fans (9 primaries + 14 coverts per wing,
 * 7 tail feathers), sculpted body lobes, eyes, beak and articulated legs.
 * Dimensions in meters, +Z forward.
 */
export function createProceduralBirdRig(palette?: {
  primary?: number;
  belly?: number;
  mantle?: number;
  accent?: number;
}): ProceduralBirdRig {
  const bird = new THREE.Group();
  const body = new THREE.Group();
  const head = new THREE.Group();
  const tail = new THREE.Group();

  const makeMat = (color: number, roughness = 0.76, metalness = 0.04) =>
    new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      side: THREE.DoubleSide,
    });

  const charcoal = makeMat(palette?.primary ?? 0x242831, 0.74);
  const ivory = makeMat(palette?.belly ?? 0xf4ecd8, 0.82);
  const slate = makeMat(palette?.mantle ?? 0x5b6b7c, 0.78);
  const crest = makeMat(palette?.accent ?? 0xd98932, 0.72);
  const horn = makeMat(0x2d2722, 0.38, 0.08);

  bird.add(body);
  body.position.y = 0.059;
  body.add(head, tail);
  head.position.set(0, 0.036, 0.038);
  tail.position.set(0, 0, -0.043);

  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

  function lobe(
    parent: THREE.Object3D,
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
  ) {
    const part = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), material);
    part.scale.set(sx, sy, sz);
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    parent.add(part);
    return part;
  }

  function shaft(
    parent: THREE.Object3D,
    a: THREE.Vector3,
    b: THREE.Vector3,
    r: number,
    material: THREE.Material,
  ) {
    const delta = new THREE.Vector3().subVectors(b, a);
    const len = Math.max(0.0001, delta.length());
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.65, r, len, 7), material);
    mesh.position.copy(a).lerp(b, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function feather(
    parent: THREE.Object3D,
    rootPos: THREE.Vector3,
    tipPos: THREE.Vector3,
    width: number,
    material: THREE.Material,
    lift = 0,
  ) {
    const axis = tipPos.clone().sub(rootPos);
    const side = v(axis.z, 0, -axis.x);
    if (side.lengthSq() < 1e-8) side.set(1, 0, 0);
    side.normalize();

    const positions: number[] = [];
    const indices: number[] = [];
    for (let i = 0; i <= 10; i++) {
      const u = i / 10;
      const breadth = Math.pow(Math.sin(Math.PI * u), 0.68) * width;
      const centre = rootPos.clone().addScaledVector(axis, u);
      centre.y += Math.sin(Math.PI * u) * lift;
      for (const k of [-1, 0, 1]) {
        const p = centre.clone().addScaledVector(side, k * breadth * (k < 0 ? 0.65 : 1));
        p.y -= Math.abs(k) * breadth * 0.21;
        positions.push(p.x, p.y, p.z);
      }
      if (i > 0) {
        for (let j = 0; j < 2; j++) {
          const a = (i - 1) * 3 + j;
          indices.push(a, a + 3, a + 1, a + 1, a + 3, a + 4);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
  }

  // Torso, mantle, chest, head & warm golden throat accent
  lobe(body, ivory, 0, 0, 0, 0.027, 0.03, 0.055);
  lobe(body, slate, 0, 0.012, -0.01, 0.025, 0.023, 0.049);
  lobe(head, ivory, 0, 0, 0, 0.021, 0.022, 0.024);
  lobe(head, charcoal, 0, 0.01, -0.002, 0.021, 0.014, 0.023);
  lobe(body, crest, 0, 0.013, 0.036, 0.021, 0.022, 0.017);

  for (const side of [-1, 1] as const) {
    lobe(head, charcoal, side * 0.017, 0.002, 0.003, 0.005, 0.005, 0.02);
    lobe(head, ivory, side * 0.018, 0.007, 0.008, 0.0036, 0.0029, 0.016);
    lobe(head, horn, side * 0.02, 0.004, 0.01, 0.0034, 0.0036, 0.0036);
  }

  const bill = new THREE.Mesh(new THREE.ConeGeometry(0.0055, 0.023, 10), horn);
  bill.rotation.x = Math.PI / 2;
  bill.position.set(0, 0.001, 0.032);
  bill.castShadow = true;
  head.add(bill);

  // 7-feather wagging tail fan
  for (let i = -3; i <= 3; i++) {
    feather(
      tail,
      v(0.0015 * i, 0, 0),
      v(i * 0.004, -0.006, -0.08 + Math.abs(i) * 0.005),
      0.0039,
      Math.abs(i) === 3 ? ivory : charcoal,
      0.002,
    );
  }

  // Wing feather fans & articulated legs
  const wings: THREE.Group[] = [];
  const legs = new THREE.Group();
  bird.add(legs);

  for (const sign of [-1, 1] as const) {
    const wing = new THREE.Group();
    wing.position.set(sign * 0.014, 0.01, 0.012);
    body.add(wing);
    wings.push(wing);

    for (let i = 0; i < 9; i++) {
      const u = i / 8;
      feather(
        wing,
        v(sign * 0.006 * u, 0.006 * u, 0),
        v(sign * (0.109 - 0.052 * u), -0.005 + 0.004 * u, -0.031 - 0.028 * u),
        0.0075,
        charcoal,
        0.006,
      );
    }
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 7; i++) {
        const u = i / 6;
        feather(
          wing,
          v(sign * 0.001, 0.003 + row * 0.0008, 0.004),
          v(
            sign * (0.077 - 0.051 * u) * (1 - row * 0.24),
            0.008,
            -0.021 - 0.015 * u + 0.003 * row,
          ),
          0.0068,
          row === 1 ? slate : ivory,
          0.006,
        );
      }
    }

    const ankle = v(sign * 0.014, 0.005, 0);
    shaft(legs, v(sign * 0.014, 0.042, 0.003), v(sign * 0.014, 0.021, -0.004), 0.0014, horn);
    shaft(legs, v(sign * 0.014, 0.021, -0.004), ankle, 0.001, horn);
    for (const spread of [-1, 0, 1]) {
      shaft(
        legs,
        ankle,
        v(sign * 0.014 + spread * 0.005, 0, 0.014 - Math.abs(spread) * 0.004),
        0.00065,
        horn,
      );
    }
    shaft(legs, ankle, v(sign * 0.014, 0, -0.009), 0.0007, horn);
  }

  function pose(t: number, flight = 0) {
    const f = THREE.MathUtils.clamp(flight, 0, 1);
    const wingBeat = Math.sin(t * 2 * Math.PI * 7.4);
    const breathe = Math.sin(t * 3.8);

    body.position.y = 0.059 + 0.00085 * breathe;
    head.rotation.y = 0.22 * Math.sin(t * 1.4) + 0.14 * Math.sin(t * 0.74);
    head.rotation.x = 0.05 * Math.sin(t * 2.1);
    tail.rotation.x = 0.08 + 0.12 * Math.sin(2.85 * t);

    for (let i = 0; i < wings.length; i++) {
      const wing = wings[i];
      if (!wing) continue;
      const sign = i === 1 ? 1 : -1;
      wing.rotation.order = 'YXZ';
      wing.rotation.y = sign * (1.2 - 0.99 * f);
      wing.rotation.z = sign * (-0.42 * (1 - f) + f * (0.14 + 0.77 * wingBeat));
    }

    legs.scale.y = 1 - 0.67 * f;
    legs.position.y = 0.045 * f;
  }

  pose(0, 0);
  return { root: bird, body, head, pose };
}

/**
 * Perching butterfly rig inspired by MengTo's `perching-butterfly`.
 * Bezier forewings + independently hinged hindwings with golden markings,
 * curved legs & antennae, and a 4-state banking flight loop:
 * 0 = perched (gentle wing breath) -> 1 = lift off -> 2 = banking loop -> 3 = settle.
 */
export function createPerchingButterflyRig(
  perchPosition: THREE.Vector3,
  perchNormal: THREE.Vector3 = new THREE.Vector3(0, 1, 0),
): PerchingButterflyRig {
  const animal = new THREE.Group();
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

  const addMesh = (
    geometry: THREE.BufferGeometry,
    color: number,
    parent: THREE.Object3D,
    x = 0,
    y = 0,
    z = 0,
    roughness = 0.68,
  ) => {
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness: 0.06,
      side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(geometry, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  };

  // Sculpted thorax, abdomen & head
  const torso = addMesh(new THREE.SphereGeometry(0.085, 14, 10), 0x2f291e, animal, 0, 0, 0, 0.74);
  torso.scale.set(0.74, 0.8, 2.36);
  addMesh(new THREE.SphereGeometry(0.067, 12, 10), 0x332c1f, animal, 0, 0.022, 0.18, 0.7);

  interface WingRig {
    sign: -1 | 1;
    pivot: THREE.Group;
    hind: THREE.Group;
  }
  const wings: WingRig[] = [];

  for (const s of [-1, 1] as const) {
    const pivot = new THREE.Group();
    animal.add(pivot);
    pivot.position.x = s * 0.036;

    // Forewing bezier silhouette
    const path = new THREE.Shape();
    path.moveTo(0, -0.16);
    path.bezierCurveTo(0.2, -0.5, 0.53, -0.46, 0.54, -0.29);
    path.bezierCurveTo(0.57, -0.18, 0.35, -0.06, 0.4, -0.05);
    path.bezierCurveTo(1.0, -0.1, 1.01, 0.35, 0.91, 0.65);
    path.bezierCurveTo(0.68, 0.68, 0.22, 0.33, 0, 0.04);
    path.closePath();

    const foreGeo = new THREE.ShapeGeometry(path, 18);
    foreGeo.rotateX(Math.PI / 2);
    foreGeo.scale(s, 1, 1);

    // Hinged hindwing
    const hind = new THREE.Group();
    pivot.add(hind);
    hind.position.z = -0.13;
    const lower = new THREE.Shape();
    lower.moveTo(0, 0);
    lower.bezierCurveTo(0.07, -0.36, 0.39, -0.55, 0.58, -0.4);
    lower.bezierCurveTo(0.66, -0.23, 0.38, -0.06, 0, 0);

    const hindGeo = new THREE.ShapeGeometry(lower, 15);
    hindGeo.rotateX(Math.PI / 2);
    hindGeo.scale(s, 1, 1);
    addMesh(hindGeo, 0x4e2d18, hind, 0, 0, 0, 0.62);
    const hindPatch = addMesh(hindGeo, 0xd47d2a, hind, 0, 0.012, 0, 0.52);
    hindPatch.scale.set(0.8, 1, 0.8);

    // Curved legs
    for (let leg = 0; leg < 3; leg++) {
      const z = (leg - 1) * 0.071;
      addMesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            v(s * 0.04, -0.015, z),
            v(s * 0.097, -0.063, z + 0.018),
            v(s * 0.105, -0.092, z + 0.051),
          ]),
          6,
          0.005,
          4,
        ),
        0x483a28,
        animal,
      );
    }

    // Forewing dark frame + vibrant Vietnamese amber-gold inlay + pearl rim spots
    addMesh(foreGeo, 0x2c221b, pivot, 0, 0, 0, 0.65);
    const patch = addMesh(foreGeo, 0xe89935, pivot, 0, 0.009, 0, 0.5);
    patch.scale.set(0.84, 1, 0.82);

    for (let j = 0; j < 5; j++) {
      const mark = addMesh(
        new THREE.SphereGeometry(0.034 - j * 0.0022, 8, 6),
        0xffe4a0,
        pivot,
        s * (0.75 - j * 0.084),
        0.026,
        0.37 - j * 0.045,
        0.4,
      );
      mark.scale.y = 0.17;
    }

    // Curved antennae
    const tip = v(s * 0.16, 0.21, 0.33);
    addMesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([v(s * 0.03, 0.035, 0.18), v(s * 0.08, 0.13, 0.23), tip]),
        8,
        0.008,
        4,
      ),
      0x302b20,
      animal,
    );

    wings.push({ sign: s, pivot, hind });
  }

  const perchPos = perchPosition.clone();
  const restQuat = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    perchNormal.clone().normalize(),
  );

  animal.position.copy(perchPos);
  animal.quaternion.copy(restQuat);

  let flightState = 0;
  let elapsed = 0;
  const durations = [Infinity, 0.72, 2.55, 1.15] as const;

  function triggerFlight(): boolean {
    if (flightState !== 0) return false;
    flightState = 1;
    elapsed = 0;
    return true;
  }

  function update(t: number, dt: number, reducedMotion: boolean) {
    if (reducedMotion) {
      flightState = 0;
      elapsed = 0;
    } else if (flightState > 0) {
      elapsed += dt;
      const dur = durations[flightState] ?? 1;
      if (elapsed >= dur) {
        elapsed -= dur;
        flightState = flightState === 3 ? 0 : flightState + 1;
      }
    }

    const dur = durations[flightState] ?? 1;
    const progress = flightState > 0 ? Math.min(1, elapsed / dur) : 0;
    const ease = progress * progress * (3 - 2 * progress);

    let x = 0;
    let y = 0;
    let z = 0;
    let bank = 0;

    if (flightState === 1) {
      x = -0.58 * ease;
      y = 0.88 * ease;
      z = 0.22 * ease;
      bank = -0.3 * Math.sin(Math.PI * progress);
    } else if (flightState === 2) {
      x = -0.58 * Math.cos(Math.PI * progress);
      y = 0.88 + 0.32 * Math.sin(Math.PI * progress);
      z = 0.22 + 0.58 * Math.sin(2 * Math.PI * progress);
      bank = 0.33 * Math.sin(2 * Math.PI * progress);
    } else if (flightState === 3) {
      x = 0.58 * (1 - ease);
      y = 0.88 * (1 - ease);
      z = 0.22 * (1 - ease);
    }

    animal.position.copy(perchPos).add(v(x, y, z));
    animal.quaternion.copy(restQuat);
    animal.rotateZ(bank);

    const wingPhase = t * (flightState > 0 ? 34 : 2.3);
    for (const w of wings) {
      const flap = reducedMotion ? 0 : Math.sin(wingPhase) * (flightState > 0 ? 0.78 : 0.11);
      w.pivot.rotation.z = w.sign * (0.26 + flap);
      w.hind.rotation.z =
        w.sign * (reducedMotion ? 0 : 0.14 * (Math.sin(wingPhase - 0.32) - Math.sin(wingPhase)));
    }
  }

  return {
    root: animal,
    perchPosition: perchPos,
    restQuaternion: restQuat,
    isFlying: () => flightState > 0,
    triggerFlight,
    update,
  };
}

/**
 * Recursively disposes geometries and materials of a Three.js subtree.
 */
export function disposeObject3D(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && typeof mesh.geometry.dispose === 'function') {
      geometries.add(mesh.geometry);
    }
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => materials.add(m));
      } else {
        materials.add(mesh.material);
      }
    }
  });

  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
}
