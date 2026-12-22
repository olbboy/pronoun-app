import * as THREE from 'three';
import { releaseRenderer, watchContextLoss } from '@/lib/platform/webgl-guard';

export type RelightInspectMode = 'lighting' | 'depth' | 'normal' | 'roughness';

/**
 * MengTo `relight-painted-surfaces` (Folvra studio lighting) WebGL2 GLSL shader.
 * Renders pointer-driven directional specular highlights, depth parallax,
 * 5-tap self-shadowing, brass/gold reflection bands, and signed-difference compositing
 * over high-resolution Nano Banana 3 painted artwork.
 */
const PAINT_LIGHTING_GLSL = `
  vec3 studioDirection(vec2 aim) {
    return normalize(vec3(aim.x * 1.15, 0.48 + aim.y * 0.85, 0.9));
  }
  vec3 illuminate(vec3 paint, vec3 N, vec2 aim, float plane, float roughness,
                  float metal, float visibility) {
    vec3 L = studioDirection(aim);
    vec3 V = normalize(vec3(aim * 0.17, 1.0));
    float ndl = max(dot(N, L), 0.0);
    float nv = max(dot(N, V), 0.0);
    vec3 R = reflect(-V, N);
    vec3 H = normalize(L + V);
    float rough = clamp(max(roughness, length(fwidth(N)) * 0.45), 0.085, 0.98);
    float nh = max(dot(N, H), 0.0);
    float alignment = max(dot(R, L), 0.0);
    float fres = pow(1.0 - nv, 5.0);
    float tight = pow(alignment, mix(102.0, 5.0, rough * rough));
    float broad = pow(max(dot(R, normalize(vec3(0.76, 0.32, 0.47))), 0.0), 6.0);
    float bounce = pow(max(dot(R, normalize(vec3(-0.54, -0.62, 0.54))), 0.0), 5.0);
    vec3 env = vec3(0.008, 0.007, 0.006) + vec3(0.16, 0.155, 0.145) * broad + vec3(0.22, 0.14, 0.065) * bounce;
    float brass = smoothstep(0.04, 0.29, paint.r - paint.b);
    vec3 f0 = mix(vec3(0.045), mix(vec3(0.56, 0.57, 0.58), vec3(0.92, 0.75, 0.38), brass), metal);
    float spec = (tight * 2.1 + pow(nh, mix(176.0, 12.0, rough)) * 0.95) * (1.0 - rough * 0.86);
    vec3 light = vec3(1.0, 0.92, 0.78);
    float band = (plane - aim.x * 0.61 + aim.y * 0.19) / (0.075 + 0.11 * rough);
    float sweep = exp(-band * band);
    float foil = metal * (1.0 - rough) * sweep;
    vec3 col = paint * mix(0.64 + 0.72 * ndl, 0.60 + 0.52 * ndl, metal) * mix(0.72, 1.0, visibility);
    float polish = smoothstep(0.008, 0.28, dot(paint, vec3(0.2126, 0.7152, 0.0722)));
    float exposure = mix(0.16, 1.0, polish) * mix(0.5, 1.0, visibility);
    col += f0 * (env + light * spec * visibility) * (0.76 + 0.38 * fres) * mix(1.0, exposure, metal);
    col += mix(vec3(0.84, 0.54, 0.25), vec3(1.0, 0.95, 0.79), nh) * foil * (0.045 + 0.18 * nh) * exposure;
    vec3 gain = max(col - paint, 0.0);
    return max(vec3(0.0), min(paint, col) + gain / (1.0 + 1.25 * gain));
  }
`;

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  uniform sampler2D paintTex;
  uniform sampler2D normalTex;
  uniform sampler2D depthTex;
  uniform sampler2D roughTex;
  uniform vec2 aim;
  uniform vec2 resolution;
  uniform float metalMode;
  uniform int inspectMode;
  varying vec2 vUv;
  ${PAINT_LIGHTING_GLSL}

  vec3 encodeColor(vec3 c) {
    return mix(12.92 * c, 1.055 * pow(max(c, vec3(0.00001)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  }

  void main() {
    vec2 uv = vUv;
    float h = texture2D(depthTex, uv).r;

    if (inspectMode == 1) {
      gl_FragColor = vec4(vec3(h), 1.0);
      return;
    }
    if (inspectMode == 2) {
      gl_FragColor = vec4(texture2D(normalTex, uv).rgb, 1.0);
      return;
    }
    if (inspectMode == 3) {
      float rVal = texture2D(roughTex, uv).r;
      gl_FragColor = vec4(vec3(rVal), 1.0);
      return;
    }

    // Keep painted silhouette 100% registered (zero UV stretching/smearing on character edges)
    vec2 pUv = uv;

    vec4 base = texture2D(paintTex, pUv);
    vec3 N = normalize(texture2D(normalTex, pUv).xyz * 2.0 - 1.0);
    float h2 = texture2D(depthTex, pUv).r;
    float rough = texture2D(roughTex, pUv).r;

    vec3 L = studioDirection(aim);
    vec2 stepUv = (L.xy / max(0.38, L.z)) * (10.0 / max(resolution, vec2(1.0)));
    float blocker = 0.0;
    for (int i = 1; i <= 5; i++) {
      float t = float(i);
      float other = texture2D(depthTex, clamp(pUv + stepUv * t, 0.0, 1.0)).r;
      blocker = max(blocker, (other - h2 - 0.032 * t) / (0.11 + 0.035 * t));
    }
    float visibility = 1.0 - 0.68 * clamp(blocker, 0.0, 1.0);

    float metal = metalMode > 0.5 ? (1.0 - smoothstep(0.38, 0.62, rough)) : (0.35 * (1.0 - smoothstep(0.45, 0.72, rough)));
    float plane = pUv.x * 0.85 - pUv.y * 0.45;
    vec3 lit = illuminate(base.rgb, N, aim, plane, rough, metal, visibility);

    // Subtle warm radial spotlight halo centered near pointer aim
    vec2 lightScreen = aim * 0.42 + 0.5;
    float spotDist = length((pUv - lightScreen) * vec2(1.4, 1.0));
    float warmSpot = exp(-spotDist * spotDist * 2.6) * 0.14;
    lit += vec3(1.0, 0.88, 0.68) * warmSpot * (0.4 + 0.6 * (1.0 - rough));

    gl_FragColor = vec4(encodeColor(lit), 1.0);
  }
`;

export interface RelightSurfaceHandle {
  setLight: (x: number, y: number) => void;
  setInspectMode: (mode: RelightInspectMode) => void;
  loadMaps: (urls: {
    paint: string;
    depth: string;
    normal: string;
    roughness: string;
    metal: number;
  }) => Promise<void>;
  resize: (w: number, h: number) => void;
  dispose: () => void;
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${url}`));
    img.src = url;
  });
}

export function createRelightSurface(canvas: HTMLCanvasElement): RelightSurfaceHandle | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: false,
      antialias: false,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.Camera();

  const uniforms = {
    paintTex: { value: null as THREE.Texture | null },
    normalTex: { value: null as THREE.Texture | null },
    depthTex: { value: null as THREE.Texture | null },
    roughTex: { value: null as THREE.Texture | null },
    aim: { value: new THREE.Vector2(-0.3, 0.25) },
    resolution: { value: new THREE.Vector2(1280, 720) },
    metalMode: { value: 0.0 },
    inspectMode: { value: 0 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    depthTest: false,
    depthWrite: false,
  });

  const geometry = new THREE.PlaneGeometry(2, 2);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  scene.add(mesh);

  const cachedTextures = new Map<string, THREE.Texture>();
  let ready = false;
  let disposed = false;
  // The painting is drawn on demand, so a restored context needs one explicit repaint.
  const stopContextWatch = watchContextLoss(canvas, {
    onLost: () => {},
    onRestored: () => {
      if (!disposed && ready) renderNow();
    },
  });
  let loadToken = 0;

  function makeTexture(img: HTMLImageElement, isPaint: boolean): THREE.Texture {
    const tex = new THREE.Texture(img);
    tex.colorSpace = isPaint ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    return tex;
  }

  function renderNow() {
    if (disposed || !ready) return;
    renderer.render(scene, camera);
  }

  return {
    setLight(x: number, y: number) {
      uniforms.aim.value.set(
        THREE.MathUtils.clamp(x, -1, 1),
        THREE.MathUtils.clamp(y, -1, 1),
      );
      renderNow();
    },

    setInspectMode(mode: RelightInspectMode) {
      uniforms.inspectMode.value =
        mode === 'lighting' ? 0 : mode === 'depth' ? 1 : mode === 'normal' ? 2 : 3;
      renderNow();
    },

    async loadMaps(urls) {
      const token = ++loadToken;
      const [paintImg, depthImg, normalImg, roughImg] = await Promise.all([
        loadImage(urls.paint),
        loadImage(urls.depth),
        loadImage(urls.normal),
        loadImage(urls.roughness),
      ]);
      if (disposed || token !== loadToken) return;

      const getOrCreate = (key: string, img: HTMLImageElement, isPaint: boolean) => {
        let t = cachedTextures.get(key);
        if (!t) {
          t = makeTexture(img, isPaint);
          cachedTextures.set(key, t);
        }
        return t;
      };

      uniforms.paintTex.value = getOrCreate(urls.paint, paintImg, true);
      uniforms.depthTex.value = getOrCreate(urls.depth, depthImg, false);
      uniforms.normalTex.value = getOrCreate(urls.normal, normalImg, false);
      uniforms.roughTex.value = getOrCreate(urls.roughness, roughImg, false);
      uniforms.metalMode.value = urls.metal;
      ready = true;
      renderNow();
    },

    resize(w: number, h: number) {
      if (disposed || w < 2 || h < 2) return;
      renderer.setSize(w, h, false);
      uniforms.resolution.value.set(w, h);
      renderNow();
    },

    dispose() {
      disposed = true;
      cachedTextures.forEach((t) => t.dispose());
      cachedTextures.clear();
      geometry.dispose();
      material.dispose();
      stopContextWatch();
      releaseRenderer(renderer);
    },
  };
}
