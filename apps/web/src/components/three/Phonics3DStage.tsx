import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { ToneId } from '@vanvui/phonics-engine';
import { Box, Eye, Layers, RotateCcw, Sparkles, Volume2, X } from 'lucide-react';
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
  type AtelierLightingRig,
  type LightingMood,
  type WoodPaletteId,
} from './woodShaderEngine';
import {
  createBeveledWoodBlock,
  createSparkBurstSystem,
  createToneSculpture3D,
  updateConstructionPhase,
  type ConstructionPart,
  type WoodBlockAssembly,
} from './woodenBlockGeometry';
import { releaseRenderer } from '@/lib/platform/webgl-guard';

export interface Phonics3DStageProps {
  onset?: string | null;
  rime: string;
  tone: ToneId;
  resultWord: string;
  resultBackText?: string;
  spellingDisplay?: string;
  meaningHint?: string;
  autoFixedNote?: string | null;
  /** Single-block showcase mode (e.g. Letter Garden inspector) */
  singleBlock?: {
    text: string;
    backText?: string;
    subText?: string;
    palette: WoodPaletteId;
  } | null;
  mood?: LightingMood;
  sunAngle?: number;
  retina200?: boolean;
  heightClassName?: string;
  showToolbar?: boolean;
  onBlockTap?: (part: 'onset' | 'rime' | 'tone' | 'result') => void;
  onStatsChange?: (stats: { fps: number; dpr: number; triangles: number }) => void;
}

const FOV = 34;
const EL0 = 0.34;
const AZ_MAX = 0.24;
const EL_MAX = 0.08;
const LEAN_TAU = 4.5;
const GAIN_TAU = 0.3;
const OPEN_S = 0.85;
const CLOSE_S = 0.55;
const PITCH0 = 0.22;
const PITCH_LO = -0.75;
const PITCH_HI = 0.85;
const YAW_PX = 0.0085;
const PITCH_PX = 0.0065;
const SPIN_DAMP = 2.4;
const IDLE_AFTER = 2.0;
const IDLE_SPIN = 0.28;
const ZOOM_LO = 0.72;
const ZOOM_HI = 1.45;
const CLICK_PX = 6;
const CLICK_MS = 600;
const DT_MAX = 1 / 30;

const insOut = (k: number) => 1 - Math.pow(1 - k, 4.4);
const sstep = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

interface InteractiveEntry {
  part: 'onset' | 'rime' | 'tone' | 'result';
  assembly: WoodBlockAssembly;
  hopTimer: number;
}

export function Phonics3DStage({
  onset = null,
  rime,
  tone,
  resultWord,
  resultBackText,
  spellingDisplay,
  meaningHint,
  autoFixedNote = null,
  singleBlock = null,
  mood = 'sunlit',
  sunAngle = 0,
  retina200 = false,
  heightClassName = 'h-[320px] sm:h-[400px]',
  showToolbar = true,
  onBlockTap,
  onStatsChange,
}: Phonics3DStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const openBtnRef = useRef<HTMLButtonElement | null>(null);

  const [webglOk, setWebglOk] = useState<boolean>(() => isWebGL2Available());
  const [inspectOpen, setInspectOpen] = useState(false);
  const [hoverCue, setHoverCue] = useState(false);
  const [liveStatus, setLiveStatus] = useState('');

  // Mutable refs for imperative Three.js runtime without re-creating WebGL context
  const apiRef = useRef<{
    openInspect: (byKey: boolean) => void;
    closeInspect: () => void;
    replayConstruction: () => void;
    updateLighting: (nextMood: LightingMood, nextSun: number, nextRetina: boolean) => void;
    rebuildBlocks: (animateBuild: boolean) => void;
  } | null>(null);

  const latestPropsRef = useRef({
    onset,
    rime,
    tone,
    resultWord,
    resultBackText,
    spellingDisplay,
    singleBlock,
    mood,
    sunAngle,
    retina200,
    onBlockTap,
    onStatsChange,
  });
  latestPropsRef.current = {
    onset,
    rime,
    tone,
    resultWord,
    resultBackText,
    spellingDisplay,
    singleBlock,
    mood,
    sunAngle,
    retina200,
    onBlockTap,
    onStatsChange,
  };

  const announce = (msg: string) => {
    setLiveStatus('');
    window.setTimeout(() => setLiveStatus(msg), 30);
  };

  // Mount WebGL2 scene ONCE per component lifecycle (strict 1-context discipline)
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas || !isWebGL2Available()) {
      setWebglOk(false);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglOk(false);
      return;
    }

    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.autoClear = false;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xf6efe2, 0.055);
    const camera = new THREE.PerspectiveCamera(FOV, 1.6, 0.08, 40);

    let envTex = createStudioEnvironment(renderer, latestPropsRef.current.mood);
    scene.environment = envTex;
    scene.environmentIntensity = 0.65;

    const shadowSize = Math.min(renderer.capabilities.maxTextureSize, window.innerWidth > 820 ? 2048 : 1024);
    const rig: AtelierLightingRig = createAtelierLightingRig(scene, latestPropsRef.current.mood, shadowSize);
    applyAtelierMoodAndSun(renderer, scene, rig, latestPropsRef.current.mood, latestPropsRef.current.sunAngle);

    // Carved Wooden Montessori Workbench Plank + Back Rail
    const benchGeo = new RoundedBoxGeometry(6.4, 0.24, 3.2, 3, 0.025);
    const benchMat = createCarvedWoodMaterial({
      palette: 'hinoki',
      envMap: envTex,
      axis: 0,
      grainScale: 0.72,
      ringFreq: 3.4,
      bump: 0.32,
      envMapIntensity: 0.30,
      fog: true,
    });
    const bench = new THREE.Mesh(benchGeo, benchMat);
    bench.position.set(0, -0.12, 0.05);
    bench.receiveShadow = true;
    scene.add(bench);

    // Subtle decorative wooden back molding strip
    const railGeo = new RoundedBoxGeometry(6.4, 0.14, 0.14, 2, 0.018);
    const railMat = createCarvedWoodMaterial({
      palette: 'walnut',
      envMap: envTex,
      axis: 0,
      grainScale: 0.95,
      ringFreq: 4.5,
      bump: 0.25,
      envMapIntensity: 0.28,
      fog: true,
    });
    const backRail = new THREE.Mesh(railGeo, railMat);
    backRail.position.set(0, 0.07, -1.42);
    backRail.castShadow = true;
    backRail.receiveShadow = true;
    scene.add(backRail);

    // Fullscreen dim quad between layer 0 (bench) and layer 1 (lifted hero block in hand)
    const dimScene = new THREE.Scene();
    const dimCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const dimMat = new THREE.MeshBasicMaterial({
      color: 0x160f0a,
      transparent: true,
      opacity: 0,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    const dimQuadGeo = new THREE.PlaneGeometry(2, 2);
    dimScene.add(new THREE.Mesh(dimQuadGeo, dimMat));

    const sparks = createSparkBurstSystem(48);
    scene.add(sparks.points);

    // Dynamic block stage container
    const blocksRoot = new THREE.Group();
    scene.add(blocksRoot);

    let entries: InteractiveEntry[] = [];
    let constructionParts: ConstructionPart[] = [];
    let contactPools: THREE.Mesh[] = [];
    let heroEntry: InteractiveEntry | null = null;
    const heroFrom = new THREE.Vector3();
    const heroRestQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -0.16);
    let heroBaseRadius = 0.72;

    const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduced = mqReduced.matches;
    const onReducedChange = (e: MediaQueryListEvent) => {
      reduced = e.matches;
    };
    mqReduced.addEventListener('change', onReducedChange);

    // Construction sequence clock
    let isVisible = true;
    let buildPhase = reduced ? 1 : 0;
    const BUILD_DURATION = 1.05;

    // Orbit hover lean + Click-to-Lift-in-Hand state (MengTo 3d-orbit-inspect-demo)
    let width = Math.max(1, container.clientWidth);
    let height = Math.max(1, container.clientHeight);
    let effectiveDpr = 1;
    let camR = 4.6;
    const camTarget = new THREE.Vector3(0, 0.52, 0);

    const lean = { az: 0, el: 0, g: 0 };
    let canHover = window.matchMedia('(any-hover: hover)').matches;
    const ptr = { x: 0, y: 0, valid: false };
    let hoverHitHero = false;
    let hold = false;

    const hand = {
      open: false,
      k: 0,
      e: 0,
      e0: 1,
      r0: 1,
      yaw: 0,
      pitch: PITCH0,
      vy: 0,
      vp: 0,
      idle: 0,
      zoom: 1,
      zoomT: 1,
      out: false,
      drag: null as { id: number; x: number; y: number; t: number; moved: number } | null,
      pinch: 0,
      openerByKey: false,
    };

    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const _v = new THREE.Vector3();
    const _to = new THREE.Vector3();
    const _T = new THREE.Vector3();
    const _R2 = new THREE.Vector3();
    const _up = new THREE.Vector3(0, 1, 0);
    const _rt = new THREE.Vector3();
    const _q1 = new THREE.Quaternion();
    const _qh = new THREE.Quaternion();

    function clearBlocks() {
      for (const e of entries) {
        blocksRoot.remove(e.assembly.group);
        e.assembly.dispose();
      }
      for (const pool of contactPools) {
        blocksRoot.remove(pool);
        pool.geometry.dispose();
        (pool.material as THREE.Material).dispose();
      }
      entries = [];
      constructionParts = [];
      contactPools = [];
      heroEntry = null;
    }

    function addContact(x: number, z: number, w: number, d: number) {
      const pool = createContactShadowPool(w, d, latestPropsRef.current.mood === 'sunlit' ? 0.42 : 0.68);
      pool.position.set(x, 0.002, z);
      blocksRoot.add(pool);
      contactPools.push(pool);
    }

    function rebuildBlocks(animateBuild = false) {
      clearBlocks();
      const p = latestPropsRef.current;
      const maxAniso = renderer.capabilities.getMaxAnisotropy();

      if (p.singleBlock) {
        // Single large hero carved block (Letter Garden 3D Inspector)
        const hero = createBeveledWoodBlock({
          text: p.singleBlock.text,
          backText: p.singleBlock.backText ?? p.singleBlock.text.toUpperCase(),
          subText: p.singleBlock.subText,
          palette: p.singleBlock.palette,
          width: 1.18,
          height: 1.18,
          depth: 0.72,
          envMap: envTex,
          maxAnisotropy: maxAniso,
        });
        heroFrom.set(0, 0.59, 0.05);
        hero.group.position.copy(heroFrom);
        hero.group.quaternion.copy(heroRestQuat);
        blocksRoot.add(hero.group);
        addContact(0, 0.05, 1.5, 1.0);
        heroBaseRadius = 0.82;

        const entry: InteractiveEntry = { part: 'result', assembly: hero, hopTimer: 0 };
        entries.push(entry);
        heroEntry = entry;
        constructionParts.push({
          assembly: hero,
          finalPos: heroFrom.clone(),
          travel: new THREE.Vector3(0, 0.95, -0.35),
          start: 0.04,
        });
      } else {
        // Multi-block Montessori joinery bench: [Onset] + [Rime] + [3D Tone] -> [Hero Blended Block]
        const hasOnset = Boolean(p.onset);
        const startX = hasOnset ? -1.48 : -0.96;

        if (hasOnset && p.onset) {
          const onsetBlock = createBeveledWoodBlock({
            text: p.onset,
            subText: 'âm đầu',
            palette: 'ocean',
            width: 0.78,
            height: 0.78,
            depth: 0.52,
            envMap: envTex,
            maxAnisotropy: maxAniso,
          });
          const pos = new THREE.Vector3(startX, 0.39, 0.14);
          onsetBlock.group.position.copy(pos);
          onsetBlock.group.rotation.y = 0.18;
          blocksRoot.add(onsetBlock.group);
          addContact(pos.x, pos.z, 1.02, 0.76);
          entries.push({ part: 'onset', assembly: onsetBlock, hopTimer: 0 });
          constructionParts.push({
            assembly: onsetBlock,
            finalPos: pos.clone(),
            travel: new THREE.Vector3(-0.45, 0.85, -0.25),
            start: 0.0,
          });
        }

        const rimeX = hasOnset ? -0.52 : -0.78;
        const rimeW = p.rime.length >= 3 ? 0.94 : 0.80;
        const rimeBlock = createBeveledWoodBlock({
          text: p.rime,
          subText: 'vần',
          palette: 'coral',
          width: rimeW,
          height: 0.78,
          depth: 0.52,
          envMap: envTex,
          maxAnisotropy: maxAniso,
        });
        const rimePos = new THREE.Vector3(rimeX, 0.39, 0.12);
        rimeBlock.group.position.copy(rimePos);
        rimeBlock.group.rotation.y = 0.08;
        blocksRoot.add(rimeBlock.group);
        addContact(rimePos.x, rimePos.z, rimeW + 0.24, 0.76);
        entries.push({ part: 'rime', assembly: rimeBlock, hopTimer: 0 });
        constructionParts.push({
          assembly: rimeBlock,
          finalPos: rimePos.clone(),
          travel: new THREE.Vector3(0, 0.95, -0.3),
          start: 0.12,
        });

        // 3D Sculpted Tone Mark floating magnetically above Rime block
        const toneSculpt = createToneSculpture3D(p.tone, envTex);
        const tonePos = new THREE.Vector3(rimeX, 1.06, 0.12);
        toneSculpt.group.position.copy(tonePos);
        blocksRoot.add(toneSculpt.group);
        entries.push({ part: 'tone', assembly: toneSculpt, hopTimer: 0 });
        constructionParts.push({
          assembly: toneSculpt,
          finalPos: tonePos.clone(),
          travel: new THREE.Vector3(0, 0.85, 0),
          start: 0.24,
        });

        // Hero Blended Syllable Block on raised right pedestal
        const heroW = [...p.resultWord].length >= 5 ? 1.32 : 1.12;
        const hero = createBeveledWoodBlock({
          text: p.resultWord,
          backText: p.resultBackText ?? p.resultWord.toUpperCase(),
          subText: p.spellingDisplay || 'xoay 360°',
          topText: p.resultWord,
          palette: 'jade',
          width: heroW,
          height: 1.02,
          depth: 0.66,
          envMap: envTex,
          maxAnisotropy: maxAniso,
        });
        heroFrom.set(hasOnset ? 0.92 : 0.72, 0.51, -0.02);
        hero.group.position.copy(heroFrom);
        hero.group.quaternion.copy(heroRestQuat);
        blocksRoot.add(hero.group);
        addContact(heroFrom.x, heroFrom.z, heroW + 0.34, 0.96);
        heroBaseRadius = Math.max(0.75, heroW * 0.65);

        const hEntry: InteractiveEntry = { part: 'result', assembly: hero, hopTimer: 0 };
        entries.push(hEntry);
        heroEntry = hEntry;
        constructionParts.push({
          assembly: hero,
          finalPos: heroFrom.clone(),
          travel: new THREE.Vector3(0.42, 1.15, -0.25),
          start: 0.30,
        });
      }

      const shouldAnimate = animateBuild && isVisible && !reduced;
      buildPhase = shouldAnimate ? 0 : 1;
      updateConstructionPhase(constructionParts, buildPhase);
      if (shouldAnimate && heroEntry) {
        sparks.trigger(heroFrom.clone().add(new THREE.Vector3(0, 0.35, 0)));
      }
      renderer.shadowMap.needsUpdate = true;
      // Render one immediate crisp frame so below-the-fold scenes always display assembled blocks
      placeCamera();
      renderer.clear();
      camera.layers.set(0);
      renderer.render(scene, camera);
    }

    function updateCameraSize() {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      width = w;
      height = h;
      const fixed200 = latestPropsRef.current.retina200;
      effectiveDpr = fixed200 ? 2 : Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(effectiveDpr);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      const vFovHalfTan = Math.tan(((FOV * Math.PI) / 180) * 0.5);
      const hFovHalfTan = vFovHalfTan * Math.max(0.55, camera.aspect);
      const isSingle = Boolean(latestPropsRef.current.singleBlock);
      const baseR = isSingle ? 3.55 : 4.55;
      const halfSpan = isSingle ? 0.98 : 2.15;
      camR = Math.max(baseR, halfSpan / hFovHalfTan + 0.55);
      camera.updateProjectionMatrix();
      rig.dustMat.uniforms.uDpr!.value = effectiveDpr;
      placeCamera();
      renderer.clear();
      camera.layers.set(0);
      renderer.render(scene, camera);
    }

    function placeCamera() {
      const el = EL0 + lean.el;
      const az = lean.az;
      camera.position.set(
        camTarget.x + camR * Math.sin(az) * Math.cos(el),
        camTarget.y + camR * Math.sin(el),
        camTarget.z + camR * Math.cos(az) * Math.cos(el)
      );
      camera.lookAt(camTarget);
      camera.updateMatrixWorld();
    }

    function raycastBlocks(clientX: number, clientY: number, layer: number): InteractiveEntry | null {
      const rect = canvas!.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, 1 - ((clientY - rect.top) / rect.height) * 2);
      ray.setFromCamera(ndc, camera);
      ray.layers.set(layer);
      for (const entry of entries) {
        if (ray.intersectObject(entry.assembly.solidGroup, true).length > 0) {
          return entry;
        }
      }
      return null;
    }

    function openInspect(byKey: boolean) {
      if (hand.open || !heroEntry) return;
      hand.open = true;
      hand.openerByKey = byKey;
      hand.yaw = 0;
      hand.pitch = PITCH0;
      hand.vy = 0.55;
      hand.vp = 0;
      hand.idle = 0;
      hand.zoom = 1;
      hand.zoomT = 1;
      hand.drag = null;
      hold = true;
      hoverHitHero = false;
      setHoverCue(false);
      setInspectOpen(true);
      announce(
        `Đang cầm khối gỗ ${latestPropsRef.current.singleBlock?.text ?? latestPropsRef.current.resultWord}. Kéo để xoay 360 độ, dùng phím mũi tên hoặc nhấn Escape để đặt xuống.`
      );
      window.setTimeout(() => closeBtnRef.current?.focus({ preventScroll: true }), 40);
    }

    function closeInspect() {
      if (!hand.open) return;
      const e = hand.k > 0 ? insOut(hand.k) : 0;
      hand.e0 = hand.r0 = e;
      hand.k = e > 0 ? 1 : 0;
      hand.vy = 0;
      hand.vp = 0;
      hand.zoomT = 1;
      hand.open = false;
      hand.drag = null;
      setInspectOpen(false);
      announce('Đã đặt khối gỗ về lại bàn học.');
      if (hand.openerByKey) {
        window.setTimeout(() => openBtnRef.current?.focus({ preventScroll: true }), 40);
      }
    }

    apiRef.current = {
      openInspect,
      closeInspect,
      replayConstruction: () => {
        if (hand.open) closeInspect();
        buildPhase = 0;
        if (heroEntry) sparks.trigger(heroFrom.clone().add(new THREE.Vector3(0, 0.35, 0)));
      },
      updateLighting: (nextMood, nextSun, nextRetina) => {
        latestPropsRef.current.mood = nextMood;
        latestPropsRef.current.sunAngle = nextSun;
        latestPropsRef.current.retina200 = nextRetina;
        const nextEnv = createStudioEnvironment(renderer, nextMood);
        scene.environment = nextEnv;
        benchMat.envMap = nextEnv;
        railMat.envMap = nextEnv;
        blocksRoot.traverse((obj) => {
          if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshPhysicalMaterial) {
            obj.material.envMap = nextEnv;
          }
        });
        envTex.dispose();
        envTex = nextEnv;
        applyAtelierMoodAndSun(renderer, scene, rig, nextMood, nextSun);
        updateCameraSize();
      },
      rebuildBlocks,
    };

    rebuildBlocks(false);
    updateCameraSize();
    placeCamera();

    // Pointer & keyboard handlers (click vs drag strictly separated per MengTo 3d-orbit-inspect-demo)
    const pointers = new Map<number, [number, number]>();
    let downInfo: { x: number; y: number; t: number } | null = null;

    const onPointerMove = (ev: PointerEvent) => {
      canHover = ev.pointerType !== 'touch';
      ptr.x = ev.clientX;
      ptr.y = ev.clientY;
      ptr.valid = true;

      if (hand.drag && pointers.size < 2 && ev.pointerId === hand.drag.id) {
        const dx = ev.clientX - hand.drag.x;
        const dy = ev.clientY - hand.drag.y;
        const dtm = Math.max(1, ev.timeStamp - hand.drag.t);
        hand.drag.moved += Math.abs(dx) + Math.abs(dy);
        hand.yaw += dx * YAW_PX;
        hand.pitch = clamp(hand.pitch + dy * PITCH_PX, PITCH_LO, PITCH_HI);
        hand.vy = (dx * YAW_PX) / (dtm / 1000);
        hand.vp = (dy * PITCH_PX) / (dtm / 1000);
        hand.drag.x = ev.clientX;
        hand.drag.y = ev.clientY;
        hand.drag.t = ev.timeStamp;
        hand.idle = 0;
      }

      if (pointers.has(ev.pointerId)) {
        pointers.set(ev.pointerId, [ev.clientX, ev.clientY]);
      }
      if (pointers.size === 2 && hand.open) {
        const [a, b] = [...pointers.values()] as [[number, number], [number, number]];
        const dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (hand.pinch > 0) {
          hand.zoomT = clamp((hand.zoomT * dist) / hand.pinch, ZOOM_LO, ZOOM_HI);
        }
        hand.pinch = dist;
      }

      if (!hand.open && !hold && canHover) {
        const hit = raycastBlocks(ev.clientX, ev.clientY, 0);
        const isHero = hit?.part === 'result';
        if (isHero !== hoverHitHero) {
          hoverHitHero = isHero;
          setHoverCue(isHero);
        }
        canvas.style.cursor = isHero ? 'zoom-in' : hit ? 'pointer' : '';
      }
    };

    const onPointerLeave = () => {
      ptr.valid = false;
      hoverHitHero = false;
      setHoverCue(false);
    };

    const onPointerDown = (ev: PointerEvent) => {
      pointers.set(ev.pointerId, [ev.clientX, ev.clientY]);
      if (hand.open) {
        if (pointers.size === 1) {
          hand.drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, t: ev.timeStamp, moved: 0 };
        }
        hand.vy = 0;
        hand.vp = 0;
        hand.pinch = 0;
        try {
          canvas.setPointerCapture(ev.pointerId);
        } catch {
          // ignore
        }
        canvas.style.cursor = 'grabbing';
        return;
      }
      hold = true;
      downInfo = { x: ev.clientX, y: ev.clientY, t: ev.timeStamp };
    };

    const onPointerUp = (ev: PointerEvent) => {
      pointers.delete(ev.pointerId);
      hand.pinch = 0;

      if (hand.drag && ev.pointerId === hand.drag.id) {
        const moved = hand.drag.moved;
        hand.drag = null;
        canvas.style.cursor = 'grab';
        if (moved < CLICK_PX) {
          const hitL1 = raycastBlocks(ev.clientX, ev.clientY, 1);
          if (hitL1) {
            latestPropsRef.current.onBlockTap?.('result');
          } else {
            closeInspect();
          }
        }
        return;
      }

      const dn = downInfo;
      downInfo = null;
      if (dn) {
        hold = hand.open || hand.k > 0;
        const dist = Math.hypot(ev.clientX - dn.x, ev.clientY - dn.y);
        if (!hand.open && dist < CLICK_PX && ev.timeStamp - dn.t < CLICK_MS) {
          const hit = raycastBlocks(ev.clientX, ev.clientY, 0);
          if (hit) {
            hit.hopTimer = 0.42;
            sparks.trigger(hit.assembly.group.position.clone().add(new THREE.Vector3(0, 0.35, 0)));
            latestPropsRef.current.onBlockTap?.(hit.part);
            if (hit.part === 'result') {
              openInspect(false);
            }
          }
        }
      }
    };

    const onWheel = (ev: WheelEvent) => {
      if (!hand.open) return;
      ev.preventDefault();
      hand.zoomT = clamp(hand.zoomT * Math.exp(-ev.deltaY * 0.0012), ZOOM_LO, ZOOM_HI);
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      if (!hand.open) return;
      const step = 0.16;
      if (ev.key === 'Escape') {
        ev.preventDefault();
        closeInspect();
      } else if (ev.key === 'ArrowLeft') {
        hand.yaw -= step;
        hand.idle = 0;
        hand.vy = 0;
        ev.preventDefault();
      } else if (ev.key === 'ArrowRight') {
        hand.yaw += step;
        hand.idle = 0;
        hand.vy = 0;
        ev.preventDefault();
      } else if (ev.key === 'ArrowUp') {
        hand.pitch = clamp(hand.pitch - step, PITCH_LO, PITCH_HI);
        hand.idle = 0;
        ev.preventDefault();
      } else if (ev.key === 'ArrowDown') {
        hand.pitch = clamp(hand.pitch + step, PITCH_LO, PITCH_HI);
        hand.idle = 0;
        ev.preventDefault();
      } else if (ev.key === '+' || ev.key === '=') {
        hand.zoomT = clamp(hand.zoomT * 1.15, ZOOM_LO, ZOOM_HI);
        ev.preventDefault();
      } else if (ev.key === '-') {
        hand.zoomT = clamp(hand.zoomT / 1.15, ZOOM_LO, ZOOM_HI);
        ev.preventDefault();
      }
    };

    canvas.addEventListener('pointermove', onPointerMove, { passive: true });
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);

    const resizeObs = new ResizeObserver(() => updateCameraSize());
    resizeObs.observe(container);

    // Pause when off-screen or tab hidden (3d-retina-resolution / Web 3D hygiene)
    const interObs = new IntersectionObserver(
      (list) => {
        isVisible = list[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    interObs.observe(container);

    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;
    let fpsAccum = 0;
    let fpsFrames = 0;

    function animate(now: number) {
      rafId = window.requestAnimationFrame(animate);
      if (document.hidden || !isVisible) {
        lastTs = now;
        return;
      }

      const rawDt = (now - lastTs) / 1000;
      lastTs = now;
      const dt = Math.min(DT_MAX, Math.max(0, rawDt));
      elapsed += reduced ? 0 : dt;

      rig.shaftMat.uniforms.uTime!.value = reduced ? 5.2 : elapsed;
      rig.dustMat.uniforms.uTime!.value = reduced ? 5.2 : elapsed;

      // 1. Construction sequence progression
      if (buildPhase < 1) {
        buildPhase = Math.min(1, buildPhase + dt / BUILD_DURATION);
        updateConstructionPhase(constructionParts, buildPhase);
      }

      // 2. Gentle hop feedback on tapped non-hero blocks + subtle tone bob
      for (const e of entries) {
        if (e === heroEntry && (hand.open || hand.k > 0 || hand.out)) continue;
        const basePart = constructionParts.find((cp) => cp.assembly === e.assembly);
        if (!basePart || buildPhase < 1) continue;
        let yExtra = 0;
        if (e.part === 'tone' && !reduced) {
          yExtra += Math.sin(elapsed * 2.2) * 0.045;
          e.assembly.group.rotation.y = Math.sin(elapsed * 0.9) * 0.22;
        }
        if (e.hopTimer > 0) {
          e.hopTimer = Math.max(0, e.hopTimer - dt);
          const u = e.hopTimer / 0.42;
          yExtra += Math.sin(u * Math.PI) * 0.22;
        }
        e.assembly.group.position.y = basePart.finalPos.y + yExtra;
      }

      // 3. Camera hover lean (frozen during press & hand inspection)
      if (!hold) {
        let tx = 0;
        let ty = 0;
        let tg = 0;
        if (!reduced) {
          if (canHover && ptr.valid) {
            const rect = canvas!.getBoundingClientRect();
            const nx = clamp(((ptr.x - rect.left) / Math.max(1, rect.width)) * 2 - 1, -1, 1);
            const ny = clamp(1 - ((ptr.y - rect.top) / Math.max(1, rect.height)) * 2, -1, 1);
            tg = 1;
            tx = nx * AZ_MAX;
            ty = ny * EL_MAX;
          } else if (!canHover) {
            tg = 1;
            tx = Math.sin(elapsed * 0.52) * AZ_MAX * 0.55;
            ty = Math.sin(elapsed * 0.35 + 1) * EL_MAX * 0.45;
          }
        }
        lean.g += (tg - lean.g) * (1 - Math.exp(-dt / GAIN_TAU));
        const k = 1 - Math.exp(-dt * LEAN_TAU);
        lean.az += (tx * lean.g - lean.az) * k;
        lean.el += (ty * lean.g - lean.el) * k;
      }
      placeCamera();

      // 4. MengTo 3d-orbit-inspect-demo Two-Pass Lift into Hand
      if (heroEntry && (hand.open || hand.k > 0 || hand.out)) {
        if (hand.open && !hand.drag) {
          const damp = Math.exp(-dt * SPIN_DAMP);
          hand.vy *= damp;
          hand.vp *= damp;
          hand.idle += dt;
          if (!reduced && hand.idle > IDLE_AFTER) {
            hand.vy += (IDLE_SPIN - hand.vy) * Math.min(1, dt * 0.8);
          }
          hand.yaw += hand.vy * dt;
          hand.pitch = clamp(hand.pitch + hand.vp * dt, PITCH_LO, PITCH_HI);
          hand.pitch += (PITCH0 - hand.pitch) * (1 - Math.exp(-dt * 0.35));
        }
        hand.zoom += (hand.zoomT - hand.zoom) * (1 - Math.exp(-dt * 8));
        const rate = reduced ? 1e3 : hand.open ? 1 / OPEN_S : 1 / CLOSE_S;
        hand.k = hand.open ? Math.min(1, hand.k + dt * rate) : Math.max(0, hand.k - dt * rate);

        let e: number;
        let eR: number;
        if (hand.open) {
          e = eR = insOut(hand.k);
        } else {
          const c = 1 - hand.k;
          eR = hand.r0 * (1 - sstep(0, 0.36, c));
          e = hand.e0 * (1 - sstep(0.24, 1, c));
        }
        hand.e = e;

        const handDist = Math.max(2.35, 1.9 / Math.max(0.7, camera.aspect));
        _to.set(0, 0.04, 0.5).unproject(camera).sub(camera.position).normalize().multiplyScalar(handDist).add(camera.position);

        _T.copy(heroFrom).applyMatrix4(camera.matrixWorldInverse);
        _R2.copy(_to).applyMatrix4(camera.matrixWorldInverse);
        const zf = -_T.z;
        const zt = -_R2.z;
        const z = zf + (zt - zf) * e;
        heroEntry.assembly.group.position
          .set((_T.x / zf + (_R2.x / zt - _T.x / zf) * e) * z, (_T.y / zf + (_R2.y / zt - _T.y / zf) * e) * z, -z)
          .applyMatrix4(camera.matrixWorld);
        heroEntry.assembly.group.position.addScaledVector(_up, Math.sin(Math.PI * e) * 0.14);

        _rt.set(1, 0, 0).applyQuaternion(camera.quaternion);
        _qh.setFromAxisAngle(_rt, hand.pitch).multiply(_q1.setFromAxisAngle(_up, hand.yaw)).multiply(heroRestQuat);
        heroEntry.assembly.group.quaternion.copy(heroRestQuat).slerp(_qh, hand.open ? e : eR);

        const fitScale = clamp(1.15 / heroBaseRadius, 0.95, 1.35);
        heroEntry.assembly.group.scale.setScalar(1 + (fitScale * hand.zoom - 1) * e);

        rig.handLamp.position
          .copy(_to)
          .addScaledVector(_up, 0.9)
          .addScaledVector(_rt, -0.9)
          .addScaledVector(_v.subVectors(camera.position, _to).normalize(), 0.7);
        rig.handLamp.intensity = 3.2 * e;
        dimMat.opacity = (latestPropsRef.current.mood === 'sunlit' ? 0.56 : 0.78) * e;

        const isOut = e > 0.03 || (hand.open && hand.k > 0);
        if (isOut !== hand.out) {
          hand.out = isOut;
          heroEntry.assembly.group.traverse((o) => o.layers.set(isOut ? 1 : 0));
          renderer.shadowMap.needsUpdate = true;
        }
        if (!hand.open && hand.k <= 0) {
          hand.out = false;
          hold = false;
          heroEntry.assembly.group.traverse((o) => o.layers.set(0));
          heroEntry.assembly.group.position.copy(heroFrom);
          heroEntry.assembly.group.quaternion.copy(heroRestQuat);
          heroEntry.assembly.group.scale.setScalar(1);
          rig.handLamp.intensity = 0;
          dimMat.opacity = 0;
          renderer.shadowMap.needsUpdate = true;
        }
      }

      // 5. Spark particles
      sparks.update(dt);

      // 6. Two-pass Layer 0 (bench room) -> Dim Quad -> Layer 1 (lifted piece in hand)
      renderer.clear();
      camera.layers.set(0);
      renderer.render(scene, camera);

      if (hand.e > 0.01) {
        renderer.clearDepth();
        renderer.render(dimScene, dimCam);
        renderer.clearDepth();
        camera.layers.set(1);
        renderer.render(scene, camera);
        camera.layers.set(0);
      }

      // Stats telemetry (~2x/sec)
      fpsAccum += rawDt;
      fpsFrames += 1;
      if (fpsAccum >= 0.6 && latestPropsRef.current.onStatsChange) {
        latestPropsRef.current.onStatsChange({
          fps: Math.min(120, Math.round(fpsFrames / fpsAccum)),
          dpr: effectiveDpr,
          triangles: renderer.info.render.triangles,
        });
        fpsAccum = 0;
        fpsFrames = 0;
      }
    }

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      mqReduced.removeEventListener('change', onReducedChange);
      resizeObs.disconnect();
      interObs.disconnect();
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      clearBlocks();
      sparks.dispose();
      rig.dispose();
      benchGeo.dispose();
      benchMat.dispose();
      railGeo.dispose();
      railMat.dispose();
      dimQuadGeo.dispose();
      dimMat.dispose();
      envTex.dispose();
      releaseRenderer(renderer);
      apiRef.current = null;
    };
  }, []);

  // Sync blocks ONLY when syllable / singleBlock actually changes (StrictMode-safe)
  const blockSignature = `${onset ?? ''}|${rime}|${tone}|${resultWord}|${resultBackText ?? ''}|${spellingDisplay ?? ''}|${singleBlock?.text ?? ''}|${singleBlock?.backText ?? ''}|${singleBlock?.palette ?? ''}`;
  const lastSigRef = useRef(blockSignature);
  useEffect(() => {
    if (lastSigRef.current === blockSignature) return;
    lastSigRef.current = blockSignature;
    apiRef.current?.rebuildBlocks(true);
  }, [blockSignature]);

  // Sync mood / sun angle / retina 200% live
  useEffect(() => {
    apiRef.current?.updateLighting(mood, sunAngle, retina200);
  }, [mood, sunAngle, retina200]);

  if (!webglOk) {
    // Graceful accessible 2.5D wooden fallback when WebGL is unavailable
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-border bg-card p-6 text-center shadow-craft-md">
        <Badge variant="honey">Chế độ Gỗ Tĩnh</Badge>
        <p className="font-display text-5xl font-extrabold text-foreground">
          {singleBlock?.text ?? resultWord}
        </p>
        {spellingDisplay ? (
          <p className="text-sm font-semibold text-muted-foreground">{spellingDisplay}</p>
        ) : null}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative w-full overflow-hidden rounded-3xl border border-border/80 shadow-craft-lg select-none',
        mood === 'lantern' ? 'bg-[#1a120c]' : 'bg-[#f6efe2]',
        heightClassName
      )}
    >
      <canvas
        ref={canvasRef}
        aria-label={`Sân khấu gỗ 3D tương tác cho tiếng ${singleBlock?.text ?? resultWord}`}
        className="block h-full w-full"
        style={{ touchAction: inspectOpen ? 'none' : 'pan-y' }}
      />

      {/* Floating Apple-Store style top-left badge */}
      {!inspectOpen ? (
        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-1.5 sm:left-4 sm:top-4">
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-display text-[11px] font-extrabold shadow-sm backdrop-blur-md',
              mood === 'lantern'
                ? 'bg-black/50 text-amber-200 ring-1 ring-amber-300/25'
                : 'bg-white/85 text-foreground ring-1 ring-black/10'
            )}
          >
            <Box className="h-3.5 w-3.5 text-coral" />
            <span>Khối Gỗ 3D</span>
          </span>
          {autoFixedNote ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-bamboo/90 px-3 py-1 font-display text-[11px] font-bold text-white shadow-sm">
              <Sparkles className="h-3 w-3" />
              <span>Phép màu chính tả</span>
            </span>
          ) : null}
        </div>
      ) : null}

      {/* Floating hover cue pill (MengTo 3d-orbit-inspect-demo) */}
      {hoverCue && !inspectOpen ? (
        <div className="pointer-events-none absolute right-4 top-4 rounded-full bg-foreground/85 px-3 py-1 font-display text-xs font-bold text-background shadow-md backdrop-blur-sm">
          Chạm để cầm xoay 360°
        </div>
      ) : null}

      {/* Bottom Floating Action Bar (Apple Store 3D Viewer style) */}
      {showToolbar && !inspectOpen ? (
        <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2 sm:inset-x-4 sm:bottom-4">
          <div
            className={cn(
              'hidden max-w-[54%] truncate rounded-2xl px-3.5 py-2 text-xs font-bold backdrop-blur-md sm:block',
              mood === 'lantern'
                ? 'bg-black/45 text-amber-100/90 ring-1 ring-white/10'
                : 'bg-white/85 text-foreground ring-1 ring-black/8'
            )}
          >
            {meaningHint || spellingDisplay || 'Chạm từng khối gỗ để nghe đánh vần!'}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => apiRef.current?.replayConstruction()}
              className="min-h-11 rounded-2xl bg-card/92 px-3 text-xs font-extrabold backdrop-blur-md"
            >
              <Layers className="h-4 w-4 text-ocean" />
              <span>Dựng khối</span>
            </Button>

            <Button
              ref={openBtnRef}
              type="button"
              size="sm"
              variant="honey"
              onClick={() => apiRef.current?.openInspect(true)}
              className="min-h-11 rounded-2xl px-3.5 text-xs font-extrabold shadow-craft-sm"
            >
              <Eye className="h-4 w-4" />
              <span>Xoay khối</span>
            </Button>
          </div>
        </div>
      ) : null}

      {/* In-Hand 360° Inspect HUD Overlay (MengTo 3d-orbit-inspect-demo + Apple Store Viewer) */}
      {inspectOpen ? (
        <div
          role="dialog"
          aria-modal="false"
          aria-label={`Đang xoay khối gỗ ${singleBlock?.text ?? resultWord}`}
          className="pointer-events-none absolute inset-0 flex flex-col justify-between p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-black/60 px-3.5 py-1.5 font-display text-xs font-extrabold text-amber-200 backdrop-blur-md">
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Kéo xoay 360° · Cuộn để phóng to</span>
            </span>

            <Button
              ref={closeBtnRef}
              type="button"
              size="sm"
              variant="outline"
              onClick={() => apiRef.current?.closeInspect()}
              className="pointer-events-auto min-h-11 rounded-full border-white/25 bg-black/65 px-4 font-display text-xs font-extrabold text-white backdrop-blur-md hover:bg-black/80"
            >
              <X className="h-4 w-4" />
              <span>Đặt xuống</span>
            </Button>
          </div>

          <div className="pointer-events-auto mx-auto flex flex-wrap items-center justify-center gap-2 rounded-2xl bg-black/65 px-4 py-2.5 text-center text-white shadow-lg backdrop-blur-md">
            <span className="font-display text-lg font-extrabold text-amber-200">
              {singleBlock?.text ?? resultWord}
            </span>
            {spellingDisplay ? (
              <span className="text-xs font-semibold text-white/85">· {spellingDisplay}</span>
            ) : null}
            <button
              type="button"
              onClick={() => onBlockTap?.('result')}
              className="ml-1 inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-1 font-display text-xs font-extrabold text-stone-950 transition-transform duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>Nghe</span>
            </button>
          </div>
        </div>
      ) : null}

      <div role="status" aria-live="polite" className="sr-only">
        {liveStatus}
      </div>
    </div>
  );
}
