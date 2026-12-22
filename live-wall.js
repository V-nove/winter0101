(() => {
  'use strict';

  const section = document.getElementById('live');
  const screen = document.getElementById('ledScreen');
  const imageA = document.getElementById('liveImageA');
  const imageB = document.getElementById('liveImageB');
  const message = document.getElementById('ledMessage');
  const nameEl = document.getElementById('ledName');
  const counter = document.getElementById('liveCounter');
  const prevBtn = document.getElementById('livePrev');
  const nextBtn = document.getElementById('liveNext');
  const body = message ? message.closest('.led-wall__body') : null;
  if (!section || !screen || !imageA || !imageB || !message || !nameEl) return;

  const PHOTO_FRAMES = [
    { src: 'assets/img/gallery-first-snow.webp', alt: 'WINTER 初雪画面', position: '50% 20%' },
    { src: 'assets/img/gallery-stage-blue.webp', alt: 'WINTER 蓝色舞台灯光', position: '50% 24%' },
    { src: 'assets/img/gallery-the-wish.webp', alt: 'WINTER 生日许愿照', position: '50% 17%' },
    { src: 'assets/img/gallery-daylight.webp', alt: 'WINTER 日光写真', position: '50% 17%' }
  ];
  const INTERVAL = 6500;

  const state = {
    wishes: [],
    index: 0,
    activeLayer: 'A',
    timer: null,
    paused: false,
    hasData: false
  };

  function hashString(text) {
    let hash = 2166136261;
    const value = String(text || '');
    for (let index = 0; index < value.length; index += 1) {
      hash ^= value.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  function normalizeWish(raw) {
    if (!raw || typeof raw !== 'object' || raw.id == null) return null;
    const text = String(raw.message || '').trim().slice(0, 120);
    if (!text) return null;
    return {
      id: String(raw.id),
      name: String(raw.name || '一位 MY').trim().slice(0, 18) || '一位 MY',
      message: text,
      createdAt: Number(raw.createdAt) || Date.now()
    };
  }

  function wishApiUrl(path) {
    const meta = document.querySelector('meta[name="winter-api-base"]');
    const base = String(meta && meta.content || '').trim().replace(/\/+$/, '');
    const clean = String(path || '').replace(/^\/+/, '');
    return base ? `${base}/${clean}` : clean;
  }

  function updateCounter() {
    if (!counter) return;
    if (!state.wishes.length) {
      counter.textContent = '等待第一条';
      return;
    }
    const total = Math.max(1, state.wishes.length);
    counter.textContent = `${String(state.index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
  }

  function setPhoto(photo) {
    const nextIsB = state.activeLayer === 'A';
    const next = nextIsB ? imageB : imageA;
    const previous = nextIsB ? imageA : imageB;
    next.src = photo.src;
    next.alt = photo.alt;
    next.style.objectPosition = photo.position;
    const swap = () => {
      next.classList.add('is-active');
      previous.classList.remove('is-active');
      state.activeLayer = nextIsB ? 'B' : 'A';
    };
    if (typeof next.decode === 'function') {
      next.decode().then(swap).catch(swap);
    } else if (next.complete) {
      swap();
    } else {
      next.onload = swap;
      next.onerror = swap;
      window.setTimeout(swap, 600);
    }
  }

  function renderWish() {
    updateCounter();
    if (!state.wishes.length) {
      message.textContent = '许愿墙里还没有祝福。写第一条，它会出现在这里。';
      message.dataset.size = 'sm';
      nameEl.textContent = '— 写下第一条';
      setPhoto(PHOTO_FRAMES[3]);
      return;
    }
    const wish = state.wishes[state.index];
    const frame = PHOTO_FRAMES[hashString(wish.id) % PHOTO_FRAMES.length];
    message.textContent = wish.message;
    const length = Array.from(wish.message).length;
    message.dataset.size = length <= 26 ? 'lg' : (length <= 50 ? 'md' : 'sm');
    nameEl.textContent = `— ${wish.name}`;
    if (body) {
      body.classList.remove('is-entering');
      void body.offsetWidth;
      body.classList.add('is-entering');
    }
    setPhoto(frame);
  }

  function stopTimer() {
    if (state.timer) {
      window.clearInterval(state.timer);
      state.timer = null;
    }
  }

  function startTimer() {
    stopTimer();
    if (state.paused || !state.hasData) return;
    state.timer = window.setInterval(() => {
      if (!state.wishes.length) return;
      state.index = (state.index + 1) % state.wishes.length;
      renderWish();
    }, INTERVAL);
  }

  function setWishList(input) {
    const previousTop = state.wishes.length ? state.wishes[0].id : null;
    const list = (Array.isArray(input) ? input : [])
      .map(normalizeWish)
      .filter(Boolean)
      .sort((a, b) => b.createdAt - a.createdAt);
    state.wishes = list;
    state.hasData = true;
    if (!list.length) {
      state.index = 0;
    } else if (previousTop !== list[0].id) {
      state.index = 0;
    } else if (state.index >= list.length) {
      state.index = 0;
    }
    renderWish();
    startTimer();
  }

  function step(direction) {
    if (!state.wishes.length) return;
    state.index = (state.index + direction + state.wishes.length) % state.wishes.length;
    renderWish();
    startTimer();
  }

  async function fetchFallback() {
    if (state.hasData) return;
    try {
      const doFetch = window.WinterWishAPI && typeof window.WinterWishAPI.fetch === 'function'
        ? window.WinterWishAPI.fetch
        : window.fetch.bind(window);
      const response = await doFetch(wishApiUrl('api/wishes'), { headers: { Accept: 'application/json' } });
      if (!response.ok) return;
      const data = await response.json();
      if (Array.isArray(data)) setWishList(data);
    } catch (error) { /* the wish wall below remains the canonical list */ }
  }

  if (prevBtn) prevBtn.addEventListener('click', () => step(-1));
  if (nextBtn) nextBtn.addEventListener('click', () => step(1));

  screen.addEventListener('pointerenter', () => {
    state.paused = true;
    stopTimer();
  });
  screen.addEventListener('pointerleave', () => {
    state.paused = false;
    startTimer();
  });

  window.addEventListener('wishwall:update', (event) => {
    if (event && event.detail && Array.isArray(event.detail.wishes)) {
      setWishList(event.detail.wishes);
    }
  });

  renderWish();
  window.setTimeout(fetchFallback, 1400);
})();
