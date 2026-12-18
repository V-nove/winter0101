(() => {
  'use strict';

  const form = document.getElementById('boothForm');
  const nameInput = document.getElementById('boothName');
  const thumbs = document.getElementById('boothThumbs');
  const frames = document.getElementById('boothFrames');
  const strip = document.getElementById('boothStrip');
  const pickCount = document.getElementById('boothPickCount');
  const stamp = document.getElementById('boothStamp');
  const status = document.getElementById('boothStatus');
  const statusText = document.getElementById('boothStatusText');
  const styleButtons = Array.from(document.querySelectorAll('[data-booth-style]'));
  const shootBtn = document.getElementById('boothShoot');
  const shootLabel = document.getElementById('boothShootLabel');
  const saveBtn = document.getElementById('boothSave');
  const note = document.getElementById('boothNote');
  const countdown = document.getElementById('boothCountdown');
  const flash = document.getElementById('boothFlash');
  const stage = document.getElementById('boothStage');
  const hint = document.getElementById('boothHint');

  if (!form || !thumbs || !frames || !strip || !shootBtn || !saveBtn) return;

  const PHOTOS = [
    { id: 'first-snow', src: 'assets/img/gallery-first-snow.webp', alt: 'WINTER 初雪画面' },
    { id: 'stage-wide', src: 'assets/img/gallery-stage-wide.webp', alt: 'WINTER 舞台回眸' },
    { id: 'stage-blue', src: 'assets/img/gallery-stage-blue.webp', alt: 'WINTER 蓝色舞台灯光' },
    { id: 'the-wish', src: 'assets/img/gallery-the-wish.webp', alt: 'WINTER 生日许愿照' },
    { id: 'daylight', src: 'assets/img/gallery-daylight.webp', alt: 'WINTER 日光写真' },
    { id: 'letter', src: 'assets/img/gallery-letter.webp', alt: 'WINTER 初雪另一帧' }
  ];

  const STYLE_LABELS = { clear: 'CLEAR', noir: 'NOIR', rose: 'ROSÉ' };
  const STYLE_FILTERS = {
    clear: 'saturate(1.04) contrast(1.03) brightness(1.02)',
    noir: 'grayscale(1) contrast(1.16) brightness(1.02)',
    rose: 'sepia(.24) saturate(1.22) hue-rotate(-9deg) brightness(1.04) contrast(1.02)'
  };

  const state = {
    selected: ['first-snow', 'stage-blue', 'the-wish', 'daylight'],
    style: 'clear',
    name: '',
    busy: false,
    done: false,
    audio: null
  };

  const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

  function escapeHTML(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[character]));
  }

  function photoById(id) {
    return PHOTOS.find((photo) => photo.id === id) || null;
  }

  function playTone(frequency, duration, volume) {
    try {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return;
      if (!state.audio) state.audio = new AudioCtor();
      const audio = state.audio;
      if (audio.state === 'suspended') audio.resume();
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(volume, audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + duration);
      oscillator.connect(gain);
      gain.connect(audio.destination);
      oscillator.start();
      oscillator.stop(audio.currentTime + duration + 0.02);
    } catch (error) { /* sound is an optional touch */ }
  }

  function setStatus(mode, text) {
    if (!status || !statusText) return;
    status.classList.toggle('is-busy', mode === 'busy');
    status.classList.toggle('is-done', mode === 'done');
    statusText.textContent = text;
  }

  function setControlsDisabled(disabled) {
    if (nameInput) nameInput.disabled = disabled;
    styleButtons.forEach((button) => { button.disabled = disabled; });
    thumbs.querySelectorAll('button').forEach((button) => { button.disabled = disabled; });
  }

  function updateStamp() {
    if (!stamp) return;
    const name = state.name.trim() || 'MY';
    stamp.textContent = `${name} · 2027.01.01`;
  }

  function updateShootState() {
    const ready = state.selected.length === 4;
    shootBtn.disabled = !ready || state.busy;
    shootBtn.classList.toggle('is-busy', state.busy);
    if (pickCount) pickCount.textContent = `${state.selected.length} / 4`;
    if (!state.busy) {
      if (!ready) {
        setStatus('idle', 'NEED 4');
        if (note) note.textContent = '还差照片。选满四张再拍。';
        shootLabel.textContent = '开始拍照';
      } else if (state.done) {
        setStatus('done', 'DONE');
        if (note) note.textContent = '胶片已经显影，点保存即可下载。';
        shootLabel.textContent = '再拍一次';
      } else {
        setStatus('idle', 'READY');
        if (note) note.textContent = '按下拍摄键，倒计时结束后四格依次显影。';
        shootLabel.textContent = '开始拍照';
      }
    }
    saveBtn.disabled = !(state.done && ready && !state.busy);
  }

  function renderThumbs() {
    const fragment = document.createDocumentFragment();
    PHOTOS.forEach((photo) => {
      const index = state.selected.indexOf(photo.id);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'booth-thumb' + (index >= 0 ? ' is-selected' : '');
      button.dataset.photoId = photo.id;
      button.setAttribute('aria-pressed', String(index >= 0));
      button.setAttribute('aria-label', `${index >= 0 ? '取消' : '选择'}照片：${photo.alt}`);
      button.innerHTML = `
        <img src="${photo.src}" alt="" width="900" height="1125" loading="lazy">
        <span class="booth-thumb__badge">${index >= 0 ? index + 1 : ''}</span>
      `;
      fragment.appendChild(button);
    });
    thumbs.replaceChildren(fragment);
    if (state.busy) setControlsDisabled(true);
  }

  function renderFrames() {
    const fragment = document.createDocumentFragment();
    for (let index = 0; index < 4; index += 1) {
      const id = state.selected[index];
      const photo = id ? photoById(id) : null;
      const frame = document.createElement('div');
      if (photo) {
        frame.className = 'booth-strip__frame';
        frame.innerHTML = `
          <span class="booth-strip__num">0${index + 1}</span>
          <img src="${photo.src}" alt="${escapeHTML(photo.alt)}" width="900" height="1125" loading="lazy">
        `;
      } else {
        frame.className = 'booth-strip__frame is-empty';
        frame.innerHTML = '<span>SELECT</span>';
      }
      fragment.appendChild(frame);
    }
    frames.replaceChildren(fragment);
  }

  function renderStyles() {
    strip.dataset.style = state.style;
    styleButtons.forEach((button) => {
      const active = button.dataset.boothStyle === state.style;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }

  function renderAll() {
    renderThumbs();
    renderFrames();
    renderStyles();
    updateStamp();
    updateShootState();
  }

  function markDirty() {
    state.done = false;
    stage.classList.remove('is-done');
    hint.textContent = '四张照片会按顺序印进胶片。';
    updateShootState();
  }

  async function capture() {
    if (state.busy || state.selected.length !== 4) return;
    state.busy = true;
    state.done = false;
    stage.classList.add('is-busy');
    stage.classList.remove('is-done');
    setControlsDisabled(true);
    saveBtn.disabled = true;
    shootBtn.disabled = true;
    shootBtn.classList.add('is-busy');
    setStatus('busy', 'SHOOTING');
    if (note) note.textContent = '看镜头。';
    if (hint) hint.textContent = '正在捕捉四格...';

    const frameNodes = Array.from(frames.children);
    try {
      for (const count of [3, 2, 1]) {
        if (countdown) {
          countdown.textContent = String(count);
          countdown.classList.add('is-active');
        }
        playTone(count === 1 ? 1160 : 880, 0.07, 0.025);
        await wait(520);
      }
      if (countdown) countdown.classList.remove('is-active');
      frameNodes.forEach((frameNode) => frameNode.classList.add('is-developing'));
      if (flash) {
        flash.classList.remove('is-flashing');
        void flash.offsetWidth;
        flash.classList.add('is-flashing');
      }
      playTone(1700, 0.045, 0.035);
      window.setTimeout(() => playTone(720, 0.11, 0.03), 45);
      await wait(360);
      for (const frameNode of frameNodes) {
        frameNode.classList.remove('is-developing');
        await wait(160);
      }
      await wait(800);
      state.done = true;
      stage.classList.add('is-done');
      if (hint) hint.textContent = '胶片已经显影，保存它吧。';
    } catch (error) {
      if (hint) hint.textContent = '拍摄中断了，再试一次。';
    } finally {
      state.busy = false;
      stage.classList.remove('is-busy');
      setControlsDisabled(false);
      shootBtn.classList.remove('is-busy');
      updateShootState();
    }
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.decoding = 'async';
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = src;
    });
  }

  function drawRoundRect(context, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + width, y, x + width, y + height, r);
    context.arcTo(x + width, y + height, x, y + height, r);
    context.arcTo(x, y + height, x, y, r);
    context.arcTo(x, y, x + width, y, r);
    context.closePath();
  }

  function drawCover(context, image, x, y, width, height) {
    const imageRatio = image.naturalWidth / image.naturalHeight || 1;
    const targetRatio = width / height;
    let sourceWidth = image.naturalWidth;
    let sourceHeight = image.naturalHeight;
    let sourceX = 0;
    let sourceY = 0;
    if (imageRatio > targetRatio) {
      sourceWidth = sourceHeight * targetRatio;
      sourceX = (image.naturalWidth - sourceWidth) / 2;
    } else {
      sourceHeight = sourceWidth / targetRatio;
      sourceY = (image.naturalHeight - sourceHeight) / 2;
    }
    context.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, x, y, width, height);
  }

  async function renderFilmImage() {
    if (document.fonts && document.fonts.ready) {
      try { await document.fonts.ready; } catch (error) { /* use available fonts */ }
    }
    const width = 1920;
    const height = 760;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('canvas unavailable');

    const background = context.createLinearGradient(0, 0, 0, height);
    background.addColorStop(0, '#070b12');
    background.addColorStop(1, '#0d131c');
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);

    const margin = 84;
    const gap = 20;
    const frameWidth = (width - margin * 2 - gap * 3) / 4;
    const frameHeight = frameWidth * 1.25;
    const frameTop = 92;

    context.fillStyle = 'rgba(241, 236, 225, .86)';
    for (const y of [30, height - 46]) {
      for (let x = 54; x < width - 30; x += 34) {
        drawRoundRect(context, x, y, 16, 16, 3);
        context.fill();
      }
    }

    const images = await Promise.all(state.selected.slice(0, 4).map((id) => loadImage(photoById(id).src)));
    const filter = STYLE_FILTERS[state.style] || STYLE_FILTERS.clear;
    images.forEach((image, index) => {
      const x = margin + index * (frameWidth + gap);
      context.save();
      if ('filter' in context) context.filter = filter;
      drawCover(context, image, x, frameTop, frameWidth, frameHeight);
      context.restore();
      context.strokeStyle = 'rgba(255, 255, 255, .16)';
      context.lineWidth = 2;
      context.strokeRect(x + 1, frameTop + 1, frameWidth - 2, frameHeight - 2);
      context.fillStyle = 'rgba(255, 209, 151, .9)';
      context.font = '500 18px "Manrope", "Noto Sans SC", sans-serif';
      context.fillText(`0${index + 1}`, x + 12, frameTop + 26);
    });

    const name = state.name.trim() || 'MY';
    context.fillStyle = 'rgba(255, 208, 151, .92)';
    context.font = '600 21px "Manrope", "Noto Sans SC", sans-serif';
    context.textBaseline = 'alphabetic';
    context.fillText('W I N T E R   ·   0 1 0 1', margin, 672);
    context.textAlign = 'right';
    const nameText = `${name}  ·  2027.01.01`;
    context.fillText(nameText, width - margin, 672);
    context.textAlign = 'center';
    context.fillStyle = 'rgba(228, 240, 255, .62)';
    context.font = '500 16px "Manrope", "Noto Sans SC", sans-serif';
    context.fillText('0101  PHOTO  BOOTH', width / 2, 700);
    return canvas;
  }

  async function saveFilm() {
    if (state.busy || state.selected.length !== 4) return;
    const originalLabel = saveBtn.textContent;
    saveBtn.disabled = true;
    saveBtn.textContent = '正在保存…';
    try {
      const canvas = await renderFilmImage();
      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob((result) => result ? resolve(result) : reject(new Error('blob unavailable')), 'image/png');
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'winter0101-photobooth.png';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1600);
      if (note) note.textContent = '胶片已保存。';
      setStatus('done', 'SAVED');
      window.setTimeout(() => updateShootState(), 1800);
    } catch (error) {
      if (note) note.textContent = '保存失败，再试一次。';
      saveBtn.disabled = false;
    } finally {
      saveBtn.textContent = originalLabel;
      if (saveBtn.disabled) saveBtn.disabled = !(state.done && state.selected.length === 4 && !state.busy);
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    capture();
  });

  thumbs.addEventListener('click', (event) => {
    const button = event.target.closest('.booth-thumb');
    if (!button || state.busy) return;
    const id = button.dataset.photoId;
    const index = state.selected.indexOf(id);
    if (index >= 0) {
      state.selected.splice(index, 1);
    } else {
      if (state.selected.length >= 4) state.selected.shift();
      state.selected.push(id);
    }
    markDirty();
    renderThumbs();
    renderFrames();
    updateStamp();
    updateShootState();
  });

  styleButtons.forEach((button) => {
    button.addEventListener('click', () => {
      if (state.busy) return;
      state.style = button.dataset.boothStyle;
      renderStyles();
    });
  });

  if (nameInput) {
    nameInput.addEventListener('input', () => {
      state.name = nameInput.value;
      updateStamp();
    });
  }

  saveBtn.addEventListener('click', saveFilm);

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && event.target === nameInput) {
      event.preventDefault();
      if (!state.busy && state.selected.length === 4) capture();
    }
  });

  renderAll();
})();
