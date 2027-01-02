/* Unified click-to-zoom lightbox viewer for WorkrPi, Web and homepage screenshots.
 * - Captures clicks in the CAPTURE phase so legacy per-page <dialog> or target=_blank handlers never double-fire.
 * - Opens any product screenshot at full native resolution with fit-to-screen default.
 * - Supports scroll-wheel zoom (centered on cursor), +/- keys, toolbar zoom buttons, 1:1 actual pixels,
 *   click-drag panning, left/right navigation across all screenshots on the current view (or page),
 *   Escape / backdrop-click / close-button dismissal, and bilingual labels.
 */
(() => {
  const isEn = () => (document.documentElement.lang || 'zh').toLowerCase().startsWith('en');

  // Never hijack non-product images (logos, QR codes, icons, avatars)
  function isProductImage(img) {
    if (!img || img.tagName !== 'IMG') return false;
    if (img.closest('dialog, .lightbox-v2, .footer, .topbar, header')) return false;
    if (img.classList.contains('brand-logo') || img.classList.contains('icon-copy')) return false;
    const src = img.currentSrc || img.src || '';
    if (!src || /logo\.png|favicon|qr|weixin|wechat|alipay|binance/i.test(src)) return false;
    // Skip tiny decorative icons, but allow product screenshots displayed in compact thumbnails (phones, cards)
    const inProductCtx = !!(img.closest('a[data-image-preview], a[data-zoom], .gallery-card, .work-devices, .work-preview, .pair-screens, .hero-showcase, .entrance-figure') || /\/images\/(workrpi|entrances|gallery|plugins)\//i.test(src));
    const r = img.getBoundingClientRect();
    if (!inProductCtx && r.width > 0 && r.width < 140) return false;
    if (r.width > 0 && r.width < 48) return false;
    // Explicit exclusions
    if (img.hasAttribute('data-no-zoom')) return false;
    // Must be inside main or a screenshot card
    if (!img.closest('main, [data-preview], .work-preview, .work-devices, .pair-screens, .entrance-figure, .hero-showcase, .gallery-card, .plugin-gallery')) {
      return false;
    }
    return true;
  }

  function resolveImageSrc(img) {
    // Map legacy low-res WorkrPi hero previews to the 2x-retina crisp originals in the lightbox
    const rawSrc0 = img.currentSrc || img.getAttribute('src') || '';
    if (!img.dataset.zoomSrc && !img.dataset.hdSrc) {
      if (/workbench-light\.webp$/.test(rawSrc0)) return new URL('./images/workrpi/workbench-zh-hd.webp', window.location.href).href;
      if (/workbench-dark\.webp$/.test(rawSrc0)) return new URL('./images/workrpi/workbench-dark-hd.webp', window.location.href).href;
    }
    // 1. Explicit high-res override from data-zoom-src or data-hd-src
    if (img.dataset.zoomSrc) return img.dataset.zoomSrc;
    if (img.dataset.hdSrc) return img.dataset.hdSrc;

    // 2. If inside an <a data-image-preview> or <a data-zoom> or <a class="plugin-gallery-link">, use its href unless it is cross-origin preview dialog link
    const link = img.closest('a');
    if (link && link.href) {
      const hrefAttr = link.getAttribute('href') || '';
      if (hrefAttr && !hrefAttr.startsWith('#') && /\.(webp|png|jpe?g|gif)$/i.test(hrefAttr.split('?')[0])) {
        return link.href;
      }
    }
    // 3. If an image is currently hidden via aria-hidden (multi-frame demo), don't open hidden frames via link href
    return img.src || img.getAttribute('src');
  }

  // Collect candidate images for prev/next navigation
  function collectGalleryImages(sourceImg) {
    // Prefer scoping to the same interactive component group when applicable
    let pool = [];
    const heroStage = sourceImg.closest('.hero-showcase');
    const entranceBlock = sourceImg.closest('.entrances-panel, section');
    const previewWrap = sourceImg.closest('.work-preview') ? document.querySelector('main') : null;

    if (sourceImg.closest('[data-hero-img]')) {
      // Hero tab images: only current visible hero image (others are in same slot)
      pool = [sourceImg];
    } else if (sourceImg.closest('.entrances-panel, [data-entrances-panel]')) {
      pool = [sourceImg];
    } else {
      pool = [...document.querySelectorAll('main img')].filter((im) => isProductImage(im) && im.getClientRects().length > 0 && getComputedStyle(im).display !== 'none');
    }
    // Deduplicate by resolved src
    const seen = new Set();
    const uniq = [];
    pool.forEach((im) => {
      const src = resolveImageSrc(im);
      if (!src || seen.has(src)) return;
      seen.add(src);
      uniq.push(im);
    });
    return uniq;
  }

  // Build overlay lazily on first use
  let overlay = null;
  let stage = null;
  let imageEl = null;
  let captionEl = null;
  let counterEl = null;
  let prevBtn = null;
  let nextBtn = null;
  let zoomLabel = null;

  const state = {
    images: [],
    index: 0,
    scale: 1,       // relative to base fit scale
    baseScale: 1,   // computed to fit inside viewport
    tx: 0,          // translation px
    ty: 0,
    dragging: false,
    startX: 0,
    startY: 0,
    startTx: 0,
    startTy: 0,
    naturalW: 0,
    naturalH: 0,
    lastOpener: null,
    pointers: new Map(),
    pinchStartDist: 0,
    pinchStartScale: 1,
    pinchCenterX: 0,
    pinchCenterY: 0,
    swipeStartX: 0,
    swipeStartY: 0,
  };

  function labels() {
    const en = isEn();
    return {
      close: en ? 'Close preview' : '关闭预览',
      zoomIn: en ? 'Zoom in' : '放大',
      zoomOut: en ? 'Zoom out' : '缩小',
      reset: en ? 'Fit to screen' : '适应屏幕',
      oneToOne: en ? '100% actual size' : '原始尺寸 100%',
      prev: en ? 'Previous image' : '上一张',
      next: en ? 'Next image' : '下一张',
      hint: ('ontouchstart' in window && navigator.maxTouchPoints > 0)
        ? (en ? 'Pinch to zoom · Drag to pan · Swipe to switch · Double-tap for 100%' : '双指缩放 · 单指拖动 · 左右滑动切换 · 双击放大')
        : (en ? 'Scroll to zoom · Drag to pan · ←/→ switch · Esc close' : '滚轮缩放 · 拖拽平移 · ←/→ 切换 · Esc 关闭'),
      original: en ? 'Open original ↗' : '打开原图 ↗',
    };
  }

  function buildOverlay() {
    if (overlay) return overlay;
    overlay = document.createElement('div');
    overlay.className = 'lightbox-v2';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.hidden = true;

    const L = labels();
    overlay.innerHTML = `
      <div class="lightbox-v2-topbar">
        <div class="lightbox-v2-meta">
          <span class="lightbox-v2-counter"></span>
          <span class="lightbox-v2-caption"></span>
        </div>
        <div class="lightbox-v2-controls">
          <button type="button" class="lb-btn" data-lb-zoom-out aria-label="${L.zoomOut}" title="${L.zoomOut}">−</button>
          <span class="lb-zoom-pct" data-lb-pct>100%</span>
          <button type="button" class="lb-btn" data-lb-zoom-in aria-label="${L.zoomIn}" title="${L.zoomIn}">+</button>
          <button type="button" class="lb-btn lb-btn-text" data-lb-reset title="${L.reset}">1:1</button>
          <a class="lb-btn lb-btn-text lb-open-orig" href="#" target="_blank" rel="noopener noreferrer" title="${L.original}">${L.original}</a>
          <button type="button" class="lb-btn lb-close" data-lb-close aria-label="${L.close}" title="${L.close} (Esc)">✕</button>
        </div>
      </div>
      <div class="lightbox-v2-stage" data-lb-stage>
        <img class="lightbox-v2-img" alt="" draggable="false" />
      </div>
      <button type="button" class="lb-nav lb-nav-prev" data-lb-prev aria-label="${L.prev}" title="${L.prev}">‹</button>
      <button type="button" class="lb-nav lb-nav-next" data-lb-next aria-label="${L.next}" title="${L.next}">›</button>
      <div class="lightbox-v2-hint">${L.hint}</div>
    `;
    document.body.appendChild(overlay);

    stage = overlay.querySelector('[data-lb-stage]');
    imageEl = overlay.querySelector('.lightbox-v2-img');
    captionEl = overlay.querySelector('.lightbox-v2-caption');
    counterEl = overlay.querySelector('.count-placeholder') || overlay.querySelector('.lightbox-v2-counter');
    prevBtn = overlay.querySelector('[data-lb-prev]');
    nextBtn = overlay.querySelector('[data-lb-next]');
    zoomLabel = overlay.querySelector('[data-lb-pct]');
    const origLink = overlay.querySelector('.lb-open-orig');

    overlay.querySelector('[data-lb-close]').addEventListener('click', close);
    overlay.querySelector('[data-lb-zoom-in]').addEventListener('click', () => zoomBy(1.3));
    overlay.querySelector('[data-lb-zoom-out]').addEventListener('click', () => zoomBy(1 / 1.3));
    overlay.querySelector('[data-lb-reset]').addEventListener('click', () => {
      // Toggle between fit-to-screen and 1:1 actual pixels
      if (state.scale < 1.45) {
        fitActualPixels();
      } else {
        fitToScreen();
      }
    });

    prevBtn.addEventListener('click', (e) => { e.stopPropagation(); step(-1); });
    nextBtn.addEventListener('click', (e) => { e.stopPropagation(); step(1); });

    // Backdrop click closes (only when clicking outside the image itself)
    stage.addEventListener('click', (e) => {
      if (e.target === stage && !state.draggedMoved) close();
    });

    // Wheel zoom around cursor
    stage.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      const rect = stage.getBoundingClientRect();
      const mx = e.clientX - (rect.left + rect.width / 2);
      const my = e.clientY - (rect.top + rect.height / 2);
      zoomBy(factor, mx, my);
    }, { passive: false });

    // Pointer drag panning + multi-touch pinch zoom + touch swipe
    stage.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.target !== imageEl && e.target !== stage) return;
      state.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try { stage.setPointerCapture(e.pointerId); } catch (_) {}

      if (state.pointers.size === 1) {
        state.dragging = true;
        state.draggedMoved = false;
        state.startX = e.clientX;
        state.startY = e.clientY;
        state.startTx = state.tx;
        state.startTy = state.ty;
        state.swipeStartX = e.clientX;
        state.swipeStartY = e.clientY;
      } else if (state.pointers.size === 2) {
        state.dragging = false; // switch to pinch mode
        const pts = [...state.pointers.values()];
        state.pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        state.pinchStartScale = state.scale;
      }
      stage.classList.add('is-dragging');
    });

    stage.addEventListener('pointermove', (e) => {
      if (!state.pointers.has(e.pointerId)) return;
      state.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (state.pointers.size === 2) {
        const pts = [...state.pointers.values()];
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (state.pinchStartDist > 10 && dist > 10) {
          const factor = dist / state.pinchStartDist;
          const nextScale = Math.max(0.25, Math.min(8, state.pinchStartScale * factor));
          state.scale = nextScale;
          applyTransform();
        }
        return;
      }

      if (!state.dragging) return;
      const dx = e.clientX - state.startX;
      const dy = e.clientY - state.startY;
      if (Math.hypot(dx, dy) > 4) state.draggedMoved = true;
      // Only pan when image is larger than stage (zoomed in); otherwise let horizontal swipe pass
      const dispW = (state.fitW || 0) * state.scale;
      const dispH = (state.fitH || 0) * state.scale;
      if (dispW > stage.clientWidth * 0.96 || dispH > stage.clientHeight * 0.96 || Math.abs(dy) > Math.abs(dx)) {
        state.tx = state.startTx + dx;
        state.ty = state.startTy + dy;
        applyTransform();
      }
    });

    const endDrag = (e) => {
      if (!state.pointers.has(e.pointerId)) return;
      const isTouch = e.pointerType === 'touch';
      state.pointers.delete(e.pointerId);
      try { stage.releasePointerCapture(e.pointerId); } catch (_) {}
      if (state.pointers.size === 1) {
        const remaining = [...state.pointers.values()][0];
        state.dragging = true;
        state.startX = remaining.x;
        state.startY = remaining.y;
        state.startTx = state.tx;
        state.startTy = state.ty;
        return;
      }
      state.dragging = false;
      stage.classList.remove('is-dragging');

      // Swipe navigation on touch when not zoomed in
      if (isTouch && state.scale <= 1.05 && state.images.length > 1) {
        const sx = e.clientX - state.swipeStartX;
        const sy = e.clientY - state.swipeStartY;
        if (Math.abs(sx) > 64 && Math.abs(sx) > Math.abs(sy) * 1.6) {
          step(sx < 0 ? 1 : -1);
        }
      }
    };
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);

    let lastTapTime = 0;
    stage.addEventListener('pointerup', (e) => {
      if (e.pointerType === 'touch') {
        const now = Date.now();
        if (now - lastTapTime < 320) {
          if (state.scale < 1.45) {
            // Zoom to 2x centered at tap position
            const rect = stage.getBoundingClientRect();
            const mx = e.clientX - (rect.left + rect.width / 2);
            const my = e.clientY - (rect.top + rect.height / 2);
            zoomBy(2.2, mx, my);
          } else {
            fitToScreen();
          }
          lastTapTime = 0;
        } else {
          lastTapTime = now;
        }
      }
    });

    // Double-click image toggles 1:1 zoom
    imageEl.addEventListener('dblclick', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (state.scale < 1.45) fitActualPixels();
      else fitToScreen();
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (!overlay || overlay.hidden) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        close();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        step(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        step(-1);
      } else if (e.key === '+' || e.key === '=') {
        zoomBy(1.25);
      } else if (e.key === '-' || e.key === '_') {
        zoomBy(1 / 1.25);
      } else if (e.key === '0') {
        fitToScreen();
      }
    });

    window.addEventListener('resize', () => {
      if (overlay && !overlay.hidden) fitToScreen(true);
    });

    void origLink;
    return overlay;
  }

  function fitToScreen(preserveView) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const maxW = vw * 0.9;
    const maxH = vh * 0.8;
    const nw = state.naturalW || imageEl.naturalWidth || 1200;
    const nh = state.naturalH || imageEl.naturalHeight || 800;
    // Fit to viewport, but never shrink tiny icons; allow fit down
    const fit = Math.min(maxW / nw, maxH / nh, 1);
    const prevFitW = state.fitW || 0, prevFitH = state.fitH || 0;
    state.fitW = nw * fit;
    state.fitH = nh * fit;
    imageEl.style.width = `${Math.round(state.fitW)}px`;
    imageEl.style.height = `${Math.round(state.fitH)}px`;
    state.baseScale = fit;
    if (preserveView && prevFitW > 0) {
      // Keep the user's current zoom multiplier & pan (adjust pan proportionally if rendered size changed)
      const ratio = state.fitW / prevFitW;
      state.tx *= ratio;
      state.ty *= ratio;
    } else {
      state.scale = 1;
      state.tx = 0;
      state.ty = 0;
    }
    applyTransform();
  }

  function fitActualPixels() {
    // Toggle label: show 100% native pixels so user can inspect crisp details
    const nw = state.naturalW || imageEl.naturalWidth || 1200;
    const nh = state.naturalH || imageEl.naturalHeight || 800;
    imageEl.style.width = `${nw}px`;
    imageEl.style.height = `${nh}px`;
    state.scale = state.fitW ? (nw / state.fitW) : 1;
    state.tx = 0;
    state.ty = 0;
    applyTransform();
    if (zoomLabel) zoomLabel.textContent = '100%';
  }

  function zoomBy(factor, pivotX = 0, pivotY = 0) {
    const prevScale = state.scale;
    const nextScale = Math.max(0.25, Math.min(8, prevScale * factor));
    if (nextScale === prevScale) return;
    // Keep image point under cursor stationary
    const k = nextScale / prevScale;
    state.tx = pivotX - (pivotX - state.tx) * k;
    state.ty = pivotY - (pivotY - state.ty) * k;
    state.scale = nextScale;
    applyTransform();
  }

  function applyTransform() {
    if (!imageEl) return;
    // Base display dimensions are state.fitW/H; scaling relative to fit means CSS transform scale is state.scale
    // (except when fitActualPixels set explicit width/height, in which case reset width/height to fitW/H)
    if (state.fitW) {
      imageEl.style.width = `${Math.round(state.fitW)}px`;
      imageEl.style.height = `${Math.round(state.fitH)}px`;
    }
    imageEl.style.transform = `translate(${Math.round(state.tx)}px, ${Math.round(state.ty)}px) scale(${state.scale})`;
    if (zoomLabel) zoomLabel.textContent = `${Math.round(state.scale * 100)}%`;
    // Show grab cursor when image overflows viewport
    const dispW = (state.fitW || 0) * state.scale;
    const dispH = (state.fitH || 0) * state.scale;
    stage.classList.toggle('can-pan', dispW > stage.clientWidth * 0.92 || dispH > stage.clientHeight * 0.92);
  }

  let loadToken = 0;
  function renderCurrent() {
    const img = state.images[state.index];
    if (!img) return;
    const hiResSrc = resolveImageSrc(img);
    // Fast preview src: the already-decoded image currently on screen (instant, zero network wait)
    const quickSrc = (img.src && img.src !== hiResSrc && img.complete && img.naturalWidth > 0) ? img.src : hiResSrc;

    state.scale = 1;
    state.tx = 0;
    state.ty = 0;
    state.naturalW = img.naturalWidth || 0;
    state.naturalH = img.naturalHeight || 0;
    state.draggedMoved = false;

    imageEl.alt = img.alt || '';
    imageEl.removeAttribute('data-laid-out');
    const myToken = ++loadToken;

    const applySrc = (src, nw, nh, preserveView) => {
      if (myToken !== loadToken) return; // stale load (user navigated away)
      if (imageEl.getAttribute('src') !== src) imageEl.setAttribute('src', src);
      state.naturalW = nw || imageEl.naturalWidth || state.naturalW;
      state.naturalH = nh || imageEl.naturalHeight || state.naturalH;
      fitToScreen();
    };

    imageEl.onload = () => {
      if (myToken !== loadToken) return;
      // Only update intrinsic dimensions if we have not laid out this image yet; never clobber manual zoom.
      if (!imageEl.getAttribute('data-laid-out')) {
        state.naturalW = imageEl.naturalWidth || state.naturalW;
        state.naturalH = imageEl.naturalHeight || state.naturalH;
        fitToScreen(false);
        imageEl.setAttribute('data-laid-out', '1');
      }
    };

    // 1. Show immediately with instant preview (already in browser cache)
    if (quickSrc !== hiResSrc) {
      // Keep prior scale/fit until HD arrives, avoiding visual jump
      if (imageEl.getAttribute('src') !== quickSrc) imageEl.setAttribute('src', quickSrc);
      fitToScreen(false);
      imageEl.setAttribute('data-laid-out', '1');
      // 2. Load crisp high-resolution original in background and swap smoothly once ready
      const pre = new Image();
      pre.onload = () => {
        if (myToken !== loadToken) return;
        applySrc(pre.src || hiResSrc, pre.naturalWidth, pre.naturalHeight, true);
      };
      pre.src = hiResSrc;
    } else {
      if (imageEl.getAttribute('src') !== hiResSrc) imageEl.setAttribute('src', hiResSrc);
      if (imageEl.complete && imageEl.naturalWidth > 0) {
        state.naturalW = imageEl.naturalWidth;
        state.naturalH = imageEl.naturalHeight;
        fitToScreen(false);
        imageEl.setAttribute('data-laid-out', '1');
      } else if (state.naturalW && state.naturalH) {
        fitToScreen(false);
        imageEl.setAttribute('data-laid-out', '1');
      }
    }

    const L = labels();
    captionEl.textContent = img.alt || '';
    counterEl.textContent = state.images.length > 1 ? `${state.index + 1} / ${state.images.length}` : '';
    prevBtn.hidden = state.images.length <= 1;
    nextBtn.hidden = state.images.length <= 1;
    const orig = overlay.querySelector('.lb-open-orig');
    orig.href = hiResSrc;
    orig.textContent = L.original;
  }

  function step(delta) {
    if (state.images.length <= 1) return;
    state.index = (state.index + delta + state.images.length) % state.images.length;
    renderCurrent();
  }

  function open(img) {
    buildOverlay();
    const L = labels();
    // Close mobile menu if open so it never overlaps
    document.documentElement.classList.remove('menu-open');
    document.querySelectorAll('.mobile-menu.is-open').forEach((m) => m.classList.remove('is-open'));
    document.querySelectorAll('[data-menu-toggle][aria-expanded="true"]').forEach((t) => t.setAttribute('aria-expanded', 'false'));

    state.images = collectGalleryImages(img);
    const targetSrc = resolveImageSrc(img);
    let idx = state.images.indexOf(img);
    if (idx < 0) {
      // Match by resolved src
      idx = state.images.findIndex((im) => resolveImageSrc(im) === targetSrc);
    }
    if (idx < 0) {
      state.images = [img];
      idx = 0;
    }
    state.index = idx;
    state.lastOpener = img;

    overlay.hidden = false;
    overlay.classList.add('is-open');
    document.documentElement.classList.add('lightbox-open');
    document.body.style.overflow = 'hidden';
    renderCurrent();
    overlay.querySelector('[data-lb-close]').focus({ preventScroll: true });
    void L;
  }

  function close() {
    if (!overlay || !overlay.hidden) {
      overlay.classList.remove('is-open');
      overlay.hidden = true;
    }
    document.documentElement.classList.remove('lightbox-open');
    document.body.style.overflow = '';
    state.lastOpener?.focus?.({ preventScroll: true });
  }

  // Single capture-phase click listener: intercepts product image clicks before legacy handlers
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    // Ignore clicks inside already open lightbox
    if (event.target.closest('.lightbox-v2')) return;

    let targetImg = event.target.closest('img');
    // Also allow clicking the <a data-image-preview> wrapper or zoom icon badge
    if (!targetImg) {
      const link = event.target.closest('a[data-image-preview], a[data-zoom]');
      if (link && !event.target.closest('button')) {
        targetImg = link.querySelector('img:not([aria-hidden="true"])') || link.querySelector('img');
      }
    }
    if (!targetImg || !isProductImage(targetImg)) return;

    // Prevent default navigation AND stop propagation so legacy listeners never fire
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    open(targetImg);
  }, true);

  // Mark product images with zoom cursor and hover affordance after load
  function decorateProductImages() {
    document.querySelectorAll('main img').forEach((im) => {
      if (isProductImage(im)) {
        im.classList.add('is-zoomable');
        im.setAttribute('title', im.getAttribute('title') || (isEn() ? 'Click to enlarge' : '点击放大查看'));
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', decorateProductImages, { once: true });
  } else {
    decorateProductImages();
  }
  window.addEventListener('load', () => setTimeout(decorateProductImages, 600), { once: true });
  if (window.MutationObserver) {
    const mo = new MutationObserver(() => decorateProductImages());
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['src', 'aria-hidden'], childList: true, subtree: true });
  }
})();
