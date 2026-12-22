(() => {
  'use strict';

  /* =========================================================
     Helpers
     ========================================================= */
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const pad2 = (value) => String(value).padStart(2, '0');
  const rand = (min, max) => Math.random() * (max - min) + min;
  const reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const finePointer = !!(window.matchMedia && window.matchMedia('(pointer: fine)').matches);

  const toastEl = $('#toast');
  let toastTimer = null;
  function showToast(message, type = 'info') {
    if (!toastEl) return;
    window.clearTimeout(toastTimer);
    toastEl.textContent = message;
    toastEl.classList.toggle('is-error', type === 'error');
    toastEl.classList.add('is-show');
    toastTimer = window.setTimeout(() => toastEl.classList.remove('is-show'), 3200);
  }

  /* =========================================================
     Generated starfields
     ========================================================= */
  $$('.stars[data-stars]').forEach((box) => {
    const count = Math.max(1, Number(box.dataset.stars) || 50);
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < count; i += 1) {
      const star = document.createElement('i');
      star.className = Math.random() > 0.86 ? 'star star--big' : 'star';
      star.style.setProperty('--x', `${(Math.random() * 100).toFixed(2)}%`);
      star.style.setProperty('--y', `${(Math.random() * 100).toFixed(2)}%`);
      star.style.setProperty('--s', `${rand(1, 2.5).toFixed(2)}px`);
      star.style.setProperty('--d', `${rand(3.2, 8.5).toFixed(2)}s`);
      star.style.setProperty('--delay', `${(-Math.random() * 8).toFixed(2)}s`);
      fragment.appendChild(star);
    }
    box.appendChild(fragment);
  });

  /* =========================================================
     Header, progress bar & mobile menu
     ========================================================= */
  const header = $('#siteHeader');
  const progressBar = $('#scrollProgress');
  const menuToggle = $('#menuToggle');
  const siteNav = $('#siteNav');
  let scrollTicking = false;

  function updateScrollUI() {
    const y = window.scrollY || window.pageYOffset || 0;
    if (header) header.classList.toggle('is-scrolled', y > 30);
    if (progressBar) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }
    scrollTicking = false;
  }
  window.addEventListener('scroll', () => {
    if (!scrollTicking) {
      scrollTicking = true;
      window.requestAnimationFrame(updateScrollUI);
    }
  }, { passive: true });
  updateScrollUI();

  function setMenu(open) {
    if (!menuToggle || !siteNav) return;
    menuToggle.classList.toggle('is-open', open);
    siteNav.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? '关闭导航' : '打开导航');
  }
  if (menuToggle && siteNav) {
    menuToggle.addEventListener('click', () => {
      setMenu(!siteNav.classList.contains('is-open'));
    });
    siteNav.addEventListener('click', (event) => {
      if (event.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && siteNav.classList.contains('is-open')) setMenu(false);
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth > 900 && siteNav.classList.contains('is-open')) setMenu(false);
    });
  }

  const shareButton = $('#shareSite');
  if (shareButton) {
    shareButton.addEventListener('click', async () => {
      const shareUrl = window.location.href.split('#')[0];
      const shareData = {
        title: 'WINTER · 0101 — 金旼炡生日应援站',
        text: 'WINTER · 0101 — 金旼炡生日应援站。',
        url: shareUrl
      };
      if (navigator.share) {
        try {
          await navigator.share(shareData);
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(shareUrl);
        } else {
          const helper = document.createElement('textarea');
          helper.value = shareUrl;
          helper.setAttribute('readonly', '');
          helper.style.position = 'fixed';
          helper.style.opacity = '0';
          document.body.appendChild(helper);
          helper.select();
          const copied = document.execCommand('copy');
          helper.remove();
          if (!copied) throw new Error('copy failed');
        }
        showToast('链接已复制。');
      } catch (err) {
        showToast('复制没有成功，可以直接复制浏览器地址栏的链接。', 'error');
      }
    });
  }

  const creditsBlock = $('.credits');
  const openCreditsButton = $('#openCredits');
  if (creditsBlock && openCreditsButton) {
    openCreditsButton.addEventListener('click', () => {
      creditsBlock.open = true;
      try {
        creditsBlock.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
      } catch (err) {
        creditsBlock.scrollIntoView();
      }
    });
  }

  /* =========================================================
     Scroll reveal
     ========================================================= */
  const revealElements = $$('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -7% 0px' });
    revealElements.forEach((el) => revealObserver.observe(el));
  } else {
    revealElements.forEach((el) => el.classList.add('is-visible'));
  }

  /* =========================================================
     Active navigation link
     ========================================================= */
  const navLinks = $$('#siteNav a[href^="#"]:not(.nav__cta)');
  const railLinks = $$('#sectionRail a[href^="#"]');

  function setActiveSection(sectionId) {
    const target = `#${sectionId}`;
    [...navLinks, ...railLinks].forEach((link) => {
      const active = link.getAttribute('href') === target;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  if ('IntersectionObserver' in window && navLinks.length) {
    const sections = new Map();
    [...navLinks, ...railLinks].forEach((link) => {
      const id = link.getAttribute('href').slice(1);
      const section = document.getElementById(id);
      if (section) sections.set(id, section);
    });
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) setActiveSection(entry.target.id);
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
    sections.forEach((section) => sectionObserver.observe(section));
    const initialId = (window.location.hash || '#home').slice(1);
    setActiveSection(document.getElementById(initialId) ? initialId : 'home');
  }

  /* =========================================================
     Countdown — target is always 01.01 00:00 KST
     ========================================================= */
  const countdownEl = $('#countdown');
  const countdownKicker = $('#countdownKicker');
  const countdownDate = $('#countdownDate');
  const countdownNote = $('#countdownNote');
  const cdDays = $('#cdDays');
  const cdHours = $('#cdHours');
  const cdMinutes = $('#cdMinutes');
  const cdSeconds = $('#cdSeconds');
  const heroAge = $('#heroAge');
  const heroAgeSuffix = $('#heroAgeSuffix');
  const ageBadge = $('.age-badge');
  const footerYear = $('#footerYear');

  const KST_OFFSET = 9 * 60 * 60 * 1000;
  function getBirthdayInfo(now) {
    const kst = new Date(now + KST_OFFSET);
    const year = kst.getUTCFullYear();
    const month = kst.getUTCMonth() + 1;
    const day = kst.getUTCDate();
    const isBirthday = month === 1 && day === 1;
    const targetYear = isBirthday ? year : year + 1;
    // 00:00 KST on Jan 1 = 15:00 UTC on Dec 31 of the previous year
    const target = Date.UTC(targetYear, 0, 1, 0, 0, 0) - KST_OFFSET;
    return { year: targetYear, isBirthday, target, age: Math.max(1, targetYear - 2001) };
  }

  function setText(node, value) {
    if (node && node.textContent !== String(value)) node.textContent = String(value);
  }

  function ordinalSuffix(number) {
    const lastTwo = number % 100;
    if (lastTwo >= 11 && lastTwo <= 13) return 'TH';
    switch (number % 10) {
      case 1: return 'ST';
      case 2: return 'ND';
      case 3: return 'RD';
      default: return 'TH';
    }
  }

  function updateCountdown() {
    const now = Date.now();
    const info = getBirthdayInfo(now);
    const remaining = Math.max(0, info.target - now);
    const days = Math.floor(remaining / 86400000);
    const hours = Math.floor(remaining / 3600000) % 24;
    const minutes = Math.floor(remaining / 60000) % 60;
    const seconds = Math.floor(remaining / 1000) % 60;

    setText(cdDays, pad2(days));
    setText(cdHours, pad2(hours));
    setText(cdMinutes, pad2(minutes));
    setText(cdSeconds, pad2(seconds));
    setText(countdownDate, `${info.year}.01.01`);
    setText(countdownKicker, info.isBirthday ? 'TODAY IS THE DAY' : 'COUNTING DOWN TO');
    setText(countdownNote, info.isBirthday
      ? 'HAPPY BIRTHDAY, WINTER'
      : `距离 WINTER 的第 ${info.age} 个生日`);
    setText(heroAge, info.age);
    setText(heroAgeSuffix, `${ordinalSuffix(info.age)} BIRTHDAY`);
    if (ageBadge) ageBadge.setAttribute('aria-label', `${info.age} 岁生日`);
    if (countdownEl) countdownEl.classList.toggle('is-celebrating', info.isBirthday);
    $$('[data-letter-year]').forEach((el) => setText(el, info.year));
    setText(footerYear, info.year);
  }
  updateCountdown();
  window.setInterval(updateCountdown, 1000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) updateCountdown();
  });

  /* =========================================================
     Cursor glow
     ========================================================= */
  const cursorGlow = $('#cursorGlow');
  if (cursorGlow && finePointer && !reduceMotion) {
    let currentX = window.innerWidth / 2;
    let currentY = window.innerHeight / 2;
    let targetX = currentX;
    let targetY = currentY;
    let glowRaf = null;
    let glowVisible = false;

    const animateGlow = () => {
      currentX += (targetX - currentX) * 0.12;
      currentY += (targetY - currentY) * 0.12;
      cursorGlow.style.transform = `translate3d(${currentX.toFixed(1)}px, ${currentY.toFixed(1)}px, 0)`;
      if (Math.abs(targetX - currentX) > 0.3 || Math.abs(targetY - currentY) > 0.3) {
        glowRaf = window.requestAnimationFrame(animateGlow);
      } else {
        glowRaf = null;
      }
    };
    window.addEventListener('pointermove', (event) => {
      if (event.pointerType && event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
      targetX = event.clientX;
      targetY = event.clientY;
      if (!glowVisible) {
        glowVisible = true;
        cursorGlow.style.opacity = '1';
      }
      if (!glowRaf) glowRaf = window.requestAnimationFrame(animateGlow);
    }, { passive: true });
    document.addEventListener('mouseleave', () => {
      glowVisible = false;
      cursorGlow.style.opacity = '0';
    });
  }

  /* =========================================================
     Snowfall canvas
     ========================================================= */
  class Snowfall {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.flakes = [];
      this.bursts = [];
      this.width = 0;
      this.height = 0;
      this.dpr = 1;
      this.wind = 0;
      this.windTarget = 0;
      this.reduced = reduceMotion;
      this.resizeTimer = null;
      this.tick = this.tick.bind(this);
      this.onResize = this.onResize.bind(this);
      this.onPointer = this.onPointer.bind(this);
      this.init();
    }

    init() {
      if (this.reduced || !this.ctx) {
        this.canvas.style.display = 'none';
        return;
      }
      this.resize();
      window.addEventListener('resize', this.onResize);
      window.addEventListener('pointermove', this.onPointer, { passive: true });
      window.requestAnimationFrame(this.tick);
    }

    onResize() {
      window.clearTimeout(this.resizeTimer);
      this.resizeTimer = window.setTimeout(() => this.resize(), 140);
    }

    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.max(1, Math.floor(this.width * this.dpr));
      this.canvas.height = Math.max(1, Math.floor(this.height * this.dpr));
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      const count = Math.round(Math.min(118, Math.max(36, this.width / 13)));
      this.flakes = Array.from({ length: count }, () => this.makeFlake(true));
    }

    makeFlake(initial) {
      return {
        x: rand(0, this.width),
        y: initial ? rand(0, this.height) : rand(-40, -6),
        r: rand(0.7, 2.6),
        vy: rand(0.28, 0.92),
        drift: rand(-0.15, 0.15),
        sway: rand(0.35, 1.15),
        phase: rand(0, Math.PI * 2),
        alpha: rand(0.24, 0.8)
      };
    }

    onPointer(event) {
      if (event.pointerType && event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
      this.windTarget = ((event.clientX / Math.max(1, this.width)) - 0.5) * 0.42;
    }

    tick() {
      if (!this.ctx) return;
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      ctx.clearRect(0, 0, w, h);
      this.wind += (this.windTarget - this.wind) * 0.02;

      ctx.fillStyle = '#e8f5ff';
      for (const f of this.flakes) {
        f.phase += 0.012 * f.sway;
        f.x += Math.sin(f.phase) * 0.18 + f.drift + this.wind * f.vy;
        f.y += f.vy + f.r * 0.09;
        if (f.y > h + 8) {
          f.y = -8;
          f.x = rand(0, w);
        }
        if (f.x < -12) f.x = w + 8;
        else if (f.x > w + 12) f.x = -8;
        ctx.globalAlpha = f.alpha;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (let i = this.bursts.length - 1; i >= 0; i -= 1) {
        const p = this.bursts[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.025;
        p.vx *= 0.985;
        p.vy *= 0.99;
        p.life -= 1;
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        if (p.life <= 0) this.bursts.splice(i, 1);
      }
      ctx.globalAlpha = 1;
      window.requestAnimationFrame(this.tick);
    }

    burst(x, y, count = 24) {
      if (this.reduced) return;
      for (let i = 0; i < count; i += 1) {
        const angle = rand(0, Math.PI * 2);
        const speed = rand(0.7, 4.1);
        this.bursts.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - rand(0.4, 1.7),
          r: rand(1, 2.9),
          life: rand(42, 88),
          maxLife: 88,
          color: Math.random() > 0.45 ? 'rgba(214,237,255,.95)' : 'rgba(255,255,255,.9)'
        });
        if (this.bursts.length > 240) this.bursts.shift();
      }
    }
  }

  const snowCanvas = $('#snowCanvas');
  const snow = snowCanvas ? new Snowfall(snowCanvas) : { burst() {} };

  /* =========================================================
     Make a wish — interactive cake candles
     ========================================================= */
  const cakePanel = $('#cakePanel');
  const cakeScene = $('#cakeScene');
  const candleButtons = $$('[data-candle]', cakeScene || document);
  const cakeReset = $('#cakeReset');

  function updateCandleState(button) {
    const lit = button.classList.contains('is-lit');
    const name = button.dataset.name || '';
    button.setAttribute('aria-pressed', String(lit));
    button.setAttribute('aria-label', `${lit ? '吹灭' : '重新点亮'}${name}蜡烛`);
  }

  function refreshCakeState(celebrate) {
    if (!cakePanel || !cakeScene || !candleButtons.length) return;
    const allBlown = candleButtons.every((button) => !button.classList.contains('is-lit'));
    cakePanel.classList.toggle('is-wished', allBlown);
    cakeScene.classList.toggle('is-wished', allBlown);
    if (allBlown) {
      if (celebrate && !cakePanel.dataset.celebrated) {
        cakePanel.dataset.celebrated = 'true';
        const rect = cakeScene.getBoundingClientRect();
        snow.burst(rect.left + rect.width / 2, rect.top + rect.height * 0.42, 52);
        showToast('蜡烛已全部吹灭。');
      }
    } else {
      delete cakePanel.dataset.celebrated;
    }
  }

  candleButtons.forEach((button) => {
    button.addEventListener('click', () => {
      button.classList.toggle('is-lit');
      updateCandleState(button);
      refreshCakeState(true);
    });
    updateCandleState(button);
  });

  if (cakeReset && cakePanel) {
    cakeReset.addEventListener('click', () => {
      candleButtons.forEach((button) => {
        button.classList.add('is-lit');
        updateCandleState(button);
      });
      refreshCakeState(false);
      showToast('蜡烛已重新点亮。');
      if (candleButtons[0]) candleButtons[0].focus({ preventScroll: true });
    });
  }
  refreshCakeState(false);

  /* =========================================================
     Lightbox gallery
     ========================================================= */
  const lightbox = $('#lightbox');
  const lightboxArt = $('#lightboxArt');
  const lightboxIndex = $('#lightboxIndex');
  const lightboxTitle = $('#lightboxTitle');
  const lightboxCn = $('#lightboxCn');
  const lightboxCaption = $('#lightboxCaption');
  const lightboxCredit = $('#lightboxCredit');
  const lightboxPrev = $('#lightboxPrev');
  const lightboxNext = $('#lightboxNext');
  const moments = $$('.moment');
  let currentMoment = 0;
  let lightboxOpen = false;
  let lightboxLastFocus = null;

  function renderLightbox(index) {
    if (!moments.length || !lightboxArt) return;
    currentMoment = (index + moments.length) % moments.length;
    const card = moments[currentMoment];
    const media = card.querySelector('.moment__media');
    if (media && lightboxArt) {
      const fragment = document.createDocumentFragment();
      Array.from(media.childNodes).forEach((node) => fragment.appendChild(node.cloneNode(true)));
      lightboxArt.replaceChildren(fragment);
    }
    const title = card.dataset.title || '';
    const cn = card.dataset.cn || '';
    const caption = card.dataset.caption || '';
    setText(lightboxIndex, `${pad2(currentMoment + 1)} / ${pad2(moments.length)}`);
    setText(lightboxTitle, title);
    setText(lightboxCn, cn);
    setText(lightboxCaption, caption);

    if (lightboxCredit) {
      lightboxCredit.replaceChildren();
      const creditName = card.dataset.credit || '影像致谢见页脚';
      if (card.dataset.creditUrl) {
        const creditLink = document.createElement('a');
        creditLink.href = card.dataset.creditUrl;
        creditLink.target = '_blank';
        creditLink.rel = 'noopener noreferrer';
        creditLink.textContent = creditName;
        lightboxCredit.append('摄影：', creditLink);
      } else {
        lightboxCredit.append(creditName);
      }
      if (card.dataset.license) {
        const licenseLink = document.createElement('a');
        licenseLink.href = card.dataset.licenseUrl || '#';
        licenseLink.target = '_blank';
        licenseLink.rel = 'noopener noreferrer';
        licenseLink.textContent = card.dataset.license;
        lightboxCredit.append(' · ', licenseLink);
      }
      if (card.dataset.adapted === 'true') {
        lightboxCredit.append(' · 经裁切与调色');
      }
    }
  }

  function openLightbox(index) {
    if (!lightbox) return;
    if (siteNav && siteNav.classList.contains('is-open')) setMenu(false);
    lightboxLastFocus = document.activeElement;
    renderLightbox(index);
    lightboxOpen = true;
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    const closeButton = $('.lightbox__close', lightbox);
    if (closeButton) window.requestAnimationFrame(() => closeButton.focus());
  }

  function closeLightbox() {
    if (!lightbox || !lightboxOpen) return;
    lightboxOpen = false;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lightboxLastFocus && typeof lightboxLastFocus.focus === 'function') {
      lightboxLastFocus.focus();
    }
  }

  moments.forEach((card, index) => {
    card.addEventListener('click', () => openLightbox(index));
  });
  if (lightbox) {
    $$('[data-lightbox-close]', lightbox).forEach((el) => {
      el.addEventListener('click', (event) => {
        event.preventDefault();
        closeLightbox();
      });
    });
    if (lightboxPrev) lightboxPrev.addEventListener('click', () => renderLightbox(currentMoment - 1));
    if (lightboxNext) lightboxNext.addEventListener('click', () => renderLightbox(currentMoment + 1));

    document.addEventListener('keydown', (event) => {
      if (!lightboxOpen) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        closeLightbox();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        renderLightbox(currentMoment + 1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        renderLightbox(currentMoment - 1);
      } else if (event.key === 'Tab') {
        const focusable = $$('button, a[href]', lightbox).filter((el) => el.getClientRects().length > 0 && !el.disabled);
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });
  }

  /* =========================================================
     WINTER Solos — Spark / BLUE / Saddle Up
     Full-length audio with shared play, seek, and volume controls
     ========================================================= */
  const SOLO_TRACKS = [
    {
      title: 'Spark',
      year: '2024',
      src: 'assets/audio/solo-spark.mp3',
      duration: 201.2,
      full: 'https://music.apple.com/us/album/spark-winter-solo/1772223474?i=1772223480',
      cover: 'assets/img/spark-cover.webp'
    },
    {
      title: 'BLUE',
      year: '2025',
      src: 'assets/audio/solo-blue.mp3',
      duration: 211.4,
      full: 'https://music.apple.com/us/album/blue-winter-solo/1850395172?i=1850395173',
      cover: 'assets/img/solo-blue.webp'
    },
    {
      title: 'Saddle Up',
      year: '2026',
      src: 'assets/audio/solo-saddle-up.mp3',
      duration: 230,
      full: 'https://music.apple.com/us/album/saddle-up-winter-solo/6808550171?i=6808550173',
      cover: 'assets/img/solo-saddle.webp'
    }
  ];

  function formatAudioTime(value) {
    const seconds = Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  }

  class SparkPlayer {
    constructor() {
      this.tracks = SOLO_TRACKS;
      this.activeIndex = 0;
      this.audio = $('#sparkAudio');
      this.playerBox = $('#sparkPlayer');
      this.cover = $('#sparkCover');
      this.progress = $('#soloProgress');
      this.currentTimeEl = $('#soloCurrentTime');
      this.durationEl = $('#soloDuration');
      this.volume = $('#soloVolume');
      this.volumeLabel = $('#soloVolumeLabel');
      this.muteButton = $('#soloMute');
      this.sparkSection = $('#spark');
      this.playing = false;
      this.onUIChange = null;
      this.volumeValue = 80;
      if (!this.audio) return;

      this.restoreVolume();
      this.audio.addEventListener('play', () => this.setPlaying(true));
      this.audio.addEventListener('pause', () => this.setPlaying(false));
      this.audio.addEventListener('ended', () => this.setPlaying(false));
      this.audio.addEventListener('timeupdate', () => this.updateProgress());
      this.audio.addEventListener('loadedmetadata', () => this.updateProgress());
      this.audio.addEventListener('durationchange', () => this.updateProgress());
      this.audio.addEventListener('volumechange', () => this.syncVolumeUI());
      this.audio.addEventListener('error', () => {
        this.setPlaying(false);
        showToast('音频加载失败，刷新页面再试一次。', 'error');
      });
      this.bindControls();
      this.applyTrack();
      this.updateProgress(0, this.activeTrack.duration);
    }

    get activeTrack() {
      return this.tracks[this.activeIndex] || this.tracks[0];
    }

    getDuration() {
      if (this.audio && Number.isFinite(this.audio.duration) && this.audio.duration > 0) return this.audio.duration;
      return this.activeTrack.duration || 0;
    }

    applyTrack() {
      const track = this.activeTrack;
      if (this.cover) {
        this.cover.src = track.cover;
        this.cover.alt = `WINTER solo 播放器封面：${track.title}`;
      }
      if (this.audio && this.audio.getAttribute('src') !== track.src) {
        this.audio.src = track.src;
        this.audio.load();
      }
      this.updateProgress(0, track.duration);
    }

    notify() {
      if (this.onUIChange) this.onUIChange();
    }

    setPlaying(playing) {
      if (this.playing === playing) return;
      this.playing = playing;
      if (this.playerBox) this.playerBox.classList.toggle('is-playing', playing);
      this.notify();
    }

    setRangeFill(input, percent) {
      if (!input) return;
      input.style.setProperty('--fill', `${Math.max(0, Math.min(100, percent)).toFixed(2)}%`);
    }

    updateProgress(current, duration) {
      const track = this.activeTrack;
      const total = Number.isFinite(duration) && duration > 0 ? duration : this.getDuration();
      const now = Number.isFinite(current) ? current : (this.audio ? this.audio.currentTime || 0 : 0);
      const safeNow = Math.min(Math.max(now, 0), total || now);
      if (this.progress) {
        this.progress.max = String(total || 0);
        this.progress.value = String(total ? Math.min(safeNow, total) : 0);
        this.setRangeFill(this.progress, total ? (safeNow / total) * 100 : 0);
      }
      if (this.currentTimeEl) this.currentTimeEl.textContent = formatAudioTime(safeNow);
      if (this.durationEl) this.durationEl.textContent = formatAudioTime(total);
      if (this.progress) this.progress.disabled = !(this.audio && total > 0);
    }

    restoreVolume() {
      let stored = null;
      try { stored = window.localStorage.getItem('winter0101:volume:v1'); } catch (err) { /* no-op */ }
      const parsed = stored === null ? NaN : Number(stored);
      this.volumeValue = Number.isFinite(parsed) ? Math.max(0, Math.min(100, parsed)) : 80;
      if (this.audio) this.audio.volume = this.volumeValue / 100;
      if (this.volume) this.volume.value = String(this.volumeValue);
      this.syncVolumeUI();
    }

    syncVolumeUI() {
      if (!this.audio) return;
      const muted = this.audio.muted;
      const volume = Math.round(this.audio.volume * 100);
      if (this.volume && !muted) this.volume.value = String(volume);
      if (this.volumeLabel) this.volumeLabel.textContent = muted ? '静音' : `${volume}%`;
      this.setRangeFill(this.volume, muted ? 0 : volume);
      if (this.muteButton) {
        this.muteButton.setAttribute('aria-pressed', String(muted));
        this.muteButton.setAttribute('aria-label', muted ? '取消静音' : '静音');
        const iconUse = this.muteButton.querySelector('svg use');
        if (iconUse) iconUse.setAttribute('href', muted ? '#i-mute' : '#i-volume');
      }
    }

    bindControls() {
      if (this.volume) {
        this.volume.addEventListener('input', () => {
          const value = Math.max(0, Math.min(100, Number(this.volume.value) || 0));
          this.volumeValue = value;
          if (this.audio) {
            this.audio.volume = value / 100;
            if (this.audio.muted && value > 0) this.audio.muted = false;
          }
          try { window.localStorage.setItem('winter0101:volume:v1', String(value)); } catch (err) { /* no-op */ }
          this.syncVolumeUI();
        });
      }
      if (this.muteButton) {
        this.muteButton.addEventListener('click', () => {
          if (!this.audio) return;
          this.audio.muted = !this.audio.muted;
          this.syncVolumeUI();
        });
      }
      if (this.progress) {
        this.progress.addEventListener('input', () => {
          if (!this.audio) return;
          const total = this.getDuration();
          const target = Number(this.progress.value) || 0;
          if (total > 0) {
            this.audio.currentTime = Math.min(Math.max(target, 0), Math.max(0, total - 0.05));
          }
          this.updateProgress(target, total);
        });
      }
    }

    async selectTrack(index, autoplay = true) {
      if (!this.tracks[index]) return;
      if (this.audio) this.audio.pause();
      this.activeIndex = index;
      this.applyTrack();
      this.playing = false;
      if (this.playerBox) this.playerBox.classList.remove('is-playing');
      this.notify();
      if (autoplay) await this.play();
    }

    async play() {
      if (!this.audio) throw new Error('Missing solo audio element');
      try {
        await this.audio.play();
        this.setPlaying(true);
      } catch (err) {
        this.setPlaying(false);
        throw err;
      }
    }

    pause() {
      if (this.audio) this.audio.pause();
      this.setPlaying(false);
    }

    async toggle() {
      if (this.playing && this.audio && !this.audio.paused) {
        this.pause();
        return false;
      }
      await this.play();
      return true;
    }
  }

  const spark = new SparkPlayer();
  const sparkDock = $('#sparkDock');
  const sparkState = $('#sparkState');
  const sparkDockTitle = $('#sparkDockTitle');
  const soloFullLink = $('#soloFullLink');
  const sparkCover = $('#sparkCover');

  function syncSparkUI() {
    const playing = spark.playing;
    const track = spark.activeTrack;
    if (sparkDock) sparkDock.classList.toggle('is-playing', playing);
    if (sparkState) sparkState.textContent = playing ? '正在播放' : '点击播放';
    if (sparkDockTitle) sparkDockTitle.textContent = `${track.title.toUpperCase()} · WINTER SOLO`;
    if (soloFullLink) soloFullLink.href = track.full;
    if (sparkCover) {
      sparkCover.src = track.cover;
      sparkCover.alt = `WINTER solo 播放器封面：${track.title}`;
    }
    $$('[data-spark-toggle]').forEach((button) => {
      button.setAttribute('aria-pressed', String(playing));
      const label = $('[data-spark-label]', button);
      if (label) label.textContent = playing ? '暂停音乐' : '播放音乐';
      const iconUse = button.querySelector('svg use');
      if (iconUse) iconUse.setAttribute('href', playing ? '#i-pause' : '#i-play');
      if (button.classList.contains('spark-player__play') || button === sparkDock) {
        button.setAttribute('aria-label', playing ? `暂停 WINTER 的 ${track.title}` : `播放 WINTER 的 ${track.title}`);
      }
    });
    $$('[data-solo-track]').forEach((button) => {
      const index = Number(button.dataset.soloTrack);
      const active = index === spark.activeIndex;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }

  spark.onUIChange = syncSparkUI;
  syncSparkUI();

  $$('[data-spark-toggle]').forEach((button) => {
    button.addEventListener('click', async () => {
      if (button.hasAttribute('data-spark-reveal') && spark.sparkSection) {
        const rect = spark.sparkSection.getBoundingClientRect();
        if (rect.top < -rect.height * 0.2 || rect.top > window.innerHeight * 0.6) {
          try {
            spark.sparkSection.scrollIntoView({ behavior: 'instant', block: 'center' });
          } catch (err) {
            window.scrollTo(0, spark.sparkSection.getBoundingClientRect().top + window.scrollY - 100);
          }
        }
      }
      try {
        await spark.toggle();
      } catch (err) {
        console.warn('[Spark]', err);
        showToast('音频加载失败，刷新页面再试一次。', 'error');
      }
    });
  });

  $$('[data-solo-track]').forEach((button) => {
    button.addEventListener('click', async () => {
      const index = Number(button.dataset.soloTrack);
      try {
        if (index === spark.activeIndex) await spark.toggle();
        else await spark.selectTrack(index, true);
      } catch (err) {
        console.warn('[Solo]', err);
        showToast('音频加载失败，刷新页面再试一次。', 'error');
      }
    });
  });

  const heroSection = $('.hero');
  function updateSparkDockVisibility() {
    if (!sparkDock || !heroSection) return;
    const heroBottom = heroSection.getBoundingClientRect().bottom;
    sparkDock.classList.toggle('is-hidden', heroBottom > window.innerHeight * 0.55);
  }
  window.addEventListener('scroll', updateSparkDockVisibility, { passive: true });
  window.addEventListener('resize', updateSparkDockVisibility);
  updateSparkDockVisibility();

  /* =========================================================
     Wish wall
     ========================================================= */
  const STORAGE_KEYS = {
    local: 'winter0101:wishes:local:v1',
    cache: 'winter0101:wishes:cache:v1',
    liked: 'winter0101:liked:v1'
  };
  const ICON_SET = new Set(['snow', 'star', 'moon']);
  function loadJSON(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      return fallback;
    }
  }
  function saveJSON(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      return false;
    }
  }
  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[character]);
  }
  function formatKstDate(timestamp) {
    const value = Number(timestamp);
    if (!Number.isFinite(value)) return '';
    const date = new Date(value + KST_OFFSET);
    return `${date.getUTCFullYear()}.${pad2(date.getUTCMonth() + 1)}.${pad2(date.getUTCDate())}`;
  }
  function safeWish(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const id = String(raw.id || '').trim();
    if (!id) return null;
    const message = String(raw.message || '').slice(0, 120);
    if (!message) return null;
    const name = (String(raw.name || '').trim() || '一位 MY').slice(0, 18);
    const likesValue = Number(raw.likes);
    const timestampValue = Number(raw.createdAt);
    return {
      id,
      name,
      message,
      icon: ICON_SET.has(raw.icon) ? raw.icon : 'snow',
      likes: Number.isFinite(likesValue) ? Math.max(0, Math.floor(likesValue)) : 0,
      createdAt: Number.isFinite(timestampValue) ? timestampValue : Date.now()
    };
  }
  function fetchWithTimeout(url, options = {}, timeout = 5000) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeout);
    const doFetch = window.WinterWishAPI && typeof window.WinterWishAPI.fetch === 'function'
      ? window.WinterWishAPI.fetch
      : window.fetch.bind(window);
    return doFetch(url, { ...options, signal: controller.signal, cache: 'no-store' })
      .finally(() => window.clearTimeout(timer));
  }
  const WISH_API_BASE = String(
    (document.querySelector('meta[name="winter-api-base"]') || {}).content || ''
  ).trim().replace(/\/+$/, '');
  function wishApiUrl(path) {
    const clean = String(path || '').replace(/^\/+/, '');
    return WISH_API_BASE ? `${WISH_API_BASE}/${clean}` : clean;
  }

  const CARD_ICON = { snow: '❄', star: '✦', moon: '☾' };

  function loadCardImage(src) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('image load failed'));
      image.src = src;
    });
  }

  function wrapCardText(context, text, maxWidth) {
    const lines = [];
    const paragraphs = String(text || '').replace(/\r/g, '').split('\n');
    paragraphs.forEach((paragraph) => {
      if (!paragraph) {
        lines.push('');
        return;
      }
      let line = '';
      Array.from(paragraph).forEach((character) => {
        const candidate = line + character;
        if (line && context.measureText(candidate).width > maxWidth) {
          lines.push(line);
          line = character;
        } else {
          line = candidate;
        }
      });
      if (line) lines.push(line);
    });
    return lines;
  }

  async function createWishCardBlob({ name, message, icon }) {
    const width = 1080;
    const height = 1440;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('canvas unavailable');
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch (err) {
        /* fallback fonts are fine */
      }
    }

    const background = context.createLinearGradient(0, 0, width, height);
    background.addColorStop(0, '#0a1730');
    background.addColorStop(1, '#050b18');
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);

    try {
      const image = await loadCardImage('assets/img/hero-winter.webp');
      const heroHeight = 760;
      const scale = Math.max(width / image.naturalWidth, heroHeight / image.naturalHeight);
      const sourceWidth = width / scale;
      const sourceHeight = heroHeight / scale;
      const sourceX = (image.naturalWidth - sourceWidth) / 2;
      const sourceY = Math.max(0, (image.naturalHeight - sourceHeight) * 0.28);
      context.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, width, heroHeight);
    } catch (err) {
      /* keep the navy gradient if the photo is unavailable */
    }

    const fade = context.createLinearGradient(0, 0, 0, 760);
    fade.addColorStop(0, 'rgba(6, 14, 28, 0.16)');
    fade.addColorStop(0.55, 'rgba(6, 14, 28, 0.1)');
    fade.addColorStop(0.8, 'rgba(6, 14, 28, 0.78)');
    fade.addColorStop(1, 'rgba(6, 14, 28, 1)');
    context.fillStyle = fade;
    context.fillRect(0, 0, width, 760);

    const topShade = context.createLinearGradient(0, 0, 0, 210);
    topShade.addColorStop(0, 'rgba(4, 10, 22, 0.62)');
    topShade.addColorStop(1, 'rgba(4, 10, 22, 0)');
    context.fillStyle = topShade;
    context.fillRect(0, 0, width, 210);

    const lower = context.createLinearGradient(0, 760, 0, height);
    lower.addColorStop(0, '#07101e');
    lower.addColorStop(1, '#050b18');
    context.fillStyle = lower;
    context.fillRect(0, 760, width, height - 760);

    context.textBaseline = 'alphabetic';
    context.textAlign = 'left';
    context.fillStyle = 'rgba(237, 246, 255, 0.94)';
    context.font = '600 30px Manrope, "Noto Sans SC", sans-serif';
    context.fillText('WINTER · 0101', 72, 96);
    context.textAlign = 'right';
    context.fillStyle = 'rgba(202, 225, 255, 0.72)';
    context.font = '500 24px Manrope, sans-serif';
    context.fillText('2027.01.01', 1008, 96);

    context.textAlign = 'left';
    const maxWidth = 936;
    const charLength = Array.from(String(message || '')).length;
    const sizes = charLength > 92
      ? [46, 42, 38, 34, 30]
      : (charLength > 56 ? [54, 48, 44, 40, 36] : [62, 56, 50, 46, 40]);
    let lines = [];
    let lineHeight = 80;
    for (const size of sizes) {
      context.font = `500 ${size}px "Noto Serif SC", serif`;
      lines = wrapCardText(context, message, maxWidth);
      lineHeight = Math.round(size * 1.45);
      if (lines.length * lineHeight <= 440) break;
    }
    context.fillStyle = '#f2f7ff';
    context.textBaseline = 'top';
    const totalHeight = lines.length * lineHeight;
    let textY = 790 + Math.max(0, (450 - totalHeight) / 2);
    lines.forEach((line) => {
      context.fillText(line, 72, textY);
      textY += lineHeight;
    });

    context.strokeStyle = 'rgba(190, 222, 255, 0.18)';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(72, 1270);
    context.lineTo(1008, 1270);
    context.stroke();

    context.textBaseline = 'middle';
    context.fillStyle = 'rgba(217, 236, 255, 0.92)';
    context.font = '500 40px "Noto Serif SC", serif';
    context.fillText(CARD_ICON[icon] || CARD_ICON.snow, 76, 1310);
    context.fillStyle = 'rgba(235, 244, 255, 0.95)';
    context.font = '500 34px Manrope, "Noto Sans SC", sans-serif';
    context.fillText(`— ${name}`, 120, 1310);

    context.textBaseline = 'alphabetic';
    context.textAlign = 'left';
    context.fillStyle = 'rgba(183, 211, 243, 0.72)';
    context.font = '600 22px Manrope, "Noto Sans SC", sans-serif';
    context.fillText('HAPPY BIRTHDAY, WINTER', 72, 1392);
    context.textAlign = 'right';
    context.font = '500 19px Manrope, sans-serif';
    context.fillText('v-nove.github.io/winter0101', 1008, 1390);

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('card export failed');
    return blob;
  }

  class WishWall {
    constructor() {
      this.grid = $('#wishGrid');
      this.form = $('#wishForm');
      this.nameInput = $('#wishName');
      this.messageInput = $('#wishMessage');
      this.countEl = $('#wishCount');
      this.errorEl = $('#wishError');
      this.totalEl = $('#wishCountTotal');
      this.submitBtn = $('#wishSubmit');
      this.submitLabel = $('#wishSubmitLabel');
      this.modeEl = $('#wishMode');
      this.modeTextEl = $('#wishModeText');
      this.noteEl = $('#wishNote');
      this.sortButtons = $$('[data-wish-sort]');
      this.moreBtn = $('#wishMore');
      this.moreText = $('#wishMoreText');
      this.cardBtn = $('#wishCardBtn');
      this.cardDialog = $('#wishCardDialog');
      this.cardPreview = $('#wishCardPreview');
      this.cardDownload = $('#wishCardDownload');
      this.cardClose = $('#wishCardClose');
      this.cardCloseBtn = $('#wishCardCloseBtn');
      this.cardBlob = null;
      this.cardObjectUrl = '';
      this.mode = 'local';
      this.sortMode = 'new';
      this.pageSize = 6;
      this.visibleCount = 6;
      this.wishes = [];
      this.liked = new Set();
      this.storageOk = true;
      this.pendingLikes = new Set();
      this.busy = false;
      this.refreshing = false;
      this.pollTimer = null;
    }

    async init() {
      if (!this.grid || !this.form) return;
      const likedRaw = loadJSON(STORAGE_KEYS.liked, []);
      if (Array.isArray(likedRaw)) {
        likedRaw.forEach((id) => this.liked.add(String(id)));
      }
      this.mode = 'loading';
      const apiLoaded = await this.loadFromApi();
      if (!apiLoaded) this.wishes = [];
      this.bind();
      this.syncSortButtons();
      this.render();
      this.updateMode();
      if (apiLoaded) this.startRefreshLoop();
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && this.mode === 'api') this.refreshFromApi();
      });
    }

    bind() {
      this.form.addEventListener('submit', (event) => this.handleSubmit(event));
      this.messageInput.addEventListener('input', () => {
        this.updateCount();
        this.clearError();
      });
      this.nameInput.addEventListener('input', () => this.clearError());
      this.grid.addEventListener('click', (event) => {
        if (event.target.closest('[data-wish-retry]')) {
          event.preventDefault();
          this.retryFromApi();
          return;
        }
        const likeButton = event.target.closest('.wish-like');
        if (likeButton && this.grid.contains(likeButton)) {
          event.preventDefault();
          this.toggleLike(likeButton);
        }
      });
      this.sortButtons.forEach((button) => {
        button.addEventListener('click', () => this.setSort(button.dataset.wishSort));
      });
      if (this.moreBtn) {
        this.moreBtn.addEventListener('click', () => {
          this.visibleCount += this.pageSize;
          this.render();
        });
      }
      if (this.cardBtn) {
        this.cardBtn.addEventListener('click', () => this.openWishCard());
      }
      if (this.cardDownload) {
        this.cardDownload.addEventListener('click', () => this.downloadCard());
      }
      if (this.cardClose) {
        this.cardClose.addEventListener('click', () => this.closeWishCard());
      }
      if (this.cardCloseBtn) {
        this.cardCloseBtn.addEventListener('click', () => this.closeWishCard());
      }
      if (this.cardDialog) {
        this.cardDialog.addEventListener('click', (event) => {
          if (event.target === this.cardDialog) this.closeWishCard();
        });
        this.cardDialog.addEventListener('close', () => this.releaseCardUrl());
      }
      this.updateCount();
    }

    closeWishCard() {
      if (this.cardDialog && this.cardDialog.open) this.cardDialog.close();
    }

    releaseCardUrl() {
      if (this.cardObjectUrl) {
        URL.revokeObjectURL(this.cardObjectUrl);
        this.cardObjectUrl = '';
      }
    }

    downloadCard() {
      if (!this.cardBlob) return;
      const link = document.createElement('a');
      const url = URL.createObjectURL(this.cardBlob);
      link.href = url;
      link.download = 'winter0101-wishcard.png';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    }

    async openWishCard() {
      const message = (this.messageInput.value || '').trim();
      if (!message) {
        this.showError('先写一句祝福，再生成应援卡。', this.messageInput);
        return;
      }
      if (message.length > 120) {
        this.showError('祝福最多 120 个字。', this.messageInput);
        return;
      }
      const name = (this.nameInput.value || '').trim().slice(0, 18) || '一位 MY';
      const checkedIcon = this.form.querySelector('input[name="icon"]:checked');
      const icon = checkedIcon && ICON_SET.has(checkedIcon.value) ? checkedIcon.value : 'snow';
      if (this.cardBtn) this.cardBtn.disabled = true;
      try {
        const blob = await createWishCardBlob({ name, message, icon });
        this.cardBlob = blob;
        this.releaseCardUrl();
        this.cardObjectUrl = URL.createObjectURL(blob);
        if (this.cardPreview) this.cardPreview.src = this.cardObjectUrl;
        if (this.cardDialog && typeof this.cardDialog.showModal === 'function') {
          if (!this.cardDialog.open) this.cardDialog.showModal();
        } else {
          this.downloadCard();
        }
      } catch (err) {
        console.warn('[WishCard]', err);
        this.showError('应援卡生成失败，请稍后再试。', this.messageInput);
      } finally {
        if (this.cardBtn) this.cardBtn.disabled = false;
      }
    }

    syncSortButtons() {
      this.sortButtons.forEach((button) => {
        const active = button.dataset.wishSort === this.sortMode;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', String(active));
      });
    }

    setSort(mode) {
      if (mode !== 'new' && mode !== 'hot') return;
      this.sortMode = mode;
      this.visibleCount = this.pageSize;
      this.syncSortButtons();
      this.render();
    }

    getSortedWishes() {
      const list = [...this.wishes];
      if (this.sortMode === 'hot') {
        list.sort((a, b) => (b.likes - a.likes) || (b.createdAt - a.createdAt));
      } else {
        list.sort((a, b) => b.createdAt - a.createdAt);
      }
      return list;
    }

    async loadFromApi() {
      if (!/^https?:$/.test(window.location.protocol)) {
        this.mode = 'offline';
        this.wishes = [];
        return false;
      }
      try {
        const response = await fetchWithTimeout(wishApiUrl('api/wishes'), {
          headers: { Accept: 'application/json' }
        }, 8000);
        if (!response.ok) {
          this.mode = 'offline';
          return false;
        }
        let data = null;
        try { data = await response.json(); } catch (err) { data = null; }
        if (!Array.isArray(data)) {
          this.mode = 'offline';
          return false;
        }
        this.mode = 'api';
        this.wishes = data.map(safeWish).filter(Boolean);
        return true;
      } catch (err) {
        this.mode = 'offline';
        return false;
      }
    }

    async retryFromApi() {
      if (this.mode === 'loading') return;
      this.mode = 'loading';
      this.wishes = [];
      this.updateMode();
      this.render();
      const ok = await this.loadFromApi();
      this.render();
      this.updateMode();
      if (ok) this.startRefreshLoop();
    }

    startRefreshLoop() {
      if (this.pollTimer) return;
      this.pollTimer = window.setInterval(() => {
        if (document.visibilityState === 'visible' && this.mode === 'api' && !this.busy) {
          this.refreshFromApi();
        }
      }, 30000);
    }

    async refreshFromApi() {
      if (this.mode !== 'api' || this.refreshing) return;
      this.refreshing = true;
      try {
        const response = await fetchWithTimeout(wishApiUrl('api/wishes'), {
          headers: { Accept: 'application/json' }
        }, 8000);
        if (!response.ok) return;
        const data = await response.json();
        if (!Array.isArray(data)) return;
        this.wishes = data.map(safeWish).filter(Boolean);
        this.render();
      } catch (err) {
        /* 保留当前列表，下次再试 */
      } finally {
        this.refreshing = false;
      }
    }

    updateMode() {
      const live = this.mode === 'api';
      const loading = this.mode === 'loading';
      if (this.modeEl) this.modeEl.classList.toggle('is-live', live);
      if (this.modeTextEl) this.modeTextEl.textContent = loading ? '连接许愿墙…' : (live ? '共享许愿墙' : '连接失败');
      if (this.noteEl) {
        if (live) {
          this.noteEl.textContent = '祝福会显示在许愿墙，最多 120 字。';
        } else if (loading) {
          this.noteEl.textContent = '正在连接共享许愿墙…';
        } else {
          this.noteEl.textContent = '共享许愿墙暂时连不上，请刷新或稍后再试。';
        }
      }
    }

    updateCount() {
      if (this.messageInput && this.countEl) {
        this.countEl.textContent = String(this.messageInput.value.length);
      }
    }

    render() {
      if (!this.grid) return;
      const sorted = this.getSortedWishes();
      const visible = sorted.slice(0, Math.max(this.pageSize, this.visibleCount));
      this.grid.replaceChildren();
      if (!this.wishes.length) {
        const empty = document.createElement('div');
        empty.className = 'wish-empty';
        if (this.mode === 'loading') {
          empty.textContent = '正在加载祝福…';
        } else if (this.mode === 'offline') {
          empty.textContent = '共享许愿墙暂时连不上。';
          const retry = document.createElement('button');
          retry.type = 'button';
          retry.className = 'wish-retry';
          retry.dataset.wishRetry = '1';
          retry.textContent = '重新加载';
          empty.appendChild(document.createElement('br'));
          empty.appendChild(retry);
        } else {
          empty.textContent = '还没有人写，来写第一条吧。';
        }
        this.grid.appendChild(empty);
      } else {
        const fragment = document.createDocumentFragment();
        visible.forEach((wish) => fragment.appendChild(this.createCard(wish)));
        this.grid.appendChild(fragment);
      }
      if (this.totalEl) {
        if (this.mode === 'loading') this.totalEl.textContent = '正在加载…';
        else if (this.mode === 'offline') this.totalEl.textContent = '连接失败';
        else this.totalEl.textContent = this.wishes.length ? `共 ${this.wishes.length} 条祝福` : '暂无祝福';
      }
      if (this.moreBtn) {
        const remaining = Math.max(0, sorted.length - visible.length);
        this.moreBtn.hidden = remaining === 0;
        if (this.moreText) this.moreText.textContent = remaining ? `· 还有 ${remaining} 条` : '';
      }
      try {
        window.dispatchEvent(new CustomEvent('wishwall:update', {
          detail: { wishes: this.wishes.map((wish) => ({ ...wish })) }
        }));
      } catch (err) { /* the wish sky is optional */ }
    }

    createCard(wish) {
      const article = document.createElement('article');
      article.className = 'wish-card';
      article.dataset.id = wish.id;
      const liked = this.liked.has(wish.id);
      const icon = ICON_SET.has(wish.icon) ? wish.icon : 'snow';
      article.innerHTML = `
        <div class="wish-card__top">
          <span class="wish-card__icon" aria-hidden="true"><svg><use href="#i-${icon}"></use></svg></span>
          <span class="wish-card__date">${formatKstDate(wish.createdAt)}</span>
        </div>
        <p class="wish-card__msg">${escapeHTML(wish.message)}</p>
        <div class="wish-card__bottom">
          <span class="wish-card__name">— ${escapeHTML(wish.name)}</span>
          <button class="wish-like${liked ? ' is-liked' : ''}" type="button" aria-label="${liked ? '取消点赞' : '点赞这条祝福'}" aria-pressed="${liked}">
            <svg aria-hidden="true"><use href="#i-heart"></use></svg><span>${wish.likes}</span>
          </button>
        </div>
      `;
      return article;
    }

    findCard(id) {
      return Array.from(this.grid.querySelectorAll('.wish-card')).find((card) => card.dataset.id === id) || null;
    }

    refreshLike(id) {
      const card = this.findCard(id);
      const wish = this.wishes.find((item) => item.id === id);
      if (!card || !wish) return;
      const button = $('.wish-like', card);
      if (!button) return;
      const liked = this.liked.has(id);
      button.classList.toggle('is-liked', liked);
      button.setAttribute('aria-pressed', String(liked));
      button.setAttribute('aria-label', liked ? '取消点赞' : '点赞这条祝福');
      const count = $('span', button);
      if (count) count.textContent = String(wish.likes);
    }

    addLocalWish(name, message, icon) {
      const wish = {
        id: `w-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
        name,
        message,
        icon,
        likes: 0,
        createdAt: Date.now()
      };
      this.wishes.unshift(wish);
      this.saveLocal();
      return wish;
    }

    saveLocal() {
      const ok = saveJSON(STORAGE_KEYS.local, this.wishes);
      if (ok !== this.storageOk) {
        this.storageOk = ok;
        this.updateMode();
      }
      return ok;
    }

    switchToLocal() {
      if (this.mode === 'local') return;
      this.mode = 'local';
      this.saveLocal();
      this.updateMode();
    }

    persistLiked() {
      saveJSON(STORAGE_KEYS.liked, Array.from(this.liked));
    }

    showError(message, field) {
      if (this.errorEl) this.errorEl.textContent = message || '';
      if (field) {
        field.classList.add('is-invalid');
        field.setAttribute('aria-invalid', 'true');
        field.focus();
      }
    }

    clearError() {
      if (this.errorEl) this.errorEl.textContent = '';
      [this.nameInput, this.messageInput].forEach((field) => {
        if (!field) return;
        field.classList.remove('is-invalid');
        field.removeAttribute('aria-invalid');
      });
    }

    setBusy(busy) {
      this.busy = busy;
      if (this.submitBtn) {
        this.submitBtn.disabled = busy;
        this.submitBtn.classList.toggle('is-busy', busy);
      }
      if (this.submitLabel) this.submitLabel.textContent = busy ? '正在发布…' : '发布祝福';
    }

    async handleSubmit(event) {
      event.preventDefault();
      if (this.busy) return;
      this.clearError();

      const rawName = (this.nameInput.value || '').trim().replace(/\s+/g, ' ');
      const name = rawName.slice(0, 18) || '一位 MY';
      const message = (this.messageInput.value || '').trim();
      if (!message) {
        this.showError('请先输入祝福内容。', this.messageInput);
        return;
      }
      if (message.length > 120) {
        this.showError('祝福最多 120 个字。', this.messageInput);
        return;
      }
      const checkedIcon = this.form.querySelector('input[name="icon"]:checked');
      const icon = checkedIcon && ICON_SET.has(checkedIcon.value) ? checkedIcon.value : 'snow';
      const honeypot = this.form.querySelector('input[name="website"]');
      const payload = { name, message, icon, website: honeypot ? honeypot.value : '' };

      if (this.mode !== 'api') {
        this.showError('共享许愿墙还没连上，请稍后再试。', this.messageInput);
        return;
      }
      this.setBusy(true);
      try {
        let response = null;
        try {
          response = await fetchWithTimeout(wishApiUrl('api/wishes'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(payload)
          }, 8000);
        } catch (networkError) {
          this.showError('网络好像断了，请稍后再试。', this.messageInput);
          return;
        }
        let data = null;
        try { data = await response.json(); } catch (parseError) { data = null; }
        if ((data && data.error) || !response.ok) {
          this.showError((data && data.error) || '发布失败，请稍后再试。', this.messageInput);
          return;
        }
        const newWish = safeWish(data);
        if (!newWish) {
          this.showError('服务器返回了无法识别的内容，请稍后再试。', this.messageInput);
          return;
        }
        this.wishes.unshift(newWish);
        this.sortMode = 'new';
        this.syncSortButtons();
        this.visibleCount = Math.max(this.pageSize, this.visibleCount + 1);
        this.render();
        const newCard = this.findCard(newWish.id);
        if (newCard) {
          newCard.classList.add('is-new');
          newCard.setAttribute('tabindex', '-1');
          window.setTimeout(() => newCard.classList.remove('is-new'), 950);
          if (window.innerWidth <= 900) {
            window.setTimeout(() => {
              try {
                newCard.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
              } catch (err) {
                newCard.scrollIntoView();
              }
            }, 70);
          }
        }

        this.form.reset();
        const defaultIcon = this.form.querySelector('input[name="icon"][value="snow"]');
        if (defaultIcon) defaultIcon.checked = true;
        this.updateCount();

        if (this.submitBtn) {
          const rect = this.submitBtn.getBoundingClientRect();
          snow.burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 30);
        }
        showToast('祝福已发布。');
      } catch (err) {
        console.warn('[WishWall]', err);
        this.showError('发布失败，请稍后再试。', this.messageInput);
      } finally {
        this.setBusy(false);
      }
    }

    async toggleLike(button) {
      const card = button.closest('.wish-card');
      if (!card) return;
      const id = card.dataset.id;
      const wish = this.wishes.find((item) => item.id === id);
      if (!wish || this.pendingLikes.has(id)) return;
      if (this.mode !== 'api') {
        showToast('共享许愿墙还没连上。', 'error');
        return;
      }

      const wasLiked = this.liked.has(id);
      const delta = wasLiked ? -1 : 1;
      const originalLikes = wish.likes;
      this.pendingLikes.add(id);

      if (wasLiked) this.liked.delete(id);
      else this.liked.add(id);
      wish.likes = Math.max(0, originalLikes + delta);
      this.persistLiked();
      this.refreshLike(id);

      try {
        const response = await fetchWithTimeout(wishApiUrl('api/wishes'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ action: 'like', id, delta })
        }, 8000);
        let data = null;
        try { data = await response.json(); } catch (parseError) { data = null; }
        if (!response.ok || (data && data.error)) throw new Error((data && data.error) || 'Like request failed');
        const fresh = safeWish(data);
        if (!fresh) throw new Error('Invalid like response');
        wish.likes = fresh.likes;
        this.refreshLike(id);
      } catch (err) {
        wish.likes = originalLikes;
        if (wasLiked) this.liked.add(id);
        else this.liked.delete(id);
        this.persistLiked();
        this.refreshLike(id);
        showToast('操作失败，请稍后再试。', 'error');
      } finally {
        this.pendingLikes.delete(id);
      }
    }
  }

  const wishWall = new WishWall();
  wishWall.init();
})();
