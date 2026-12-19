import * as THREE from 'three';
import MUSEUM_HOTSPOTS from './assets/museum-hotspots.js?v=14';

const ROOM_ARTS = {};
for (const [key, entries] of Object.entries(MUSEUM_HOTSPOTS)) ROOM_ARTS[key] = entries.map((entry) => entry.art);

const ROOM_META = {
  entrance: { label: '01 / 08 — ENTRANCE · 序厅', sign: '01  ENTRANCE / 序厅', title: 'THE WINTER ARCHIVE' },
  childhood: { label: '02 / 08 — CHILDHOOD · 童年', sign: '02  CHILDHOOD / 童年', title: 'BEFORE 0101' },
  predebut: { label: '03 / 08 — BEFORE THE STAGE · 出道前', sign: '03  BEFORE THE STAGE / 出道前', title: 'BEFORE THE STAGE' },
  early: { label: '04 / 08 — 2020—2021', sign: '04  2020—2021', title: '2020 — 2021' },
  rise: { label: '05 / 08 — 2022—2023', sign: '05  2022—2023', title: '2022 — 2023' },
  milestones: { label: '06 / 08 — 2024—2025', sign: '06  2024—2025', title: '2024 — 2025' },
  listening: { label: '07 / 08 — LISTENING ROOM · 聆听室', sign: '07  LISTENING ROOM / 聆听室', title: 'LISTENING ROOM' },
  finale: { label: '08 / 08 — THE WISH · 2026', sign: '08  THE WISH / 2026', title: 'THE WISH  ·  2026' }
};

const STYLE = {
  entrance: { wall: 0x3d3020, trim: 0x5a4630, cove: 0xffb05f, light: 0xffc27b },
  childhood: { wall: 0x3a241c, trim: 0x5a4034, cove: 0xffae6a, light: 0xffb46d },
  predebut: { wall: 0x242d45, trim: 0x3c4a6e, cove: 0x9ebcff, light: 0xbfd2ff },
  early: { wall: 0x161d33, trim: 0x2b3c63, cove: 0x82a8ff, light: 0xa9c4ff },
  rise: { wall: 0x3b2818, trim: 0x5a412a, cove: 0xffb45a, light: 0xffc072 },
  milestones: { wall: 0x2a2726, trim: 0x4a4039, cove: 0xffcf9c, light: 0xffd4a4 },
  listening: { wall: 0x361d24, trim: 0x58353b, cove: 0xff9e60, light: 0xffb277 },
  finale: { wall: 0x16213a, trim: 0x304572, cove: 0xb3ccff, light: 0xffd6a2 }
};

const SIDE_ROOMS = [
  { key: 'childhood', side: 1, z0: 16 },
  { key: 'predebut', side: -1, z0: 22 },
  { key: 'early', side: 1, z0: 28 },
  { key: 'rise', side: -1, z0: 34 },
  { key: 'milestones', side: 1, z0: 40 },
  { key: 'listening', side: -1, z0: 46 }
];

const TRACK_SRC = {
  spark: 'assets/audio/solo-spark.mp3',
  blue: 'assets/audio/solo-blue.mp3',
  'saddle up': 'assets/audio/solo-saddle-up.mp3'
};

const EYE = 1.66;
const canvas = document.getElementById('museumCanvas');
const gate = document.getElementById('museumGate');
const enterBtn = document.getElementById('museumEnter');
const loader = document.getElementById('museumLoader');
const hud = document.getElementById('museumHud');
const roomLabelEl = document.getElementById('walkRoomLabel');
const promptEl = document.getElementById('walkPrompt');
const clickHint = document.getElementById('walkClickHint');
const crosshair = document.getElementById('walkCrosshair');
const walkHelp = document.getElementById('walkHelp');
const joystick = document.getElementById('walkJoystick');
const modal = document.getElementById('museumModal');
const modalImage = document.getElementById('museumModalImage');
const modalVideoWrap = document.getElementById('museumModalVideoWrap');
const modalVideo = document.getElementById('museumModalVideo');
const modalClose = document.getElementById('museumModalClose');
const modalTitle = document.getElementById('museumModalTitle');
const modalKicker = document.getElementById('museumModalKicker');
const modalDesc = document.getElementById('museumModalDesc');
const modalCredit = document.getElementById('museumModalCredit');
const playerEl = document.getElementById('museumPlayer');
const playerCover = document.getElementById('museumPlayerCover');
const playerTitle = document.getElementById('museumPlayerTitle');
const playerToggle = document.getElementById('museumPlayerToggle');
const playerProgress = document.getElementById('museumPlayerProgress');
const playerClose = document.getElementById('museumPlayerClose');
const audio = document.getElementById('museumAudio');
const fullscreenBtn = document.getElementById('museumFullscreen');

const IS_TOUCH = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 760;
document.body.classList.toggle('walk-touch', IS_TOUCH);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
renderer.shadowMap.enabled = false;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020304);
scene.fog = new THREE.Fog(0x020304, 30, 75);

const camera = new THREE.PerspectiveCamera(70, 1, 0.04, 110);
camera.rotation.order = 'YXZ';
camera.position.set(0, EYE, 2.2);
scene.add(camera);

const clock = new THREE.Clock();
const player = { x: 0, z: 2.2, yaw: Math.PI, pitch: 0.02 };
let ready = false;
let entered = false;
let locked = false;
let modalOpen = false;
let currentRoom = 'entrance';
let bobPhase = 0;
let promptArt = null;
let promptTick = 0;
let suppressLockUntil = 0;

const keys = new Set();
const joy = { x: 0, y: 0, active: false };
let lookTouch = null;
let joystickPointer = null;
const interactive = [];
const blockers = [];

const texCache = new Map();
const textureLoader = new THREE.TextureLoader();

const goldMat = new THREE.MeshStandardMaterial({ color: 0xb58a4c, metalness: 0.95, roughness: 0.24, envMapIntensity: 1.35 });
const goldDarkMat = new THREE.MeshStandardMaterial({ color: 0x5a3c1e, metalness: 0.85, roughness: 0.36, envMapIntensity: 1.0 });
const frameBackMat = new THREE.MeshStandardMaterial({ color: 0x100b08, metalness: 0.35, roughness: 0.42 });
const blackMat = new THREE.MeshStandardMaterial({ color: 0x030304, metalness: 0.2, roughness: 0.4 });
const ceilingMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.86 });
const trimBaseMat = new THREE.MeshStandardMaterial({ color: 0x241b13, metalness: 0.45, roughness: 0.4 });
const glassMat = new THREE.MeshPhysicalMaterial({
  color: 0xdce8ff, metalness: 0, roughness: 0.035, transparent: true, opacity: 0.18,
  transmission: 0.45, thickness: 0.05, ior: 1.45, depthWrite: false, envMapIntensity: 1.2
});

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const rand = seeded(20260101);

function makeMarbleTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024;
  const x = c.getContext('2d');
  x.fillStyle = '#080707'; x.fillRect(0, 0, 1024, 1024);
  const r = seeded(917);
  for (let i = 0; i < 34; i++) {
    x.beginPath();
    let px = r() * 1024, py = r() * 1024;
    x.moveTo(px, py);
    for (let j = 0; j < 5; j++) {
      const nx = px + (r() - 0.5) * 420, ny = py + (r() - 0.5) * 420;
      x.bezierCurveTo(px + (r() - .5) * 180, py + (r() - .5) * 180, nx + (r() - .5) * 180, ny + (r() - .5) * 180, nx, ny);
      px = nx; py = ny;
    }
    x.strokeStyle = `rgba(${80 + r() * 80},${60 + r() * 50},${28 + r() * 30},${0.05 + r() * .13})`;
    x.lineWidth = 1 + r() * 5; x.stroke();
  }
  for (let i = 0; i < 18; i++) {
    const g = x.createRadialGradient(r() * 1024, r() * 1024, 10, r() * 1024, r() * 1024, 260);
    g.addColorStop(0, 'rgba(100,78,45,.05)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 1024, 1024);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.2, 2.2); t.anisotropy = 4;
  return t;
}
const marbleTex = makeMarbleTexture();
const floorMat = new THREE.MeshPhysicalMaterial({
  map: marbleTex, color: 0xffffff, roughness: 0.16, metalness: 0.12,
  clearcoat: 0.5, clearcoatRoughness: 0.08, envMapIntensity: 1.0
});

function wallMaterial(hex) {
  return new THREE.MeshStandardMaterial({ color: hex, roughness: 0.68, metalness: 0.12, envMapIntensity: 0.75 });
}

function addBox(parent, w, h, d, mat, x, y, z, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m;
}
function addPlane(parent, w, h, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz); parent.add(m); return m;
}
function addFloor(parent, w, d, x, y, z) {
  const m = addPlane(parent, w, d, floorMat, x, y, z, -Math.PI / 2);
  return m;
}
function addCeiling(parent, w, d, x, y, z) {
  return addPlane(parent, w, d, ceilingMat, x, y, z, Math.PI / 2);
}

function makeTextTexture(text, color = '#e6c58e', font = '600 116px Georgia', maxWidth = 900) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const x = c.getContext('2d');
  x.clearRect(0, 0, 1024, 256);
  x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle';
  let size = 116;
  do { x.font = font.replace('116px', `${size}px`); size -= 4; } while (x.measureText(text).width > maxWidth && size > 48);
  x.fillText(text, 512, 132);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function textMaterial(text, color, font) {
  return new THREE.MeshBasicMaterial({ map: makeTextTexture(text, color, font), transparent: true, depthWrite: false, toneMapped: true });
}
function addText(parent, text, w, h, x, y, z, ry, color = '#e6c58e', font = '600 116px Georgia') {
  return addPlane(parent, w, h, textMaterial(text, color, font), x, y, z, 0, ry);
}
function addTextXWall(parent, wallX, text, w, h, z, y) {
  const sign = Math.sign(wallX);
  addText(parent, text, w, h, wallX - sign * .13, y, z, -sign * Math.PI / 2);
}
function addTextZWall(parent, wallZ, text, w, h, x, y) {
  const sign = Math.sign(wallZ);
  addText(parent, text, w, h, x, y, wallZ - sign * .13, sign > 0 ? Math.PI : 0);
}

function makePlayTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const x = c.getContext('2d');
  x.beginPath(); x.arc(128, 128, 96, 0, Math.PI * 2); x.fillStyle = 'rgba(0,0,0,.55)'; x.fill();
  x.strokeStyle = 'rgba(255,230,190,.9)'; x.lineWidth = 8; x.stroke();
  x.beginPath(); x.moveTo(108, 82); x.lineTo(108, 174); x.lineTo(184, 128); x.closePath(); x.fillStyle = '#f7e2b9'; x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const playTex = makePlayTexture();

function createFrame(art, w, h = null, square = false) {
  const g = new THREE.Group();
  const hh = h || (square ? w : w * 1.25);
  addBox(g, w + .13, hh + .13, .045, frameBackMat, 0, 0, 0);
  const bar = .052;
  addBox(g, w + .18, bar, .075, goldMat, 0, hh / 2 + .055, .03);
  addBox(g, w + .18, bar, .075, goldMat, 0, -hh / 2 - .055, .03);
  addBox(g, bar, hh + .03, .075, goldMat, -w / 2 - .055, 0, .03);
  addBox(g, bar, hh + .03, .075, goldMat, w / 2 + .055, 0, .03);
  addBox(g, w + .015, hh + .015, .01, new THREE.MeshStandardMaterial({ color: 0x0b0806, roughness: .5 }), 0, 0, .021);
  const tex = texCache.get(art.image) || null;
  const imgMat = new THREE.MeshStandardMaterial({
    map: tex, color: tex ? 0xffffff : 0x1a1a1a, roughness: .46,
    emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: tex ? .17 : 0
  });
  const plane = addPlane(g, w, hh, imgMat, 0, 0, .052);
  plane.userData.art = art;
  interactive.push(plane);
  addBox(g, w * .45, .055, .022, goldMat, 0, -hh / 2 - .2, .04);
  return g;
}

function createScreen(art, w) {
  const g = new THREE.Group();
  const h = w * 9 / 16;
  addBox(g, w + .1, h + .1, .06, blackMat, 0, 0, 0);
  const bar = .05;
  addBox(g, w + .14, bar, .08, goldMat, 0, h / 2 + .05, .04);
  addBox(g, w + .14, bar, .08, goldMat, 0, -h / 2 - .05, .04);
  addBox(g, bar, h + .02, .08, goldMat, -w / 2 - .05, 0, .04);
  addBox(g, bar, h + .02, .08, goldMat, w / 2 + .05, 0, .04);
  const tex = texCache.get(art.image) || null;
  const screenMat = new THREE.MeshBasicMaterial({ map: tex, color: tex ? 0xffffff : 0x222222 });
  const plane = addPlane(g, w, h, screenMat, 0, 0, .065);
  plane.userData.art = art;
  interactive.push(plane);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: playTex, transparent: true, depthWrite: false, toneMapped: false }));
  sprite.scale.set(.34, .34, 1); sprite.position.set(0, 0, .12); g.add(sprite);
  return g;
}

function placeX(parent, obj, wallX, z, y) {
  const sign = Math.sign(wallX);
  obj.position.set(wallX - sign * .12, y, z);
  obj.rotation.y = -sign * Math.PI / 2;
  parent.add(obj); return obj;
}
function placeZ(parent, obj, wallZ, x, y) {
  const sign = Math.sign(wallZ);
  obj.position.set(x, y, wallZ - sign * .12);
  obj.rotation.y = sign > 0 ? Math.PI : 0;
  parent.add(obj); return obj;
}

function makeCase(parent, x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  addBox(g, .72, .84, .72, new THREE.MeshStandardMaterial({ color: 0x110e0b, roughness: .36, metalness: .3 }), 0, .42, 0).scale.set(1, 1, 1);
  addBox(g, .78, .06, .78, goldMat, 0, .87, 0);
  addBox(g, .8, .12, .8, goldMat, 0, .06, 0);
  const gw = .64, gh = 1.0, gy = .9;
  addBox(g, gw, gh, .012, glassMat, 0, gy + gh / 2, gw / 2);
  addBox(g, gw, gh, .012, glassMat, 0, gy + gh / 2, -gw / 2);
  addBox(g, .012, gh, gw, glassMat, gw / 2, gy + gh / 2, 0);
  addBox(g, .012, gh, gw, glassMat, -gw / 2, gy + gh / 2, 0);
  addBox(g, gw + .03, .012, gw + .03, glassMat, 0, gy + gh, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    addBox(g, .025, gh, .025, goldMat, sx * gw / 2, gy + gh / 2, sz * gw / 2);
    addBox(g, .05, .03, .05, goldMat, sx * gw / 2, gy + gh, sz * gw / 2);
  }
  const micMat = new THREE.MeshStandardMaterial({ color: 0x8b6a35, metalness: .85, roughness: .28 });
  addBox(g, .22, .04, .22, goldMat, 0, gy + .06, 0);
  addBox(g, .045, .36, .045, micMat, 0, gy + .25, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.09, 20, 14), micMat); head.position.set(0, gy + .48, 0); g.add(head);
  const light = new THREE.PointLight(0xffc27a, 5, 3, 2); light.position.set(0, 1.5, 0); g.add(light);
  return g;
}

function makeBench(parent, x, z, ry = 0, matColor = 0x3a1117) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
  const v = new THREE.MeshStandardMaterial({ color: matColor, roughness: .86 });
  addBox(g, 2.1, .22, .68, v, 0, .48, 0);
  addBox(g, 2.1, .52, .14, v, 0, .82, .28);
  for (const sx of [-.85, .85]) addBox(g, .08, .38, .5, goldDarkMat, sx, .2, 0);
  return g;
}
function makeSofa(parent, x, z, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
  const v = new THREE.MeshStandardMaterial({ color: 0x44151b, roughness: .84 });
  addBox(g, 2.6, .22, .9, v, 0, .45, 0);
  addBox(g, 2.6, .7, .18, v, 0, .78, .36);
  addBox(g, .18, .55, .9, v, -1.25, .64, 0); addBox(g, .18, .55, .9, v, 1.25, .64, 0);
  addBox(g, .9, .12, .7, v, -.55, .57, 0); addBox(g, .9, .12, .7, v, .55, .57, 0);
  for (const sx of [-1, 1]) addBox(g, .07, .36, .66, goldDarkMat, sx, .18, 0);
  return g;
}

function addCove(parent, farX, doorX, zEdge, h, coveMat, style) {
  const fs = Math.sign(farX);
  addBox(parent, .035, .05, zEdge * 2 - .25, coveMat, farX - fs * .06, h - .13, 0);
  for (const sz of [-1, 1]) addBox(parent, zEdge * 2 - .2, .05, .035, coveMat, 0, h - .13, sz * (zEdge - .06));
  const ds = Math.sign(doorX);
  for (const seg of [[-1.85, 2.6], [1.85, 2.6]]) addBox(parent, .035, .05, seg[1], coveMat, doorX - ds * .06, h - .13, seg[0]);
  // baseboard
  addBox(parent, .06, .16, zEdge * 2 - .1, goldDarkMat, farX - fs * .06, .11, 0);
  for (const sz of [-1, 1]) addBox(parent, zEdge * 2 - .1, .16, .06, goldDarkMat, 0, .11, sz * (zEdge - .06));
}

function addWallRibsX(parent, wallX, h) {
  const s = Math.sign(wallX);
  for (let z = -2.8; z <= 2.81; z += .8) addBox(parent, .04, h - .8, .07, trimBaseMat, wallX - s * .025, h / 2, z);
}
function addWallRibsZ(parent, wallZ, h) {
  const s = Math.sign(wallZ);
  for (let x = -2.8; x <= 2.81; x += .8) addBox(parent, .07, h - .8, .04, trimBaseMat, x, h / 2, wallZ - s * .025);
}

function buildSideRoom(spec) {
  const { key, side, z0 } = spec, style = STYLE[key], meta = ROOM_META[key];
  const g = new THREE.Group(); g.position.set(side * 6.2, 0, z0); scene.add(g);
  const H = 4.5, edge = 3.6, t = .16;
  const wall = wallMaterial(style.wall), trim = new THREE.MeshStandardMaterial({ color: style.trim, metalness: .42, roughness: .43 });
  const cove = new THREE.MeshBasicMaterial({ color: style.cove, toneMapped: false });
  addFloor(g, 7.4, 7.4, 0, .002, 0);
  addCeiling(g, 7.4, 7.4, 0, H, 0);
  const farX = side * edge, doorX = -side * edge;
  const farCenter = farX + Math.sign(farX) * .08;
  addBox(g, t, H, 7.36, wall, farCenter, H / 2, 0);
  for (const sz of [-1, 1]) addBox(g, 7.36, H, t, wall, 0, H / 2, sz * (edge + .08));
  const doorCenter = doorX + Math.sign(doorX) * .08;
  addBox(g, t, H, 2.6, wall, doorCenter, H / 2, -2.3);
  addBox(g, t, H, 2.6, wall, doorCenter, H / 2, 2.3);
  addBox(g, t, H - 2.8, 2.0, wall, doorCenter, 2.8 + (H - 2.8) / 2, 0);
  // vestibule
  const vEnd = doorX + Math.sign(doorX) * 1.0;
  const vx = (doorX + vEnd) / 2;
  addFloor(g, 1.04, 2.0, vx, .004, 0);
  addBox(g, 1.04, .08, 2.0, ceilingMat, vx, 2.8, 0);
  for (const sz of [-1, 1]) addBox(g, 1.0, 2.8, .12, wall, vx, 1.4, sz * 1.0);
  addBox(g, .06, 2.8, .06, goldMat, vEnd, 1.4, -1.02);
  addBox(g, .06, 2.8, .06, goldMat, vEnd, 1.4, 1.02);
  addBox(g, .06, .06, 2.08, goldMat, vEnd, 2.82, 0);
  // cove, ribs, base, floor border
  addCove(g, farX, doorX, edge, H, cove, style);
  addWallRibsX(g, farX, H); addWallRibsZ(g, edge, H); addWallRibsZ(g, -edge, H);
  addBox(g, 7.0, .018, .035, goldMat, 0, .02, -3.2); addBox(g, 7.0, .018, .035, goldMat, 0, .02, 3.2);
  addBox(g, .035, .018, 6.4, goldMat, -3.2, .02, 0); addBox(g, .035, .018, 6.4, goldMat, 3.2, .02, 0);
  addWallRibsX(g, doorX, H);
  const pl = new THREE.PointLight(style.light, key === 'early' ? 46 : 42, 18, 2); pl.position.set(0, H - .45, 0); g.add(pl);
  // optional ceiling medallion
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, .022, 8, 64), goldDarkMat); ring.rotation.x = -Math.PI / 2; ring.position.set(0, H - .04, 0); g.add(ring);

  const arts = ROOM_ARTS[key] || [];
  const frames = arts.filter((a) => a.type !== 'video' && a.type !== 'track');
  const tracks = arts.filter((a) => a.type === 'track');
  const video = arts.find((a) => a.type === 'video');
  const titleY = key === 'childhood' ? 3.55 : key === 'early' ? 4.22 : (key === 'rise' || key === 'milestones' || key === 'listening') ? 4.02 : 4.08;
  addTextXWall(g, farX, meta.title, 3.6, .42, 0, titleY);

  if (key === 'childhood') {
    const top = [-1.9, -.65, .65, 1.9];
    const bottom = [-1.2, 0, 1.2];
    const f = frames;
    top.forEach((z, i) => { if (f[i]) placeX(g, createFrame(f[i], .62, .78), farX, z, 2.22); });
    bottom.forEach((z, i) => { if (f[4 + i]) placeX(g, createFrame(f[4 + i], .72, .9), farX, z, 1.26); });
    if (video) placeZ(g, createScreen(video, 2.25), -3.6, .55, 3.0);
    makeBench(g, .4, 2.05, -Math.PI / 2, 0x48141a);
  } else if (key === 'predebut') {
    if (video) placeX(g, createScreen(video, 2.6), farX, 0, 3.05);
    const zl = -3.6, zr = 3.6;
    frames.slice(0, 3).forEach((a, i) => placeZ(g, createFrame(a, .86, 1.075), zl, -1.25 + i * 1.25, 1.72));
    frames.slice(3, 5).forEach((a, i) => placeZ(g, createFrame(a, .86, 1.075), zr, -.65 + i * 1.3, 1.72));
  } else if (key === 'early') {
    if (video) placeX(g, createScreen(video, 4.0), farX, 0, 2.75);
    frames.slice(0, 2).forEach((a, i) => placeZ(g, createFrame(a, .92, 1.15), -3.6, -1.0 + i * 2.0, 1.7));
    frames.slice(2, 4).forEach((a, i) => placeZ(g, createFrame(a, .92, 1.15), 3.6, -1.0 + i * 2.0, 1.7));
    makeBench(g, -.75, 1.5, Math.PI, 0x151b2e); makeBench(g, -.75, .1, Math.PI, 0x151b2e);
  } else if (key === 'rise') {
    if (video) placeX(g, createScreen(video, 2.5), farX, 0, 3.02);
    frames.slice(0, 3).forEach((a, i) => placeX(g, createFrame(a, .84, 1.05), farX, -1.45 + i * 1.45, 1.68));
    frames.slice(3, 5).forEach((a, i) => placeZ(g, createFrame(a, .84, 1.05), i === 0 ? -3.6 : 3.6, 0, 1.68));
    makeCase(g, 0, -1.5);
  } else if (key === 'milestones') {
    if (video) placeX(g, createScreen(video, 2.6), farX, 0, 3.02);
    frames.slice(0, 3).forEach((a, i) => placeZ(g, createFrame(a, .86, 1.075), -3.6, -1.25 + i * 1.25, 1.72));
    frames.slice(3, 5).forEach((a, i) => placeZ(g, createFrame(a, .86, 1.075), 3.6, -.65 + i * 1.3, 1.72));
    makeCase(g, -.2, -1.5);
  } else if (key === 'listening') {
    if (video) placeX(g, createScreen(video, 2.5), farX, 0, 3.02);
    tracks.forEach((a, i) => placeZ(g, createFrame(a, .9, .9, true), -3.6, -1.2 + i * 1.2, 1.85));
    const sofa = makeSofa(g, .9, -.45, -Math.PI / 2);
    addBox(g, 2.0, .05, 1.1, new THREE.MeshStandardMaterial({ color: 0x26090d, roughness: .9 }), .8, .012, -.45).rotation.y = Math.PI / 2;
    blockers.push({ x1: -6.0, x2: -4.6, z1: 44.3, z2: 46.8 });
  } else {
    frames.forEach((a, i) => placeX(g, createFrame(a, .88, 1.1), farX, (i - (frames.length - 1) / 2) * 1.1, 1.7));
  }
  return g;
}

function buildEntrance() {
  const style = STYLE.entrance, meta = ROOM_META.entrance;
  const g = new THREE.Group(); g.position.set(0, 0, 5); scene.add(g);
  const H = 5.2, X = 4.4, Z = 5.0, t = .16;
  const wall = wallMaterial(style.wall);
  const cove = new THREE.MeshBasicMaterial({ color: style.cove, toneMapped: false });
  addFloor(g, 8.9, 10.1, 0, .002, 0);
  addCeiling(g, 8.9, 10.1, 0, H, 0);
  addBox(g, t, H, 10.0, wall, X + .08, H / 2, 0);
  addBox(g, t, H, 10.0, wall, -X - .08, H / 2, 0);
  addBox(g, 8.96, H, t, wall, 0, H / 2, -Z - .08);
  addBox(g, 8.9, H, t, wall, -2.75, H / 2, Z + .08);
  addBox(g, 8.9, H, t, wall, 2.75, H / 2, Z + .08);
  addBox(g, 5.5, H - 2.8, t, wall, 0, 2.8 + (H - 2.8) / 2, Z + .08);
  // door frame
  addBox(g, .07, 2.85, .07, goldMat, -1.13, 1.42, Z); addBox(g, .07, 2.85, .07, goldMat, 1.13, 1.42, Z);
  addBox(g, 2.33, .07, .07, goldMat, 0, 2.85, Z);
  // coves and trims
  addBox(g, 8.6, .05, .04, cove, 0, H - .13, Z - .08); addBox(g, 8.6, .05, .04, cove, 0, H - .13, -Z + .08);
  for (const sx of [-1, 1]) addBox(g, .04, .05, 9.7, cove, sx * (X - .08), H - .13, 0);
  addBox(g, 8.5, .16, .06, goldDarkMat, 0, .11, -Z + .08); addBox(g, .06, .16, 9.7, goldDarkMat, -X + .08, .11, 0); addBox(g, .06, .16, 9.7, goldDarkMat, X - .08, .11, 0);
  // ribs
  for (let z = -4.3; z <= 4.31; z += .8) { addBox(g, .04, H - .8, .07, trimBaseMat, -X + .025, H / 2, z); addBox(g, .04, H - .8, .07, trimBaseMat, X - .025, H / 2, z); }
  for (let x = -3.8; x <= 3.81; x += .8) addBox(g, .07, H - .8, .04, trimBaseMat, x, H / 2, -Z + .025);
  // floor border
  addBox(g, 7.5, .018, .035, goldMat, 0, .02, -4.15); addBox(g, 7.5, .018, .035, goldMat, 0, .02, 4.15);
  addBox(g, .035, .018, 8.3, goldMat, -3.75, .02, 0); addBox(g, .035, .018, 8.3, goldMat, 3.75, .02, 0);
  // ceiling ring
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.8, .025, 8, 96), goldDarkMat); ring.rotation.x = -Math.PI / 2; ring.position.set(0, H - .05, 0); g.add(ring);
  // art
  const arts = ROOM_ARTS.entrance;
  const frames = arts.filter((a) => a.type !== 'video' && a.type !== 'track');
  const video = arts.find((a) => a.type === 'video');
  if (video) placeZ(g, createScreen(video, 2.55), Z, 0, 3.6);
  addTextZWall(g, Z, meta.title, 3.5, .43, 0, 4.74);
  placeX(g, createFrame(frames[0], .95, 1.19), -X, -1.5, 1.8);
  placeX(g, createFrame(frames[1], .95, 1.19), -X, .2, 1.8);
  placeX(g, createFrame(frames[2], .95, 1.19), X, -0.6, 1.8);
  // central case + floor ring
  makeCase(g, 0, 1.4);
  blockers.push({ x1: -.55, x2: .55, z1: 5.85, z2: 6.95 });
  const floorRing = new THREE.Mesh(new THREE.TorusGeometry(1.35, .02, 8, 96), goldMat); floorRing.rotation.x = -Math.PI / 2; floorRing.position.set(0, .018, 6.4); scene.add(floorRing);
  const pl = new THREE.PointLight(style.light, 78, 22, 2); pl.position.set(0, H - .5, 0); g.add(pl);
  return g;
}

function buildFinale() {
  const style = STYLE.finale, meta = ROOM_META.finale;
  const g = new THREE.Group(); g.position.set(0, 0, 55.2); scene.add(g);
  const H = 5.4, X = 4.6, Z = 5.2, t = .16;
  const wall = wallMaterial(style.wall), cove = new THREE.MeshBasicMaterial({ color: style.cove, toneMapped: false });
  addFloor(g, 9.3, 10.5, 0, .002, 0); addCeiling(g, 9.3, 10.5, 0, H, 0);
  addBox(g, t, H, 10.4, wall, X + .08, H / 2, 0); addBox(g, t, H, 10.4, wall, -X - .08, H / 2, 0);
  addBox(g, 9.36, H, t, wall, 0, H / 2, Z + .08);
  addBox(g, 9.2, H, t, wall, -2.75, H / 2, -Z - .08); addBox(g, 9.2, H, t, wall, 2.75, H / 2, -Z - .08);
  addBox(g, 5.5, H - 2.8, t, wall, 0, 2.8 + (H - 2.8) / 2, -Z - .08);
  // door frame
  addBox(g, .07, 2.85, .07, goldMat, -1.13, 1.42, -Z); addBox(g, .07, 2.85, .07, goldMat, 1.13, 1.42, -Z);
  addBox(g, 2.33, .07, .07, goldMat, 0, 2.85, -Z);
  // coves/trims
  addBox(g, 8.8, .05, .04, cove, 0, H - .13, Z - .08); addBox(g, 8.8, .05, .04, cove, 0, H - .13, -Z + .08);
  for (const sx of [-1, 1]) addBox(g, .04, .05, 10.0, cove, sx * (X - .08), H - .13, 0);
  addBox(g, 8.7, .16, .06, goldDarkMat, 0, .11, Z - .08);
  for (const sx of [-1, 1]) addBox(g, .06, .16, 10.0, goldDarkMat, sx * (X - .08), .11, 0);
  for (const sx of [-1, 1]) for (let z = -4.3; z <= 4.31; z += .8) addBox(g, .04, H - .8, .07, trimBaseMat, sx * (X - .025), H / 2, z);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.0, .026, 8, 96), goldDarkMat); ring.rotation.x = -Math.PI / 2; ring.position.set(0, H - .05, 0); g.add(ring);
  const floorRing = new THREE.Mesh(new THREE.TorusGeometry(1.55, .02, 8, 96), goldMat); floorRing.rotation.x = -Math.PI / 2; floorRing.position.set(0, .02, 0); g.add(floorRing);
  // stars
  const starGeo = new THREE.BufferGeometry();
  const starPos = [];
  const sr = seeded(2026);
  for (let i = 0; i < 110; i++) starPos.push((sr() - .5) * 8.2, H - .12 - sr() * .16, (sr() - .5) * 9.4);
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffe2b5, size: .035, transparent: true, opacity: .85, depthWrite: false, toneMapped: false }));
  g.add(stars);
  // art
  const arts = ROOM_ARTS.finale;
  const frameArt = arts.find((a) => a.type !== 'video' && a.type !== 'track');
  const video = arts.find((a) => a.type === 'video');
  placeZ(g, createFrame(frameArt, 1.75, 2.19), Z, 0, 1.85);
  addTextZWall(g, Z, meta.title, 3.6, .42, 0, 4.55);
  addTextZWall(g, Z, '2026', 2.0, .62, 0, 3.35);
  if (video) placeX(g, createScreen(video, 2.45), X, .9, 3.05);
  const pl = new THREE.PointLight(style.light, 75, 22, 2); pl.position.set(0, H - .45, 0); g.add(pl);
  return g;
}

function buildCorridor() {
  const style = STYLE.entrance, H = 4.2, X = 1.6;
  const g = new THREE.Group(); scene.add(g);
  const wall = wallMaterial(0x211b15), trim = new THREE.MeshStandardMaterial({ color: 0x3b2b1c, metalness: .45, roughness: .42 });
  const cove = new THREE.MeshBasicMaterial({ color: 0xffb25e, toneMapped: false });
  addFloor(g, 3.2, 40, 0, .002, 30);
  addCeiling(g, 3.2, 40, 0, H, 30);
  const doors = {
    '-1': [22, 34, 46],
    '1': [16, 28, 40]
  };
  for (const side of [-1, 1]) {
    const dzs = doors[String(side)];
    let start = 10;
    const wallX = side * (X + .08);
    for (const dz of dzs) {
      addBox(g, .16, H, dz - 1 - start, wall, wallX, H / 2, (start + dz - 1) / 2);
      addBox(g, .16, H - 2.8, 2.0, wall, wallX, 2.8 + (H - 2.8) / 2, dz);
      start = dz + 1;
    }
    addBox(g, .16, H, 50 - start, wall, wallX, H / 2, (start + 50) / 2);
    // pilasters
    for (let z = 11.3; z < 50; z += 2.4) {
      const nearDoor = dzs.some((d) => Math.abs(z - d) < 1.35);
      if (!nearDoor) addBox(g, .07, H - .5, .22, trim, side * (X - .015), H / 2, z);
    }
    addBox(g, .04, .05, 39.6, cove, side * (X - .06), H - .13, 30);
    for (const dz of dzs) {
      addBox(g, .07, 2.85, .07, goldMat, side * X, 1.42, dz - 1.04);
      addBox(g, .07, 2.85, .07, goldMat, side * X, 1.42, dz + 1.04);
      addBox(g, .07, .07, 2.15, goldMat, side * X, 2.86, dz);
    }
  }
  // end side walls? entrance/finale walls cover z=10/50; corridor above door widths
  // runner
  addBox(g, 1.42, .012, 39.8, new THREE.MeshStandardMaterial({ color: 0x260a0d, roughness: .9 }), 0, .012, 30);
  addBox(g, .025, .018, 39.8, goldMat, -.71, .025, 30); addBox(g, .025, .018, 39.8, goldMat, .71, .025, 30);
  addBox(g, 3.0, .018, .03, goldMat, 0, .02, 10.5); addBox(g, 3.0, .018, .03, goldMat, 0, .02, 49.5);
  // beams
  for (let z = 13; z <= 47; z += 4) { addBox(g, 3.2, .16, .22, ceilingMat, 0, H - .18, z); addBox(g, 3.2, .025, .03, goldMat, 0, H - .28, z); }
  // signs
  for (const room of SIDE_ROOMS) {
    const meta = ROOM_META[room.key], side = room.side;
    const sign = addText(g, meta.sign, 1.85, .34, 0, 0, 0, 0, '#e5c38c', '600 96px Georgia');
    placeX(g, sign, side * X, room.z0, 3.56);
    // backing plate
    addBox(g, 2.05, .5, .04, new THREE.MeshStandardMaterial({ color: 0x090908, roughness: .55 }), side * (X - .06), 3.56, room.z0, Math.PI / 2).rotation.x = 0;
  }
  // corridor lights
  for (const z of [14, 20, 26, 32, 38, 44, 48]) {
    const pl = new THREE.PointLight(0xffbd75, 30, 14, 2); pl.position.set(0, H - .5, z); g.add(pl);
  }
  return g;
}

function buildScene() {
  buildEntrance(); buildCorridor(); buildFinale();
  for (const spec of SIDE_ROOMS) buildSideRoom(spec);
}

const walkRects = [
  { x1: -4.0, x2: 4.0, z1: .7, z2: 9.65 },
  { x1: -1.05, x2: 1.05, z1: 9.4, z2: 10.35 },
  { x1: -1.27, x2: 1.27, z1: 10.2, z2: 49.8 },
  { x1: -1.05, x2: 1.05, z1: 49.6, z2: 50.65 },
  { x1: -4.15, x2: 4.15, z1: 50.4, z2: 59.55 }
];
for (const room of SIDE_ROOMS) {
  const { side, z0 } = room;
  if (side > 0) {
    walkRects.push({ x1: 1.2, x2: 2.95, z1: z0 - .68, z2: z0 + .68 });
    walkRects.push({ x1: 2.85, x2: 9.4, z1: z0 - 3.2, z2: z0 + 3.2 });
  } else {
    walkRects.push({ x1: -2.95, x2: -1.2, z1: z0 - .68, z2: z0 + .68 });
    walkRects.push({ x1: -9.4, x2: -2.85, z1: z0 - 3.2, z2: z0 + 3.2 });
  }
}

function canStand(x, z) {
  let inRect = false;
  for (const r of walkRects) if (x >= r.x1 && x <= r.x2 && z >= r.z1 && z <= r.z2) { inRect = true; break; }
  if (!inRect) return false;
  for (const b of blockers) if (x >= b.x1 && x <= b.x2 && z >= b.z1 && z <= b.z2) return false;
  return true;
}

function roomAt(x, z) {
  if (z < 10) return 'entrance';
  if (z >= 50) return 'finale';
  for (const room of SIDE_ROOMS) {
    if (Math.abs(z - room.z0) < 3.35 && Math.abs(x) > 2.45) return room.key;
  }
  return 'corridor';
}

function yawForward(yaw) { return new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)); }
function yawRight(yaw) { return new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)); }

function updateRoomLabel() {
  const room = roomAt(player.x, player.z);
  currentRoom = room;
  const label = room === 'corridor' ? 'THE CORRIDOR — 长廊 · 走进下一间展厅' : (ROOM_META[room] ? ROOM_META[room].label : '');
  if (roomLabelEl.textContent !== label) roomLabelEl.textContent = label;
}

const raycaster = new THREE.Raycaster();
const center = new THREE.Vector2(0, 0);
function findTarget(clientX = null, clientY = null) {
  if (clientX == null) raycaster.setFromCamera(center, camera);
  else {
    const rect = canvas.getBoundingClientRect();
    raycaster.setFromCamera(new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1), camera);
  }
  const hits = raycaster.intersectObjects(interactive, false);
  if (!hits.length || hits[0].distance > 5.2) return null;
  return hits[0].object.userData.art || null;
}

function updatePrompt() {
  const art = findTarget();
  promptArt = art;
  if (!art) {
    if (promptEl && !promptEl.hidden) promptEl.hidden = true;
    if (crosshair) crosshair.style.transform = 'scale(1)';
    return;
  }
  const type = art.type === 'video' ? '播放视频' : art.type === 'track' ? '播放音乐' : '查看作品';
  const text = `${type} · ${art.title || ''}`;
  if (promptEl.textContent !== text) promptEl.textContent = text;
  promptEl.hidden = false;
  if (crosshair) crosshair.style.transform = 'scale(1.15)';
}

function stopSong() {
  if (!audio) return;
  audio.pause();
  if (playerEl) playerEl.classList.remove('is-playing');
}
function setPlayerTrack(art) {
  const key = String(art.title || '').trim().toLowerCase();
  const src = TRACK_SRC[key];
  if (!src) return false;
  if (playerCover) playerCover.src = art.image || '';
  if (playerTitle) playerTitle.textContent = art.title || '';
  if (playerEl) playerEl.hidden = false;
  audio.src = src;
  audio.currentTime = 0;
  audio.play().catch(() => {});
  return true;
}
function openTrack(art) {
  if (!setPlayerTrack(art)) return;
  document.exitPointerLock?.();
  suppressLockUntil = performance.now() + 650;
  if (clickHint) clickHint.hidden = true;
}
function stopModalVideo() {
  if (!modalVideo) return;
  modalVideo.pause();
  modalVideo.removeAttribute('src');
  modalVideo.load();
  modalVideoWrap.hidden = true;
}
function openArtwork(art) {
  if (!art) return;
  if (art.type === 'track') { openTrack(art); return; }
  document.exitPointerLock?.();
  suppressLockUntil = performance.now() + 650;
  if (modalVideo) modalVideo.pause();
  if (art.type === 'video' && art.videoSrc) {
    modalImage.hidden = true;
    modalVideoWrap.hidden = false;
    modal.classList.add('is-video');
    modalVideo.poster = art.image || '';
    modalVideo.src = art.videoSrc;
    modalVideo.load();
    modalVideo.play().catch(() => {});
    if (modalKicker) modalKicker.textContent = 'FILM / WINTER ARCHIVE';
  } else {
    modalImage.hidden = false;
    modalVideoWrap.hidden = true;
    modal.classList.remove('is-video');
    modalImage.src = art.image || '';
    modalImage.alt = art.title || '';
    if (modalKicker) modalKicker.textContent = 'ARCHIVE / FROZEN MOMENT';
  }
  if (modalTitle) modalTitle.textContent = art.title || '';
  if (modalDesc) modalDesc.textContent = art.credit || '';
  if (modalCredit) modalCredit.textContent = '';
  modalOpen = true;
  if (!modal.open) modal.showModal();
  updateClickHint();
}
function closeModal() {
  if (modal.open) modal.close();
  modalOpen = false;
  stopModalVideo();
  if (modal) modal.classList.remove('is-video');
  stopSong();
  updateClickHint();
}

function interactCenter() {
  if (!entered || modalOpen) return;
  const art = findTarget();
  if (art) openArtwork(art);
}
function interactAt(clientX, clientY) {
  if (!entered || modalOpen) return;
  const art = findTarget(clientX, clientY);
  if (art) openArtwork(art);
}

function updateClickHint() {
  if (!clickHint) return;
  const show = entered && !locked && !modalOpen && !IS_TOUCH && gate && gate.hidden;
  clickHint.hidden = !show;
}

function enterMuseum() {
  if (!ready || entered) return;
  entered = true;
  if (gate) {
    gate.classList.add('is-leaving');
    window.setTimeout(() => { gate.hidden = true; updateClickHint(); }, 800);
  }
  document.body.classList.add('walk-entered');
  if (hud) hud.setAttribute('aria-hidden', 'false');
  if (roomLabelEl) roomLabelEl.setAttribute('aria-hidden', 'false');
  updateRoomLabel();
  if (!IS_TOUCH) canvas.requestPointerLock?.();
  updateClickHint();
}

function bindUI() {
  enterBtn.addEventListener('click', enterMuseum);
  if (fullscreenBtn) fullscreenBtn.addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else document.documentElement.requestFullscreen?.();
  });
  modalClose.addEventListener('click', closeModal);
  modal.addEventListener('close', () => { if (modalOpen) closeModal(); });
  modal.addEventListener('cancel', (e) => { e.preventDefault(); closeModal(); });
  canvas.addEventListener('click', () => {
    if (!entered || modalOpen || performance.now() < suppressLockUntil) return;
    if (!locked && !IS_TOUCH) canvas.requestPointerLock?.();
  });
  document.addEventListener('mousedown', (e) => {
    if (!entered || modalOpen || e.button !== 0) return;
    if (locked) { e.preventDefault(); interactCenter(); }
  });
  document.addEventListener('pointerlockchange', () => {
    locked = document.pointerLockElement === canvas;
    document.body.classList.toggle('walk-locked', locked);
    updateClickHint();
  });
  document.addEventListener('pointerlockerror', () => { updateClickHint(); });
  document.addEventListener('mousemove', (e) => {
    if (!locked || modalOpen) return;
    player.yaw -= e.movementX * 0.0022;
    player.pitch = Math.max(-1.15, Math.min(1.15, player.pitch - e.movementY * 0.0018));
  });
  window.addEventListener('keydown', (e) => {
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());
  playerToggle.addEventListener('click', () => { if (audio.paused) audio.play().catch(() => {}); else audio.pause(); });
  playerClose.addEventListener('click', () => { stopSong(); playerEl.hidden = true; });
  audio.addEventListener('timeupdate', () => {
    if (!playerProgress || !audio.duration) return;
    playerProgress.style.width = `${Math.min(100, audio.currentTime / audio.duration * 100)}%`;
  });
  audio.addEventListener('play', () => playerEl.classList.add('is-playing'));
  audio.addEventListener('pause', () => playerEl.classList.remove('is-playing'));
  audio.addEventListener('ended', () => playerEl.classList.remove('is-playing'));
  // Touch look + tap
  if (IS_TOUCH) {
    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch' || !entered || modalOpen) return;
      lookTouch = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: 0, t: performance.now() };
      canvas.setPointerCapture?.(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!lookTouch || e.pointerId !== lookTouch.id) return;
      const dx = e.clientX - lookTouch.x, dy = e.clientY - lookTouch.y;
      lookTouch.x = e.clientX; lookTouch.y = e.clientY; lookTouch.moved += Math.abs(dx) + Math.abs(dy);
      player.yaw -= dx * 0.0045;
      player.pitch = Math.max(-1.1, Math.min(1.1, player.pitch - dy * 0.0035));
    });
    const endTouch = (e) => {
      if (!lookTouch || e.pointerId !== lookTouch.id) return;
      const tap = lookTouch.moved < 10 && performance.now() - lookTouch.t < 360;
      const t = lookTouch; lookTouch = null;
      if (tap) interactAt(t.sx, t.sy);
    };
    canvas.addEventListener('pointerup', endTouch);
    canvas.addEventListener('pointercancel', endTouch);
    joystick.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return;
      joystickPointer = e.pointerId; joy.active = true; joystick.setPointerCapture?.(e.pointerId); e.preventDefault();
    });
    joystick.addEventListener('pointermove', (e) => {
      if (e.pointerId !== joystickPointer) return;
      const r = joystick.getBoundingClientRect();
      let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const max = r.width * .36; const len = Math.hypot(dx, dy);
      if (len > max) { dx = dx / len * max; dy = dy / len * max; }
      joy.x = dx / max; joy.y = dy / max;
      const knob = joystick.querySelector('span'); if (knob) knob.style.transform = `translate(${dx}px, ${dy}px)`;
    });
    const endJoy = (e) => {
      if (e.pointerId !== joystickPointer) return;
      joystickPointer = null; joy.active = false; joy.x = 0; joy.y = 0;
      const knob = joystick.querySelector('span'); if (knob) knob.style.transform = '';
    };
    joystick.addEventListener('pointerup', endJoy);
    joystick.addEventListener('pointercancel', endJoy);
  }
}

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  const scale = Math.min(window.devicePixelRatio || 1, w < 820 ? 1 : 1.25);
  renderer.setPixelRatio(scale); renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}

function updatePlayer(dt) {
  if (!entered || modalOpen) {
    camera.position.set(player.x, EYE, player.z);
    camera.rotation.set(player.pitch, player.yaw, 0);
    return;
  }
  let f = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
  let r = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  if (joy.active) { f -= joy.y; r += joy.x; }
  if (f || r) {
    const forward = yawForward(player.yaw), right = yawRight(player.yaw);
    let dx = forward.x * f + right.x * r, dz = forward.z * f + right.z * r;
    const len = Math.hypot(dx, dz);
    if (len > .001) {
      dx /= len; dz /= len;
      const speed = (keys.has('ShiftLeft') || keys.has('ShiftRight')) ? 4.3 : 2.45;
      const step = speed * dt;
      const nx = player.x + dx * step, nz = player.z + dz * step;
      if (canStand(nx, player.z)) player.x = nx;
      if (canStand(player.x, nz)) player.z = nz;
      bobPhase += step * (speed > 3 ? 2.2 : 1.75);
    }
  }
  const bob = Math.sin(bobPhase) * .022;
  camera.position.set(player.x, EYE + bob, player.z);
  camera.rotation.y = player.yaw;
  camera.rotation.x = player.pitch;
  updateRoomLabel();
}

function animate() {
  const dt = Math.min(.05, clock.getDelta());
  updatePlayer(dt);
  promptTick += dt;
  if (promptTick > .12) { promptTick = 0; if (entered && !modalOpen) updatePrompt(); else { promptEl.hidden = true; promptArt = null; } }
  if (!modalOpen) {
    // update camera matrix before raycasting on next prompt tick
    camera.updateMatrixWorld(true);
  }
  renderer.render(scene, camera);
}

async function init() {
  bindUI();
  resize();
  window.addEventListener('resize', resize);
  // environment reflections
  try {
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x040403);
    const em = new THREE.MeshBasicMaterial({ color: 0xffbf7a });
    for (const [x, y, z, s] of [[0, 4, 0, 1.3], [4, 2.2, 4, 1.1], [-4, 2.0, -3, 1.1], [0, .6, -5, .7], [0, .6, 5, .7]]) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(s, 16, 12), em); m.position.set(x, y, z); envScene.add(m);
    }
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(envScene, .04).texture;
  } catch (e) { console.warn('[walk] env', e); }
  scene.add(new THREE.HemisphereLight(0xd3c09c, 0x090b12, 1.45));
  scene.add(new THREE.AmbientLight(0xffffff, 0.32));

  // Load art textures first
  const urls = new Set();
  for (const list of Object.values(ROOM_ARTS)) for (const a of list) if (a.image) urls.add(a.image);
  await Promise.all([...urls].map(async (url) => {
    try {
      const t = await textureLoader.loadAsync(url);
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      texCache.set(url, t);
    } catch (e) { console.warn('[walk] texture failed', url, e); }
  }));
  buildScene();
  updateRoomLabel();
  if (loader) loader.style.display = 'none';
  enterBtn.disabled = false;
  ready = true;
  renderer.setAnimationLoop(animate);
  window.__walk = {
    state: () => ({ x: player.x, z: player.z, yaw: player.yaw, pitch: player.pitch, room: currentRoom }),
    teleport: (x, z, yaw = Math.PI) => { player.x = x; player.z = z; player.yaw = yaw; player.pitch = 0; },
    interact: interactCenter,
    canStand,
    open: openArtwork
  };
}

init().catch((error) => {
  console.error('[walk] init failed', error);
  if (loader) loader.querySelector('span').textContent = 'WEBGL / SCENE ERROR';
});
