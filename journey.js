import * as THREE from 'three';
import { GLTFLoader } from './assets/vendor/GLTFLoader.js';

const canvas = document.getElementById('journeyCanvas');
const gate = document.getElementById('journeyGate');
const enterBtn = document.getElementById('journeyEnter');
const loader = document.getElementById('journeyLoader');
const nextBtn = document.getElementById('journeyNext');
const nextHint = document.getElementById('journeyHint');
const progressEl = document.getElementById('journeyProgress');
const kickerEl = document.getElementById('journeyKicker');
const titleEl = document.getElementById('journeyTitle');
const lineEl = document.getElementById('journeyLine');
const chapterEl = document.getElementById('journeyChapter');
const backBtn = document.getElementById('journeyBack');
const autoBtn = document.getElementById('journeyAuto');
const modal = document.getElementById('journeyModal');
const modalImg = document.getElementById('journeyModalImg');
const modalTitle = document.getElementById('journeyModalTitle');
const modalClose = document.getElementById('journeyModalClose');
const modalVideo = document.getElementById('journeyModalVideo');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
let dprCap = Math.min(window.devicePixelRatio || 1, 2);
let currentDpr = dprCap;
renderer.setPixelRatio(currentDpr);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = .95;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x030305);
scene.fog = new THREE.FogExp2(0x030305, 0.013);

const camera = new THREE.PerspectiveCamera(62, 1, 0.05, 190);
camera.rotation.order = 'YXZ';
const ambient = new THREE.AmbientLight(0x4b4b5a, 0.12);
scene.add(ambient);
const hemi = new THREE.HemisphereLight(0x8f9bb8, 0x1a120d, 0.07);
scene.add(hemi);

const haloTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const gr = x.createRadialGradient(64,64,0,64,64,64); gr.addColorStop(0,'rgba(255,255,255,.7)'); gr.addColorStop(.25,'rgba(255,255,255,.28)'); gr.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0,0,128,128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
function halo(g, color, x, y, z, size = 1.4, opacity = .3) { const sm = new THREE.SpriteMaterial({ map: haloTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); const sp = new THREE.Sprite(sm); sp.position.set(x, y, z); sp.scale.set(size, size, 1); g.add(sp); return sp; }
const textureLoader = new THREE.TextureLoader();
const texCache = new Map();
function tex(url) {
  if (!texCache.has(url)) {
    const t = textureLoader.load(url);
    t.colorSpace = THREE.SRGBColorSpace;
    texCache.set(url, t);
  }
  return texCache.get(url);
}
const matCache = new Map();
function mat(color, rough = 0.75, metal = 0.05, emissive = null, ei = 0) {
  const k = [color, rough, metal, emissive, ei].join('|');
  if (!matCache.has(k)) {
    matCache.set(k, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, emissive: emissive === null ? 0x000000 : emissive, emissiveIntensity: ei }));
  }
  return matCache.get(k);
}
const gold = mat(0xc09a5a, 0.25, 0.85);
const dark = mat(0x0a0a0c, 0.55, 0.15);
function box(g, w, h, d, m, x, y, z, ry = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z); mesh.rotation.y = ry; mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh); return mesh;
}
function cyl(g, r1, r2, h, m, x, y, z, seg = 24) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), m);
  mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh); return mesh;
}
function sph(g, r, m, x, y, z, sx = 1, sy = 1, sz = 1) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), m);
  mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz); mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh); return mesh;
}
function cone(g, r, h, m, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.ConeGeometry(r, h, 28, 1, true), m); mesh.position.set(x, y, z); g.add(mesh); return mesh;
}
function torus(g, radius, tube, m, x, y, z, rx = Math.PI / 2) {
  const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 12, 64), m); mesh.position.set(x, y, z); mesh.rotation.x = rx; mesh.castShadow = true; g.add(mesh); return mesh;
}
function plane(g, w, h, m, x, y, z, ry = 0, rx = 0) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, 0); mesh.receiveShadow = true; g.add(mesh); return mesh;
}
function picture(g, url, w, h, x, y, z, ry = 0) {
  const root = new THREE.Group(); root.position.set(x, y, z); root.rotation.y = ry; g.add(root);
  box(root, w + 0.16, h + 0.16, 0.035, dark, 0, 0, 0);
  const bar = 0.045;
  for (const [bw, bh, bx, by] of [[w + 0.2, bar, 0, h / 2 + 0.045], [w + 0.2, bar, 0, -h / 2 - 0.045], [bar, h + 0.02, -w / 2 - 0.045, 0], [bar, h + 0.02, w / 2 + 0.045, 0]]) {
    box(root, bw, bh, 0.055, gold, bx, by, 0.02);
  }
  const m = new THREE.MeshBasicMaterial({ map: tex(url), toneMapped: false });
  plane(root, w, h, m, 0, 0, 0.04);
  root.userData.art = { src: url, title: TITLES[url] || 'WINTER' };
  return root;
}

function videoScreen(g, v, w, h, x, y, z, ry = 0) {
  const root = picture(g, v.poster, w, h, x, y, z, ry);
  root.userData.art = { src: v.poster, title: v.title, video: v.video };
  const disc = new THREE.Mesh(new THREE.CircleGeometry(w * .13, 32), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .48, depthWrite: false, toneMapped: false }));
  disc.position.set(0, 0, 0.065); root.add(disc);
  sign(root, '▶', w * .16, Math.min(h * .5, w * .16), 0, 0, 0.075, 0, '#ffffff', '600 150px Georgia');
  return root;
}

function sign(g, text, w, h, x, y, z, ry = 0, color = '#e7cf9d', font = '600 120px Georgia') {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w);
  const ctx = c.getContext('2d'); ctx.fillStyle = 'rgba(0,0,0,0)'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = font;
  ctx.fillText(text, c.width / 2, c.height / 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false });
  return plane(g, w, h, m, x, y, z, ry);
}


function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function floorMatFromCanvas(kind) {
  let tex;
  if (kind === 'woodLight' || kind === 'woodDark') {
    const light = kind === 'woodLight';
    tex = canvasTex(512, 512, (x) => {
      x.fillStyle = light ? '#bf8e62' : '#3b2718'; x.fillRect(0, 0, 512, 512);
      for (let r = 0; r < 12; r++) {
        const y = r * 43;
        for (let c = 0; c < 4; c++) {
          const x0 = c * 128 + ((r % 2) * 64), w = 128, g = light ? 28 : 16;
          const v = Math.floor(Math.random() * g) - g / 2;
          x.fillStyle = light ? `rgb(${178 + v},${132 + v},${89 + v})` : `rgb(${55 + v},${38 + v},${24 + v})`;
          x.fillRect((x0 + 512) % 512, y, w, 43);
          x.strokeStyle = light ? 'rgba(75,45,23,.25)' : 'rgba(10,6,4,.55)'; x.lineWidth = 2; x.strokeRect((x0 + 512) % 512, y, w, 43);
          x.beginPath(); x.moveTo((x0 + 512) % 512, y + 12); x.bezierCurveTo((x0 + 30) % 512, y + 8, (x0 + 240) % 512, y + 24, (x0 + 500) % 512, y + 12); x.strokeStyle = light ? 'rgba(255,232,196,.09)' : 'rgba(160,110,70,.12)'; x.stroke();
        }
      }
    });
  } else if (kind === 'marble') {
    tex = canvasTex(512, 512, (x) => {
      x.fillStyle = '#0b0b10'; x.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 26; i++) { x.strokeStyle = `rgba(${160 + Math.random() * 60},${140 + Math.random() * 50},${110 + Math.random() * 50},${.03 + Math.random() * .07})`; x.lineWidth = 1 + Math.random() * 2; x.beginPath(); let px = Math.random() * 512, py = Math.random() * 512; x.moveTo(px, py); for (let j = 0; j < 4; j++) { px += (Math.random() - .5) * 220; py += (Math.random() - .5) * 90; x.lineTo(px, py); } x.stroke(); }
    });
  } else {
    tex = canvasTex(512, 512, (x) => { x.fillStyle = kind === 'carpetBlue' ? '#122236' : '#0b0b18'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * .035})`; x.fillRect(Math.random() * 512, Math.random() * 512, 1, 1); } });
  }
  tex.repeat.set(kind === 'carpetBlue' ? 2 : 2, kind === 'carpetBlue' ? 2 : 2);
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: kind === 'marble' ? .22 : .7, metalness: kind === 'marble' ? .55 : .05 });
  return m;
}
const FLOOR_MATS = {
  childhood: floorMatFromCanvas('woodLight'), predebut: floorMatFromCanvas('woodDark'), early: floorMatFromCanvas('marble'),
  rise: floorMatFromCanvas('woodDark'), milestones: floorMatFromCanvas('marble'), listening: floorMatFromCanvas('carpetBlue'),
  finale: floorMatFromCanvas('marble'), now: floorMatFromCanvas('woodLight')
};
function rugMat(main, border) {
  const t = canvasTex(512, 512, (x) => {
    x.fillStyle = main; x.fillRect(0, 0, 512, 512); x.strokeStyle = border; x.lineWidth = 20; x.strokeRect(18, 18, 476, 476);
    x.lineWidth = 4; x.strokeRect(52, 52, 408, 408);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { if ((i + j) % 2 === 0) { x.fillStyle = 'rgba(255,255,255,.025)'; x.fillRect(70 + i * 46, 70 + j * 46, 24, 24); } }
  });
  return new THREE.MeshStandardMaterial({ map: t, roughness: .92, metalness: 0 });
}
const RUGS = {
  childhood: ['#c48fa0', '#f2d7c2'], predebut: ['#334c53', '#c4a36a'], early: ['#11131b', '#6c5168'],
  rise: ['#241535', '#7d5b9c'], milestones: ['#15100a', '#c49b55'], listening: ['#14243a', '#6d92bd'],
  finale: ['#17112f', '#7f6db5'], now: ['#e4eef3', '#9dbed3']
};

const IMG = {
  childhood: ['assets/img/archive/child-teddy.webp', 'assets/img/archive/child-1.webp', 'assets/img/archive/child-a.webp', 'assets/img/archive/child-2.webp', 'assets/img/archive/child-table.webp', 'assets/img/archive/child-toddler.webp', 'assets/img/archive/child-dance.webp'],
  predebut: ['assets/img/archive/child-guitar.webp', 'assets/img/archive/child-predebut.webp', 'assets/img/archive/child-kid.webp', 'assets/img/archive/child-sweater.webp', 'assets/img/archive/child-uniform.webp'],
  early: ['assets/img/archive/era-2020-a.webp', 'assets/img/archive/era-2020-b.webp', 'assets/img/archive/era-2021-a.webp', 'assets/img/archive/era-2021-c.webp'],
  rise: ['assets/img/archive/era-2022-a.webp', 'assets/img/archive/era-2022-b.webp', 'assets/img/archive/era-2023-a.webp', 'assets/img/archive/era-2023-c.webp', 'assets/img/archive/era-2023-d.webp'],
  milestones: ['assets/img/archive/era-2024-a.webp', 'assets/img/gallery-first-snow.webp', 'assets/img/gallery-stage-blue.webp', 'assets/img/archive/era-2025-a.webp', 'assets/img/gallery-daylight.webp'],
  listening: ['assets/img/spark-cover.webp', 'assets/img/solo-blue.webp', 'assets/img/solo-saddle.webp'],
  finale: ['assets/img/gallery-the-wish.webp'],
  now: ['assets/img/hero-winter.webp', 'assets/img/about-winter.webp', 'assets/img/gallery-stage-wide.webp']
};


const TITLES = {
  'assets/img/archive/child-teddy.webp': 'TEDDY',
  'assets/img/archive/child-1.webp': 'ELEMENTARY SCHOOL',
  'assets/img/archive/child-a.webp': 'CHILDHOOD',
  'assets/img/archive/child-2.webp': 'GRADUATION',
  'assets/img/archive/child-table.webp': 'LITTLE KIM MINJEONG',
  'assets/img/archive/child-toddler.webp': 'TODDLER',
  'assets/img/archive/child-dance.webp': 'LITTLE DANCER',
  'assets/img/archive/child-guitar.webp': 'GUITAR',
  'assets/img/archive/child-predebut.webp': 'BEFORE DEBUT',
  'assets/img/archive/child-kid.webp': 'KIM MINJEONG',
  'assets/img/archive/child-sweater.webp': 'AFTER SCHOOL',
  'assets/img/archive/child-uniform.webp': 'SCHOOL DAYS',
  'assets/img/archive/era-2020-a.webp': 'BLACK MAMBA',
  'assets/img/archive/era-2020-b.webp': 'BLACK MAMBA',
  'assets/img/archive/era-2021-a.webp': 'NEXT LEVEL',
  'assets/img/archive/era-2021-c.webp': 'FOREVER',
  'assets/img/archive/era-2022-a.webp': 'GIRLS',
  'assets/img/archive/era-2022-b.webp': 'GIRLS',
  'assets/img/archive/era-2023-a.webp': 'WELCOME TO MY WORLD',
  'assets/img/archive/era-2023-c.webp': 'SPICY',
  'assets/img/archive/era-2023-d.webp': 'DRAMA',
  'assets/img/archive/era-2024-a.webp': 'SUPERBEING',
  'assets/img/gallery-first-snow.webp': 'FIRST SNOW',
  'assets/img/gallery-stage-blue.webp': 'BLUE HOUR',
  'assets/img/archive/era-2025-a.webp': 'SUPERPOP KOREA',
  'assets/img/gallery-daylight.webp': 'DAYLIGHT',
  'assets/img/spark-cover.webp': 'Spark',
  'assets/img/solo-blue.webp': 'BLUE',
  'assets/img/solo-saddle.webp': 'Saddle Up',
  'assets/img/gallery-the-wish.webp': 'THE WISH',
  'assets/img/hero-winter.webp': 'WINTER',
  'assets/img/about-winter.webp': 'ABOUT WINTER',
  'assets/img/gallery-stage-wide.webp': 'STAGE LIGHT'
};


const VIDEOS = {
  childhood: { poster: 'assets/img/video-poster/childhood.webp', video: 'assets/video/childhood.mp4', title: 'CHILDHOOD TAPE' },
  predebut: { poster: 'assets/img/video-poster/predebut.webp', video: 'assets/video/predebut.mp4', title: 'PREDEBUT DANCE FILM' },
  early: { poster: 'assets/img/video-poster/early.webp?v=2', video: 'assets/video/early.mp4?v=4', title: 'BLACK MAMBA / NEXT LEVEL' },
  rise: { poster: 'assets/img/video-poster/rise.webp?v=2', video: 'assets/video/rise.mp4?v=4', title: 'NEXT LEVEL — 2021.05.30' },
  milestones: { poster: 'assets/img/video-poster/milestones.webp', video: 'assets/video/milestones.mp4', title: '2024 — 2025' },
  listening: { poster: 'assets/img/video-poster/listening.webp', video: 'assets/video/listening.mp4', title: 'LISTENING ROOM' },
  finale: { poster: 'assets/img/video-poster/finale.webp', video: 'assets/video/finale.mp4', title: 'THE WISH' },
  now: { poster: 'assets/img/video-poster/entrance.webp', video: 'assets/video/spark.mp4', title: 'SPARK — OFFICIAL MV' }
};

const STAGES = [
  { key: 'childhood', kicker: 'BEFORE 0101', title: '小时候', line: '她还不是 WINTER 的时候。', center: 0, W: 8, D: 10, H: 3.6, camY: 1.35 },
  { key: 'predebut', kicker: 'BEFORE THE STAGE', title: '出道前', line: '练功房、书包、吉他和还没被很多人看见的她。', center: -16, W: 6.5, D: 11, H: 3.3, camY: 1.55 },
  { key: 'early', kicker: '2020 — 2021', title: '第一次站上舞台', line: '灯亮起来的那一刻，她成为 WINTER。', center: -32, W: 12, D: 12, H: 7, camY: 1.8 },
  { key: 'rise', kicker: '2022 — 2023', title: '音乐', line: '她开始有更多自己的声音。', center: -48, W: 8, D: 10, H: 4.2, camY: 1.55 },
  { key: 'milestones', kicker: '2024 — 2025', title: '里程碑', line: '一张一张金框，都是她走到的地方。', center: -64, W: 10, D: 12, H: 5.4, camY: 1.65 },
  { key: 'listening', kicker: 'THE LISTENING ROOM', title: '聆听室', line: '把速度慢下来，听她唱。', center: -80, W: 9, D: 11, H: 3.6, camY: 1.4 },
  { key: 'finale', kicker: 'THE WISH', title: '2026', line: '她的愿望，也是一间装得下星星的房间。', center: -96, W: 14, D: 12, H: 7, camY: 1.65 },
  { key: 'now', kicker: 'AND NOW', title: '现在的 WINTER', line: '走到这里，故事还在继续。', center: -112, W: 10, D: 10, H: 5, camY: 1.6, last: true }
];

function roomShell(g, s, colors, backDoor = true) {
  const { W, D, H } = s;
  const wall = mat(colors.wall, 0.8, 0.02);
  const wall2 = mat(colors.wall2 || colors.wall, 0.8, 0.02);
  const wains = mat(colors.wains || colors.wall, 0.5, 0.15);
  const trim = mat(colors.trim || 0x8b6a3c, 0.3, 0.6);
  const floor = FLOOR_MATS[s.key] || mat(colors.floor || 0x16110d, 0.55, 0.1);
  const ceil = mat(colors.ceil || 0x08080a, 0.85, 0);
  box(g, W + 0.2, 0.12, D + 0.2, floor, 0, -0.06, 0);
  box(g, W + 0.2, 0.12, D + 0.2, ceil, 0, H + 0.06, 0);
  box(g, 0.16, H, D, wall, -W / 2 - 0.08, H / 2, 0);
  box(g, 0.16, H, D, wall2, W / 2 + 0.08, H / 2, 0);
  const dw = 2.3, dh = 2.75;
  const sideW = (W - dw) / 2;
  // front wall (behind the camera) with door opening
  box(g, sideW, H, 0.16, wall, -(dw + sideW) / 2, H / 2, D / 2);
  box(g, sideW, H, 0.16, wall, (dw + sideW) / 2, H / 2, D / 2);
  box(g, dw, H - dh, 0.16, wall, 0, dh + (H - dh) / 2, D / 2);
  if (backDoor) {
    box(g, sideW, H, 0.16, wall, -(dw + sideW) / 2, H / 2, -D / 2);
    box(g, sideW, H, 0.16, wall, (dw + sideW) / 2, H / 2, -D / 2);
    box(g, dw, H - dh, 0.16, wall, 0, dh + (H - dh) / 2, -D / 2);
  } else {
    box(g, W, H, 0.16, wall, 0, H / 2, -D / 2);
  }
  // baseboard / wainscot bands on side walls
  if (colors.wains) {
    box(g, 0.04, 1.25, D - 0.2, wains, -W / 2 + 0.02, 0.72, 0);
    box(g, 0.04, 1.25, D - 0.2, wains, W / 2 - 0.02, 0.72, 0);
  }
  // gold door frames
  for (const zz of (backDoor ? [-D / 2, D / 2] : [D / 2])) {
    for (const xx of [-dw / 2 - 0.05, dw / 2 + 0.05]) box(g, 0.08, dh + 0.08, 0.22, trim, xx, dh / 2, zz);
    box(g, dw + 0.18, 0.08, 0.22, trim, 0, dh + 0.04, zz);
  }
  // baseboards, crown moulding and a runner
  const baseM = mat(colors.trim || 0x8b6a3c, 0.35, 0.55);
  for (const sx of [-1, 1]) {
    box(g, 0.08, 0.18, D - 0.2, baseM, sx * (W / 2 - 0.04), 0.09, 0);
    box(g, 0.10, 0.10, D - 0.2, baseM, sx * (W / 2 - 0.08), H - 0.10, 0);
    box(g, 0.035, 0.035, D - 0.2, gold, sx * (W / 2 - 0.04), 1.55, 0);
  }
  box(g, W - 0.2, 0.18, 0.08, baseM, 0, 0.09, -D / 2 + 0.04);
  box(g, W - 0.2, 0.10, 0.10, baseM, 0, H - 0.10, -D / 2 + 0.08);
  // slim wall battens for depth
  for (const sx of [-1, 1]) for (let zz = -D / 2 + .9; zz < D / 2 - .4; zz += 1.55) box(g, 0.028, H - 1.75, 0.045, baseM, sx * (W / 2 - 0.035), 1.55 + (H - 1.75) / 2, zz);
  const rcol = RUGS[s.key] || ['#2b1c14', '#c7a267'];
  const rw = Math.min(W * .58, 4.9), rd = Math.min(D * .48, 3.4);
  box(g, rw, 0.014, rd, rugMat(rcol[0], rcol[1]), 0, 0.016, -0.5);
  // top corner light strip
  for (const sx of [-1, 1]) box(g, 0.035, 0.03, D - 0.6, mat(colors.cove || 0xe0ae63, 0.3, 0.2, colors.cove || 0xe0ae63, 2.2), sx * (W / 2 - 0.2), H - 0.22, 0);
}

function corridor(fromZ, toZ) {
  const len = fromZ - toZ;
  if (len <= 0.1) return;
  const g = new THREE.Group(); scene.add(g);
  const zc = (fromZ + toZ) / 2;
  box(g, 3.2, 0.12, len + 0.1, mat(0x110e0b, 0.5, 0.15), 0, -0.06, zc);
  box(g, 3.2, 0.12, len + 0.1, mat(0x070709, 0.8), 0, 2.85, zc);
  box(g, 0.12, 2.85, len + 0.1, mat(0x0a090b, 0.65), -1.6, 1.42, zc);
  box(g, 0.12, 2.85, len + 0.1, mat(0x0a090b, 0.65), 1.6, 1.42, zc);
  for (const sx of [-1, 1]) box(g, 0.035, 0.035, len - 0.3, mat(0xe0ae63, 0.3, 0.2, 0xe0ae63, 2.0), sx * 1.42, 2.2, zc);
  box(g, 0.05, 0.012, len - 0.2, mat(0xc59b5b, 0.4, 0.35), 0, 0.018, zc);
  for (let zz = fromZ - 1.4; zz > toZ + .6; zz -= 1.8) {
    for (const sx of [-1, 1]) box(g, 0.025, 0.35, 0.035, mat(0xd8ae6b, 0.3, 0.2, 0xd8ae6b, 1.7), sx * 1.53, 1.35, zz);
  }
  box(g, 0.035, 0.03, len - 0.4, mat(0xd8ae6b, 0.3, 0.2, 0xd8ae6b, 1.8), 0, 2.78, zc);
}

function addFrames(g, list, positions) {
  list.forEach((url, i) => {
    const p = positions[i % positions.length];
    picture(g, url, p.w || 1.0, p.h || 1.25, p.x, p.y, p.z, p.ry || 0);
  });
}

function nextRing(g, s) {
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffd88f, toneMapped: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.035, 12, 48), ringMat);
  ring.position.set(0, 1.62, -s.D / 2 + 0.22);
  g.add(ring);
  const pulse = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.44, 48), new THREE.MeshBasicMaterial({ color: 0xffedc0, transparent: true, opacity: 0.7, side: THREE.DoubleSide, toneMapped: false }));
  pulse.position.copy(ring.position); g.add(pulse);
  const hit = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 8), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  hit.position.copy(ring.position); hit.userData.next = true; g.add(hit);
  return { ring, pulse, hit };
}

function pointLight(g, color, intensity, x, y, z, dist = 18) {
  const l = new THREE.PointLight(color, intensity * .28, dist, 1.6); l.position.set(x, y, z); g.add(l);
  halo(g, color, x, y, z, 1.2, .22); return l;
}

function addProp(g, name, x, y, z, scale = 1, ry = 0, rx = 0, rz = 0) {
  const src = PROP_TEMPLATES[name]; if (!src) return null;
  const o = src.clone(true); o.position.set(x, y, z); o.scale.setScalar(scale); o.rotation.set(rx, ry, rz);
  o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); g.add(o); return o;
}

function addPH(g, name, x, y, z, opts = {}) {
  const src = PH_TEMPLATES[name]; if (!src) return null;
  const clone = src.clone(true); clone.rotation.y = opts.ry || 0; clone.rotation.z = opts.rz || 0; clone.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(clone); const size = box.getSize(new THREE.Vector3()); const center = box.getCenter(new THREE.Vector3());
  const sx = opts.width ? opts.width / size.x : (opts.height ? opts.height / size.y : (opts.scale || 1));
  const sy = opts.height ? opts.height / size.y : sx;
  const sz = opts.depth ? opts.depth / size.z : sx;
  clone.position.x -= center.x; clone.position.z -= center.z; clone.position.y -= box.min.y;
  clone.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  const root = new THREE.Group(); root.name = 'PH_' + name; root.add(clone); root.scale.set(sx, sy, sz); root.position.set(x, y, z); g.add(root); return root;
}

function buildStage(s) {
  const g = new THREE.Group(); g.position.z = s.center; scene.add(g);
  const key = s.key;
  if (key === 'childhood') {
    roomShell(g, s, { wall: 0x9cbdd2, wall2: 0x8fb2c8, wains: 0xf0e9dd, trim: 0xd0aa6a, floor: 0xb9855c, ceil: 0xf4efe5, cove: 0xffe5b3 });
    // bed
    addPH(g, 'Bed', -2.6, 0, -2.2, { width: 2.16, height: 1.05, depth: 1.2 }) || addProp(g, 'Bed', -2.6, 0, -2.2, 1.0);
    addPH(g, 'Teddy', -2.95, .475, -2.3, { height: .60, ry: .16 }) || addProp(g, 'Teddy', -2.95, .475, -2.3, .62, .16);
    // window
    const sky = new THREE.MeshBasicMaterial({ color: 0xb8d8ee, toneMapped: false });
    plane(g, 1.8, 2.0, sky, 3.94, 1.75, -1.7, -Math.PI / 2);
    for (const yy of [-2.78, -.62]) box(g, 0.08, 2.25, 0.1, mat(0xf5f0e6, 0.7), 3.88, 1.75, yy);
    for (const yy of [-2.4, -.3]) box(g, 0.12, 2.5, 0.35, mat(0x6d9bbd, 0.95), 3.76, 1.7, yy);
    // a woven toy basket and toys
    cyl(g, .34, .34, .3, mat(0x9d7a4c, .8), -1.25, .16, -2.4, 24); torus(g, .34, .025, mat(0x7a5a34, .8), -1.25, .32, -2.4);
    [[-1.4, .29, -2.4, 0xf4b8c4], [-1.05, .25, -1.9, 0xf0cf76], [-1.7, .25, -1.7, 0x80b7d3]].forEach(([x, y, z, c]) => box(g, .28, .28, .28, mat(c, .8), x, y, z, .3));
    // frames
    const positions = [
      { x: -2.25, y: 2.05, z: -4.86, w: .78, h: .98 }, { x: 2.25, y: 2.05, z: -4.86, w: .78, h: .98 },
      { x: -3.9, y: 2.0, z: -2.2, ry: Math.PI / 2, w: .8, h: 1.0 }, { x: -3.9, y: 2.0, z: -.4, ry: Math.PI / 2, w: .8, h: 1.0 },
      { x: -3.9, y: 2.0, z: 1.4, ry: Math.PI / 2, w: .8, h: 1.0 }, { x: 3.9, y: 2.0, z: .6, ry: -Math.PI / 2, w: .8, h: 1.0 },
      { x: 3.9, y: 2.0, z: 2.2, ry: -Math.PI / 2, w: .8, h: 1.0 }
    ];
    addFrames(g, IMG.childhood, positions);
    videoScreen(g, VIDEOS.childhood, 1.35, .76, 0, 3.17, -4.86, 0);
    // string lights, bedside lamp and clouds outside the window
    for (let i = 0; i < 15; i++) sph(g, .028, mat(0xffdf9b, .3, .2, 0xffc97a, 2.2), -3.3 + i * .46, 3.18 - Math.sin(i * .55) * .08, -4.82);
    box(g, .52, .5, .45, mat(0xe8d8c1, .8), -3.22, .25, -1.12);
    addPH(g, 'TableLamp', -3.22, .50, -1.12, { height: .44, width: .28, depth: .28 }) || addProp(g, 'TableLamp', -3.22, .50, -1.12, .62);
    pointLight(g, 0xffe2b0, 55, -2, 2.9, -2); pointLight(g, 0xfff1d4, 40, 2.6, 2.8, 1); pointLight(g, 0x9fc8ec, 35, 3.4, 2.5, -1.5);
  } else if (key === 'predebut') {
    roomShell(g, s, { wall: 0x7e9a83, wall2: 0x718b76, wains: 0x3f2d1d, trim: 0xc19a5b, floor: 0x35261a, ceil: 0xd7d2c1, cove: 0xe9dcc0 });
    // mirrors + barre on the left
    for (const zz of [-3.2, -1.4, .4, 2.2]) {
      plane(g, 1.5, 2.1, new THREE.MeshStandardMaterial({ color: 0xa8c1c8, roughness: .06, metalness: .85 }), -3.17, 1.7, zz, Math.PI / 2);
      for (const fz of [zz - .8, zz + .8]) box(g, 0.05, 2.25, 0.07, mat(0xc4a062, .3, .6), -3.10, 1.7, fz);
      for (const fy of [.63, 2.77]) box(g, 0.05, .07, 1.68, mat(0xc4a062, .3, .6), -3.10, fy, zz);
    }
    cyl(g, .045, .045, 6.8, mat(0xd8c19a, .3, .7), -2.94, 1.05, -.3).rotation.x = Math.PI / 2;
    for (const zz of [-3.4, -.3, 2.8]) cyl(g, .035, .035, 1.05, mat(0xa9aaa6, .3, .7), -2.94, .52, zz);
    // lockers on right
    for (const zz of [-3.5, -2.5, -1.5, .5, 1.5, 2.5]) {
      box(g, .36, 2.35, .86, mat(0x556d78, .55, .35), 3.65, 1.2, zz);
      box(g, .03, .12, .55, mat(0x1b2226, .3, .3), 3.44, 1.25, zz);
    }
    // desk + guitar
    addPH(g, 'Desk', 1.7, 0, -2.0, { width: 1.75, height: .80, depth: .78 }) || addProp(g, 'Desk', 1.7, 0, -2.0, 1.0);
    addPH(g, 'Guitar', -2.95, .01, -2.2, { height: 1.0, ry: .18, rz: -.08 }) || addProp(g, 'Guitar', -2.95, .01, -2.2, .95, .18, 0, -.08);
    const positions = [
      { x: -2.1, y: 2.05, z: -5.36, w: .78, h: .98 }, { x: 2.1, y: 2.05, z: -5.36, w: .78, h: .98 },
      { x: -3.15, y: 2.05, z: 1.0, ry: Math.PI / 2, w: .78, h: .98 }, { x: -3.15, y: 2.05, z: 2.6, ry: Math.PI / 2, w: .78, h: .98 },
      { x: 3.17, y: 2.1, z: .9, ry: -Math.PI / 2, w: .78, h: .98 }
    ];
    videoScreen(g, VIDEOS.predebut, 1.05, .59, positions[0].x, positions[0].y, positions[0].z, 0);
    addFrames(g, IMG.predebut.slice(1), positions.slice(1));
    // school bag, a chair and ceiling track lights
    box(g, .5, .62, .24, mat(0x3c5878, .8), 1.62, .34, -1.35, -.2); box(g, .46, .14, .3, mat(0x2d4054, .8), 1.62, .68, -1.35, -.2);
    addPH(g, 'Chair', 1.0, 0, -1.0, { height: 1.02 }) || addProp(g, 'Chair', 1.0, 0, -1.0, .96);
    for (let i = 0; i < 4; i++) { box(g, .06, .06, .75, mat(0xf0e3c1, .4, .2, 0xffd9a0, 1.4), -1.2 + i * .8, 3.02, -.8); }
    pointLight(g, 0xeaf4e8, 50, 0, 2.9, -2); pointLight(g, 0xffe8be, 35, 2.2, 2.6, 2); pointLight(g, 0xb7d8ff, 30, -1.5, 2.5, 1);
  } else if (key === 'early') {
    roomShell(g, s, { wall: 0x090c14, wall2: 0x080a11, wains: 0x11141b, trim: 0xb18b4d, floor: 0x08080a, ceil: 0x050507, cove: 0x4a70b8 });
    // stage + truss
    box(g, 9.6, .18, 5.8, mat(0x0a0d13, .35, .25), 0, .09, -1.4);
    for (const x of [-4.2, 4.2]) box(g, .22, 6.4, .22, mat(0x1d222c, .35, .5), x, 3.2, -4.4);
    box(g, 9.4, .2, .22, mat(0x1a1c23, .3, .5), 0, 5.8, -4.4);
    for (const x of [-3.0, 0, 3.0]) for (const c of [0x7a2f5c, 0x3e5fb6, 0xbf8d45]) {
      const l = new THREE.SpotLight(c, 80, 18, Math.PI / 8, .35, 1.4); l.position.set(x, 5.4, -4); l.target.position.set(0, 1.2, -1.2); g.add(l); g.add(l.target);
    }
    // colored light shafts from the truss
    for (const [bx, col] of [[-2.8, 0xaa4e96], [0, 0x4c6ed0], [2.8, 0xc79149]]) cone(g, 1.1, 5.8, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .055, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false }), bx, 3.35, -2.7);
    // big screen
    picture(g, 'assets/img/hero-winter.webp', 3.1, 3.9, -3.0, 2.1, -5.88, 0);
    // frames
    const positions = [{ x: 3.0, y: 2.1, z: -5.86, w: 1.05, h: 1.3 }, { x: 5.9, y: 2.1, z: -1.6, ry: -Math.PI / 2, w: 1.0, h: 1.25 }, { x: 5.9, y: 2.1, z: .7, ry: -Math.PI / 2, w: 1.0, h: 1.25 }, { x: -5.9, y: 2.1, z: 1.6, ry: Math.PI / 2, w: 1.0, h: 1.25 }];
    addFrames(g, IMG.early, positions);
    videoScreen(g, VIDEOS.early, 2.2, 1.24, 0, 4.55, -5.86, 0);
    // mic + light beams
    addProp(g, 'Microphone', 0, .02, -1.8, .94);
    // stage monitors and light haze
    for (const sx of [-3.7, 3.7]) addProp(g, 'StageMonitor', sx, 0, .85, 1.0);
    const hazeGeo = new THREE.BufferGeometry(); const hz = [];
    for (let i = 0; i < 120; i++) hz.push((Math.random() - .5) * 7, .4 + Math.random() * 3.8, (Math.random() - .5) * 6);
    hazeGeo.setAttribute('position', new THREE.Float32BufferAttribute(hz, 3));
    g.add(new THREE.Points(hazeGeo, new THREE.PointsMaterial({ color: 0xbfd2ff, size: .07, transparent: true, opacity: .18, depthWrite: false, toneMapped: false })));
    pointLight(g, 0x6d7dbc, 50, 0, 5.0, 1); pointLight(g, 0xb54a7c, 45, -3.4, 3.2, -2); pointLight(g, 0x4a79c8, 45, 3.4, 3.2, -2);
  } else if (key === 'rise') {
    roomShell(g, s, { wall: 0x261735, wall2: 0x21132e, wains: 0x1b1026, trim: 0xbb965d, floor: 0x1b1026, ceil: 0x0b0810, cove: 0x9767d0 });
    // speakers
    for (const sx of [-1, 1]) addProp(g, 'Speaker', sx * 2.8, 0, -2.2, 1.08);
    // console
    addProp(g, 'StudioConsole', 0, 0, -3.3, 1.0);
    videoScreen(g, VIDEOS.rise, 1.8, 1.01, 0, 3.42, -4.86, 0);
    const positions = [{ x: -2.1, y: 2.0, z: -4.86, w: .78, h: .98 }, { x: 2.1, y: 2.0, z: -4.86, w: .78, h: .98 }, { x: -3.9, y: 2.0, z: -1.2, ry: Math.PI / 2, w: .78, h: .98 }, { x: -3.9, y: 2.0, z: .8, ry: Math.PI / 2, w: .78, h: .98 }, { x: 3.9, y: 2.0, z: -.7, ry: -Math.PI / 2, w: .78, h: .98 }];
    addFrames(g, IMG.rise, positions);
    // a monitor on the console and soft floor cables
    for (let i = 0; i < 3; i++) cyl(g, .025, .025, 2.8, mat(0x0d0c12, .6, .2), -1.5 + i * .9, .035, -.3, 8).rotation.x = Math.PI / 2;
    pointLight(g, 0xc391ff, 55, 0, 3.2, 0); pointLight(g, 0xf1c071, 35, -2.3, 2.5, 1.4); pointLight(g, 0x8f6dff, 35, 2.3, 2.5, 1.4);
  } else if (key === 'milestones') {
    roomShell(g, s, { wall: 0x0b0a08, wall2: 0x0c0a08, wains: 0x21170e, trim: 0xd0a960, floor: 0x18120c, ceil: 0x070706, cove: 0xf0bf6a });
    box(g, 8.7, .02, 9.8, new THREE.MeshStandardMaterial({ color: 0x0b0b0f, roughness: .18, metalness: .6 }), 0, .012, 0);
    for (const z of [-3.8, 3.8]) for (const x of [-3.7, 3.7]) { cyl(g, .18, .18, 4.3, gold, x, 2.15, z); cyl(g, .28, .28, .16, mat(0x0c0b0c, .3, .4), x, .08, z); }
    const positions = [{ x: -2.1, y: 2.15, z: -5.86, w: .92, h: 1.15 }, { x: 2.1, y: 2.15, z: -5.86, w: .92, h: 1.15 }, { x: -4.86, y: 2.15, z: -1.1, ry: Math.PI / 2, w: .92, h: 1.15 }, { x: -4.86, y: 2.15, z: 1.0, ry: Math.PI / 2, w: .92, h: 1.15 }, { x: 4.86, y: 2.15, z: -.1, ry: -Math.PI / 2, w: .92, h: 1.15 }];
    addFrames(g, IMG.milestones, positions);
    sign(g, '2024 — 2025', 2.7, .3, 0, 3.6, -5.9, 0, '#d7b477', '600 120px Georgia');
    videoScreen(g, VIDEOS.milestones, 2.1, 1.18, 0, 4.55, -5.86, 0);
    // chandelier and velvet rope posts
    for (let i = 0; i < 10; i++) { const a = i * Math.PI * 2 / 10; sph(g, .075, mat(0xffdfa0, .3, .2, 0xffca7a, 2.6), Math.cos(a) * .58, 4.35 + Math.sin(a * 2) * .04, Math.sin(a) * .58 + .4); }
    torus(g, .58, .012, gold, 0, 4.35, .4); cyl(g, .006, .006, 1.05, mat(0x8d7448, .4, .4), 0, 4.875, .4, 8);
    for (const sx of [-2.6, 2.6]) { cyl(g, .06, .06, 1.0, mat(0xc6a05a, .3, .7), sx, .5, -1.6); sph(g, .11, mat(0xd8b26a, .3, .7), sx, 1.05, -1.6); }
    cyl(g, .035, .035, 5.2, mat(0x6b1522, .7, .1), 0, .78, -1.6).rotation.z = Math.PI / 2;
    pointLight(g, 0xffdf99, 65, 0, 4.4, 0); pointLight(g, 0xffcb7a, 35, -3, 2.8, -2); pointLight(g, 0xffcb7a, 35, 3, 2.8, -2);
  } else if (key === 'listening') {
    roomShell(g, s, { wall: 0x101b2a, wall2: 0x0d1623, wains: 0x0c1320, trim: 0xae8b54, floor: 0x0c1520, ceil: 0x06090f, cove: 0x6b92d6 });
    addPH(g, 'Sofa', -1.7, 0, -2.25, { width: 3.2, height: .95, depth: 1.0 }) || addProp(g, 'Sofa', -1.7, 0, -2.25, 1.0);
    box(g, 2.0, .72, .65, mat(0x161b23, .4, .25), 2.3, .38, -1.7); box(g, 2.1, .07, .76, mat(0x6d5637, .35, .5), 2.3, .78, -1.7);
    addPH(g, 'TableLamp', 3.25, .815, -1.7, { height: .60, width: .36, depth: .36 }) || addProp(g, 'TableLamp', 3.25, .815, -1.7, .85);
    addProp(g, 'RecordPlayer', 2.05, .815, -1.7, 1.0);
    addProp(g, 'Headphones', -2.4, .55, -2.1, .5, .4);
    picture(g, IMG.listening[0], 1.35, 1.35, -2.6, 2.35, -5.36, 0);
    picture(g, IMG.listening[2], 1.35, 1.35, 2.6, 2.35, -5.36, 0);
    picture(g, IMG.listening[1], 1.35, 1.35, -4.36, 2.2, -1.0, Math.PI / 2);
    videoScreen(g, VIDEOS.listening, 2.15, 1.21, 4.36, 2.15, -2.9, -Math.PI / 2);
    sign(g, 'LISTENING', 2.0, .28, 0, 3.1, -5.4, 0, '#9ebbe8', '600 110px Georgia');
    // throw blanket, a cup and a record shelf
    cyl(g, .07, .07, .14, mat(0xe4d9c5, .6), 3.5, .9, -1.7, 16);
    box(g, .12, .06, 2.1, mat(0x33251a, .5), -4.36, 2.65, 1.0); for (let i = 0; i < 5; i++) box(g, .06, .32, .26, mat([0x9d3d46, 0x3e6c9c, 0xc4a05d, 0x4b7a63, 0x80629d][i], .6), -4.27, 2.83, .1 + i * .42, .04);
    pointLight(g, 0xa9c5ff, 55, 0, 3.0, 0); pointLight(g, 0xffd28c, 35, 1.8, 2.2, 0); pointLight(g, 0x7b9fff, 30, -2.2, 2.1, -1);
  } else if (key === 'finale') {
    roomShell(g, s, { wall: 0x0d0a1c, wall2: 0x0b0817, wains: 0x151027, trim: 0xc49d58, floor: 0x0b0918, ceil: 0x05040c, cove: 0x9d83e6 });
    // star field (Points)
    const starGeo = new THREE.BufferGeometry(); const arr = [];
    for (let i = 0; i < 900; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.random() * 9, y = 2.2 + Math.random() * 4.6;
      arr.push(Math.cos(a) * r, y, Math.sin(a) * r * .7);
    }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xf6e4b2, size: .045, transparent: true, opacity: .95, toneMapped: false })); g.add(stars);
    const meteor = new THREE.Mesh(new THREE.BoxGeometry(2.4, .012, .012), new THREE.MeshBasicMaterial({ color: 0xfff0c9, transparent: true, opacity: .55, toneMapped: false })); meteor.position.set(-4.6, 5.4, -4.0); meteor.rotation.z = -.55; g.add(meteor);
    sph(g, .8, mat(0xe8dcc0, .8, 0, 0xe8dcc0, .7), -3.6, 4.7, -4.5);
    picture(g, IMG.finale[0], 2.6, 3.25, -3.3, 2.4, -5.86, 0);
    videoScreen(g, VIDEOS.finale, 2.6, 1.46, 3.3, 2.4, -5.86, 0);
    sign(g, 'THE WISH', 2.6, .36, 0, 4.75, -5.9, 0, '#e2c48e', '600 120px Georgia');
    for (const [x, y, z] of [[-4.5, 2.3, -3.2], [4.2, 3.1, -2.4], [-3.8, 1.8, 1.2], [3.6, 2.0, 1.3]]) sph(g, .16, mat(0xffdd9b, .4, .2, 0xffc874, 2.8), x, y, z);
    // hanging lanterns and floating wish notes
    for (const [lx, ly, lz, col] of [[-5.6, 4.4, -1.8, 0xffd48c], [5.4, 4.9, -2.2, 0xbfa7ff], [-4.2, 5.2, 1.0, 0xffe0a2], [4.6, 4.2, 1.2, 0xc5b2ff]]) { cyl(g, .008, .008, 1.0, mat(0x6c5b9b, .4, .4), lx, ly + .5, lz); sph(g, .2, mat(col, .4, .2, col, 2.2), lx, ly, lz); }
    for (const [x, y, z] of [[-2.4, 3.4, -2.3], [2.0, 3.8, -2.0], [.7, 2.8, -2.8], [-.8, 4.3, -1.2], [3.2, 2.8, -1.0]]) {
      box(g, .32, .2, .012, mat(0xf2e2b8, .8, .1, 0xffe6ab, .35), x, y, z, .2);
      cyl(g, .004, .004, 7 - y, mat(0xc5a66d, .4, .4), x, (7 + y) / 2, z, 6);
    }
    pointLight(g, 0x9a86ff, 65, 0, 4.0, 0); pointLight(g, 0xffd48c, 45, -3.5, 2.5, -2); pointLight(g, 0x9f85ff, 40, 3.3, 2.5, -2);
  } else {
    roomShell(g, s, { wall: 0xdfe9f1, wall2: 0xd3e0e9, wains: 0xffffff, trim: 0xc4a46d, floor: 0xc5d6df, ceil: 0xffffff, cove: 0xffffff }, false);
    // snow points
    const sg = new THREE.BufferGeometry(); const a = [];
    for (let i = 0; i < 500; i++) a.push((Math.random() - .5) * 11, Math.random() * 5, (Math.random() - .5) * 9);
    sg.setAttribute('position', new THREE.Float32BufferAttribute(a, 3));
    g.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: .025, transparent: true, opacity: .75, toneMapped: false })));
    picture(g, IMG.now[0], 2.2, 2.7, -2.3, 2.0, -4.86, 0); picture(g, IMG.now[1], 1.4, 1.7, 2.7, 2.0, -4.86, 0);
    videoScreen(g, VIDEOS.now, 1.9, 1.07, 0, 3.45, -4.86, 0);
    sign(g, 'WINTER', 3.4, .6, 0, 4.58, -4.86, 0, '#846432', '600 150px Georgia');
    box(g, 5.8, .02, 3.2, mat(0xf6f8f9, .9), 0, .012, 0);
    // tall frosted windows and snow drifts
    for (const sx of [-1, 1]) {
      const sm = new THREE.MeshBasicMaterial({ color: 0xb8d6ee, toneMapped: false });
      plane(g, 2.35, 2.6, sm, sx * 4.96, 2.35, -1.7, sx > 0 ? -Math.PI / 2 : Math.PI / 2);
      for (const fz of [-2.95, -2.25, -1.15, -.45]) box(g, .07, 2.85, .08, mat(0xffffff, .5, .2), sx * 4.88, 2.35, fz);
      for (const fy of [.96, 3.74]) box(g, .08, .08, 2.65, mat(0xffffff, .5, .2), sx * 4.88, fy, -1.7);
      for (const cz of [-3.15, -.25]) box(g, .15, 2.8, .3, mat(0x8eb8d3, .95), sx * 4.72, 2.25, cz);
    }
    pointLight(g, 0xffffff, 80, 0, 4, 0); pointLight(g, 0xb6d4ef, 50, -3, 3, -1); pointLight(g, 0xffe0ae, 40, 3, 3, 1);
  }
  const keySpot = new THREE.SpotLight(0xffe7c5, 130, 34, Math.PI / 2.7, .7, 1.4);
  keySpot.position.set(0, s.H - .2, 1.7);
  keySpot.target.position.set(0, 0, -2.0);
  keySpot.castShadow = true; keySpot.shadow.mapSize.set(2048, 2048); keySpot.shadow.bias = -.0008; keySpot.shadow.normalBias = .02; keySpot.shadow.radius = 2; keySpot.shadow.camera.near = .2; keySpot.shadow.camera.far = 40;
  g.add(keySpot); g.add(keySpot.target);
  let ring = null;
  if (!s.last) ring = nextRing(g, s);
  return { group: g, ring, keySpot };
}

const STAGE_VIDEO = [
  { src: 'assets/video/childhood.mp4', poster: 'assets/img/video-poster/childhood.webp', title: 'CHILDHOOD TAPE' },
  { src: 'assets/video/predebut.mp4', poster: 'assets/img/video-poster/predebut.webp', title: 'PREDEBUT DANCE FILM' },
  { src: 'assets/video/early.mp4?v=4', poster: 'assets/img/video-poster/early.webp?v=2', title: 'BLACK MAMBA / NEXT LEVEL' },
  { src: 'assets/video/rise.mp4?v=4', poster: 'assets/img/video-poster/rise.webp?v=2', title: 'NEXT LEVEL — 2021.05.30' },
  { src: 'assets/video/milestones.mp4', poster: 'assets/img/video-poster/milestones.webp', title: '2024 — 2025' },
  { src: 'assets/video/listening.mp4', poster: 'assets/img/video-poster/listening.webp', title: 'LISTENING ROOM' },
  { src: 'assets/video/finale.mp4', poster: 'assets/img/video-poster/finale.webp', title: 'THE WISH' },
  { src: 'assets/video/spark.mp4', poster: 'assets/img/video-poster/entrance.webp', title: 'SPARK — OFFICIAL MV' }
];

let PROP_TEMPLATES = {};
let PH_TEMPLATES = {};
try {
  const propGltf = await new GLTFLoader().loadAsync('./assets/models/journey-props.glb?v=26');
  propGltf.scene.traverse(o => { if (o.name && ['Teddy', 'Guitar', 'Headphones', 'Microphone', 'Sofa', 'Bed', 'Desk', 'Chair', 'Speaker', 'RecordPlayer', 'TableLamp', 'StageMonitor', 'StudioConsole'].includes(o.name)) PROP_TEMPLATES[o.name] = o; });
} catch (err) { console.warn('journey props fallback', err); }
const PH_SOURCES = {
  Bed: 'assets/models/polyhaven/vintage_day_bed/vintage_day_bed_1k.gltf',
  Sofa: 'assets/models/polyhaven/Sofa_01/Sofa_01_1k.gltf',
  Desk: 'assets/models/polyhaven/WoodenTable_01/WoodenTable_01_1k.gltf',
  Chair: 'assets/models/polyhaven/SchoolChair_01/SchoolChair_01_1k.gltf',
  TableLamp: 'assets/models/polyhaven/desk_lamp_arm_01/desk_lamp_arm_01_1k.gltf',
  Teddy: 'assets/models/grab3d-teddy.glb',
  Guitar: 'assets/models/grab3d-guitar.glb'
};
try {
  const loaded = await Promise.all(Object.entries(PH_SOURCES).map(async ([key, url]) => [key, (await new GLTFLoader().loadAsync(url)).scene]));
  loaded.forEach(([key, scene]) => { PH_TEMPLATES[key] = scene; });
} catch (err) { console.warn('polyhaven fallback', err); }
const stageObjs = STAGES.map(buildStage);
for (let i = 0; i < STAGES.length - 1; i++) {
  const a = STAGES[i], b = STAGES[i + 1];
  corridor(a.center - a.D / 2, b.center + b.D / 2);
}

// progress
STAGES.forEach((s, i) => {
  if (i) { const iEl = document.createElement('i'); progressEl.appendChild(iEl); }
  const b = document.createElement('button'); b.type = 'button'; b.textContent = ['小时候', '出道前', '2020', '2022', '2024', '聆听', '2026', '现在'][i]; b.dataset.index = i; progressEl.appendChild(b);
});

let stage = 0, entered = false, moving = false;
let lookYaw = 0, lookPitch = 0, dragging = false, dragged = false, lastX = 0, lastY = 0;
let moveStart = 0, moveFrom = 0, moveTo = 0, moveYFrom = 1.6, moveYTo = 1.6, moveTarget = 0;
let currentRing = null;
let auto = false, autoTimer = null;

function stopPosition(i) { const s = STAGES[i]; return { x: 0, y: s.camY, z: s.center + 2.25 }; }
function setStageCamera(i) {
  const p = stopPosition(i); camera.position.set(p.x, p.y, p.z); lookYaw = 0; lookPitch = 0;
  camera.rotation.set(0, 0, 0, 'YXZ');
}
function updateStageVisibility() {
  stageObjs.forEach((o, i) => {
    const activeLight = (i === stage) || (moving && i === moveTarget);
    const near = Math.abs(i - stage) <= 1 || (moving && (i === moveTarget || Math.abs(i - moveTarget) <= 1));
    o.group.visible = near;
    o.group.traverse((child) => { if (child.isLight) child.visible = activeLight; });
  });
  renderer.shadowMap.needsUpdate = true;
}
function updateUI() {
  const s = STAGES[stage];
  kickerEl.textContent = s.kicker; titleEl.textContent = s.title; lineEl.textContent = s.line;
  [...progressEl.querySelectorAll('button')].forEach((b, i) => { b.classList.toggle('is-active', i === stage); b.classList.toggle('is-past', i < stage); });
  currentRing = stageObjs[stage].ring;
  nextBtn.classList.toggle('is-hidden', !!s.last || moving);
  backBtn.classList.toggle('is-hidden', stage === 0 || moving);
  nextHint.textContent = s.last ? '走到现在了 · 故事还在继续' : '点击发光门点或画框 · 继续往前走';
  stageObjs.forEach((o, i) => { if (o.keySpot) o.keySpot.castShadow = (i === stage); });
  updateStageVisibility();
  if (s.last) { auto = false; clearTimeout(autoTimer); }
  autoBtn.classList.toggle('is-on', auto); autoBtn.textContent = auto ? '自动参观：开' : '自动参观：关';
  chapterEl.classList.remove('is-show'); requestAnimationFrame(() => chapterEl.classList.add('is-show'));
}
function moveToStage(target) {
  if (!entered || moving || target < 0 || target >= STAGES.length || target === stage) return;
  moving = true; moveTarget = target; nextBtn.classList.add('is-hidden'); backBtn.classList.add('is-hidden'); updateStageVisibility();
  moveFrom = camera.position.z; moveTo = stopPosition(target).z; moveYFrom = camera.position.y; moveYTo = STAGES[target].camY; moveStart = performance.now();
}
function advance() {
  if (!entered || moving) return; clearTimeout(autoTimer);
  if (STAGES[stage].last) return;
  moveToStage(stage + 1);
}
function goBack() {
  if (!entered || moving || stage === 0) return; clearTimeout(autoTimer);
  moveToStage(stage - 1);
}
function finishMove() {
  moving = false; stage = moveTarget; setStageCamera(stage); updateUI();
  scheduleAuto();
}
let lastRender = 0, perfTime = 0, perfFrames = 0;
function render(now = performance.now()) {
  requestAnimationFrame(render);
  if (!moving && !dragging && (modal.classList.contains('is-open') || now - lastRender < 30)) return;
  const prevRender = lastRender;
  lastRender = now;
  if (moving) {
    const t = Math.min(1, (now - moveStart) / 3600);
    const e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    camera.position.z = moveFrom + (moveTo - moveFrom) * e;
    camera.position.y = moveYFrom + (moveYTo - moveYFrom) * e + Math.sin(e * Math.PI) * .04;
    camera.position.x = 0;
    lookYaw *= (1 - Math.min(1, t * 2)); lookPitch *= (1 - Math.min(1, t * 2));
    camera.rotation.set(lookPitch, lookYaw, 0, 'YXZ');
    if (t >= 1) finishMove();
  } else {
    const t = now * 0.001;
    const idleYaw = Math.sin(t * 0.45) * 0.018, idlePitch = Math.sin(t * 0.32) * 0.008;
    camera.rotation.set(lookPitch + idlePitch, lookYaw + idleYaw, 0, 'YXZ');
    const ring = currentRing;
    if (ring) { const s = 1 + Math.sin(t * 2.2) * 0.06; ring.ring.scale.setScalar(s); ring.pulse.scale.setScalar(1 + (Math.sin(t * 1.7) + 1) * 0.18); ring.pulse.material.opacity = .25 + (Math.sin(t * 1.7) + 1) * .2; }
  }
  renderer.render(scene, camera);
  const frameDt = now - prevRender;
  if ((moving || dragging) && frameDt < 200) {
    perfTime += frameDt; perfFrames++;
    if (perfTime > 1000) {
      const fps = perfFrames * 1000 / perfTime;
      if (fps < 42 && currentDpr > 1) { currentDpr = Math.max(1, currentDpr - .2); renderer.setPixelRatio(currentDpr); renderer.setSize(window.innerWidth, window.innerHeight, false); }
      else if (fps > 57 && currentDpr < dprCap) { currentDpr = Math.min(dprCap, currentDpr + .1); renderer.setPixelRatio(currentDpr); renderer.setSize(window.innerWidth, window.innerHeight, false); }
      perfTime = 0; perfFrames = 0;
    }
  }
}

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

function onDown(e) {
  if (!entered) return;
  if (e.target !== canvas) return;
  dragging = true; dragged = false; lastX = e.clientX; lastY = e.clientY; canvas.classList.add('is-dragging');
}
function onMove(e) {
  if (!dragging) return;
  const dx = e.clientX - lastX, dy = e.clientY - lastY; lastX = e.clientX; lastY = e.clientY;
  if (Math.abs(dx) + Math.abs(dy) > 1) dragged = true;
  lookYaw = Math.max(-1.6, Math.min(1.6, lookYaw + dx * 0.0022));
  lookPitch = Math.max(-.55, Math.min(.55, lookPitch + dy * 0.0018));
}
function onUp(e) {
  if (!dragging) return; dragging = false; canvas.classList.remove('is-dragging');
  if (dragged) return;
  if (moving) return;
  const rect = canvas.getBoundingClientRect(); const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1, ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(nx, ny), camera);
  // picture in the current room first
  const group = stageObjs[stage].group;
  const hits = ray.intersectObjects([group], true);
  for (const hit of hits) {
    let o = hit.object;
    while (o) { if (o.userData && o.userData.art) { openArt(o.userData.art); return; } o = o.parent; }
  }
  if (currentRing && ray.intersectObject(currentRing.hit, false).length) advance();
}
function openArt(art) {
  clearTimeout(autoTimer);
  modalTitle.textContent = art.title || '';
  if (art.video) {
    modalImg.hidden = true; modalVideo.hidden = false;
    modalVideo.src = art.video; modalVideo.poster = art.src || '';
    const p = modalVideo.play(); if (p && p.catch) p.catch(() => {});
  } else {
    modalVideo.pause(); modalVideo.removeAttribute('src'); modalVideo.hidden = true;
    modalImg.hidden = false; modalImg.src = art.src; modalImg.alt = art.title || '';
  }
  modal.classList.add('is-open'); modal.setAttribute('aria-hidden', 'false'); modal.style.visibility = 'visible'; modal.style.opacity = '1';
}
function closeArt() {
  modal.classList.remove('is-open'); modal.setAttribute('aria-hidden', 'true'); modal.style.visibility = 'hidden'; modal.style.opacity = '0';
  modalVideo.pause(); modalVideo.removeAttribute('src'); modalVideo.hidden = true; modalImg.hidden = false;
  scheduleAuto();
}
canvas.addEventListener('pointerdown', onDown); window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp);
function scheduleAuto() {
  clearTimeout(autoTimer);
  if (!auto || !entered || moving || STAGES[stage].last) return;
  autoTimer = setTimeout(() => { if (auto && !moving && !modal.classList.contains('is-open')) advance(); }, 4300);
}
function toggleAuto() {
  auto = !auto; autoBtn.classList.toggle('is-on', auto); autoBtn.textContent = auto ? '自动参观：开' : '自动参观：关';
  if (auto) scheduleAuto(); else clearTimeout(autoTimer);
}
autoBtn.addEventListener('click', toggleAuto);
nextBtn.addEventListener('click', advance);
backBtn.addEventListener('click', goBack);
modalClose.addEventListener('click', closeArt);
modal.addEventListener('click', (e) => { if (e.target === modal) closeArt(); });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeArt(); });

setStageCamera(0); updateUI(); resize(); renderer.render(scene, camera);
setTimeout(() => { loader.classList.add('is-hidden'); enterBtn.disabled = false; }, 500);
enterBtn.addEventListener('click', () => { entered = true; gate.classList.add('is-hidden'); setStageCamera(0); updateUI(); });

render();
