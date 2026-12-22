(() => {
  'use strict';

  const sky = document.getElementById('wishSky');
  const canvas = document.getElementById('wishSkyCanvas');
  const tip = document.getElementById('wishSkyTip');
  const countEl = document.getElementById('wishSkyCount');
  if (!sky || !canvas) return;

  const context = canvas.getContext('2d');
  if (!context) return;

  const ICONS = new Set(['snow', 'star', 'moon']);
  const MAX_VISIBLE = 24;
  const FLAKE_VARIANTS = 10;
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const motionScale = reduceMotion ? 0.15 : 1;

  const PALETTES = {
    snow: { core: '#e8f4ff', glow: '#6eaaff', bright: '#f8fcff' },
    star: { core: '#fff6dd', glow: '#ffcf8c', bright: '#fffdf4' },
    moon: { core: '#ece5ff', glow: '#b9a5ff', bright: '#fbf9ff' }
  };

  const SLOTS = [
    [0.30, 0.38], [0.62, 0.27], [0.83, 0.43],
    [0.74, 0.68], [0.47, 0.77], [0.18, 0.62],
    [0.08, 0.33], [0.93, 0.20], [0.92, 0.70],
    [0.58, 0.86], [0.28, 0.87], [0.07, 0.80],
    [0.42, 0.50], [0.64, 0.48], [0.13, 0.45],
    [0.94, 0.86], [0.44, 0.62], [0.78, 0.55],
    [0.34, 0.21], [0.54, 0.60], [0.06, 0.62],
    [0.68, 0.82], [0.22, 0.74], [0.90, 0.55]
  ];

  let width = 0;
  let height = 0;
  let dpr = 1;
  let time = 0;
  let lastFrame = 0;
  let visible = true;
  let dataReceived = false;
  let entries = new Map();
  let wishesAll = [];
  let stars = [];
  let dust = [];
  let decorative = [];
  let sprites = { snow: [], star: [], moon: [] };
  let hoveredId = null;
  let pinnedId = null;
  let pointer = { x: -999, y: -999, inside: false };

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function hashString(text) {
    let hash = 2166136261;
    const value = String(text || '');
    for (let index = 0; index < value.length; index += 1) {
      hash ^= value.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  function mulberry32(seed) {
    let value = seed >>> 0;
    return () => {
      value += 0x6D2B79F5;
      let result = Math.imul(value ^ (value >>> 15), 1 | value);
      result ^= result + Math.imul(result ^ (result >>> 7), 61 | result);
      return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
    };
  }

  function escapeHTML(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[character]));
  }

  function formatDate(value) {
    const date = new Date(Number(value) || Date.now());
    if (Number.isNaN(date.getTime())) return '';
    return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`;
  }

  function normalizeWish(raw) {
    if (!raw || typeof raw !== 'object' || raw.id == null) return null;
    const message = String(raw.message || '').trim().slice(0, 120);
    if (!message) return null;
    return {
      id: String(raw.id),
      name: String(raw.name || '一位 MY').trim().slice(0, 18) || '一位 MY',
      message,
      icon: ICONS.has(raw.icon) ? raw.icon : 'snow',
      createdAt: Number(raw.createdAt) || Date.now()
    };
  }

  function wishApiUrl(path) {
    const meta = document.querySelector('meta[name="winter-api-base"]');
    const base = String(meta && meta.content || '').trim().replace(/\/+$/, '');
    const clean = String(path || '').replace(/^\/+/, '');
    return base ? `${base}/${clean}` : clean;
  }

  async function fetchFallback() {
    if (dataReceived) return;
    try {
      const doFetch = window.WinterWishAPI && typeof window.WinterWishAPI.fetch === 'function'
        ? window.WinterWishAPI.fetch
        : window.fetch.bind(window);
      const response = await doFetch(wishApiUrl('api/wishes'), { headers: { Accept: 'application/json' } });
      if (!response.ok) return;
      const data = await response.json();
      if (Array.isArray(data)) setWishes(data);
    } catch (error) { /* the wish list below is the canonical fallback */ }
  }

  function buildFlakeSprite(variant, icon) {
    const size = 360;
    const sprite = document.createElement('canvas');
    sprite.width = size;
    sprite.height = size;
    const g = sprite.getContext('2d');
    if (!g) return sprite;
    const palette = PALETTES[icon] || PALETTES.snow;
    const R = 132;
    const random = mulberry32(4133 + variant * 977);
    const main = new Path2D();
    const branch = new Path2D();
    const twig = new Path2D();
    const ring = new Path2D();
    const dots = [];

    const add = (path, x1, y1, x2, y2) => {
      path.moveTo(x1, y1);
      path.lineTo(x2, y2);
    };

    const startRotation = variant * 0.07 + Math.PI / 2;
    for (let arm = 0; arm < 6; arm += 1) {
      const angle = startRotation + arm * Math.PI / 3;
      const dirX = Math.cos(angle);
      const dirY = Math.sin(angle);
      const length = R * (0.82 + random() * 0.10);
      add(main, 0, 0, dirX * length, dirY * length);

      const branchDefs = [
        [0.27, 0.19],
        [0.42, 0.16],
        [0.57, 0.12],
        [0.71, 0.08]
      ];
      for (const [position, branchLength] of branchDefs) {
        const baseX = dirX * length * position;
        const baseY = dirY * length * position;
        for (const sign of [-1, 1]) {
          const branchAngle = angle + sign * Math.PI / 3 + (random() - 0.5) * 0.09;
          const lengthRatio = branchLength * (0.8 + random() * 0.32);
          const endX = baseX + Math.cos(branchAngle) * R * lengthRatio;
          const endY = baseY + Math.sin(branchAngle) * R * lengthRatio;
          add(branch, baseX, baseY, endX, endY);
          dots.push([endX, endY, 1.8 + random() * 0.8]);

          const twigX = baseX + (endX - baseX) * 0.54;
          const twigY = baseY + (endY - baseY) * 0.54;
          const twigAngle = branchAngle + sign * Math.PI / 3;
          const twigLength = R * lengthRatio * (0.26 + random() * 0.14);
          const twigEndX = twigX + Math.cos(twigAngle) * twigLength;
          const twigEndY = twigY + Math.sin(twigAngle) * twigLength;
          add(twig, twigX, twigY, twigEndX, twigEndY);
          dots.push([twigEndX, twigEndY, 1.4 + random() * 0.6]);
        }
      }

      const tipX = dirX * length;
      const tipY = dirY * length;
      const perpX = -dirY;
      const perpY = dirX;
      add(branch, tipX, tipY, tipX - dirX * 11 + perpX * 6, tipY - dirY * 11 + perpY * 6);
      add(branch, tipX, tipY, tipX - dirX * 11 - perpX * 6, tipY - dirY * 11 - perpY * 6);
      dots.push([tipX, tipY, 2.2]);
    }

    const centerRadius = R * 0.115;
    for (let side = 0; side < 6; side += 1) {
      const a = startRotation + side * Math.PI / 3;
      const b = startRotation + (side + 1) * Math.PI / 3;
      add(ring, Math.cos(a) * centerRadius, Math.sin(a) * centerRadius, Math.cos(b) * centerRadius, Math.sin(b) * centerRadius);
      add(ring, 0, 0, Math.cos(a) * centerRadius * 2.3, Math.sin(a) * centerRadius * 2.3);
    }

    const centerX = size / 2;
    const centerY = size / 2;

    function paint(widthScale, color, alpha, blur) {
      g.save();
      g.translate(centerX, centerY);
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.shadowColor = palette.glow;
      g.shadowBlur = blur;
      g.strokeStyle = color;
      g.globalAlpha = alpha;
      g.lineWidth = 4.6 * widthScale;
      g.stroke(main);
      g.lineWidth = 3.4 * widthScale;
      g.stroke(branch);
      g.lineWidth = 2.2 * widthScale;
      g.stroke(twig);
      g.lineWidth = 2.7 * widthScale;
      g.stroke(ring);
      g.restore();
    }

    paint(1.28, palette.glow, 0.34, 26);
    paint(0.95, palette.core, 0.72, 11);
    paint(0.54, palette.bright, 0.94, 4);

    g.save();
    g.translate(centerX, centerY);
    g.fillStyle = palette.bright;
    g.shadowColor = palette.glow;
    g.shadowBlur = 10;
    for (const [x, y, radius] of dots) {
      g.beginPath();
      g.arc(x, y, radius, 0, Math.PI * 2);
      g.fill();
    }
    g.shadowBlur = 4;
    g.beginPath();
    g.arc(0, 0, R * 0.05, 0, Math.PI * 2);
    g.fill();
    g.restore();
    return sprite;
  }

  function prepareSprites() {
    for (const icon of ICONS) {
      sprites[icon] = [];
      for (let variant = 0; variant < FLAKE_VARIANTS; variant += 1) {
        sprites[icon].push(buildFlakeSprite(variant, icon));
      }
    }
  }

  function buildBackdrop() {
    const random = mulberry32(10101);
    stars = [];
    const starCount = width < 640 ? 95 : 160;
    for (let index = 0; index < starCount; index += 1) {
      stars.push({
        x: random(),
        y: random() * 0.86,
        size: 0.45 + random() * 1.45,
        alpha: 0.18 + random() * 0.52,
        speed: 0.25 + random() * 0.7,
        phase: random() * Math.PI * 2
      });
    }
    dust = [];
    const dustCount = width < 640 ? 38 : 70;
    for (let index = 0; index < dustCount; index += 1) {
      dust.push({
        x: random(),
        y: random(),
        size: 0.8 + random() * 1.8,
        speed: 0.014 + random() * 0.026,
        drift: 0.006 + random() * 0.018,
        alpha: 0.18 + random() * 0.44,
        phase: random() * Math.PI * 2
      });
    }
    decorative = [];
    const decorativeCount = width < 640 ? 8 : 16;
    for (let index = 0; index < decorativeCount; index += 1) {
      decorative.push({
        x: random(),
        y: 0.08 + random() * 0.82,
        size: 0.46 + random() * 0.65,
        variant: Math.floor(random() * 3),
        alpha: 0.12 + random() * 0.16,
        phase: random() * Math.PI * 2,
        speed: 0.16 + random() * 0.26,
        rotation: random() * Math.PI * 2,
        rotationSpeed: (random() - 0.5) * 0.07
      });
    }
  }

  function slotPosition(index) {
    if (index < SLOTS.length) return SLOTS[index];
    const offset = index - SLOTS.length;
    const angle = offset * 2.399963 + 0.5;
    const radius = 0.18 + Math.sqrt((offset + 1) / 14) * 0.28;
    return [
      clamp(0.5 + Math.cos(angle) * radius * 1.25, 0.06, 0.94),
      clamp(0.54 + Math.sin(angle) * radius * 0.8, 0.23, 0.84)
    ];
  }

  function setWishes(input) {
    const list = (Array.isArray(input) ? input : [])
      .map(normalizeWish)
      .filter(Boolean)
      .sort((a, b) => b.createdAt - a.createdAt);
    const initial = !dataReceived;
    wishesAll = list;
    dataReceived = true;
    const visibleWishes = list.slice(0, MAX_VISIBLE);
    const visibleIds = new Set(visibleWishes.map((wish) => wish.id));

    for (const id of [...entries.keys()]) {
      if (!visibleIds.has(id)) entries.delete(id);
    }
    if (pinnedId && !entries.has(pinnedId)) pinnedId = null;
    if (hoveredId && !entries.has(hoveredId)) hoveredId = null;

    const usedSlots = new Set([...entries.values()].map((entry) => entry.slot));
    visibleWishes.forEach((wish) => {
      if (entries.has(wish.id)) {
        entries.get(wish.id).wish = wish;
        return;
      }
      let slot = 0;
      while (usedSlots.has(slot)) slot += 1;
      usedSlots.add(slot);
      const [xNorm, yNorm] = slotPosition(slot);
      const seed = hashString(wish.id + '|' + wish.message);
      const random = mulberry32(seed);
      entries.set(wish.id, {
        id: wish.id,
        wish,
        slot,
        xNorm,
        yNorm,
        depth: 0.8 + random() * 0.4,
        sizeRand: random(),
        variant: Math.floor(random() * FLAKE_VARIANTS),
        icon: wish.icon,
        phase: random() * Math.PI * 2,
        speed: 0.26 + random() * 0.32,
        driftX: 5 + random() * 9,
        driftY: 3 + random() * 6,
        rot: random() * Math.PI * 2,
        rotSpeed: (random() - 0.5) * 0.13,
        appearAt: initial ? -10 : time,
        sx: width * xNorm,
        sy: height * yNorm,
        radius: 60
      });
    });

    if (countEl) {
      countEl.textContent = wishesAll.length
        ? `${wishesAll.length} 条愿望正在发光`
        : '还没有愿望，来写第一条。';
    }
    updateTooltip();
  }

  function updateCountOnly() {
    if (!countEl) return;
    countEl.textContent = wishesAll.length
      ? `${wishesAll.length} 条愿望正在发光`
      : '还没有愿望，来写第一条。';
  }

  function activeEntry() {
    return entries.get(pinnedId) || entries.get(hoveredId) || null;
  }

  function updateTooltip() {
    if (!tip) return;
    const entry = activeEntry();
    if (!entry) {
      tip.hidden = true;
      return;
    }
    const wish = entry.wish;
    tip.innerHTML = `
      <div class="wish-sky__tip-meta">
        <span class="wish-sky__tip-icon" aria-hidden="true"><svg><use href="#i-${wish.icon}"></use></svg></span>
        <span class="wish-sky__tip-name">${escapeHTML(wish.name)}</span>
        <span class="wish-sky__tip-date">${formatDate(wish.createdAt)}</span>
      </div>
      <p class="wish-sky__tip-msg">${escapeHTML(wish.message)}</p>
    `;
    tip.hidden = false;
    placeTip(entry);
  }

  function placeTip(entry) {
    if (!tip || tip.hidden || !entry || !width || !height) return;
    const tipWidth = tip.offsetWidth || 300;
    const tipHeight = tip.offsetHeight || 100;
    let left = entry.sx - tipWidth / 2;
    left = clamp(left, 12, Math.max(12, width - tipWidth - 12));
    let top = entry.sy - entry.radius - tipHeight - 16;
    if (top < 12) top = entry.sy + entry.radius + 16;
    top = clamp(top, 12, Math.max(12, height - tipHeight - 12));
    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;
  }

  function clearHover() {
    hoveredId = null;
    canvas.style.cursor = 'default';
    updateTooltip();
  }

  function findEntryAt(x, y) {
    let best = null;
    let bestScore = Infinity;
    for (const entry of entries.values()) {
      if (!entry.radius) continue;
      const dx = x - entry.sx;
      const dy = y - entry.sy;
      const distance = Math.hypot(dx, dy);
      const reach = entry.radius * 1.38;
      if (distance <= reach) {
        const score = distance / Math.max(1, reach);
        if (score < bestScore) {
          best = entry;
          bestScore = score;
        }
      }
    }
    return best;
  }

  function localPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function drawBackdrop() {
    context.clearRect(0, 0, width, height);

    const rightGlow = context.createRadialGradient(width * 0.84, height * 0.12, 0, width * 0.84, height * 0.12, width * 0.62);
    rightGlow.addColorStop(0, 'rgba(82, 137, 230, .18)');
    rightGlow.addColorStop(0.46, 'rgba(65, 111, 205, .07)');
    rightGlow.addColorStop(1, 'rgba(65, 111, 205, 0)');
    context.fillStyle = rightGlow;
    context.fillRect(0, 0, width, height);

    const leftGlow = context.createRadialGradient(width * 0.08, height * 0.86, 0, width * 0.08, height * 0.86, width * 0.55);
    leftGlow.addColorStop(0, 'rgba(106, 95, 219, .12)');
    leftGlow.addColorStop(0.5, 'rgba(70, 94, 191, .045)');
    leftGlow.addColorStop(1, 'rgba(70, 94, 191, 0)');
    context.fillStyle = leftGlow;
    context.fillRect(0, 0, width, height);

    const horizon = context.createLinearGradient(0, height * 0.66, 0, height);
    horizon.addColorStop(0, 'rgba(33, 70, 124, 0)');
    horizon.addColorStop(0.66, 'rgba(52, 104, 177, .16)');
    horizon.addColorStop(1, 'rgba(87, 137, 211, .21)');
    context.fillStyle = horizon;
    context.fillRect(0, height * 0.66, width, height * 0.34);

    context.save();
    context.fillStyle = 'rgba(122, 164, 220, .055)';
    context.beginPath();
    context.moveTo(0, height * 0.9);
    context.bezierCurveTo(width * 0.17, height * 0.85, width * 0.27, height * 0.92, width * 0.42, height * 0.88);
    context.bezierCurveTo(width * 0.58, height * 0.84, width * 0.71, height * 0.93, width * 0.86, height * 0.87);
    context.bezierCurveTo(width * 0.93, height * 0.84, width * 0.98, height * 0.86, width, height * 0.88);
    context.lineTo(width, height);
    context.lineTo(0, height);
    context.closePath();
    context.fill();
    context.fillStyle = 'rgba(159, 198, 245, .04)';
    context.beginPath();
    context.moveTo(0, height * 0.95);
    context.bezierCurveTo(width * 0.22, height * 0.91, width * 0.38, height * 0.97, width * 0.56, height * 0.93);
    context.bezierCurveTo(width * 0.73, height * 0.89, width * 0.83, height * 0.95, width, height * 0.9);
    context.lineTo(width, height);
    context.lineTo(0, height);
    context.closePath();
    context.fill();
    context.restore();

    for (const star of stars) {
      const alpha = star.alpha * (0.72 + Math.sin(time * star.speed + star.phase) * 0.24);
      context.fillStyle = `rgba(221, 240, 255, ${Math.max(0, alpha)})`;
      context.beginPath();
      context.arc(star.x * width, star.y * height, star.size, 0, Math.PI * 2);
      context.fill();
    }

    for (const grain of dust) {
      const x = (((grain.x + time * grain.drift * 0.24 + Math.sin(time * 0.4 + grain.phase) * 0.015) % 1) + 1) % 1;
      const y = (grain.y + time * grain.speed) % 1;
      context.fillStyle = `rgba(225, 241, 255, ${grain.alpha * (0.72 + Math.sin(time * 0.9 + grain.phase) * 0.25)})`;
      context.beginPath();
      context.arc(x * width, y * height, grain.size, 0, Math.PI * 2);
      context.fill();
    }

    const baseDecoSize = Math.min(width < 640 ? 20 : 30, height * 0.062);
    for (const flake of decorative) {
      const sprite = sprites.snow && sprites.snow[flake.variant];
      if (!sprite) continue;
      const x = flake.x * width + Math.sin(time * flake.speed + flake.phase) * 9;
      const y = flake.y * height + Math.cos(time * flake.speed * 0.8 + flake.phase) * 6;
      const size = baseDecoSize * flake.size;
      context.save();
      context.translate(x, y);
      context.rotate(flake.rotation + time * flake.rotationSpeed * motionScale);
      context.globalAlpha = flake.alpha * (0.76 + Math.sin(time * 0.7 + flake.phase) * 0.22);
      context.drawImage(sprite, -size / 2, -size / 2, size, size);
      context.restore();
    }
  }

  function drawWishes() {
    const baseSize = width < 640
      ? Math.max(78, width * 0.25)
      : Math.min(width * 0.145, height * 0.275);
    const density = entries.size > 16 ? 0.8 : (entries.size > 10 ? 0.92 : 1);
    const activeId = pinnedId || hoveredId;
    const positions = [];

    for (const entry of entries.values()) {
      const target = (time - entry.appearAt) / 1.15;
      const appear = entry.appearAt < 0 ? 1 : clamp(target, 0, 1);
      const eased = 1 - Math.pow(1 - appear, 3);
      const size = baseSize * density * (0.84 + entry.sizeRand * 0.22) * (0.55 + eased * 0.45);
      const isActive = entry.id === activeId;
      const wind = pointer.inside ? (pointer.x - width / 2) / width * 13 * entry.depth : 0;
      const x = width * entry.xNorm
        + Math.sin(time * entry.speed + entry.phase) * entry.driftX * motionScale
        + wind;
      const y = height * entry.yNorm
        + Math.cos(time * entry.speed * 0.82 + entry.phase) * entry.driftY * motionScale;
      const radius = size * 0.37;
      entry.sx = x;
      entry.sy = y;
      entry.radius = radius;
      entry.renderSize = size;
      positions.push({ entry, x, y, size, appear: eased, active: isActive });
    }

    if (positions.length > 1) {
      positions.sort((a, b) => a.x - b.x);
      context.save();
      context.lineWidth = 0.7;
      context.strokeStyle = 'rgba(171, 210, 255, .085)';
      for (let index = 0; index < positions.length - 1; index += 1) {
        const a = positions[index].entry;
        const b = positions[index + 1].entry;
        context.beginPath();
        context.moveTo(a.sx, a.sy);
        context.lineTo(b.sx, b.sy);
        context.stroke();
      }
      context.restore();
    }

    positions.sort((a, b) => a.entry.depth - b.entry.depth);
    for (const item of positions) {
      const entry = item.entry;
      const palette = PALETTES[entry.icon] || PALETTES.snow;
      const sprite = (sprites[entry.icon] && sprites[entry.icon][entry.variant]) || null;
      if (!sprite) continue;

      if (item.active) {
        const halo = context.createRadialGradient(item.x, item.y, 0, item.x, item.y, item.size * 0.66);
        halo.addColorStop(0, `rgba(154, 202, 255, ${0.2 * item.appear})`);
        halo.addColorStop(0.48, `rgba(105, 155, 237, ${0.08 * item.appear})`);
        halo.addColorStop(1, 'rgba(105, 155, 237, 0)');
        context.fillStyle = halo;
        context.beginPath();
        context.arc(item.x, item.y, item.size * 0.66, 0, Math.PI * 2);
        context.fill();
      }

      context.save();
      context.translate(item.x, item.y);
      context.rotate(entry.rot + time * entry.rotSpeed * motionScale);
      context.globalAlpha = clamp(item.appear, 0.01, 1) * (item.active ? 1 : 0.92);
      const renderedSize = item.size * (item.active ? 1.06 : 1);
      context.drawImage(sprite, -renderedSize / 2, -renderedSize / 2, renderedSize, renderedSize);
      context.restore();

      if (item.appear < 1) {
        context.save();
        context.fillStyle = `rgba(222, 242, 255, ${(1 - item.appear) * 0.24})`;
        context.beginPath();
        context.arc(item.x, item.y, item.size * 0.56, 0, Math.PI * 2);
        context.fill();
        context.restore();
      }
      if (item.active) {
        context.save();
        context.strokeStyle = `rgba(193, 224, 255, ${0.22})`;
        context.lineWidth = 1;
        context.beginPath();
        context.arc(item.x, item.y, entry.radius * 1.24, 0, Math.PI * 2);
        context.stroke();
        context.restore();
      }
    }
  }

  function draw() {
    if (!width || !height) return;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawBackdrop();
    drawWishes();
    const active = activeEntry();
    if (active && tip && !tip.hidden) placeTip(active);
  }

  function frame(now) {
    window.requestAnimationFrame(frame);
    if (!visible || !width || !height) {
      lastFrame = now;
      return;
    }
    if (!lastFrame) lastFrame = now;
    const delta = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;
    time += delta * motionScale;
    draw();
  }

  function resize() {
    const nextWidth = sky.clientWidth;
    const nextHeight = sky.clientHeight;
    if (!nextWidth || !nextHeight) return;
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
    if (nextWidth === width && nextHeight === height && nextDpr === dpr) return;
    width = nextWidth;
    height = nextHeight;
    dpr = nextDpr;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildBackdrop();
    draw();
  }

  canvas.addEventListener('pointermove', (event) => {
    const point = localPoint(event);
    pointer.x = point.x;
    pointer.y = point.y;
    pointer.inside = true;
    const found = findEntryAt(point.x, point.y);
    const nextHover = found ? found.id : null;
    canvas.style.cursor = found ? 'pointer' : 'default';
    if (nextHover !== hoveredId) {
      hoveredId = nextHover;
      if (!pinnedId) updateTooltip();
    } else if (!pinnedId && found) {
      placeTip(found);
    }
  });

  canvas.addEventListener('pointerleave', () => {
    pointer.inside = false;
    if (!pinnedId) clearHover();
    pointer.x = -999;
    pointer.y = -999;
  });

  canvas.addEventListener('click', (event) => {
    const point = localPoint(event);
    pointer.x = point.x;
    pointer.y = point.y;
    pointer.inside = true;
    const found = findEntryAt(point.x, point.y);
    if (found) {
      pinnedId = found.id;
      hoveredId = found.id;
      canvas.style.cursor = 'pointer';
      updateTooltip();
    } else {
      pinnedId = null;
      hoveredId = null;
      canvas.style.cursor = 'default';
      updateTooltip();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && (pinnedId || hoveredId)) {
      pinnedId = null;
      hoveredId = null;
      updateTooltip();
    }
  });

  window.addEventListener('wishwall:update', (event) => {
    if (event && event.detail && Array.isArray(event.detail.wishes)) {
      setWishes(event.detail.wishes);
    }
  });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((items) => {
      visible = items.some((item) => item.isIntersecting);
      lastFrame = 0;
    }, { rootMargin: '80px' });
    observer.observe(sky);
  }
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(resize);
    observer.observe(sky);
  }
  window.addEventListener('resize', resize);

  prepareSprites();
  resize();
  window.requestAnimationFrame(frame);
  window.setTimeout(fetchFallback, 1400);

  window.WishSky = {
    setWishes,
    refresh: updateCountOnly
  };
})();
