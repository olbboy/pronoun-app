import { audioEngine } from '@/lib/audio-engine';
import { getSpellAudioKeyForWord, spellSyllable } from '@vanvui/phonics-engine';
import { Camera, Volume2, Waves } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  bakeOceanDetail,
  createOcean,
  createPlanarReflection,
  createWaves,
} from './ocean.js';
import { disposeObject3D } from './wildlifeRigs';
import { releaseRenderer, watchContextLoss } from '@/lib/platform/webgl-guard';

type OceanViewId = 'wide' | 'bow' | 'lantern';

interface SeaWordItem {
  word: string;
  label: string;
  hint: string;
  view: OceanViewId;
}

const SEA_WORDS: readonly SeaWordItem[] = [
  { word: 'thuyền', label: 'Thuyền gỗ', hint: 'Thuyền gỗ đánh vần rẽ sóng ra khơi.', view: 'wide' },
  { word: 'buồm', label: 'Cánh buồm', hint: 'Hai cánh buồm căng gió hoàng hôn.', view: 'bow' },
  { word: 'sóng', label: 'Sóng biển', hint: 'Sóng biển lấp lánh ánh mặt trời hoàng hôn.', view: 'wide' },
  { word: 'biển', label: 'Biển rộng', hint: 'Mặt biển mênh mông nối liền chân trời.', view: 'wide' },
  { word: 'đèn', label: 'Đèn lái', hint: 'Đèn lồng ấm áp chiếu sáng khoang thuyền.', view: 'lantern' },
  { word: 'gió', label: 'Gió chiều', hint: 'Gió biển mát rượi đẩy thuyền lướt êm.', view: 'bow' },
];

const OCEAN_VIEWS: Record<
  OceanViewId,
  { label: string; eye: [number, number, number]; target: [number, number, number] }
> = {
  wide: { label: 'Toàn cảnh', eye: [18.5, 8.2, 20.5], target: [0, 3.6, 0] },
  bow: { label: 'Mũi thuyền', eye: [12.5, 5.4, -14.5], target: [0, 4.0, 0.5] },
  lantern: { label: 'Đèn hoàng hôn', eye: [-13.0, 5.2, 13.5], target: [0, 3.4, 2.0] },
};

// Shared sunset sky & horizon haze GLSL (matched seamlessly between sky dome & ocean.js)
const SKY_HAZE_GLSL = `
  uniform vec3 uSunDir;
  uniform float uSkyTime;

  float skyHash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float skyNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(skyHash(i), skyHash(i + vec2(1.0, 0.0)), f.x),
      mix(skyHash(i + vec2(0.0, 1.0)), skyHash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }
  float skyFbm(vec2 p) {
    float s = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) {
      s += a * skyNoise(p);
      p = p * 2.03 + vec2(13.1, 7.7);
      a *= 0.5;
    }
    return s;
  }

  vec3 sunsetSkyColor(vec3 dir, float showSun) {
    vec3 d = normalize(dir);
    float y = clamp(d.y, 0.0, 1.0);
    float sunAmt = max(dot(d, uSunDir), 0.0);

    // Rich linear HDR sunset gradient: deep violet zenith -> rose mid -> golden apricot horizon
    vec3 zenith = vec3(0.045, 0.055, 0.145);
    vec3 midSky = vec3(0.26, 0.14, 0.24);
    vec3 horizon = vec3(0.95, 0.44, 0.24);
    vec3 col = mix(horizon, midSky, pow(y, 0.42));
    col = mix(col, zenith, pow(y, 0.85));

    // Warm golden glow around the low sun
    col += vec3(1.4, 0.65, 0.26) * pow(sunAmt, 6.0) * 0.58;
    col += vec3(2.4, 1.35, 0.55) * pow(sunAmt, 42.0) * 0.72;

    // Soft sunlit clouds in upper hemisphere
    if (d.y > 0.02) {
      vec2 cuv = d.xz / (d.y + 0.18) * 0.9 + vec2(uSkyTime * 0.008, -uSkyTime * 0.004);
      float c = skyFbm(cuv);
      float cloudMask = smoothstep(0.46, 0.78, c) * smoothstep(0.02, 0.22, d.y) * (1.0 - smoothstep(0.55, 0.95, d.y));
      vec3 cloudShadow = vec3(0.18, 0.11, 0.20);
      vec3 cloudLit = mix(vec3(1.15, 0.56, 0.30), vec3(2.1, 1.25, 0.62), pow(sunAmt, 3.0));
      vec3 cloudCol = mix(cloudShadow, cloudLit, smoothstep(0.45, 0.85, c + sunAmt * 0.35));
      col = mix(col, cloudCol, cloudMask * 0.72);
    }

    if (showSun > 0.5) {
      float disc = smoothstep(0.9982, 0.9994, sunAmt);
      col += vec3(4.5, 2.8, 1.3) * disc;
    }
    return col;
  }

  vec3 oceanHaze(vec3 d) {
    return sunsetSkyColor(vec3(d.x, max(0.0, d.y), d.z), 0.0);
  }
`;

export function OceanVoyage3D() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [viewId, setViewId] = useState<OceanViewId>('wide');
  const [seaState, setSeaState] = useState<number>(1.0);
  const [activeWord, setActiveWord] = useState<SeaWordItem>(SEA_WORDS[0]!);
  const [loading, setLoading] = useState(true);
  const [webglReady, setWebglReady] = useState(true);

  const seaStateRef = useRef(1.0);
  const cameraMoveRef = useRef<((v: OceanViewId) => void) | null>(null);

  useEffect(() => {
    seaStateRef.current = seaState;
  }, [seaState]);

  const speakSeaWord = useCallback((item: SeaWordItem) => {
    setActiveWord(item);
    setViewId(item.view);
    cameraMoveRef.current?.(item.view);
    audioEngine.playWoodTap(500);
    const sp = spellSyllable(item.word);
    const clipKey = getSpellAudioKeyForWord(item.word);
    void audioEngine.playClipOrSpeak(clipKey, sp.ttsText);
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

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.4, 15000);
    const initView = OCEAN_VIEWS.wide;
    camera.position.set(...initView.eye);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initView.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 9;
    controls.maxDistance = 42;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.minPolarAngle = 0.18;
    controls.update();

    const sunDir = new THREE.Vector3(-0.62, 0.11, -0.78).normalize();
    const skyUniforms = {
      uSunDir: { value: sunDir },
      uSkyTime: { value: 0 },
      uShowSun: { value: 1.0 },
    };

    // Sky dome + CubeCamera for Fresnel water reflections
    const skyDomeMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: skyUniforms,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uShowSun;
        varying vec3 vDir;
        ${SKY_HAZE_GLSL}
        void main() {
          gl_FragColor = vec4(sunsetSkyColor(vDir, uShowSun), 1.0);
        }
      `,
    });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(9000, 32, 20), skyDomeMat);
    scene.add(skyDome);

    // Separate lightweight sky-only scene for the 256² reflection cube
    const skyCubeScene = new THREE.Scene();
    const skyCubeMat = skyDomeMat.clone();
    skyCubeMat.uniforms = {
      uSunDir: skyUniforms.uSunDir,
      uSkyTime: skyUniforms.uSkyTime,
      uShowSun: { value: 0.0 },
    };
    const skyCubeDome = new THREE.Mesh(new THREE.SphereGeometry(500, 24, 16), skyCubeMat);
    skyCubeScene.add(skyCubeDome);
    const cubeRt = new THREE.WebGLCubeRenderTarget(256, {
      type: THREE.HalfFloatType,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    });
    const cubeCam = new THREE.CubeCamera(0.5, 1000, cubeRt);
    cubeCam.update(renderer, skyCubeScene);

    // Warm sunset PMREM + Directional Sun + Cabin Lantern PointLight for the Blender ship
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRt = pmrem.fromScene(new RoomEnvironment(), 0.05);
    scene.environment = envRt.texture;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xffcfa0, 0x26394a, 1.0);
    const sunLight = new THREE.DirectionalLight(0xffb76e, 2.8);
    sunLight.position.copy(sunDir).multiplyScalar(80);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    const rimLight = new THREE.DirectionalLight(0x88b8e6, 0.9);
    rimLight.position.set(22, 16, 26);
    scene.add(hemi, sunLight, rimLight);

    // MengTo 8-Wave Gerstner Ultra-Realistic Ocean + Planar Reflection
    const waves = createWaves({ direction: 1.15 });
    waves.setSeaState(seaStateRef.current);
    const detailTexture = bakeOceanDetail(THREE, renderer, { size: 512 });
    const ocean = createOcean(THREE, {
      waves,
      detailTexture,
      skyCube: cubeRt.texture,
      sunDirection: sunDir,
      hazeGLSL: SKY_HAZE_GLSL,
      hazeUniforms: { uSkyTime: skyUniforms.uSkyTime, uSunDir: skyUniforms.uSunDir },
      rings: 150,
      segments: 260,
      fogDensity: 2.6e-4,
    });
    scene.add(ocean.mesh);

    const reflection = createPlanarReflection(THREE, renderer, {
      layer: 1,
      clipBias: 0.08,
      resolutionScale: 0.5,
    });
    ocean.setReflection(reflection);

    // Hero Ship Group — loads our Blender 5.2 sculpted `vietnamese-junk-ship.glb`!
    const shipPivot = new THREE.Group();
    const lanternLight = new THREE.PointLight(0xffb44d, 4.2, 22, 1.5);
    lanternLight.position.set(0, 3.8, 3.2);
    shipPivot.add(lanternLight);
    scene.add(shipPivot);

    const loader = new GLTFLoader();
    let disposed = false;

    loader.load(
      '/3d/models/vietnamese-junk-ship.glb',
      (gltf) => {
        if (disposed) return;
        const model = gltf.scene;
        model.scale.setScalar(2.35);
        model.position.y = 0.72;
        model.traverse((obj) => {
          obj.layers.enable(1); // enable planar ocean reflection!
          const m = obj as THREE.Mesh;
          if (m.isMesh) {
            m.castShadow = true;
            m.receiveShadow = true;
            const mat = m.material as THREE.MeshStandardMaterial;
            if (mat && 'envMapIntensity' in mat) {
              mat.envMap = envRt.texture;
              mat.envMapIntensity = 0.85;
            }
          }
        });
        shipPivot.add(model);
        setLoading(false);
        renderOneFrame(0.016);
      },
      undefined,
      () => {
        if (!disposed) setLoading(false);
      },
    );

    // Smooth camera preset transitions
    let camTransition: {
      startEye: THREE.Vector3;
      endEye: THREE.Vector3;
      startTarget: THREE.Vector3;
      endTarget: THREE.Vector3;
      progress: number;
    } | null = null;

    cameraMoveRef.current = (nextView: OceanViewId) => {
      const cfg = OCEAN_VIEWS[nextView];
      camTransition = {
        startEye: camera.position.clone(),
        endEye: new THREE.Vector3(...cfg.eye),
        startTarget: controls.target.clone(),
        endTarget: new THREE.Vector3(...cfg.target),
        progress: 0,
      };
    };

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let isVisible = true;
    let rafId = 0;
    let lastMs = 0;
    let simTime = 0;
    let cubeTimer = 0;
    let heave = 0;
    let pitch = 0;
    let roll = 0;

    function updateSize() {
      if (!host) return;
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      renderer.setSize(w, h, false);
      reflection.setSize(w, h);
      const aspect = w / h;
      camera.aspect = aspect;
      camera.fov = aspect < 1 ? Math.min(58, 42 / Math.max(0.74, aspect)) : 42;
      camera.updateProjectionMatrix();
    }

    function renderOneFrame(dt: number) {
      if (disposed) return;
      waves.setSeaState(seaStateRef.current);
      if (!reducedMotion.matches) {
        simTime += dt;
        waves.update(dt);
      } else {
        waves.update(0);
      }
      skyUniforms.uSkyTime.value = simTime;

      // Physically damped ship buoyancy from the exact same Gerstner wave spectrum!
      const hCenter = waves.height(0, 0);
      const hBow = waves.height(0, -6.2);
      const hStern = waves.height(0, 6.2);
      const hPort = waves.height(-3.0, 0);
      const hStbd = waves.height(3.0, 0);

      const targetHeave = (hCenter * 2 + hBow + hStern + hPort + hStbd) / 6 - 0.12;
      const targetPitch = Math.atan2(hBow - hStern, 12.4) * 0.72;
      const targetRoll = Math.atan2(hPort - hStbd, 6.0) * 0.55;

      const k = reducedMotion.matches ? 1 : 1 - Math.exp(-4.5 * dt);
      heave += (targetHeave - heave) * k;
      pitch += (targetPitch - pitch) * k;
      roll += (targetRoll - roll) * k;

      shipPivot.position.y = heave;
      shipPivot.rotation.set(pitch, 0.25 + Math.sin(simTime * 0.16) * 0.08, roll);

      if (camTransition) {
        camTransition.progress = Math.min(1, camTransition.progress + dt * 1.45);
        const e =
          camTransition.progress * camTransition.progress * (3 - 2 * camTransition.progress);
        camera.position.lerpVectors(camTransition.startEye, camTransition.endEye, e);
        controls.target.lerpVectors(camTransition.startTarget, camTransition.endTarget, e);
        if (camTransition.progress >= 1) camTransition = null;
      }

      controls.update();
      // Keep camera safely above the wave surface
      const minCamY = waves.height(camera.position.x, camera.position.z) + 2.1;
      if (camera.position.y < minCamY) camera.position.y = minCamY;

      ocean.update({ time: simTime, camera });

      cubeTimer += dt;
      if (cubeTimer > 0.35) {
        cubeTimer = 0;
        cubeCam.update(renderer, skyCubeScene);
      }

      reflection.render(scene, camera);
      renderer.render(scene, camera);
    }

    function loop(nowMs: number) {
      rafId = 0;
      if (disposed || !isVisible || document.hidden) return;
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - (lastMs || nowMs)) / 1000));
      lastMs = nowMs;
      renderOneFrame(dt);
      if (!reducedMotion.matches) wake();
    }

    function wake() {
      if (disposed || rafId || !isVisible || document.hidden) return;
      rafId = window.requestAnimationFrame(loop);
    }

    const ro = new ResizeObserver(() => {
      updateSize();
      renderOneFrame(0.016);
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
    renderOneFrame(0.016);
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
        renderOneFrame(0.016);
        wake();
      },
    });

    return () => {
      disposed = true;
      cameraMoveRef.current = null;
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      controls.dispose();
      ocean.dispose();
      reflection.dispose();
      detailTexture.dispose();
      cubeRt.dispose();
      envRt.dispose();
      disposeObject3D(scene);
      disposeObject3D(skyCubeScene);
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
    <div className="overflow-hidden rounded-[2rem] border border-slate-700/80 bg-[#0d1520] text-white shadow-craft-lg">
      {/* Top Toolbar: Camera Angles + Sea State */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-white/10 bg-[#121c29] px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <Camera className="mr-1 hidden h-4 w-4 text-amber-300 sm:block" />
          {(Object.keys(OCEAN_VIEWS) as OceanViewId[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                audioEngine.playWoodTap(490);
                setViewId(key);
                cameraMoveRef.current?.(key);
              }}
              aria-pressed={viewId === key}
              className={`min-h-9 rounded-full px-3 py-1 text-xs font-extrabold transition ${
                viewId === key
                  ? 'bg-amber-300 text-slate-950'
                  : 'bg-white/10 text-white/90 hover:bg-white/20'
              }`}
            >
              {OCEAN_VIEWS[key].label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Waves className="h-4 w-4 text-teal-300" />
          {(
            [
              { val: 0.65, label: 'Biển êm' },
              { val: 1.0, label: 'Sóng vừa' },
              { val: 1.45, label: 'Ra khơi' },
            ] as const
          ).map((s) => (
            <button
              key={s.label}
              type="button"
              onClick={() => {
                audioEngine.playWoodTap(520);
                setSeaState(s.val);
              }}
              aria-pressed={seaState === s.val}
              className={`min-h-9 rounded-full border px-2.5 py-1 text-xs font-bold transition ${
                seaState === s.val
                  ? 'border-teal-200 bg-teal-200 text-slate-950'
                  : 'border-white/20 bg-white/8 text-white/85 hover:bg-white/15'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Ultra-Realistic Gerstner Ocean + High-Poly Blender Ship Viewport */}
      <div className="relative h-[380px] w-full sm:h-[500px] lg:h-[540px]">
        <div
          ref={hostRef}
          className="h-full w-full cursor-grab active:cursor-grabbing"
          role="application"
          aria-label="Thuyền gỗ 3D lướt trên biển hoàng hôn"
        />
        {loading && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-950/45 text-sm font-bold text-amber-200 backdrop-blur-xs">
            Đang mở Thuyền Buồm Biển Hoàng Hôn...
          </div>
        )}
        <span className="pointer-events-none absolute bottom-3 left-3 rounded-full border border-white/15 bg-slate-950/65 px-3 py-1 font-display text-[11px] font-bold text-amber-200 backdrop-blur-md">
          Kéo xoay quanh thuyền · Chạm từ bên dưới để nghe đánh vần
        </span>
      </div>

      {/* Bottom Sea Vocabulary Pills */}
      <div className="flex flex-col gap-2.5 border-t border-white/10 bg-[#101924] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {SEA_WORDS.map((item) => {
            const active = activeWord.word === item.word;
            return (
              <button
                key={item.word}
                type="button"
                onClick={() => speakSeaWord(item)}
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
