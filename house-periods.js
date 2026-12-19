import * as THREE from 'three';
import MUSEUM_HOTSPOTS from './assets/house-hotspots.js?v=4';

const canvas = document.getElementById('museumCanvas');
const app = document.getElementById('museumApp');
const gate = document.getElementById('museumGate');
const enterBtn = document.getElementById('museumEnter');
const loader = document.getElementById('museumLoader');
const hud = document.getElementById('museumHud');
const floorbar = document.getElementById('museumFloorbar');
const roomLabel = document.getElementById('museumRoomLabel');
const roomHint = document.getElementById('museumHint');
const hotspotLayer = document.getElementById('museumHotspots');
const strip = document.getElementById('museumStrip');
const roomButtons = Array.from(document.querySelectorAll('.museum-room'));
const fade = document.getElementById('museumFade');
const fullscreenBtn = document.getElementById('museumFullscreen');

const modal = document.getElementById('museumModal');
const modalImage = document.getElementById('museumModalImage');
const modalKicker = document.getElementById('museumModalKicker');
const modalTitle = document.getElementById('museumModalTitle');
const modalDesc = document.getElementById('museumModalDesc');
const modalCredit = document.getElementById('museumModalCredit');
const modalClose = document.getElementById('museumModalClose');
const modalVideoWrap = document.getElementById('museumModalVideoWrap');
const modalVideo = document.getElementById('museumModalVideo');

const player = document.getElementById('museumPlayer');
const playerCover = document.getElementById('museumPlayerCover');
const playerTitle = document.getElementById('museumPlayerTitle');
const playerToggle = document.getElementById('museumPlayerToggle');
const playerProgress = document.getElementById('museumPlayerProgress');
const playerClose = document.getElementById('museumPlayerClose');
const audio = document.getElementById('museumAudio');

const ROOMS = {
  hall: { label: 'WINTER 现在 — 主楼梯厅', yaw: 0, pitch: 0.02, hint: '转动找门：WINTER 小时候 / WINTER 出道前 / 2020—2021 / 2022—2023；楼梯上是 2024—2025' },
  drawing: { label: 'WINTER 小时候', yaw: 0, pitch: 0.02, hint: '她小时候的房间：小床、玩偶、玩具、书桌、书包和童年照 · 转身点门回现在' },
  library: { label: 'WINTER 出道前', yaw: 0, pitch: 0.02, hint: '出道前的学生房：书桌、书架、吉他、耳机、信和出道前照片 · 转身点门回现在' },
  early: { label: '2020—2021', yaw: 0, pitch: 0.02, hint: '第一次站上舞台：试衣镜、服装架、麦克风和 BLACK MAMBA / NEXT LEVEL · 点门回现在' },
  rise: { label: '2022—2023', yaw: 0, pitch: 0.02, hint: '音乐室：吉他、麦克风、音箱和 STAGE 灯 · 点门回现在' },
  landing: { label: '2024—2025 — 二楼平台', yaw: 0, pitch: 0.02, hint: '二楼平台：花、礼物、楼梯栏杆和 2024—2025 的照片 · 点门去聆听室或 2026' },
  listening: { label: '聆听室', yaw: 0, pitch: 0.02, hint: 'SPARK / BLUE / SADDLE UP：沙发、唱片机、耳机和唱片 · 点门回二楼平台' },
  finale: { label: '2026', yaw: 0, pitch: 0.02, hint: '星室：星星、月亮、0101 和 2026 的愿望 · 点门回二楼平台' }
};

const PANO_SOURCES = {
  hall: { desktop: 'assets/img/house-tour/hall-clean.webp?v=6', mobile: 'assets/img/house-tour/mobile/hall-clean.webp?v=6' },
  drawing: { desktop: 'assets/img/house-tour/drawing-clean.webp?v=6', mobile: 'assets/img/house-tour/mobile/drawing-clean.webp?v=6' },
  library: { desktop: 'assets/img/house-tour/library-clean.webp?v=6', mobile: 'assets/img/house-tour/mobile/library-clean.webp?v=6' },
  early: { desktop: 'assets/img/house-tour/early-clean.webp?v=6', mobile: 'assets/img/house-tour/mobile/early-clean.webp?v=6' },
  rise: { desktop: 'assets/img/house-tour/rise-clean.webp?v=6', mobile: 'assets/img/house-tour/mobile/rise-clean.webp?v=6' },
  landing: { desktop: 'assets/img/house-tour/landing-clean.webp?v=6', mobile: 'assets/img/house-tour/mobile/landing-clean.webp?v=6' },
  listening: { desktop: 'assets/img/house-tour/listening-clean.webp?v=6', mobile: 'assets/img/house-tour/mobile/listening-clean.webp?v=6' },
  finale: { desktop: 'assets/img/house-tour/finale-clean.webp?v=6', mobile: 'assets/img/house-tour/mobile/finale-clean.webp?v=6' }
};
const USE_MOBILE_PANO = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 820;

const TRACKS = [
  { id: 'spark', title: 'Spark', src: 'assets/audio/solo-spark.mp3', cover: 'assets/img/spark-cover.webp' },
  { id: 'blue', title: 'BLUE', src: 'assets/audio/solo-blue.mp3', cover: 'assets/img/solo-blue.webp' },
  { id: 'saddle', title: 'Saddle Up', src: 'assets/audio/solo-saddle-up.mp3', cover: 'assets/img/solo-saddle.webp' }
];

let renderer = null;
let scene = null;
let camera = null;
let currentTexture = null;
let hotspots = {};
let hotspotElements = [];
let currentRoom = 'hall';
let entered = false;
let transitioning = false;
let dragging = false;
let lastX = 0;
let lastY = 0;
let yaw = 0;
let pitch = 0.055;
let targetYaw = 0;
let targetPitch = 0.055;
let rafId = 0;
let ready = false;
let currentTrack = null;
let fovFrom = 72;
let fovTo = 72;
let fovStart = 0;
let fovDuration = 0;

function wait(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function loadFonts() {
  try {
    await Promise.all([
      document.fonts.load('500 120px "Bodoni Moda"'),
      document.fonts.load('400 60px "Noto Serif SC"'),
      document.fonts.load('500 24px "Manrope"')
    ]);
    await document.fonts.ready;
  } catch (error) { /* system fallbacks are fine */ }
}

function requestRender() {
  if (rafId) return;
  rafId = window.requestAnimationFrame(renderFrame);
}

function renderFrame() {
  rafId = 0;
  if (!renderer || !scene || !camera) return;
  const yawDiff = targetYaw - yaw;
  const pitchDiff = targetPitch - pitch;
  yaw += yawDiff * 0.22;
  pitch += pitchDiff * 0.22;
  if (Math.abs(targetYaw - yaw) < 0.0008) yaw = targetYaw;
  if (Math.abs(targetPitch - pitch) < 0.0008) pitch = targetPitch;
  camera.rotation.y = yaw;
  camera.rotation.x = pitch;
  if (fovDuration > 0) {
    const t = Math.min(1, (performance.now() - fovStart) / fovDuration);
    const eased = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    camera.fov = fovFrom + (fovTo - fovFrom) * eased;
    camera.updateProjectionMatrix();
    if (t >= 1) fovDuration = 0;
    else requestRender();
  }
  camera.updateMatrixWorld(true);
  renderer.render(scene, camera);
  updateHotspotPositions();
  if (Math.abs(targetYaw - yaw) > 0.0008 || Math.abs(targetPitch - pitch) > 0.0008) requestRender();
}

function resetCamera(roomName) {
  if (!camera) return;
  const config = ROOMS[roomName] || {};
  targetYaw = config.yaw || 0;
  yaw = targetYaw;
  targetPitch = config.pitch || 0.055;
  pitch = targetPitch;
  camera.rotation.set(pitch, targetYaw, 0, 'YXZ');
  canvas.classList.remove('is-dragging');
}

function updateRoomUI() {
  roomButtons.forEach((button) => {
    const active = button.dataset.room === currentRoom;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  if (roomLabel) roomLabel.textContent = (ROOMS[currentRoom] || {}).label || '';
  if (roomHint) roomHint.textContent = (ROOMS[currentRoom] || {}).hint || '';
}

function updateHotspotPositions() {
  if (!hotspotLayer || !hotspotElements.length || !camera) return;
  const width = window.innerWidth;
  const height = window.innerHeight;
  const cameraDirection = new THREE.Vector3();
  camera.getWorldDirection(cameraDirection);
  hotspotElements.forEach((element) => {
    const data = element._hotspot;
    if (!data) {
      element.style.display = 'none';
      return;
    }
    const cosPitch = Math.cos(data.pitch);
    const direction = new THREE.Vector3(
      -Math.sin(data.yaw) * cosPitch,
      Math.sin(data.pitch),
      -Math.cos(data.yaw) * cosPitch
    );
    if (direction.dot(cameraDirection) <= 0.08) {
      element.style.display = 'none';
      return;
    }
    const projected = direction.multiplyScalar(10).project(camera);
    if (projected.z > 1 || Math.abs(projected.x) > 1.08 || Math.abs(projected.y) > 1.08) {
      element.style.display = 'none';
      return;
    }
    element.style.display = '';
    element.style.left = `${(projected.x * 0.5 + 0.5) * width}px`;
    element.style.top = `${(-projected.y * 0.5 + 0.5) * height}px`;
  });
}

function focusOnHotspot(entry, done) {
  if (!ready || !entered || transitioning || !camera || !entry) return;
  targetYaw = typeof entry.yaw === 'number' ? entry.yaw : targetYaw;
  targetPitch = typeof entry.pitch === 'number' ? entry.pitch : targetPitch;
  animateFov(baseFov() * 0.68, 520);
  window.setTimeout(done, 560);
}

function createHotspotElement(entry) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'museum-hotspot';
  button._hotspot = entry;
  const art = entry.art || {};
  button.setAttribute('aria-label', art.title || art.label || '作品');
  const ring = document.createElement('span');
  ring.className = 'museum-hotspot__ring';
  ring.setAttribute('aria-hidden', 'true');
  const dot = document.createElement('span');
  dot.className = 'museum-hotspot__dot';
  dot.setAttribute('aria-hidden', 'true');
  const label = document.createElement('span');
  label.className = 'museum-hotspot__label';
  label.textContent = art.title || art.label || '';
  button.append(ring, dot, label);
  button.addEventListener('pointerdown', (event) => event.stopPropagation());
  button.addEventListener('click', (event) => {
    event.stopPropagation();
    if (art.type === 'door') {
      focusOnHotspot(entry, () => switchRoom(art.targetRoom));
    } else if (art.type === 'track') {
      focusOnHotspot(entry, () => {
        const track = getTrack(art.trackId);
        if (track) playTrack(track);
      });
    } else {
      focusOnHotspot(entry, () => openArtwork(art));
    }
  });
  return button;
}

function setHotspots(roomName) {
  if (!hotspotLayer) return;
  hotspotLayer.innerHTML = '';
  hotspotElements = [];
  const list = hotspots[roomName] || [];
  list.forEach((entry) => {
    const element = createHotspotElement(entry);
    hotspotElements.push(element);
    hotspotLayer.appendChild(element);
  });
  updateHotspotPositions();
}

function stopModalVideo() {
  if (modalVideo) {
    modalVideo.pause();
    modalVideo.removeAttribute('src');
    modalVideo.load();
  }
  if (modalVideoWrap) modalVideoWrap.hidden = true;
  if (modalImage) modalImage.hidden = false;
  if (modal) modal.classList.remove('is-video');
}

function openArtwork(art) {
  if (!modal || !art) return;
  const isVideo = art.type === 'video' && !!art.videoSrc;
  modal.classList.toggle('is-video', isVideo);
  modalKicker.textContent = art.kicker || '0101 ARCHIVE';
  modalTitle.textContent = art.title || '';
  modalDesc.textContent = art.desc || '';
  modalCredit.textContent = art.credit || '';
  if (isVideo) {
    if (modalImage) modalImage.hidden = true;
    if (modalVideoWrap) modalVideoWrap.hidden = false;
    if (modalVideo) {
      modalVideo.poster = art.image || '';
      modalVideo.src = art.videoSrc;
      const playPromise = modalVideo.play();
      if (playPromise && typeof playPromise.catch === 'function') playPromise.catch(() => {});
      if (audio && !audio.paused) audio.pause();
    }
  } else {
    if (modalVideo) {
      modalVideo.pause();
      modalVideo.removeAttribute('src');
      modalVideo.load();
    }
    if (modalVideoWrap) modalVideoWrap.hidden = true;
    if (modalImage) {
      modalImage.hidden = false;
      modalImage.src = art.image || '';
      modalImage.alt = art.alt || art.title || '';
    }
  }
  if (typeof modal.showModal === 'function') modal.showModal();
}

function getTrack(trackId) {
  return TRACKS.find((track) => track.id === trackId) || null;
}

function setPlayerTrack(track) {
  if (!player || !audio) return;
  player.hidden = false;
  playerCover.src = track.cover;
  playerCover.alt = `${track.title} 封面`;
  playerTitle.textContent = track.title;
  player.classList.toggle('is-playing', !audio.paused);
}

function safePlay() {
  if (!audio) return;
  const promise = audio.play();
  if (promise && typeof promise.catch === 'function') promise.catch(() => {});
}

function playTrack(track) {
  if (!track || !audio) return;
  if (currentTrack && currentTrack.id === track.id) {
    if (audio.paused) safePlay(); else audio.pause();
    return;
  }
  currentTrack = track;
  audio.src = track.src;
  audio.currentTime = 0;
  setPlayerTrack(track);
  safePlay();
}

function baseFov() {
  return camera && camera.aspect < 0.82 ? 82 : 72;
}

function animateFov(to, duration) {
  if (!camera) return;
  fovFrom = camera.fov;
  fovTo = to;
  fovStart = performance.now();
  fovDuration = Math.max(1, duration);
  requestRender();
}

function switchRoom(roomName) {
  if (!ready || !entered || transitioning || roomName === currentRoom || !PANO_SOURCES[roomName]) return;
  transitioning = true;
  const target = ROOMS[roomName] || {};
  if (hotspotLayer) hotspotLayer.setAttribute('aria-hidden', 'true');
  if (fade) {
    fade.dataset.label = target.label || '';
    fade.classList.remove('is-visible');
    fade.classList.add('is-walking');
  }
  // Turn toward the room's main wall while moving forward into the space.
  targetYaw = 0;
  targetPitch = target.pitch || 0.055;
  const base = baseFov();
  animateFov(base * 0.64, 540);
  window.setTimeout(async () => {
    try {
      if (fade) {
        fade.classList.remove('is-walking');
        fade.classList.add('is-visible');
      }
      const nextTexture = await loadPano(roomName);
      const previousTexture = currentTexture;
      currentRoom = roomName;
      currentTexture = nextTexture;
      scene.background = nextTexture;
      if (previousTexture && previousTexture !== nextTexture) previousTexture.dispose();
      resetCamera(roomName);
      camera.fov = base * 0.78;
      camera.updateProjectionMatrix();
      animateFov(base, 780);
      updateRoomUI();
      setHotspots(roomName);
      requestRender();
      window.setTimeout(() => {
        if (fade) {
          fade.classList.remove('is-visible');
          fade.dataset.label = '';
        }
        if (hotspotLayer) hotspotLayer.setAttribute('aria-hidden', 'false');
        transitioning = false;
      }, 560);
    } catch (error) {
      console.error('[Museum] panorama load failed', error);
      transitioning = false;
      if (fade) {
        fade.classList.remove('is-walking');
        fade.classList.remove('is-visible');
        fade.dataset.label = '';
      }
    }
  }, 520);
}

function enterMuseum() {
  if (!ready || entered) return;
  entered = true;
  if (gate) {
    gate.classList.add('is-leaving');
    window.setTimeout(() => { gate.hidden = true; }, 950);
  }
  if (hud) hud.setAttribute('aria-hidden', 'false');
  if (floorbar) floorbar.setAttribute('aria-hidden', 'false');
  if (strip) strip.setAttribute('aria-hidden', 'false');
  if (roomHint) roomHint.setAttribute('aria-hidden', 'false');
  if (hotspotLayer) hotspotLayer.setAttribute('aria-hidden', 'false');
  canvas.style.cursor = 'grab';
  requestRender();
}

function handleResize() {
  if (!renderer || !camera) return;
  const width = window.innerWidth;
  const height = window.innerHeight;
  const scale = window.innerWidth < 820 ? Math.min(window.devicePixelRatio || 1, 1.5) : Math.min(window.devicePixelRatio || 1, 1.25);
  renderer.setPixelRatio(scale);
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  if (fovDuration <= 0) camera.fov = camera.aspect < 0.82 ? 82 : 72;
  camera.updateProjectionMatrix();
  requestRender();
}

function bindUI() {
  if (enterBtn) enterBtn.addEventListener('click', enterMuseum);
  roomButtons.forEach((button) => {
    button.addEventListener('click', () => switchRoom(button.dataset.room));
  });

  if (fullscreenBtn) {
    fullscreenBtn.addEventListener('click', async () => {
      try {
        if (!document.fullscreenElement) await app.requestFullscreen();
        else await document.exitFullscreen();
      } catch (error) { /* fullscreen is optional */ }
    });
  }

  if (modal) {
    if (modalClose) modalClose.addEventListener('click', () => modal.close());
  if (modal) modal.addEventListener('close', () => { if (entered && camera) animateFov(baseFov(), 600); });
    modal.addEventListener('close', stopModalVideo);
    modal.addEventListener('click', (event) => {
      if (event.target === modal) modal.close();
    });
  }

  if (audio) {
    audio.addEventListener('play', () => { if (player) player.classList.add('is-playing'); });
    audio.addEventListener('pause', () => { if (player) player.classList.remove('is-playing'); });
    audio.addEventListener('ended', () => { if (player) player.classList.remove('is-playing'); });
    audio.addEventListener('timeupdate', () => {
      if (!playerProgress) return;
      const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
      const percent = duration ? Math.min(100, (audio.currentTime / duration) * 100) : 0;
      playerProgress.style.width = `${percent}%`;
    });
  }
  if (playerToggle) {
    playerToggle.addEventListener('click', () => {
      if (!audio || !currentTrack) return;
      if (audio.paused) safePlay(); else audio.pause();
    });
  }
  if (playerClose) {
    playerClose.addEventListener('click', () => {
      if (audio) audio.pause();
      if (player) player.hidden = true;
    });
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (!entered || transitioning) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    dragging = true;
    lastX = event.clientX;
    lastY = event.clientY;
    canvas.classList.add('is-dragging');
    try { canvas.setPointerCapture(event.pointerId); } catch (error) { /* not critical */ }
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!entered || !dragging) return;
    const dx = event.clientX - lastX;
    const dy = event.clientY - lastY;
    lastX = event.clientX;
    lastY = event.clientY;
    targetYaw += dx * 0.0028;
    targetPitch = Math.max(-0.55, Math.min(0.55, targetPitch + dy * 0.0017));
    requestRender();
  });

  const finishDrag = (event) => {
    if (!dragging) return;
    dragging = false;
    canvas.classList.remove('is-dragging');
    try { canvas.releasePointerCapture(event.pointerId); } catch (error) { /* not critical */ }
    requestRender();
  };
  canvas.addEventListener('pointerup', finishDrag);
  canvas.addEventListener('pointercancel', () => {
    dragging = false;
    canvas.classList.remove('is-dragging');
  });

  window.addEventListener('keydown', (event) => {
    if (!entered) return;
    if (modal && modal.open) return;
    if (event.key === 'ArrowLeft') targetYaw += 0.13;
    else if (event.key === 'ArrowRight') targetYaw -= 0.13;
    else if (event.key === 'ArrowUp') targetPitch = Math.min(0.55, targetPitch + 0.07);
    else if (event.key === 'ArrowDown') targetPitch = Math.max(-0.55, targetPitch - 0.07);
    else if (event.key === '1') switchRoom('entrance');
    else if (event.key === '2') switchRoom('childhood');
    else if (event.key === '3') switchRoom('predebut');
    else if (event.key === '4') switchRoom('early');
    else if (event.key === '5') switchRoom('rise');
    else if (event.key === '6') switchRoom('milestones');
    else if (event.key === '7') switchRoom('listening');
    else if (event.key === '8') switchRoom('finale');
    else return;
    requestRender();
  });

  window.addEventListener('resize', handleResize);
}

async function loadPano(roomName) {
  const loaderInstance = new THREE.TextureLoader();
  const source = PANO_SOURCES[roomName];
  const texture = await loaderInstance.loadAsync(USE_MOBILE_PANO ? source.mobile : source.desktop);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  return texture;
}

async function loadHotspots() {
  hotspots = MUSEUM_HOTSPOTS || {};
}

async function boot() {
  if (!canvas || !app) return;
  bindUI();
  await loadFonts();

  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance'
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setPixelRatio(window.innerWidth < 820 ? Math.min(window.devicePixelRatio || 1, 1.5) : Math.min(window.devicePixelRatio || 1, 1.25));
  renderer.setSize(window.innerWidth, window.innerHeight, false);

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x03060b);
  camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 0);
  camera.rotation.order = 'YXZ';

  await loadHotspots();
  currentTexture = await loadPano('hall');
  scene.background = currentTexture;
  resetCamera('hall');
  updateRoomUI();
  setHotspots('hall');
  ready = true;
  if (loader) loader.classList.add('is-hidden');
  if (enterBtn) enterBtn.disabled = false;
  requestRender();
}

boot().catch((error) => {
  console.error('[Museum]', error);
  if (loader) loader.innerHTML = '<span>WEBGL UNAVAILABLE</span>';
});
