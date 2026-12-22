import { cn } from '@/lib/utils';
import { applyToneToSyllable, TONE_CATALOG, type ToneId } from '@vanvui/phonics-engine';
import { Music } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  applyAtelierMoodAndSun,
  createAtelierLightingRig,
  createCarvedWoodMaterial,
  createContactShadowPool,
  createStudioEnvironment,
  isWebGL2Available,
  type LightingMood,
} from './woodShaderEngine';
import { createBeveledWoodBlock, createSparkBurstSystem } from './woodenBlockGeometry';
import { releaseRenderer } from '@/lib/platform/webgl-guard';

export interface ToneRollercoaster3DProps {
  baseSyllable: string;
  activeTone: ToneId;
  mood?: LightingMood;
  heightClassName?: string;
  onSelectTone: (tone: ToneId) => void;
}

function getToneCurve(tone: ToneId): THREE.CatmullRomCurve3 {
  // Exact 3D pitch contour rails spanning x: [-1.75, 1.75]
  switch (tone) {
    case 'ngang':
      return new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.7, 0.72, 0),
        new THREE.Vector3(-0.6, 0.72, 0),
        new THREE.Vector3(0.6, 0.72, 0),
        new THREE.Vector3(1.7, 0.72, 0),
      ]);
    case 'huyen':
      return new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.7, 0.92, 0),
        new THREE.Vector3(-0.5, 0.68, 0),
        new THREE.Vector3(0.6, 0.44, 0),
        new THREE.Vector3(1.7, 0.24, 0),
      ]);
    case 'sac':
      return new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.7, 0.32, 0),
        new THREE.Vector3(-0.5, 0.56, 0),
        new THREE.Vector3(0.6, 0.92, 0),
        new THREE.Vector3(1.7, 1.32, 0),
      ]);
    case 'hoi':
      return new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.7, 0.74, 0),
        new THREE.Vector3(-0.4, 0.24, 0),
        new THREE.Vector3(0.55, 0.36, 0),
        new THREE.Vector3(1.7, 0.88, 0),
      ]);
    case 'nga':
      return new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.7, 0.62, 0),
        new THREE.Vector3(-0.65, 0.96, 0),
        new THREE.Vector3(0.15, 0.44, 0),
        new THREE.Vector3(0.95, 1.04, 0),
        new THREE.Vector3(1.7, 1.28, 0),
      ]);
    case 'nang':
      return new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.7, 0.68, 0),
        new THREE.Vector3(-0.4, 0.52, 0),
        new THREE.Vector3(0.45, 0.20, 0),
        new THREE.Vector3(1.4, 0.16, 0),
      ]);
  }
}

export function ToneRollercoaster3D({
  baseSyllable,
  activeTone,
  mood = 'sunlit',
  heightClassName = 'h-[280px] sm:h-[340px]',
  onSelectTone,
}: ToneRollercoaster3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [webglOk, setWebglOk] = useState<boolean>(() => isWebGL2Available());

  const stateRef = useRef({ baseSyllable, activeTone, mood, onSelectTone });
  stateRef.current = { baseSyllable, activeTone, mood, onSelectTone };

  const rebuildRef = useRef<((launchMarble: boolean) => void) | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas || !isWebGL2Available()) {
      setWebglOk(false);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    } catch {
      setWebglOk(false);
      return;
    }

    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xf6efe2, 0.05);
    const camera = new THREE.PerspectiveCamera(34, 1.8, 0.1, 40);

    const envTex = createStudioEnvironment(renderer, stateRef.current.mood);
    scene.environment = envTex;
    scene.environmentIntensity = 0.65;

    const rig = createAtelierLightingRig(scene, stateRef.current.mood, 1024);
    applyAtelierMoodAndSun(renderer, scene, rig, stateRef.current.mood, 0.1);

    // Carved Wooden Bench
    const benchGeo = new RoundedBoxGeometry(6.8, 0.22, 3.2, 3, 0.025);
    const benchMat = createCarvedWoodMaterial({
      palette: 'hinoki',
      envMap: envTex,
      axis: 0,
      grainScale: 0.72,
      ringFreq: 3.4,
      bump: 0.30,
      envMapIntensity: 0.3,
    });
    const bench = new THREE.Mesh(benchGeo, benchMat);
    bench.position.set(0, -0.11, 0);
    bench.receiveShadow = true;
    scene.add(bench);

    // Golden Wooden Marble ("Bi Nắng 3D")
    const marbleGeo = new THREE.SphereGeometry(0.145, 28, 28);
    const marbleMat = createCarvedWoodMaterial({
      palette: 'amber',
      envMap: envTex,
      axis: 1,
      grainScale: 3.5,
      ringFreq: 8,
      bump: 0.2,
      envMapIntensity: 0.85,
      fog: false,
    });
    const marble = new THREE.Mesh(marbleGeo, marbleMat);
    marble.castShadow = true;
    scene.add(marble);

    const sparks = createSparkBurstSystem(36);
    scene.add(sparks.points);

    const dynamicRoot = new THREE.Group();
    scene.add(dynamicRoot);

    let activeCurve = getToneCurve(stateRef.current.activeTone);
    let marbleT = 0;
    let marbleRolling = true;
    let tileEntries: Array<{ tone: ToneId; group: THREE.Group; dispose: () => void }> = [];
    let railMeshes: THREE.Mesh[] = [];
    let railGeos: THREE.BufferGeometry[] = [];
    let railMats: THREE.Material[] = [];

    const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduced = mqReduced.matches;

    function clearDynamic() {
      for (const t of tileEntries) {
        dynamicRoot.remove(t.group);
        t.dispose();
      }
      for (const m of railMeshes) dynamicRoot.remove(m);
      for (const g of railGeos) g.dispose();
      for (const m of railMats) m.dispose();
      tileEntries = [];
      railMeshes = [];
      railGeos = [];
      railMats = [];
    }

    function rebuild(launchMarble: boolean) {
      clearDynamic();
      const { baseSyllable: base, activeTone: tone } = stateRef.current;
      activeCurve = getToneCurve(tone);

      // 1. Sculpted 3D wooden pitch rail for active tone
      const tubeGeo = new THREE.TubeGeometry(activeCurve, 44, 0.062, 14, false);
      const tubeMat = createCarvedWoodMaterial({
        palette: 'coral',
        envMap: envTex,
        axis: 0,
        grainScale: 2.2,
        ringFreq: 6,
        bump: 0.28,
        envMapIntensity: 0.52,
        fog: false,
      });
      const tube = new THREE.Mesh(tubeGeo, tubeMat);
      tube.position.z = -0.32;
      tube.castShadow = true;
      tube.receiveShadow = true;
      dynamicRoot.add(tube);
      railMeshes.push(tube);
      railGeos.push(tubeGeo);
      railMats.push(tubeMat);

      // 2. Wooden support pillars holding the rail cleanly onto the bench
      const pillarMat = createCarvedWoodMaterial({
        palette: 'walnut',
        envMap: envTex,
        axis: 1,
        grainScale: 2.5,
        ringFreq: 5,
        bump: 0.25,
        envMapIntensity: 0.35,
        fog: false,
      });
      railMats.push(pillarMat);

      for (const u of [0.05, 0.5, 0.95]) {
        const pt = activeCurve.getPoint(u);
        const h = Math.max(0.12, pt.y);
        const pGeo = new THREE.CylinderGeometry(0.036, 0.048, h, 16);
        const pillar = new THREE.Mesh(pGeo, pillarMat);
        pillar.position.set(pt.x, h / 2, -0.32);
        pillar.castShadow = true;
        dynamicRoot.add(pillar);
        railMeshes.push(pillar);
        railGeos.push(pGeo);
      }

      // 3. 6 interactive wooden syllable blocks along the foreground row
      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      TONE_CATALOG.forEach((t, idx) => {
        const word = applyToneToSyllable(base, t.id);
        const isCurrent = t.id === tone;
        const blk = createBeveledWoodBlock({
          text: word,
          subText: t.name.replace('Thanh ', ''),
          palette: isCurrent ? 'amber' : 'hinoki',
          width: 0.56,
          height: isCurrent ? 0.56 : 0.44,
          depth: 0.34,
          envMap: envTex,
          maxAnisotropy: maxAniso,
        });
        const x = (idx - 2.5) * 0.72;
        const y = isCurrent ? 0.28 : 0.22;
        blk.group.position.set(x, y, 0.56);
        blk.group.rotation.x = -0.18;
        dynamicRoot.add(blk.group);

        const pool = createContactShadowPool(0.74, 0.48, 0.38);
        pool.position.set(x, 0.002, 0.56);
        dynamicRoot.add(pool);
        railMeshes.push(pool);
        railGeos.push(pool.geometry);
        railMats.push(pool.material as THREE.Material);

        tileEntries.push({ tone: t.id, group: blk.group, dispose: blk.dispose });
      });

      if (launchMarble) {
        marbleT = reduced ? 0.82 : 0;
        marbleRolling = !reduced;
        const startPt = activeCurve.getPoint(marbleT);
        marble.position.set(startPt.x, startPt.y + 0.16, -0.32);
        if (!reduced) sparks.trigger(marble.position.clone());
      }
      renderer.shadowMap.needsUpdate = true;
    }

    rebuildRef.current = rebuild;
    rebuild(true);

    let camR = 5.4;
    const camTarget = new THREE.Vector3(0, 0.52, 0.08);

    function resize() {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const vFovHalfTan = Math.tan(((34 * Math.PI) / 180) * 0.5);
      const hFovHalfTan = vFovHalfTan * Math.max(0.55, camera.aspect);
      camR = Math.max(4.85, 2.38 / hFovHalfTan + 0.65);
      camera.updateProjectionMatrix();
      rig.dustMat.uniforms.uDpr!.value = dpr;
      camera.position.set(camTarget.x, camTarget.y + camR * 0.34, camTarget.z + camR);
      camera.lookAt(camTarget);
      renderer.render(scene, camera);
    }
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let visible = true;
    const io = new IntersectionObserver((entries) => {
      visible = entries[0]?.isIntersecting ?? true;
    });
    io.observe(container);

    // Click any 3D wooden tone block directly in the canvas!
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const onPointerDown = (ev: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      ndc.set(((ev.clientX - rect.left) / rect.width) * 2 - 1, 1 - ((ev.clientY - rect.top) / rect.height) * 2);
      ray.setFromCamera(ndc, camera);
      for (const entry of tileEntries) {
        if (ray.intersectObject(entry.group, true).length > 0) {
          stateRef.current.onSelectTone(entry.tone);
          return;
        }
      }
    };
    canvas.addEventListener('pointerdown', onPointerDown);

    let rafId = 0;
    let last = performance.now();
    let elapsed = 0;

    function animate(now: number) {
      rafId = window.requestAnimationFrame(animate);
      if (document.hidden || !visible) {
        last = now;
        return;
      }
      const dt = Math.min(1 / 30, Math.max(0, (now - last) / 1000));
      last = now;
      elapsed += reduced ? 0 : dt;

      rig.shaftMat.uniforms.uTime!.value = reduced ? 5.2 : elapsed;
      rig.dustMat.uniforms.uTime!.value = reduced ? 5.2 : elapsed;

      if (marbleRolling) {
        marbleT = Math.min(1, marbleT + dt * 0.85);
        const eased = 1 - Math.pow(1 - marbleT, 2.2);
        const pt = activeCurve.getPoint(eased);
        marble.position.set(pt.x, pt.y + 0.16, -0.32);
        marble.rotation.z -= dt * 6.5;
        if (marbleT >= 1) {
          marbleRolling = false;
          sparks.trigger(marble.position.clone());
        }
      }

      const sway = reduced ? 0 : Math.sin(elapsed * 0.45) * 0.08;
      camera.position.set(
        camTarget.x + camR * Math.sin(sway),
        camTarget.y + camR * 0.34,
        camTarget.z + camR * Math.cos(sway)
      );
      camera.lookAt(camTarget);

      sparks.update(dt);
      renderer.render(scene, camera);
    }

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      clearDynamic();
      sparks.dispose();
      rig.dispose();
      benchGeo.dispose();
      benchMat.dispose();
      marbleGeo.dispose();
      marbleMat.dispose();
      envTex.dispose();
      releaseRenderer(renderer);
      rebuildRef.current = null;
    };
  }, []);

  useEffect(() => {
    rebuildRef.current?.(true);
  }, [baseSyllable, activeTone, mood]);

  if (!webglOk) return null;

  const activeWord = applyToneToSyllable(baseSyllable, activeTone);

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative w-full overflow-hidden rounded-3xl border border-border/80 bg-[#f6efe2] shadow-craft-md select-none',
        heightClassName
      )}
    >
      <canvas
        ref={canvasRef}
        aria-label={`Đồi thanh điệu 3D cho tiếng ${activeWord}`}
        className="block h-full w-full cursor-pointer"
        style={{ touchAction: 'pan-y' }}
      />
      <div className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/88 px-3 py-1 font-display text-[11px] font-extrabold text-foreground shadow-sm ring-1 ring-black/10 backdrop-blur-md">
        <Music className="h-3.5 w-3.5 text-coral" />
        <span>Đồi Thanh Điệu 3D · Bi Nắng lăn theo cao độ “{activeWord}”</span>
      </div>
    </div>
  );
}
