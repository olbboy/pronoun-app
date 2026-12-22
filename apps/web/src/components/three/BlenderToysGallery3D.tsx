import { Button } from '@/components/ui/button';
import { audioEngine } from '@/lib/audio-engine';
import { getSpellAudioKeyForWord, spellSyllable } from '@vanvui/phonics-engine';
import { RotateCw, Sparkles, Volume2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { disposeObject3D } from './wildlifeRigs';
import { releaseRenderer, watchContextLoss } from '@/lib/platform/webgl-guard';

export type MuseumToyId = 'chuong' | 'trong' | 'den' | 'chong' | 'dieu' | 'thuyen';

interface MuseumToySpec {
  id: MuseumToyId;
  word: string;
  title: string;
  materialTag: string;
  hint: string;
  glbUrl: string;
  thumbUrl: string;
  scale: number;
  yOffset: number;
  camEye: [number, number, number];
}

const MUSEUM_TOYS: readonly MuseumToySpec[] = [
  {
    id: 'chuong',
    word: 'chuông',
    title: 'Chuông Đồng',
    materialTag: 'vần uông · đồng gò tay',
    hint: 'Quả chuông đồng cổ treo trên giá gỗ chạm khắc tinh xảo.',
    glbUrl: '/3d/models/toys/toy-chuong.glb',
    thumbUrl: '/3d/toy-thumbs/chuong.png',
    scale: 1.08,
    yOffset: -0.02,
    camEye: [1.1, 0.85, 5.2],
  },
  {
    id: 'trong',
    word: 'trống',
    title: 'Trống Hội',
    materialTag: 'vần ông · sơn mài & đinh đồng',
    hint: 'Trống hội sơn đỏ có 32 đinh đồng tròn và đôi dùi gỗ.',
    glbUrl: '/3d/models/toys/toy-trong.glb',
    thumbUrl: '/3d/toy-thumbs/trong.png',
    scale: 1.45,
    yOffset: -0.05,
    camEye: [1.2, 1.55, 3.6],
  },
  {
    id: 'den',
    word: 'đèn',
    title: 'Đèn Ông Sao',
    materialTag: 'vần en · ánh sáng ấm',
    hint: 'Đèn ông sao 5 cánh khung tre sơn đỏ và tua rua lụa.',
    glbUrl: '/3d/models/toys/toy-den.glb',
    thumbUrl: '/3d/toy-thumbs/den.png',
    scale: 1.2,
    yOffset: 0.02,
    camEye: [1.0, 0.65, 4.4],
  },
  {
    id: 'chong',
    word: 'chong',
    title: 'Chong Chóng',
    materialTag: 'vần ong · 4 cánh sơn mài',
    hint: 'Chong chóng 4 cánh uốn cong bốn màu với trục đồng bóng.',
    glbUrl: '/3d/models/toys/toy-chong.glb',
    thumbUrl: '/3d/toy-thumbs/chong.png',
    scale: 1.28,
    yOffset: 0.0,
    camEye: [1.1, 0.7, 4.3],
  },
  {
    id: 'dieu',
    word: 'diều',
    title: 'Diều Sáo',
    materialTag: 'vần iêu · đôi sáo đồng',
    hint: 'Cánh diều lụa cong gắn đôi ống sáo đồng và dải lụa bay.',
    glbUrl: '/3d/models/toys/toy-dieu.glb',
    thumbUrl: '/3d/toy-thumbs/dieu.png',
    scale: 1.25,
    yOffset: 0.06,
    camEye: [1.0, 0.75, 4.3],
  },
  {
    id: 'thuyen',
    word: 'thuyền',
    title: 'Thuyền Buồm',
    materialTag: 'vần uyên · gỗ tếch & buồm vải',
    hint: 'Thuyền buồm gỗ có mui sơn đỏ, cánh buồm có thanh tre và mái chèo.',
    glbUrl: '/3d/models/toys/toy-thuyen.glb',
    thumbUrl: '/3d/toy-thumbs/thuyen.png',
    scale: 1.35,
    yOffset: -0.35,
    camEye: [1.3, 1.35, 3.8],
  },
];

export function BlenderToysGallery3D() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [selectedId, setSelectedId] = useState<MuseumToyId>('chuong');
  const [loading, setLoading] = useState(true);
  const [webglReady, setWebglReady] = useState(true);

  const selectedToy = MUSEUM_TOYS.find((t) => t.id === selectedId) ?? MUSEUM_TOYS[0]!;
  const selectedIdRef = useRef<MuseumToyId>('chuong');
  const pulseRef = useRef<number>(0);
  const targetYawRef = useRef<number>(0);
  const loadToyRef = useRef<((spec: MuseumToySpec) => void) | null>(null);

  const speakToy = useCallback((spec: MuseumToySpec) => {
    audioEngine.playWoodTap(520);
    pulseRef.current = 1.0;
    const sp = spellSyllable(spec.word);
    const clipKey = getSpellAudioKeyForWord(spec.word);
    void audioEngine.playClipOrSpeak(clipKey, sp.ttsText);
  }, []);

  const selectToy = useCallback(
    (spec: MuseumToySpec) => {
      setSelectedId(spec.id);
      selectedIdRef.current = spec.id;
      targetYawRef.current = 0;
      loadToyRef.current?.(spec);
      speakToy(spec);
    },
    [speakToy],
  );

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglReady(false);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
    camera.position.set(...MUSEUM_TOYS[0]!.camEye);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 2.4;
    controls.maxDistance = 7.5;
    controls.target.set(0, 0, 0);
    controls.update();

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRt = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRt.texture;
    pmrem.dispose();

    // Apple-museum 3-point warm studio lighting
    scene.add(new THREE.HemisphereLight(0xfff4e6, 0x223040, 0.9));
    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.2);
    keyLight.position.set(4.5, 6.0, 5.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    const rimLight = new THREE.DirectionalLight(0x9bd6ff, 1.45);
    rimLight.position.set(-5.0, 3.0, -4.5);
    const warmBounce = new THREE.DirectionalLight(0xffcb94, 0.85);
    warmBounce.position.set(2.5, -3.5, 3.5);
    scene.add(keyLight, rimLight, warmBounce);

    // Subtle soft-shadow studio pedestal disc
    const shadowFloor = new THREE.Mesh(
      new THREE.CircleGeometry(2.6, 48),
      new THREE.ShadowMaterial({ opacity: 0.28 }),
    );
    shadowFloor.rotation.x = -Math.PI / 2;
    shadowFloor.position.y = -1.45;
    shadowFloor.receiveShadow = true;
    scene.add(shadowFloor);

    const turntable = new THREE.Group();
    scene.add(turntable);

    const loader = new GLTFLoader();
    const cache = new Map<MuseumToyId, THREE.Group>();
    let activeModel: THREE.Group | null = null;
    let loadToken = 0;
    let disposed = false;

    function showModel(spec: MuseumToySpec, model: THREE.Group) {
      if (activeModel) turntable.remove(activeModel);
      activeModel = model;
      model.scale.setScalar(spec.scale);
      model.position.set(0, spec.yOffset, 0);
      turntable.add(model);
      camera.position.set(...spec.camEye);
      controls.target.set(0, 0, 0);
      controls.update();
      setLoading(false);
      renderFrame(0.016);
    }

    function loadToy(spec: MuseumToySpec) {
      const token = ++loadToken;
      const hit = cache.get(spec.id);
      if (hit) {
        showModel(spec, hit);
        return;
      }
      setLoading(true);
      loader.load(
        spec.glbUrl,
        (gltf) => {
          if (disposed) return;
          const grp = gltf.scene;
          grp.traverse((obj) => {
            const m = obj as THREE.Mesh;
            if (!m.isMesh) return;
            m.castShadow = true;
            m.receiveShadow = true;
            const mat = m.material as THREE.MeshStandardMaterial;
            if (mat && 'envMapIntensity' in mat) {
              mat.envMap = envRt.texture;
              mat.envMapIntensity = 1.15;
            }
          });
          cache.set(spec.id, grp);
          if (token === loadToken) showModel(spec, grp);
        },
        undefined,
        () => {
          if (!disposed && token === loadToken) setLoading(false);
        },
      );
    }
    loadToyRef.current = loadToy;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let isVisible = true;
    let rafId = 0;
    let lastMs = 0;
    let t = 0;
    let curYaw = 0;

    function updateSize() {
      if (!host) return;
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = w / h < 1 ? 42 : 34;
      camera.updateProjectionMatrix();
    }

    function renderFrame(dt: number) {
      if (disposed) return;
      if (!reducedMotion.matches) {
        t += dt;
        targetYawRef.current += dt * 0.24;
      }
      if (pulseRef.current > 0) {
        pulseRef.current = Math.max(0, pulseRef.current - dt * 0.72);
      }

      const p = pulseRef.current;
      const k = reducedMotion.matches ? 1 : 1 - Math.exp(-8 * dt);
      curYaw += (targetYawRef.current - curYaw) * k;
      turntable.rotation.y = curYaw;

      // Custom physical gesture per toy when tapped!
      const id = selectedIdRef.current;
      turntable.rotation.z = 0;
      turntable.position.y = 0;
      turntable.scale.setScalar(1);
      if (p > 0.005 && !reducedMotion.matches) {
        if (id === 'chuong') turntable.rotation.z = Math.sin(t * 14) * p * 0.16;
        else if (id === 'trong') {
          const b = Math.abs(Math.sin(t * 16)) * p;
          turntable.scale.set(1 + b * 0.05, 1 - b * 0.04, 1 + b * 0.05);
        } else if (id === 'chong') {
          targetYawRef.current += dt * p * 5.2;
        } else if (id === 'dieu' || id === 'den') {
          turntable.position.y = Math.sin(t * 8) * p * 0.14;
          turntable.rotation.z = Math.sin(t * 6) * p * 0.1;
        } else if (id === 'thuyen') {
          turntable.rotation.z = Math.sin(t * 7) * p * 0.14;
          turntable.position.y = Math.sin(t * 5) * p * 0.08;
        }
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
      if (!reducedMotion.matches || pulseRef.current > 0) wake();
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
    loadToy(MUSEUM_TOYS[0]!);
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
      loadToyRef.current = null;
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      controls.dispose();
      cache.forEach((grp) => disposeObject3D(grp));
      cache.clear();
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
    <div className="grid gap-5 lg:grid-cols-[1.25fr_0.95fr] lg:items-stretch">
      {/* Left: Apple-Store 3D Studio Turntable Stage */}
      <div
        className="relative flex flex-col overflow-hidden rounded-[2rem] border border-slate-700/80 text-white shadow-craft-lg"
        style={{
          background:
            'radial-gradient(ellipse at 50% 44%, #2d4054 0%, #162331 58%, #0d1620 100%)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-3.5">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-teal-200">
              {selectedToy.materialTag}
            </p>
            <h2 className="font-display text-2xl font-extrabold text-white">
              {selectedToy.title}{' '}
              <span className="text-amber-300">· {selectedToy.word}</span>
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => {
                audioEngine.playWoodTap(470);
                targetYawRef.current += Math.PI / 2;
              }}
              className="min-h-9 rounded-full border border-white/25 bg-white/10 text-xs font-bold text-white hover:bg-white hover:text-slate-950"
            >
              <RotateCw className="h-3.5 w-3.5" />
              <span>Xoay 90°</span>
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => speakToy(selectedToy)}
              className="min-h-9 rounded-full bg-amber-300 text-xs font-extrabold text-slate-950 hover:bg-amber-200"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>Đánh vần</span>
            </Button>
          </div>
        </div>

        <div className="relative h-[340px] w-full flex-1 sm:h-[420px]">
          <div
            ref={hostRef}
            onClick={() => speakToy(selectedToy)}
            className="h-full w-full cursor-grab active:cursor-grabbing"
            role="application"
            aria-label={`Mô hình 3D ${selectedToy.title} có thể xoay mọi góc`}
          />
          {loading && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-950/35 text-sm font-bold text-amber-200">
              Đang mở đồ chơi...
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-black/25 px-5 py-3 text-xs text-slate-300">
          <span>{selectedToy.hint}</span>
          <span className="inline-flex items-center gap-1 font-display text-[11px] font-bold text-teal-200">
            <Sparkles className="h-3 w-3" /> Kéo xoay xem mọi góc
          </span>
        </div>
      </div>

      {/* Right: 6 Blender Cycles-Rendered Museum Selector Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2">
        {MUSEUM_TOYS.map((toy) => {
          const active = toy.id === selectedId;
          return (
            <button
              key={toy.id}
              type="button"
              onClick={() => selectToy(toy)}
              aria-pressed={active}
              className={`group flex flex-col overflow-hidden rounded-[24px] border text-left transition-[transform,box-shadow,border-color,background-color] duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer ${
                active
                  ? 'border-amber-400 bg-[#182634] text-white shadow-craft-md ring-2 ring-amber-300/60'
                  : 'border-border/80 bg-card text-foreground hover:border-primary/50 hover:shadow-craft-sm'
              }`}
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#192836]">
                <img
                  src={toy.thumbUrl}
                  alt={`Mô hình 3D ${toy.title}`}
                  loading="eager"
                  className="h-full w-full object-cover transition-transform duration-300 ease-[var(--ease-ui)] group-hover:scale-105"
                />
                <span
                  className={`absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full shadow ${
                    active
                      ? 'bg-amber-300 text-slate-950'
                      : 'bg-slate-950/70 text-white group-hover:bg-amber-300 group-hover:text-slate-950'
                  }`}
                >
                  <Volume2 className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className="p-3">
                <div className="flex items-baseline justify-between gap-1">
                  <span className="font-display text-sm font-extrabold sm:text-base">
                    {toy.title}
                  </span>
                  <span
                    className={`font-display text-sm font-extrabold ${
                      active ? 'text-amber-300' : 'text-primary'
                    }`}
                  >
                    {toy.word}
                  </span>
                </div>
                <p
                  className={`mt-0.5 truncate text-[11px] font-semibold ${
                    active ? 'text-teal-200/90' : 'text-muted-foreground'
                  }`}
                >
                  {toy.materialTag}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
