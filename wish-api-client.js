(() => {
  'use strict';

  const meta = document.querySelector('meta[name="winter-api-base"]');
  const base = String(meta && meta.content || '').trim().replace(/\/+$/, '');
  const bridgeMeta = document.querySelector('meta[name="winter-bridge-src"]');
  const bridgeSrc = String(bridgeMeta && bridgeMeta.content || '').trim();
  const isGithubPages = /(^|\.)github\.io$/i.test(window.location.hostname);
  const forceBridge = /[?&]wishbridge=1(?:&|$)/.test(window.location.search);
  const useBridge = Boolean(bridgeSrc) && (isGithubPages || forceBridge);
  const bridgeOrigin = bridgeSrc ? new URL(bridgeSrc, window.location.href).origin : '';

  let frame = null;
  let readyPromise = null;
  let seq = 0;
  const pending = new Map();

  function apiUrl(path) {
    const clean = String(path || '').replace(/^\/+/, '');
    return base ? `${base}/${clean}` : clean;
  }

  window.addEventListener('message', (event) => {
    if (!frame || event.source !== frame.contentWindow) return;
    const data = event.data || {};
    if (data.source !== 'winter-wish-bridge') return;
    if (data.type === 'ready') return;
    const waiter = pending.get(data.id);
    if (!waiter) return;
    pending.delete(data.id);
    window.clearTimeout(waiter.timer);
    if (!data.ok && !data.status) {
      waiter.reject(new Error(data.error || 'wish bridge failed'));
      return;
    }
    waiter.resolve(new Response(data.text == null ? '' : data.text, {
      status: data.status || 200,
      headers: { 'content-type': data.contentType || 'application/json; charset=utf-8' }
    }));
  });

  function ensureBridge() {
    if (readyPromise) return readyPromise;
    if (!bridgeSrc) return Promise.reject(new Error('wish bridge not configured'));
    readyPromise = new Promise((resolve, reject) => {
      const iframe = document.createElement('iframe');
      iframe.hidden = true;
      iframe.tabIndex = -1;
      iframe.title = 'wish wall bridge';
      iframe.style.display = 'none';
      frame = iframe;
      let settled = false;
      const timer = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        reject(new Error('wish bridge timeout'));
      }, 9000);
      const onReady = (event) => {
        if (event.source !== iframe.contentWindow) return;
        const data = event.data || {};
        if (data.source !== 'winter-wish-bridge' || data.type !== 'ready') return;
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        window.removeEventListener('message', onReady);
        resolve(iframe);
      };
      window.addEventListener('message', onReady);
      iframe.onerror = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        reject(new Error('wish bridge failed to load'));
      };
      iframe.src = bridgeSrc;
      document.body.appendChild(iframe);
    }).catch((error) => {
      readyPromise = null;
      if (frame) { frame.remove(); frame = null; }
      throw error;
    });
    return readyPromise;
  }

  async function bridgeFetch(url, options = {}) {
    const target = new URL(url, window.location.href);
    if (target.pathname !== '/api/wishes') throw new Error('unsupported wish api path');
    const bridge = await ensureBridge();
    const id = `req-${Date.now().toString(36)}-${(seq += 1).toString(36)}`;
    return new Promise((resolve, reject) => {
      const timer = window.setTimeout(() => {
        pending.delete(id);
        reject(new Error('wish bridge timeout'));
      }, 12000);
      pending.set(id, { resolve, reject, timer });
      bridge.contentWindow.postMessage({
        source: 'winter-wish-page',
        id,
        method: String(options.method || 'GET').toUpperCase(),
        body: options.body || null
      }, bridgeOrigin);
    });
  }

  function wishFetch(url, options = {}) {
    if (!useBridge || !base) return window.fetch(url, options);
    const target = new URL(url, window.location.href);
    if (target.pathname !== '/api/wishes') return window.fetch(url, options);
    return bridgeFetch(url, options);
  }

  window.WinterWishAPI = {
    base,
    bridge: useBridge,
    apiUrl,
    fetch: wishFetch
  };
})();
