import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/RoomEnvironment.js';

/* ============================================================
   基本設定
   ============================================================ */
const TRACK_LENGTH = 1000;            // 駅の停止位置までの距離 (m)
const TRACK_NEAR = 30;                // 線路ジオメトリの手前側 (m)
const TRACK_FAR = -1400;              // 線路ジオメトリの奥側 (m)
const TRACK_SPAN = TRACK_NEAR - TRACK_FAR;
const TRACK_CENTER_Z = (TRACK_NEAR + TRACK_FAR) / 2;
const GROUND_Y = -0.44;
const RAIL_X = 0.7175;                // 軌間 1435mm の半分
const CAMERA_Y = 3.0;
const MAX_SPEED_KMH = 80;
const POWER_ACCEL = [0, 0.55, 0.9, 1.25, 1.6];          // 切, P1〜P4 (m/s²)
const BRAKE_DECEL = [0, 0.35, 0.65, 0.95, 1.3, 1.7, 2.2]; // 解除, B1〜B5, 非常 (m/s²)
const ROLLING_RESISTANCE = 0.025;     // 惰行時の走行抵抗 (m/s²)
const STATION_NEAR_Z = -900;          // 駅ホーム 900m 地点
const STATION_FAR_Z = -1010;          // 1000mの停止位置の少し先までホーム・屋根を延長
const FOG_COLOR = 0xc3ddee;

/* ============================================================
   乱数（毎回同じ街並みになるシード付き）
   ============================================================ */
function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20270102);
const rr = (a, b) => a + (b - a) * rand();

/* ============================================================
   DOM
   ============================================================ */
const dom = {
  canvas: document.getElementById('scene'),
  speed: document.getElementById('speedValue'),
  distance: document.getElementById('distanceValue'),
  clock: document.getElementById('clockValue'),
  toast: document.getElementById('toast'),
  toastText: document.getElementById('toastText'),
  resetBtn: document.getElementById('resetBtn'),
  panel: document.getElementById('controlPanel'),
  powerButtons: [...document.querySelectorAll('[data-power]')],
  brakeButtons: [...document.querySelectorAll('[data-brake]')],
  fatalError: document.getElementById('fatalError'),
};

/* ============================================================
   レンダラー / シーン / カメラ
   ============================================================ */
const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    canvas: dom.canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
} catch (err) {
  console.error('WebGL initialization failed:', err);
  dom.fatalError.hidden = false;
  throw err;
}

// ソフトウェア描画環境では解像度と影を軽くして操作感を保つ
let gpuLabel = '';
try {
  const gl = renderer.getContext();
  const dbgInfo = gl.getExtension('WEBGL_debug_renderer_info');
  gpuLabel = dbgInfo ? String(gl.getParameter(dbgInfo.UNMASKED_RENDERER_WEBGL)) : '';
} catch (err) {
  gpuLabel = '';
}
const isSoftwareRenderer = /swiftshader|llvmpipe|softpipe|software/i.test(gpuLabel);
const maxPixelRatio = isSoftwareRenderer ? 1 : isCoarsePointer ? 1.5 : 2;

renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPixelRatio));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const maxAniso = renderer.capabilities.getMaxAnisotropy();

const scene = new THREE.Scene();
scene.background = new THREE.Color(FOG_COLOR);
scene.fog = new THREE.Fog(FOG_COLOR, 130, 900);

const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 3400);
camera.position.set(0, CAMERA_Y, 0);

/* ============================================================
   環境マップ / ライト
   ============================================================ */
{
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new RoomEnvironment();
  const envRT = pmrem.fromScene(envScene, 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.42;
  if (typeof envScene.dispose === 'function') envScene.dispose();
  pmrem.dispose();
}

const hemiLight = new THREE.HemisphereLight(0xdcf0ff, 0x65705b, 1.05);
scene.add(hemiLight);

const sun = new THREE.DirectionalLight(0xfff1dc, 2.35);
sun.castShadow = true;
{
  const shadowSize = isCoarsePointer || isSoftwareRenderer ? 1024 : 2048;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  const sc = sun.shadow.camera;
  sc.left = -58;
  sc.right = 58;
  sc.top = 58;
  sc.bottom = -58;
  sc.near = 5;
  sc.far = 240;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.035;
}
scene.add(sun);
scene.add(sun.target);

/* ============================================================
   空（グラデーション + 手続き生成の雲）
   ============================================================ */
const sky = (() => {
  const geo = new THREE.SphereGeometry(2300, 32, 18);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
    uniforms: {
      uTop: { value: new THREE.Color(0x3d84d2) },
      uHorizon: { value: new THREE.Color(FOG_COLOR) },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_Position.z = gl_Position.w;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop;
      uniform vec3 uHorizon;
      uniform float uTime;
      varying vec3 vDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
        for (int i = 0; i < 5; i++) {
          v += a * noise(p);
          p = m * p + vec2(11.7, 7.3);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        float h = max(d.y, 0.0);
        vec3 col = mix(uHorizon, uTop, pow(h, 0.5));
        col = mix(col, vec3(0.92, 0.95, 0.93), smoothstep(0.16, 0.0, h) * 0.32);

        if (d.y > 0.012) {
          vec2 uv = d.xz / (d.y + 0.2) * 0.62 + vec2(uTime * 0.0022, 0.0);
          float c = fbm(uv * 1.18);
          float detail = fbm(uv * 3.1 + vec2(4.2, 1.7));
          float mask = smoothstep(0.5, 0.76, c * 0.72 + detail * 0.36) * smoothstep(0.012, 0.2, d.y);
          float shade = smoothstep(0.42, 0.86, c + detail * 0.3);
          vec3 cloudCol = mix(vec3(0.78, 0.85, 0.93), vec3(1.0, 0.99, 0.96), shade);
          col = mix(col, cloudCol, mask * 0.84);
        }

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -100;
  scene.add(mesh);
  return mesh;
})();

/* ============================================================
   テクスチャ生成
   ============================================================ */
function makeCanvasTexture(width, height, paint) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const g = c.getContext('2d');
  paint(g, width, height);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

const ballastTexture = makeCanvasTexture(256, 256, (g, w, h) => {
  g.fillStyle = '#7d7871';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1500; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 1.0 + rand() * 3.4;
    const shade = 82 + Math.floor(rand() * 92);
    const warm = Math.floor(rand() * 16);
    g.fillStyle = `rgb(${shade + warm},${shade + Math.floor(warm * 0.45)},${shade - 8})`;
    g.beginPath();
    g.ellipse(x, y, r * 1.3, r, rand() * Math.PI, 0, Math.PI * 2);
    g.fill();
    if (rand() < 0.26) {
      g.fillStyle = 'rgba(255,255,255,0.13)';
      g.beginPath();
      g.ellipse(x - r * 0.25, y - r * 0.3, r * 0.6, r * 0.38, rand() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
  }
  for (let i = 0; i < 320; i++) {
    g.fillStyle = `rgba(25,23,20,${0.16 + rand() * 0.24})`;
    g.beginPath();
    g.ellipse(rand() * w, rand() * h, 1 + rand() * 2.4, 1 + rand() * 1.8, rand() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
});

const grassTexture = makeCanvasTexture(128, 128, (g, w, h) => {
  g.fillStyle = '#617f50';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1100; i++) {
    const shade = 72 + Math.floor(rand() * 56);
    g.fillStyle = `rgba(${shade + 8},${shade + 36},${shade - 12},${0.22 + rand() * 0.4})`;
    const x = rand() * w;
    const y = rand() * h;
    g.fillRect(x, y, 1 + rand() * 2.4, 2 + rand() * 4);
  }
});
grassTexture.repeat.set(150, 150);

function makeFacadeTexture(wall, trim, glassA, glassB) {
  return makeCanvasTexture(512, 512, (g) => {
    g.scale(2, 2);
    const w = 256;
    const h = 256;
    g.fillStyle = wall;
    g.fillRect(0, 0, w, h);

    const cols = 4;
    const rows = 4;
    const cw = w / cols;
    const ch = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * cw;
        const y = r * ch;
        const padX = 14;
        const padTop = 13;
        const padBottom = 15;
        const ww = cw - padX * 2;
        const wh = ch - padTop - padBottom;

        g.fillStyle = 'rgba(0,0,0,0.17)';
        g.fillRect(x + padX - 2, y + padTop - 2, ww + 4, wh + 4);

        const grad = g.createLinearGradient(0, y + padTop, 0, y + ch - padBottom);
        grad.addColorStop(0, glassA);
        grad.addColorStop(0.55, glassB);
        grad.addColorStop(1, '#1a2934');
        g.fillStyle = grad;
        g.fillRect(x + padX, y + padTop, ww, wh);

        g.fillStyle = 'rgba(255,255,255,0.13)';
        g.beginPath();
        g.moveTo(x + padX, y + padTop + wh * 0.3);
        g.lineTo(x + cw - padX, y + padTop + 4);
        g.lineTo(x + cw - padX, y + padTop + 16);
        g.lineTo(x + padX, y + padTop + wh * 0.3 + 11);
        g.closePath();
        g.fill();

        g.fillStyle = trim;
        g.fillRect(x + cw / 2 - 1.5, y + padTop, 3, wh);
        g.fillStyle = 'rgba(255,255,255,0.22)';
        g.fillRect(x + padX - 3, y + ch - padBottom, ww + 6, 3);
      }
      g.fillStyle = 'rgba(0,0,0,0.07)';
      g.fillRect(0, r * ch + ch - 3, w, 2);
    }

    g.fillStyle = 'rgba(0,0,0,0.15)';
    g.fillRect(0, 0, w, 5);
    for (let i = 0; i < 30; i++) {
      g.fillStyle = `rgba(0,0,0,${0.018 + rand() * 0.035})`;
      g.fillRect(rand() * w, rand() * h, 8 + rand() * 34, 2 + rand() * 7);
    }
  });
}

const facadePalettes = [
  { wall: '#c8bfae', trim: '#8d8577', glassA: '#5d7b93', glassB: '#223645' },
  { wall: '#aeb9c0', trim: '#7b8891', glassA: '#52728c', glassB: '#1e303e' },
  { wall: '#c9a78e', trim: '#8f6f5c', glassA: '#5b7790', glassB: '#253644' },
  { wall: '#ddd9cf', trim: '#a39d91', glassA: '#60819b', glassB: '#283b4a' },
  { wall: '#8da2b2', trim: '#617583', glassA: '#4a6b85', glassB: '#1b2c39' },
  { wall: '#b8ad9c', trim: '#857a6b', glassA: '#63859e', glassB: '#253846' },
];

for (const p of facadePalettes) {
  p.texture = makeFacadeTexture(p.wall, p.trim, p.glassA, p.glassB);
}

const platformTileTexture = makeCanvasTexture(128, 128, (g, w, h) => {
  g.fillStyle = '#d3d1c9';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(70,70,66,0.2)';
  g.lineWidth = 2;
  for (let i = 0; i <= 4; i++) {
    const p = i * (w / 4);
    g.beginPath();
    g.moveTo(p, 0);
    g.lineTo(p, h);
    g.stroke();
    g.beginPath();
    g.moveTo(0, p);
    g.lineTo(w, p);
    g.stroke();
  }
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(${rand() < 0.5 ? '0,0,0' : '255,255,255'},${0.02 + rand() * 0.05})`;
    g.fillRect(rand() * w, rand() * h, 1 + rand() * 5, 1 + rand() * 3);
  }
});

function makeStationSignTexture() {
  const tex = makeCanvasTexture(768, 176, (g, w, h) => {
    g.fillStyle = '#f8f9f5';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#1c8e66';
    g.fillRect(0, 0, 16, h);
    g.fillRect(0, h - 20, w, 20);
    g.fillStyle = '#17242f';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '800 82px "Noto Sans JP", "Hiragino Sans", "Yu Gothic", sans-serif';
    g.fillText('中央駅', w * 0.39, h * 0.43);
    g.font = '700 29px "Noto Sans JP", "Hiragino Sans", sans-serif';
    g.fillStyle = '#425563';
    g.fillText('Chūō Station', w * 0.39, h * 0.77);
    g.fillStyle = '#1c8e66';
    g.font = '800 66px sans-serif';
    g.textAlign = 'center';
    g.fillText('→', w * 0.84, h * 0.46);
  });
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function makeFacadeNameTexture() {
  const tex = makeCanvasTexture(768, 144, (g, w, h) => {
    g.fillStyle = '#f5f6f2';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#1c8e66';
    g.lineWidth = 10;
    g.strokeRect(5, 5, w - 10, h - 10);
    g.fillStyle = '#17242f';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '800 78px "Noto Sans JP", "Hiragino Sans", "Yu Gothic", sans-serif';
    g.fillText('中央駅', w * 0.4, h * 0.5);
    g.fillStyle = '#1c8e66';
    g.font = '800 40px "Noto Sans JP", "Hiragino Sans", sans-serif';
    g.fillText('CHŪŌ', w * 0.84, h * 0.5);
  });
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function makeStopSignTexture() {
  const tex = makeCanvasTexture(320, 384, (g, w, h) => {
    g.fillStyle = '#f4f6f4';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#1f63ad';
    g.fillRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '800 78px "Noto Sans JP", "Hiragino Sans", "Yu Gothic", sans-serif';
    g.fillText('停止', w / 2, h * 0.29);
    g.fillText('位置', w / 2, h * 0.56);
    g.font = '800 34px sans-serif';
    g.fillText('STOP', w / 2, h * 0.82);
  });
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/* ============================================================
   地面 / バラスト / レール / 枕木
   ============================================================ */
function addGroundAndTrack() {
  // 地面
  const groundMat = new THREE.MeshStandardMaterial({
    map: grassTexture,
    roughness: 1,
    metalness: 0,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, GROUND_Y - 0.01, -560);
  ground.receiveShadow = true;
  scene.add(ground);

  // バラスト（砂利）: 断面形状を押し出した帯
  const profile = [
    { x: -2.78, y: GROUND_Y },
    { x: -2.0, y: 0.0 },
    { x: 2.0, y: 0.0 },
    { x: 2.78, y: GROUND_Y },
  ];
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i < profile.length - 1; i++) {
    const a = profile[i];
    const b = profile[i + 1];
    const base = positions.length / 3;
    positions.push(
      a.x, a.y, TRACK_NEAR,
      b.x, b.y, TRACK_NEAR,
      a.x, a.y, TRACK_FAR,
      b.x, b.y, TRACK_FAR
    );
    uvs.push(
      0, TRACK_NEAR / 3.2,
      1, TRACK_NEAR / 3.2,
      0, TRACK_FAR / 3.2,
      1, TRACK_FAR / 3.2
    );
    indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  }
  const ballastGeo = new THREE.BufferGeometry();
  ballastGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  ballastGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  ballastGeo.setIndex(indices);
  ballastGeo.computeVertexNormals();

  const ballastMat = new THREE.MeshStandardMaterial({
    map: ballastTexture,
    roughness: 0.98,
    metalness: 0,
  });
  const ballast = new THREE.Mesh(ballastGeo, ballastMat);
  ballast.receiveShadow = true;
  scene.add(ballast);

  // 枕木（インスタンス）
  const sleeperSpacing = 0.62;
  const sleeperStart = 28;
  const sleeperEnd = TRACK_FAR + 10;
  const sleeperCount = Math.floor((sleeperStart - sleeperEnd) / sleeperSpacing) + 1;
  const sleeperGeo = new THREE.BoxGeometry(2.45, 0.1, 0.24);
  const sleeperMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.02,
  });
  const sleepers = new THREE.InstancedMesh(sleeperGeo, sleeperMat, sleeperCount);
  sleepers.receiveShadow = true;
  sleepers.castShadow = false;

  const plateGeo = new THREE.BoxGeometry(0.26, 0.026, 0.19);
  const plateMat = new THREE.MeshStandardMaterial({
    color: 0x4b4d4e,
    roughness: 0.6,
    metalness: 0.65,
  });
  const plates = new THREE.InstancedMesh(plateGeo, plateMat, sleeperCount * 2);

  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  for (let i = 0; i < sleeperCount; i++) {
    const z = sleeperStart - i * sleeperSpacing;
    dummy.position.set(0, 0.05, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    sleepers.setMatrixAt(i, dummy.matrix);
    tmpColor.set(0x9d9a93).multiplyScalar(rr(0.86, 1.06));
    sleepers.setColorAt(i, tmpColor);

    for (let s = 0; s < 2; s++) {
      const side = s === 0 ? -1 : 1;
      dummy.position.set(side * RAIL_X, 0.113, z);
      dummy.updateMatrix();
      plates.setMatrixAt(i * 2 + s, dummy.matrix);
    }
  }
  sleepers.instanceMatrix.needsUpdate = true;
  if (sleepers.instanceColor) sleepers.instanceColor.needsUpdate = true;
  plates.instanceMatrix.needsUpdate = true;
  scene.add(sleepers, plates);

  // レール：底部・腹部・頭部を重ねた本格的な断面
  const railFootMat = new THREE.MeshStandardMaterial({
    color: 0x8c8378,
    roughness: 0.72,
    metalness: 0.8,
    envMapIntensity: 1.0,
  });
  const railWebMat = new THREE.MeshStandardMaterial({
    color: 0x9aa2a8,
    roughness: 0.42,
    metalness: 0.92,
    envMapIntensity: 1.15,
  });
  const railHeadMat = new THREE.MeshStandardMaterial({
    color: 0xe2e9ee,
    roughness: 0.16,
    metalness: 1.0,
    envMapIntensity: 1.45,
  });

  const footGeo = new THREE.BoxGeometry(0.175, 0.028, TRACK_SPAN);
  const webGeo = new THREE.BoxGeometry(0.052, 0.092, TRACK_SPAN);
  const headGeo = new THREE.BoxGeometry(0.088, 0.042, TRACK_SPAN);

  for (const side of [-1, 1]) {
    const x = side * RAIL_X;
    const foot = new THREE.Mesh(footGeo, railFootMat);
    foot.position.set(x, 0.114, TRACK_CENTER_Z);
    foot.receiveShadow = true;

    const web = new THREE.Mesh(webGeo, railWebMat);
    web.position.set(x, 0.171, TRACK_CENTER_Z);
    web.castShadow = true;
    web.receiveShadow = true;

    const head = new THREE.Mesh(headGeo, railHeadMat);
    head.position.set(x, 0.238, TRACK_CENTER_Z);
    head.castShadow = true;
    head.receiveShadow = true;

    scene.add(foot, web, head);
  }
}

/* ============================================================
   架線柱（左右対称・中央に線を引かない）
   ============================================================ */
function addCatenary() {
  const polePositions = [];
  for (let z = 14; z >= TRACK_FAR + 8; z -= 38) polePositions.push(z);
  const n = polePositions.length;
  const total = n * 2;

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x46564f,
    roughness: 0.46,
    metalness: 0.62,
    envMapIntensity: 0.9,
  });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x99968e, roughness: 0.95 });
  const braceMat = new THREE.MeshStandardMaterial({ color: 0x3c4a45, roughness: 0.52, metalness: 0.58 });
  const insulatorMat = new THREE.MeshStandardMaterial({ color: 0x634534, roughness: 0.42, metalness: 0.15 });
  const wireMat = new THREE.MeshStandardMaterial({ color: 0x3a454c, roughness: 0.5, metalness: 0.5 });

  const dummy = new THREE.Object3D();

  const poleGeo = new THREE.CylinderGeometry(0.075, 0.115, 7.5, 10);
  const poles = new THREE.InstancedMesh(poleGeo, steelMat, total);
  poles.castShadow = true;
  poles.receiveShadow = true;

  const baseGeo = new THREE.BoxGeometry(0.52, 0.55, 0.52);
  const bases = new THREE.InstancedMesh(baseGeo, concreteMat, total);
  bases.castShadow = true;
  bases.receiveShadow = true;

  const armGeo = new THREE.BoxGeometry(1, 1, 1);
  const arms = new THREE.InstancedMesh(armGeo, steelMat, total);
  arms.castShadow = true;

  const braces = new THREE.InstancedMesh(armGeo, braceMat, total);
  braces.castShadow = true;

  const droppers = new THREE.InstancedMesh(armGeo, wireMat, total);
  const insulators = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.058, 0.058, 0.24, 8), insulatorMat, total);
  insulators.castShadow = true;

  let idx = 0;
  for (const z of polePositions) {
    for (const side of [-1, 1]) {
      const px = side * 3.1;

      // 支柱
      dummy.position.set(px, 3.45, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      poles.setMatrixAt(idx, dummy.matrix);

      // 基礎
      dummy.position.set(px, GROUND_Y + 0.275, z);
      dummy.updateMatrix();
      bases.setMatrixAt(idx, dummy.matrix);

      // 腕金（支柱から内側へ。中央は跨がない）
      dummy.position.set(side * 1.89, 5.95, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(2.42, 0.085, 0.085);
      dummy.updateMatrix();
      arms.setMatrixAt(idx, dummy.matrix);

      // 斜材
      const bx1 = px;
      const by1 = 5.0;
      const bx2 = side * 1.02;
      const by2 = 5.95;
      const dx = bx2 - bx1;
      const dy = by2 - by1;
      const len = Math.hypot(dx, dy);
      dummy.position.set((bx1 + bx2) / 2, (by1 + by2) / 2, z);
      dummy.rotation.set(0, 0, Math.atan2(dy, dx));
      dummy.scale.set(len, 0.062, 0.062);
      dummy.updateMatrix();
      braces.setMatrixAt(idx, dummy.matrix);

      // 吊り材（腕金 → 架線）
      dummy.position.set(side * RAIL_X, 5.735, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0.024, 0.36, 0.024);
      dummy.updateMatrix();
      droppers.setMatrixAt(idx, dummy.matrix);

      // 碍子
      dummy.position.set(side * 2.78, 5.95, z);
      dummy.rotation.set(0, 0, Math.PI / 2);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      insulators.setMatrixAt(idx, dummy.matrix);

      idx++;
    }
  }

  for (const m of [poles, bases, arms, braces, droppers, insulators]) {
    m.instanceMatrix.needsUpdate = true;
    scene.add(m);
  }

  // 架線：左右のレール上に2本ずつ＋柱頭の饋電線（中央には引かない）
  const contactGeo = new THREE.CylinderGeometry(0.008, 0.008, TRACK_SPAN, 5);
  for (const side of [-1, 1]) {
    const wire = new THREE.Mesh(contactGeo, wireMat);
    wire.rotation.x = Math.PI / 2;
    wire.position.set(side * RAIL_X, 5.555, TRACK_CENTER_Z);
    scene.add(wire);
  }
  const feederGeo = new THREE.CylinderGeometry(0.006, 0.006, TRACK_SPAN, 5);
  for (const side of [-1, 1]) {
    const feeder = new THREE.Mesh(feederGeo, wireMat);
    feeder.rotation.x = Math.PI / 2;
    feeder.position.set(side * 2.96, 7.08, TRACK_CENTER_Z);
    scene.add(feeder);
  }
}

/* ============================================================
   ビル街
   ============================================================ */
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const rooftopMat = new THREE.MeshStandardMaterial({ color: 0x77736c, roughness: 0.92 });
const antennaMat = new THREE.MeshStandardMaterial({ color: 0x4a5157, roughness: 0.5, metalness: 0.6 });
const roofSlabMat = new THREE.MeshStandardMaterial({ color: 0x3f4d56, roughness: 0.8, metalness: 0.12 });
const rooftopParts = [];
const antennaParts = [];

function addBuilding({ x, z, w, d, h, paletteIndex, rooftop = true }) {
  const p = facadePalettes[paletteIndex % facadePalettes.length];
  const map = p.texture.clone();
  map.needsUpdate = true;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(Math.max(1, Math.round(w / 9)), Math.max(1, Math.round(h / 9)));

  const wallMat = new THREE.MeshStandardMaterial({
    map,
    color: 0xffffff,
    roughness: 0.88,
    metalness: 0.01,
  });

  // 1棟につき1ドローコール（屋上は下から見えないため立面マテリアルで統一）
  const b = new THREE.Mesh(unitBox, wallMat);
  b.position.set(x, GROUND_Y + h / 2, z);
  b.scale.set(w, h, d);
  b.castShadow = true;
  b.receiveShadow = true;
  scene.add(b);

  if (rooftop) {
    const rw = w * rr(0.24, 0.36);
    const rh = rr(0.8, 2.4);
    const rd = d * rr(0.22, 0.36);
    const tx = x + rr(-w * 0.18, w * 0.18);
    const tz = z + rr(-d * 0.18, d * 0.18);
    rooftopParts.push({ x: tx, y: GROUND_Y + h + rh / 2, z: tz, sx: rw, sy: rh, sz: rd });

    if (h > 24 && rand() < 0.55) {
      const ah = rr(3, 6);
      antennaParts.push({ x: tx, y: GROUND_Y + h + rh + ah / 2, z: tz, sx: 0.09, sy: ah, sz: 0.09 });
    }
  }
}

function addRooftopDetails() {
  const dummy = new THREE.Object3D();
  const build = (parts, material) => {
    if (parts.length === 0) return;
    const mesh = new THREE.InstancedMesh(unitBox, material, parts.length);
    parts.forEach((p, i) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(p.sx, p.sy, p.sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
  };
  build(rooftopParts, rooftopMat);
  build(antennaParts, antennaMat);
}

function addBuildings() {
  const stationReserveNear = -868;
  const stationReserveFar = -1022;

  // 線路沿いの建物（左右とも配置）
  for (const side of [-1, 1]) {
    let z = rr(4, 14);
    while (z > TRACK_FAR + 25) {
      const bw = rr(9, 15);      // 線路に直交する方向の奥行き
      const bd = rr(9, 17);      // 線路方向の長さ
      const near = rr(9.6, 14.5);

      // 左側の駅周辺（900〜1000m地点）は駅ホーム・駅舎のため建物を避ける
      if (side < 0 && z - bd < stationReserveNear && z > stationReserveFar) {
        z = stationReserveFar - rr(0, 4);
        continue;
      }

      let h = rr(7, 19);
      if (rand() < 0.22) h += rr(7, 17);
      if (rand() < 0.08) h += rr(8, 14);

      addBuilding({
        x: side * (near + bw / 2),
        z: z - bd / 2,
        w: bw,
        d: bd,
        h,
        paletteIndex: Math.floor(rand() * facadePalettes.length),
        rooftop: rand() < 0.72,
      });

      z -= bd + rr(3, 9);
    }
  }

  // 奥の高層ビル群（スカイライン）
  for (const side of [-1, 1]) {
    let z = rr(-15, 10);
    while (z > TRACK_FAR + 25) {
      const bw = rr(12, 20);
      const bd = rr(13, 22);
      const near = rr(27, 52);
      const h = rr(20, 48);
      addBuilding({
        x: side * (near + bw / 2),
        z: z - bd / 2,
        w: bw,
        d: bd,
        h,
        paletteIndex: Math.floor(rand() * facadePalettes.length),
        rooftop: rand() < 0.5,
      });
      z -= bd + rr(28, 58);
    }
  }
}

/* ============================================================
   木々
   ============================================================ */
function addTrees() {
  const treeCount = 88;
  const leafPerTree = 3;
  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.22, 2.2, 6);
  const leafGeo = new THREE.IcosahedronGeometry(1, 1);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b5240, roughness: 0.96 });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.93,
    flatShading: true,
  });

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const leaves = new THREE.InstancedMesh(leafGeo, leafMat, treeCount * leafPerTree);
  trunks.castShadow = true;
  leaves.castShadow = true;
  trunks.receiveShadow = true;

  const palette = [0x3c6b34, 0x497c3b, 0x588c45, 0x66994c, 0x416f3d, 0x52833f];
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const blobs = [
    { dx: 0.0, dy: 3.05, dz: 0.0, r: 1.5 },
    { dx: 0.55, dy: 3.82, dz: 0.18, r: 1.12 },
    { dx: -0.48, dy: 4.48, dz: -0.15, r: 0.82 },
  ];

  const placed = [];
  let guard = 0;
  while (placed.length < treeCount && guard < 4000) {
    guard++;
    const side = rand() < 0.5 ? -1 : 1;
    const x = side * rr(5.15, 9.05);
    const z = rr(TRACK_FAR + 20, 6);
    // 左側の駅ホーム・駅舎周辺には木を置かない
    if (side < 0 && z < -886 && z > -1018) continue;
    if (placed.some((t) => Math.abs(t.z - z) < 2.4 && Math.abs(t.x - x) < 1.8)) continue;
    placed.push({ x, z });
  }

  let leafIdx = 0;
  placed.forEach((p, i) => {
    const s = rr(0.78, 1.45);
    dummy.position.set(p.x, GROUND_Y + 1.1 * s, p.z);
    dummy.rotation.set(0, rr(0, Math.PI * 2), 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    const baseColor = new THREE.Color(palette[Math.floor(rand() * palette.length)]);
    for (const blob of blobs) {
      const r = blob.r * s;
      dummy.position.set(p.x + blob.dx * s, GROUND_Y + blob.dy * s, p.z + blob.dz * s);
      dummy.rotation.set(rr(0, 3), rr(0, 3), rr(0, 3));
      dummy.scale.set(r, r * rr(0.9, 1.08), r);
      dummy.updateMatrix();
      leaves.setMatrixAt(leafIdx, dummy.matrix);
      color.copy(baseColor).offsetHSL(rr(-0.02, 0.02), rr(-0.06, 0.04), rr(-0.05, 0.06));
      leaves.setColorAt(leafIdx, color);
      leafIdx++;
    }
  });

  trunks.instanceMatrix.needsUpdate = true;
  leaves.instanceMatrix.needsUpdate = true;
  if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
  scene.add(trunks, leaves);
}

/* ============================================================
   駅（900〜1000m地点・左側）
   ============================================================ */
function addStation() {
  const group = new THREE.Group();
  const zMid = (STATION_NEAR_Z + STATION_FAR_Z) / 2;
  const length = STATION_NEAR_Z - STATION_FAR_Z;
  const platformTop = 0.95;

  // ホーム本体
  const platformTile = platformTileTexture;
  platformTile.repeat.set(6, 110);
  const platformTopMat = new THREE.MeshStandardMaterial({ map: platformTile, roughness: 0.86 });
  const platformSideMat = new THREE.MeshStandardMaterial({ color: 0xb9b6ae, roughness: 0.93 });
  const platform = new THREE.Mesh(
    new THREE.BoxGeometry(5.0, 1.45, length + 0.4),
    [platformSideMat, platformSideMat, platformTopMat, platformSideMat, platformSideMat, platformSideMat]
  );
  platform.position.set(-4.15, platformTop - 0.725, zMid);
  platform.castShadow = true;
  platform.receiveShadow = true;
  group.add(platform);

  // ホーム端の白線と点字ブロック（黄色）
  const edgeMat = new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.8 });
  const edge = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.032, length + 0.3), edgeMat);
  edge.position.set(-1.78, platformTop + 0.016, zMid);
  edge.receiveShadow = true;
  group.add(edge);

  const tactileMat = new THREE.MeshStandardMaterial({ color: 0xe5b52e, roughness: 0.82 });
  const tactile = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.032, length + 0.3), tactileMat);
  tactile.position.set(-2.14, platformTop + 0.016, zMid);
  tactile.receiveShadow = true;
  group.add(tactile);

  // 屋根
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x4b5e69, roughness: 0.68, metalness: 0.25 });
  const roof = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.22, length + 0.8), roofMat);
  roof.position.set(-4.25, 4.36, zMid);
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);

  const fasciaMat = new THREE.MeshStandardMaterial({ color: 0xe7eae7, roughness: 0.72 });
  for (const fx of [-1.4, -7.1]) {
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, length + 0.8), fasciaMat);
    fascia.position.set(fx, 4.29, zMid);
    fascia.castShadow = true;
    group.add(fascia);
  }
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x238f6a, roughness: 0.6 });
  const accent = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.075, length + 0.8), accentMat);
  accent.position.set(-1.4, 4.13, zMid);
  group.add(accent);

  // 柱・梁・方杖
  const columnMat = new THREE.MeshStandardMaterial({ color: 0xd7dcdc, roughness: 0.55, metalness: 0.35 });
  const beamMat = new THREE.MeshStandardMaterial({ color: 0x596a76, roughness: 0.52, metalness: 0.42 });
  const columnGeo = new THREE.CylinderGeometry(0.13, 0.16, 3.3, 10);
  const columnZ = [];
  for (let z = STATION_NEAR_Z - 2.2; z >= STATION_FAR_Z + 1.5; z -= 9.6) columnZ.push(z);

  for (const z of columnZ) {
    const column = new THREE.Mesh(columnGeo, columnMat);
    column.position.set(-5.95, platformTop + 1.65, z);
    column.castShadow = true;
    group.add(column);

    const beam = new THREE.Mesh(new THREE.BoxGeometry(5.25, 0.15, 0.16), beamMat);
    beam.position.set(-4.22, 4.17, z);
    beam.castShadow = true;
    group.add(beam);

    const strut = new THREE.Mesh(new THREE.BoxGeometry(4.03, 0.075, 0.075), beamMat);
    strut.position.set(-3.975, 3.76, z);
    strut.rotation.z = 0.205;
    strut.castShadow = true;
    group.add(strut);

    const rib = new THREE.Mesh(new THREE.BoxGeometry(5.86, 0.065, 0.12), roofMat);
    rib.position.set(-4.25, 4.505, z);
    group.add(rib);
  }

  // 吊り下げ駅名標
  const signTex = makeStationSignTexture();
  const signMat = new THREE.MeshBasicMaterial({ map: signTex, toneMapped: false });
  const signBackMat = new THREE.MeshStandardMaterial({ color: 0x1a242c, roughness: 0.5, metalness: 0.4 });
  const rodMat = new THREE.MeshStandardMaterial({ color: 0x3b464e, roughness: 0.5, metalness: 0.55 });
  const signGeo = new THREE.PlaneGeometry(3.0, 0.688);
  const signBackGeo = new THREE.BoxGeometry(3.08, 0.77, 0.07);
  const rodGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.46, 6);

  for (const z of [-914, -947, -980, -1003.5]) {
    const back = new THREE.Mesh(signBackGeo, signBackMat);
    back.position.set(-4.25, 3.42, z);
    back.castShadow = true;
    const face = new THREE.Mesh(signGeo, signMat);
    face.position.set(-4.25, 3.42, z + 0.037);
    group.add(back, face);

    for (const x of [-5.35, -3.15]) {
      const rod = new THREE.Mesh(rodGeo, rodMat);
      rod.position.set(x, 4.02, z);
      group.add(rod);
    }
  }

  // 照明
  const lampPoleMat = new THREE.MeshStandardMaterial({ color: 0x8b969d, roughness: 0.45, metalness: 0.55 });
  const lampHeadMat = new THREE.MeshStandardMaterial({
    color: 0xfff6dd,
    emissive: 0xffdf9c,
    emissiveIntensity: 0.85,
    roughness: 0.4,
  });
  for (let z = -907; z >= -995; z -= 14.6) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 3.0, 8), lampPoleMat);
    pole.position.set(-5.25, platformTop + 1.5, z);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.085, 0.24), lampHeadMat);
    head.position.set(-5.25, platformTop + 3.02, z);
    group.add(pole, head);
  }

  // ベンチ
  const benchMat = new THREE.MeshStandardMaterial({ color: 0x2f5c67, roughness: 0.62, metalness: 0.12 });
  const benchGeo = new THREE.BoxGeometry(1, 1, 1);
  for (const z of [-918, -940, -963, -986]) {
    const seat = new THREE.Mesh(benchGeo, benchMat);
    seat.position.set(-6.05, platformTop + 0.47, z);
    seat.scale.set(0.52, 0.085, 2.3);
    seat.castShadow = true;
    seat.receiveShadow = true;

    const backRest = new THREE.Mesh(benchGeo, benchMat);
    backRest.position.set(-6.33, platformTop + 0.78, z);
    backRest.scale.set(0.08, 0.55, 2.3);
    backRest.castShadow = true;

    for (const dz of [-0.85, 0.85]) {
      const leg = new THREE.Mesh(benchGeo, benchMat);
      leg.position.set(-6.05, platformTop + 0.22, z + dz);
      leg.scale.set(0.44, 0.44, 0.1);
      group.add(leg);
    }
    group.add(seat, backRest);
  }

  // 停止位置標識（1000mの停止位置の先、ホーム上に設置）
  const stopPoleMat = new THREE.MeshStandardMaterial({ color: 0x8d989e, roughness: 0.45, metalness: 0.6 });
  const stopZ = STATION_FAR_Z + 0.9;
  const stopPole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 2.65, 8), stopPoleMat);
  stopPole.position.set(-2.3, platformTop + 1.325, stopZ);
  stopPole.castShadow = true;
  const stopBack = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.34, 0.07), signBackMat);
  stopBack.position.set(-2.3, 2.9, stopZ);
  stopBack.castShadow = true;
  const stopFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.04, 1.25),
    new THREE.MeshBasicMaterial({ map: makeStopSignTexture(), toneMapped: false })
  );
  stopFace.position.set(-2.3, 2.9, stopZ + 0.037);
  group.add(stopPole, stopBack, stopFace);

  // 駅舎（ホームの左奥）
  const buildingX = -12.25;
  const buildingZ = zMid;
  const buildingH = 8.6;
  addBuilding({
    x: buildingX,
    z: buildingZ,
    w: 9.2,
    d: 26,
    h: buildingH,
    paletteIndex: 3,
    rooftop: false,
  });

  const buildingRoof = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.36, 27.2), roofSlabMat);
  buildingRoof.position.set(buildingX, GROUND_Y + buildingH + 0.18, buildingZ);
  buildingRoof.castShadow = true;
  buildingRoof.receiveShadow = true;
  group.add(buildingRoof);

  // 駅舎正面（線路側）の入口
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x31536a,
    roughness: 0.16,
    metalness: 0.5,
    envMapIntensity: 1.1,
  });
  const faceX = buildingX + 4.6;
  const entrance = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.55, 13.0), glassMat);
  entrance.position.set(faceX + 0.035, platformTop + 1.275, buildingZ);
  group.add(entrance);

  const frameMat = new THREE.MeshStandardMaterial({ color: 0xe4e8e8, roughness: 0.55, metalness: 0.3 });
  for (let i = 0; i <= 6; i++) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.6, 0.08), frameMat);
    mullion.position.set(faceX + 0.07, platformTop + 1.28, buildingZ - 6.5 + i * (13 / 6));
    group.add(mullion);
  }
  for (const y of [platformTop + 0.04, platformTop + 2.52]) {
    const railBar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 13.1), frameMat);
    railBar.position.set(faceX + 0.07, y, buildingZ);
    group.add(railBar);
  }

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.16, 13.6), beamMat);
  canopy.position.set(faceX + 0.6, 3.72, buildingZ);
  canopy.castShadow = true;
  group.add(canopy);

  const landing = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.0, 14.0), platformSideMat);
  landing.position.set(faceX + 0.63, 0.45, buildingZ);
  landing.receiveShadow = true;
  group.add(landing);

  // 駅舎の駅名看板（進入側＋Z面と線路側＋X面）
  const facadeNameMat = new THREE.MeshBasicMaterial({
    map: makeFacadeNameTexture(),
    toneMapped: false,
  });
  const frontSign = new THREE.Mesh(new THREE.PlaneGeometry(7.0, 1.31), facadeNameMat);
  frontSign.position.set(buildingX, GROUND_Y + buildingH - 1.35, buildingZ + 13.04);
  group.add(frontSign);

  const sideSign = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.2), facadeNameMat);
  sideSign.rotation.y = Math.PI / 2;
  sideSign.position.set(faceX + 0.05, GROUND_Y + buildingH - 1.3, buildingZ);
  group.add(sideSign);

  scene.add(group);
}

/* ============================================================
   ワールド構築
   ============================================================ */
addGroundAndTrack();
addCatenary();
addBuildings();
addRooftopDetails();
addTrees();
addStation();

/* ============================================================
   運転状態 / 物理
   ============================================================ */
const state = {
  power: 0,
  brake: 0,
  speed: 0,       // km/h
  position: 0,    // 走行距離 (m)
  arrived: false,
};

const POWER_NAMES = ['切', 'P1', 'P2', 'P3', 'P4'];
const BRAKE_NAMES = ['解除', 'B1', 'B2', 'B3', 'B4', 'B5', '非常'];

let hintTimer = 0;
let toastHideTimer = 0;

function updateControlUI() {
  for (const btn of dom.powerButtons) {
    const value = Number(btn.dataset.power);
    const active = value === state.power;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
    btn.disabled = state.arrived;
  }
  for (const btn of dom.brakeButtons) {
    const value = Number(btn.dataset.brake);
    const active = value === state.brake;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
    btn.disabled = state.arrived;
  }
}

function hideToast() {
  window.clearTimeout(toastHideTimer);
  dom.toast.classList.remove('is-visible', 'is-arrival');
  dom.resetBtn.hidden = true;
}

function showToast(text, { duration = 0, reset = false } = {}) {
  window.clearTimeout(toastHideTimer);
  dom.toastText.textContent = text;
  dom.resetBtn.hidden = !reset;
  dom.toast.classList.toggle('is-arrival', reset);
  dom.toast.classList.add('is-visible');
  if (duration > 0) {
    toastHideTimer = window.setTimeout(() => {
      dom.toast.classList.remove('is-visible', 'is-arrival');
    }, duration);
  }
}

function dismissStartHint() {
  if (hintTimer) {
    window.clearTimeout(hintTimer);
    hintTimer = 0;
    if (!state.arrived) {
      dom.toast.classList.remove('is-visible');
    }
  }
}

function setPower(value) {
  if (state.arrived) return;
  const next = Math.max(0, Math.min(4, value));
  state.power = next;
  // マスコンを入れたらブレーキは自動的に解除（片手ワンハンドル式）
  if (next > 0 && state.brake !== 0) state.brake = 0;
  dismissStartHint();
  updateControlUI();
}

function setBrake(value) {
  if (state.arrived) return;
  const next = Math.max(0, Math.min(6, value));
  state.brake = next;
  if (next > 0) state.power = 0;
  dismissStartHint();
  updateControlUI();
}

function updatePhysics(dt) {
  if (state.arrived) {
    state.speed = 0;
    return;
  }

  let speedMs = state.speed / 3.6;
  const accel = state.power > 0 ? POWER_ACCEL[state.power] : 0;
  const brakeDecel = state.brake > 0 ? BRAKE_DECEL[state.brake] : 0;
  const drag = speedMs > 0.01 ? ROLLING_RESISTANCE : 0;

  speedMs = Math.max(0, Math.min(MAX_SPEED_KMH / 3.6, speedMs + (accel - brakeDecel - drag) * dt));

  // 低速域ではブレーキを保持して確実に停止させる
  if (state.brake > 0 && accel === 0 && speedMs < brakeDecel * dt * 0.6) {
    speedMs = 0;
  }

  const moved = speedMs * dt;
  if (state.position + moved >= TRACK_LENGTH) {
    state.position = TRACK_LENGTH;
    state.speed = 0;
    arriveAtStation();
    return;
  }

  state.position += moved;
  state.speed = speedMs * 3.6;
}

function arriveAtStation() {
  state.arrived = true;
  state.power = 0;
  state.brake = 5;
  dismissStartHint();
  updateControlUI();
  showToast('中央駅に到着しました', { reset: true });
}

function resetRun() {
  state.power = 0;
  state.brake = 0;
  state.speed = 0;
  state.position = 0;
  state.arrived = false;
  hideToast();
  updateControlUI();
  hintTimer = window.setTimeout(dismissStartHint, 5200);
  showToast('マスコンを入れると発車します', { duration: 5200 });
}

/* ============================================================
   入力
   ============================================================ */
for (const btn of dom.powerButtons) {
  btn.addEventListener('click', () => setPower(Number(btn.dataset.power)));
}
for (const btn of dom.brakeButtons) {
  btn.addEventListener('click', () => setBrake(Number(btn.dataset.brake)));
}
dom.resetBtn.addEventListener('click', resetRun);

window.addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const key = event.key;
  if (key === 'ArrowUp' || key === 'w' || key === 'W') {
    event.preventDefault();
    if (state.brake > 0) setPower(1);
    else setPower(state.power + 1);
  } else if (key === 'ArrowDown' || key === 's' || key === 'S') {
    event.preventDefault();
    if (state.power > 0) setPower(0);
    else setBrake(state.brake + 1);
  } else if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
    event.preventDefault();
    setPower(state.power - 1);
  } else if (key === 'ArrowRight' || key === 'd' || key === 'D') {
    event.preventDefault();
    setBrake(state.brake - 1);
  } else if (key === ' ') {
    event.preventDefault();
    setBrake(0);
  } else if (key === 'Escape') {
    setBrake(6);
  }
});

// 誤操作防止：長押し・ダブルタップズームを抑止
dom.panel.addEventListener('contextmenu', (e) => e.preventDefault());
dom.panel.addEventListener('gesturestart', (e) => e.preventDefault());

/* ============================================================
   時刻表示
   ============================================================ */
let lastClockText = '';
function updateClock() {
  const now = new Date();
  const text =
    String(now.getHours()).padStart(2, '0') + ':' +
    String(now.getMinutes()).padStart(2, '0') + ':' +
    String(now.getSeconds()).padStart(2, '0');
  if (text !== lastClockText) {
    lastClockText = text;
    dom.clock.textContent = text;
  }
}

/* ============================================================
   カメラ / サイズ
   ============================================================ */
let baseFov = 62;

function computeBaseFov() {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  if (aspect < 0.8) return 78;
  if (aspect < 1.25) return 68;
  return 62;
}

function updatePanelHeight() {
  const h = dom.panel.offsetHeight;
  document.documentElement.style.setProperty('--panel-h', `${h}px`);
}

function onResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPixelRatio));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  baseFov = computeBaseFov();
  camera.updateProjectionMatrix();
  updatePanelHeight();
}
window.addEventListener('resize', onResize, { passive: true });
window.addEventListener('orientationchange', () => window.setTimeout(onResize, 120));
if (typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(updatePanelHeight).observe(dom.panel);
}

function updateCamera(dt, elapsed) {
  const z = -state.position;
  const speedRatio = Math.min(1, state.speed / MAX_SPEED_KMH);
  let bob = 0;
  let sway = 0;
  if (!reducedMotion && speedRatio > 0.01) {
    bob = speedRatio * (Math.sin(state.position * 2.1) * 0.008 + Math.sin(state.position * 7.7) * 0.004);
    sway = speedRatio * Math.sin(elapsed * 1.3 + state.position * 0.035) * 0.012;
  }
  camera.position.set(sway, CAMERA_Y + bob, z);
  camera.lookAt(sway * 0.35, 1.25 + bob * 0.4, z - 60);

  const targetFov = baseFov + speedRatio * 3.5;
  if (Math.abs(camera.fov - targetFov) > 0.01) {
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 2.5);
    camera.updateProjectionMatrix();
  }

  sky.position.set(0, 0, z);
}

/* ============================================================
   メインループ
   ============================================================ */
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  updatePhysics(dt);
  updateCamera(dt, elapsed);
  updateClock();

  sky.material.uniforms.uTime.value = elapsed;

  // 影を計算するライトを運転席の前方へ追従させる
  const z = -state.position;
  sun.position.set(-55, 82, z + 52);
  sun.target.position.set(0, 0, z - 34);
  sun.target.updateMatrixWorld();

  const speedText = String(Math.round(state.speed));
  if (dom.speed.textContent !== speedText) dom.speed.textContent = speedText;
  const remainText = String(Math.max(0, Math.ceil(TRACK_LENGTH - state.position)));
  if (dom.distance.textContent !== remainText) dom.distance.textContent = remainText;

  renderer.render(scene, camera);
}

/* ============================================================
   初期化
   ============================================================ */
onResize();
updateControlUI();
updateClock();
resetRun();

// 検証用フック（?debug=1 のときだけ有効）
if (new URLSearchParams(window.location.search).has('debug')) {
  window.__trainDebug = {
    state,
    setPower,
    setBrake,
    teleport(m) {
      if (state.arrived) return;
      state.position = Math.max(0, Math.min(TRACK_LENGTH - 0.01, m));
    },
    info() {
      return {
        gpuLabel,
        software: isSoftwareRenderer,
        pixelRatio: renderer.getPixelRatio(),
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        geometries: renderer.info.memory.geometries,
        textures: renderer.info.memory.textures,
      };
    },
  };
}

animate();
