import { Button } from '@/components/ui/button';
import { audioEngine } from '@/lib/audio-engine';
import { getSpellAudioKeyForWord, spellSyllable } from '@vanvui/phonics-engine';
import { Moon, Radar, Sun, Sunrise, Sunset, Volume2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { disposeObject3D } from './wildlifeRigs';
import { releaseRenderer, watchContextLoss } from '@/lib/platform/webgl-guard';

type DioramaMoodId = 'morning' | 'noon' | 'sunset' | 'lantern';

interface MoodConfig {
  id: DioramaMoodId;
  label: string;
  skyTop: number;
  skyBottom: number;
  sunColor: number;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: number;
  hemiGround: number;
  lanternIntensity: number;
  exposure: number;
}

const MOODS: Record<DioramaMoodId, MoodConfig> = {
  morning: {
    id: 'morning',
    label: 'Nắng sớm',
    skyTop: 0x5c9ac6,
    skyBottom: 0xfde2c8,
    sunColor: 0xffd9a8,
    sunIntensity: 1.95,
    sunPos: [9, 11, 8],
    hemiSky: 0xffeede,
    hemiGround: 0x435440,
    lanternIntensity: 2.6,
    exposure: 0.88,
  },
  noon: {
    id: 'noon',
    label: 'Trưa trong',
    skyTop: 0x3b86c8,
    skyBottom: 0xdff2f7,
    sunColor: 0xfff6e5,
    sunIntensity: 2.9,
    sunPos: [6, 16, 7],
    hemiSky: 0xeef8ff,
    hemiGround: 0x4c6b4d,
    lanternIntensity: 1.1,
    exposure: 1.0,
  },
  sunset: {
    id: 'sunset',
    label: 'Hoàng hôn',
    skyTop: 0x363b66,
    skyBottom: 0xf09662,
    sunColor: 0xff9b54,
    sunIntensity: 2.5,
    sunPos: [-11, 6, 7],
    hemiSky: 0xffcfa8,
    hemiGround: 0x4b3b42,
    lanternIntensity: 4.5,
    exposure: 1.06,
  },
  lantern: {
    id: 'lantern',
    label: 'Đêm đèn lồng',
    skyTop: 0x0b1326,
    skyBottom: 0x1e324a,
    sunColor: 0x8bb6f2,
    sunIntensity: 0.9,
    sunPos: [-6, 12, 8],
    hemiSky: 0x4b6b94,
    hemiGround: 0x1c2530,
    lanternIntensity: 8.5,
    exposure: 1.14,
  },
};

interface PavilionWordItem {
  word: string;
  label: string;
  hint: string;
  camEye: [number, number, number];
  camTarget: [number, number, number];
}

const PAVILION_WORDS: readonly PavilionWordItem[] = [
  {
    word: 'nhà',
    label: 'Đình gỗ',
    hint: 'Ngôi đình gỗ mái đao cong lợp ngói âm dương.',
    camEye: [7.8, 5.2, 8.6],
    camTarget: [0, 1.8, 0],
  },
  {
    word: 'cầu',
    label: 'Cầu đỏ',
    hint: 'Cây cầu gỗ sơn son uốn cong bắc qua suối nhỏ.',
    camEye: [4.8, 3.0, 6.2],
    camTarget: [1.8, 0.7, 1.8],
  },
  {
    word: 'hoa',
    label: 'Hoa đào',
    hint: 'Cây hoa đào cổ thụ nở hồng rực bên mái đình.',
    camEye: [-6.4, 4.4, 6.4],
    camTarget: [-2.6, 2.2, 0.4],
  },
  {
    word: 'đèn',
    label: 'Đèn lồng',
    hint: 'Những chiếc đèn lồng giấy tỏa sáng ấm áp dưới mái hiên.',
    camEye: [3.2, 3.2, 6.6],
    camTarget: [-0.3, 2.1, 0.6],
  },
  {
    word: 'suối',
    label: 'Suối xanh',
    hint: 'Dòng suối nhỏ trong veo uốn quanh bậc đá rêu.',
    camEye: [1.5, 3.6, 7.6],
    camTarget: [0.3, 0.3, 1.9],
  },
];

export function PavilionDiorama3D() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [mood, setMood] = useState<DioramaMoodId>('morning');
  const [activeWord, setActiveWord] = useState<PavilionWordItem>(PAVILION_WORDS[0]!);
  const [scanActive, setScanActive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [webglReady, setWebglReady] = useState(true);

  const moodRef = useRef<DioramaMoodId>('morning');
  const scanRef = useRef<{ running: boolean; phase: number }>({ running: false, phase: 0 });
  const moveCamRef = useRef<((eye: [number, number, number], target: [number, number, number]) => void) | null>(null);

  useEffect(() => {
    moodRef.current = mood;
  }, [mood]);

  const speakWord = useCallback((item: PavilionWordItem) => {
    setActiveWord(item);
    moveCamRef.current?.(item.camEye, item.camTarget);
    audioEngine.playWoodTap(520);
    const sp = spellSyllable(item.word);
    const clipKey = getSpellAudioKeyForWord(item.word);
    void audioEngine.playClipOrSpeak(clipKey, sp.ttsText);
  }, []);

  const triggerScan = useCallback(() => {
    audioEngine.playSparklePop();
    scanRef.current = { running: true, phase: 0.001 };
    setScanActive(true);
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglReady(false);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = MOODS.morning.exposure;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 140);
    camera.position.set(7.8, 5.2, 8.6);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.8, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 5.0;
    controls.maxDistance = 19.0;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minPolarAngle = 0.2;
    controls.update();

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRt = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRt.texture;
    pmrem.dispose();

    const initMood = MOODS[moodRef.current];

    // Smooth atmospheric sky dome
    const skyUniforms = {
      uTop: { value: new THREE.Color(initMood.skyTop) },
      uBottom: { value: new THREE.Color(initMood.skyBottom) },
    };
    const skyMesh = new THREE.Mesh(
      new THREE.SphereGeometry(68, 28, 18),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: skyUniforms,
        vertexShader: `
          varying vec3 vPos;
          void main() {
            vPos = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uTop;
          uniform vec3 uBottom;
          varying vec3 vPos;
          void main() {
            float h = clamp((normalize(vPos).y + 0.16) * 1.15, 0.0, 1.0);
            gl_FragColor = vec4(mix(uBottom, uTop, pow(h, 0.68)), 1.0);
          }
        `,
      }),
    );
    scene.add(skyMesh);

    const hemi = new THREE.HemisphereLight(initMood.hemiSky, initMood.hemiGround, 0.9);
    const sun = new THREE.DirectionalLight(initMood.sunColor, initMood.sunIntensity);
    sun.position.set(...initMood.sunPos);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -7.5;
    sun.shadow.camera.right = 7.5;
    sun.shadow.camera.top = 7.5;
    sun.shadow.camera.bottom = -7.5;
    sun.shadow.bias = -0.0005;

    const lanternGlow = new THREE.PointLight(0xffb44d, initMood.lanternIntensity, 11, 1.4);
    lanternGlow.position.set(-0.35, 2.2, -0.5);
    scene.add(hemi, sun, lanternGlow);

    // Survey-scan uniforms patched onto loaded Blender PBR materials
    const uScanOrigin = { value: new THREE.Vector3(0, 1.0, 0) };
    const uScanRadius = { value: -1.0 };
    const uScanEnabled = { value: 0.0 };

    const dioramaRoot = new THREE.Group();
    scene.add(dioramaRoot);

    const loader = new GLTFLoader();
    let disposed = false;

    loader.load(
      '/3d/models/vietnamese-pavilion-diorama.glb',
      (gltf) => {
        if (disposed) return;
        const model = gltf.scene;
        model.traverse((obj) => {
          const m = obj as THREE.Mesh;
          if (!m.isMesh) return;
          m.castShadow = true;
          m.receiveShadow = true;
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          for (const mat of mats) {
            if (!(mat instanceof THREE.MeshStandardMaterial)) continue;
            mat.envMap = envRt.texture;
            mat.envMapIntensity = 0.72;
            mat.onBeforeCompile = (shader) => {
              Object.assign(shader.uniforms, {
                uScanOrigin,
                uScanRadius,
                uScanEnabled,
              });
              shader.vertexShader =
                `varying vec3 vScanWorld;\n` +
                shader.vertexShader.replace(
                  '#include <project_vertex>',
                  `#include <project_vertex>\nvScanWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
                );
              shader.fragmentShader =
                `uniform vec3 uScanOrigin;\nuniform float uScanRadius;\nuniform float uScanEnabled;\nvarying vec3 vScanWorld;\n` +
                shader.fragmentShader.replace(
                  '#include <output_fragment>',
                  `if (uScanEnabled > 0.01) {
                    float d = (length(vScanWorld - uScanOrigin) - uScanRadius) / 0.36;
                    float rim = exp(-2.6 * d * d);
                    outgoingLight += rim * vec3(0.18, 0.92, 0.98) * uScanEnabled;
                  }
                  #include <output_fragment>`,
                );
            };
            mat.customProgramCacheKey = () => 'pavilion-glb-scan-v1';
          }
        });
        dioramaRoot.add(model);
        setLoading(false);
        renderFrame(0.016);
      },
      undefined,
      () => {
        if (!disposed) setLoading(false);
      },
    );

    // 110 gentle drifting cherry-blossom petals
    const PETAL_COUNT = 110;
    const petalGeo = new THREE.PlaneGeometry(0.095, 0.075);
    const petalMat = new THREE.MeshBasicMaterial({
      color: 0xffc8d8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88,
    });
    const petals = new THREE.InstancedMesh(petalGeo, petalMat, PETAL_COUNT);
    let seed = 18391;
    const rand = () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const pSeeds = Array.from({ length: PETAL_COUNT }, () => ({
      x: (rand() - 0.5) * 10.5,
      y: rand() * 5.8 + 0.4,
      z: (rand() - 0.5) * 10.5,
      speed: 0.28 + rand() * 0.42,
      phase: rand() * Math.PI * 2,
      spin: (rand() - 0.5) * 2.5,
    }));
    const dummy = new THREE.Object3D();
    scene.add(petals);

    let camTransition: {
      startEye: THREE.Vector3;
      endEye: THREE.Vector3;
      startTarget: THREE.Vector3;
      endTarget: THREE.Vector3;
      progress: number;
    } | null = null;

    moveCamRef.current = (eye, target) => {
      camTransition = {
        startEye: camera.position.clone(),
        endEye: new THREE.Vector3(...eye),
        startTarget: controls.target.clone(),
        endTarget: new THREE.Vector3(...target),
        progress: 0,
      };
    };

    const curTop = new THREE.Color(initMood.skyTop);
    const curBot = new THREE.Color(initMood.skyBottom);
    const curSun = new THREE.Color(initMood.sunColor);
    const curHemiS = new THREE.Color(initMood.hemiSky);
    const curHemiG = new THREE.Color(initMood.hemiGround);
    const tmpCol = new THREE.Color();
    const desiredSunPos = new THREE.Vector3(...initMood.sunPos);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let isVisible = true;
    let rafId = 0;
    let lastMs = 0;
    let t = 0;

    function updateSize() {
      if (!host) return;
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      renderer.setSize(w, h, false);
      const aspect = w / h;
      camera.aspect = aspect;
      camera.fov = aspect < 1 ? Math.min(56, 40 / Math.max(0.74, aspect)) : 40;
      camera.updateProjectionMatrix();
    }

    function renderFrame(dt: number) {
      if (disposed) return;
      const cfg = MOODS[moodRef.current];
      const a = reducedMotion.matches ? 1 : 1 - Math.exp(-3.6 * dt);

      curTop.lerp(tmpCol.setHex(cfg.skyTop), a);
      curBot.lerp(tmpCol.setHex(cfg.skyBottom), a);
      curSun.lerp(tmpCol.setHex(cfg.sunColor), a);
      curHemiS.lerp(tmpCol.setHex(cfg.hemiSky), a);
      curHemiG.lerp(tmpCol.setHex(cfg.hemiGround), a);

      skyUniforms.uTop.value.copy(curTop);
      skyUniforms.uBottom.value.copy(curBot);
      sun.color.copy(curSun);
      sun.intensity += (cfg.sunIntensity - sun.intensity) * a;
      desiredSunPos.set(...cfg.sunPos);
      sun.position.lerp(desiredSunPos, a);
      hemi.color.copy(curHemiS);
      hemi.groundColor.copy(curHemiG);
      lanternGlow.intensity += (cfg.lanternIntensity - lanternGlow.intensity) * a;
      renderer.toneMappingExposure += (cfg.exposure - renderer.toneMappingExposure) * a;

      if (scanRef.current.running) {
        scanRef.current.phase += dt / 2.8;
        if (scanRef.current.phase >= 1) {
          scanRef.current.running = false;
          scanRef.current.phase = 0;
          uScanEnabled.value = 0;
          setScanActive(false);
        } else {
          uScanEnabled.value = 1;
          uScanRadius.value = -0.3 + 8.6 * scanRef.current.phase;
        }
      } else {
        uScanEnabled.value = 0;
      }

      if (!reducedMotion.matches) {
        t += dt;
        dioramaRoot.position.y = Math.sin(t * 0.9) * 0.08;
      }

      for (let i = 0; i < PETAL_COUNT; i++) {
        const s = pSeeds[i];
        if (!s) continue;
        if (!reducedMotion.matches) {
          s.y -= dt * s.speed;
          if (s.y < 0.2) s.y = 5.8;
        }
        dummy.position.set(
          s.x + Math.sin(t * 0.8 + s.phase) * 0.45,
          s.y,
          s.z + Math.cos(t * 0.7 + s.phase) * 0.45,
        );
        dummy.rotation.set(t * s.spin, s.phase, t * s.spin * 0.6);
        dummy.updateMatrix();
        petals.setMatrixAt(i, dummy.matrix);
      }
      petals.instanceMatrix.needsUpdate = true;

      if (camTransition) {
        camTransition.progress = Math.min(1, camTransition.progress + dt * 1.6);
        const e =
          camTransition.progress * camTransition.progress * (3 - 2 * camTransition.progress);
        camera.position.lerpVectors(camTransition.startEye, camTransition.endEye, e);
        controls.target.lerpVectors(camTransition.startTarget, camTransition.endTarget, e);
        if (camTransition.progress >= 1) camTransition = null;
      }

      controls.update();
      renderer.render(scene, camera);
    }

    function loop(nowMs: number) {
      rafId = 0;
      if (disposed || !isVisible || document.hidden) return;
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - (lastMs || nowMs)) / 1000));
      lastMs = nowMs;
      renderFrame(dt);
      if (!reducedMotion.matches || scanRef.current.running) wake();
    }

    function wake() {
      if (disposed || rafId || !isVisible || document.hidden) return;
      rafId = window.requestAnimationFrame(loop);
    }

    const ro = new ResizeObserver(() => {
      updateSize();
      renderFrame(0.016);
      wake();
    });
    ro.observe(host);

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting);
        lastMs = 0;
        if (isVisible) wake();
        else if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { threshold: 0.05 },
    );
    io.observe(host);

    const onVis = () => {
      lastMs = 0;
      if (!document.hidden && isVisible) wake();
    };
    document.addEventListener('visibilitychange', onVis);

    updateSize();
    renderFrame(0.016);
    wake();

    // iOS drops the oldest WebGL context when memory runs short or the app is backgrounded:
    // stop the loop while it is gone and repaint as soon as it comes back.
    const stopContextWatch = watchContextLoss(renderer.domElement, {
      onLost: () => {
        if (rafId) window.cancelAnimationFrame(rafId);
        rafId = 0;
      },
      onRestored: () => {
        lastMs = 0;
        updateSize();
        wake();
      },
    });

    return () => {
      disposed = true;
      moveCamRef.current = null;
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      controls.dispose();
      envRt.dispose();
      disposeObject3D(scene);
      stopContextWatch();
      releaseRenderer(renderer);
    };
  }, []);

  if (!webglReady) {
    return (
      <div className="rounded-3xl border border-amber-200 bg-amber-50/70 p-6 text-center text-sm text-amber-900">
        Thiết bị đang tắt chế độ đồ họa 3D — bé vẫn có thể học đầy đủ ở Lộ trình và Bàn Ghép Vần nhé!
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[2rem] border border-border/80 bg-[#141f24] text-white shadow-craft-lg">
      {/* Top Mood Switcher + Magic Scan */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#18262b] px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'morning', label: 'Nắng sớm', Icon: Sunrise },
              { id: 'noon', label: 'Trưa trong', Icon: Sun },
              { id: 'sunset', label: 'Hoàng hôn', Icon: Sunset },
              { id: 'lantern', label: 'Đêm đèn lồng', Icon: Moon },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                audioEngine.playWoodTap(520);
                setMood(id);
              }}
              aria-pressed={mood === id}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold transition ${
                mood === id
                  ? 'bg-amber-300 text-slate-950'
                  : 'bg-white/10 text-white/90 hover:bg-white/20'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <Button
          type="button"
          size="sm"
          onClick={triggerScan}
          className={`min-h-9 rounded-full border border-cyan-300/45 text-xs font-extrabold ${
            scanActive
              ? 'bg-cyan-300 text-slate-950 hover:bg-cyan-200'
              : 'bg-cyan-400/15 text-cyan-100 hover:bg-cyan-400/25'
          }`}
        >
          <Radar className="h-3.5 w-3.5" />
          <span>{scanActive ? 'Đang quét...' : 'Quét Phép Thuật'}</span>
        </Button>
      </div>

      {/* 3D Sculpted Blender Pavilion Viewport */}
      <div className="relative h-[380px] w-full sm:h-[500px] lg:h-[540px]">
        <div
          ref={hostRef}
          className="h-full w-full cursor-grab active:cursor-grabbing"
          role="application"
          aria-label="Mô hình Đình Làng 3D với mái ngói cong, cầu đỏ và cây hoa đào"
        />
        {loading && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-950/45 text-sm font-bold text-amber-200 backdrop-blur-xs">
            Đang mở Đình Làng Cổ...
          </div>
        )}
        <span className="pointer-events-none absolute bottom-3 left-3 rounded-full border border-white/15 bg-slate-950/65 px-3 py-1 font-display text-[11px] font-bold text-amber-200 backdrop-blur-md">
          Kéo xoay &amp; phóng to · Chạm từ bên dưới để nghe đánh vần
        </span>
      </div>

      {/* Bottom Interactive Vocabulary Pills */}
      <div className="flex flex-col gap-2.5 border-t border-white/10 bg-[#131e22] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {PAVILION_WORDS.map((item) => {
            const active = activeWord.word === item.word;
            return (
              <button
                key={item.word}
                type="button"
                onClick={() => speakWord(item)}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-extrabold transition ${
                  active
                    ? 'border-amber-300 bg-amber-300 text-slate-950'
                    : 'border-white/15 bg-white/8 text-white/90 hover:bg-white/16'
                }`}
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>{item.word}</span>
                <span className="opacity-70">· {item.label}</span>
              </button>
            );
          })}
        </div>
        <p className="text-xs text-slate-300">{activeWord.hint}</p>
      </div>
    </div>
  );
}
