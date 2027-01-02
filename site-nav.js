// Build the mobile menu from .desktop-nav and handle sticky-header elevation.
// Loaded with `defer` on every page before page modules run, so i18n.js updates
// labels inside both menus from the same data-i18n attributes.
(() => {
  const header = document.querySelector('.topbar');
  const toggle = document.querySelector('[data-menu-toggle]');
  const desktopNav = document.querySelector('.desktop-nav');

  if (header) {
    let ticking = false;
    const updateSticky = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
      ticking = false;
    };
    window.addEventListener('scroll', () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateSticky);
      }
    }, { passive: true });
    updateSticky();
  }

  if (!header || !toggle || !desktopNav) return;

  let menu = document.querySelector('.mobile-menu');
  if (!menu) {
    menu = desktopNav.cloneNode(true);
    menu.className = 'mobile-menu';
    menu.id = 'mobile-menu';
    menu.removeAttribute('aria-label');
    header.after(menu);
  }
  toggle.setAttribute('aria-controls', menu.id);

  function labels() {
    const en = (document.documentElement.lang || 'zh').toLowerCase().startsWith('en');
    return en ? ['Close navigation', 'Open navigation'] : ['关闭导航', '打开导航'];
  }

  function setOpen(open, returnFocus = false) {
    toggle.setAttribute('aria-expanded', String(open));
    const [closeLabel, openLabel] = labels();
    toggle.setAttribute('aria-label', open ? closeLabel : openLabel);
    menu.classList.toggle('is-open', open);
    document.documentElement.classList.toggle('menu-open', open);
    if (open) {
      // Ensure no open <dialog> conflicts; close mobile menu when a modal opens instead
    } else if (returnFocus) {
      toggle.focus({ preventScroll: true });
    }
  }

  toggle.addEventListener('click', (event) => {
    event.stopPropagation();
    setOpen(toggle.getAttribute('aria-expanded') !== 'true');
  });

  // Clicking ANY link inside the mobile menu closes it immediately (covers in-page #hash links too)
  menu.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (link) setOpen(false);
  });

  document.addEventListener('click', (event) => {
    if (!menu.classList.contains('is-open')) return;
    if (!header.contains(event.target) && !menu.contains(event.target)) setOpen(false);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.classList.contains('is-open')) {
      setOpen(false, true);
    }
  });

  // Unified breakpoint with CSS (@media max-width: 1024px): auto-close if resized above breakpoint
  const mq = window.matchMedia('(min-width: 1025px)');
  const onBreakpoint = (event) => { if (event.matches) setOpen(false); };
  if (mq.addEventListener) mq.addEventListener('change', onBreakpoint);
  else if (mq.addListener) mq.addListener(onBreakpoint);

  // Keep toggle aria-label in sync after language switch
  if (window.MutationObserver) {
    new MutationObserver(() => {
      const open = toggle.getAttribute('aria-expanded') === 'true';
      const [closeLabel, openLabel] = labels();
      toggle.setAttribute('aria-label', open ? closeLabel : openLabel);
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }
})();

/* Compact drafting corner ornaments strictly inside verified block-boundary whitespace. */
(function () {
  function decorate() {
    document.querySelectorAll('.draft-bottom-ornament, .draft-top-ornament').forEach((n) => n.remove());
    if (window.innerWidth < 1241) return;
    document.querySelectorAll('main > section').forEach((sec) => {
      if (sec.classList.contains('signal-strip')) return;
      const sr = sec.getBoundingClientRect();
      let minTop = sr.height, maxBottom = 0;
      sec.querySelectorAll('*').forEach((el) => {
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        if (r.width < 2 || r.height < 2 || cs.visibility === 'hidden' || cs.display === 'none') return;
        minTop = Math.min(minTop, r.top - sr.top);
        maxBottom = Math.max(maxBottom, r.bottom - sr.top);
      });
      if (!sec.style.position) sec.style.position = 'relative';
      // Top corner grid: only if directly after a divider-line (true block boundary) OR generous hero-like top band
      const prev = sec.previousElementSibling;
      const afterDivider = prev && prev.classList.contains('divider-line');
      const heroTopOk = sec.classList.contains('hero');
      if ((minTop >= 62 && (afterDivider || sec.classList.contains('packages-hero'))) || heroTopOk) {
        const topOrn = document.createElement('div');
        topOrn.className = 'draft-top-ornament';
        topOrn.setAttribute('aria-hidden', 'true');
        sec.appendChild(topOrn);
      }
      // Bottom corner grid: strictly in bottom margin, and next sibling is a divider or another section's generous top gap
      if (sr.height - maxBottom >= 54) {
        const botOrn = document.createElement('div');
        botOrn.className = 'draft-bottom-ornament';
        botOrn.setAttribute('aria-hidden', 'true');
        sec.appendChild(botOrn);
      }
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', decorate, { once: true });
  } else {
    decorate();
  }
  window.addEventListener('load', () => setTimeout(decorate, 300), { once: true });
  let rT;
  window.addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(decorate, 200); });
})();

/* r26: Gear-layer opacity attenuation (NO paper patches, gears NEVER disappear).
 * A dedicated background layer holds the crisp vector gear tile.
 * A small grayscale alpha-mask canvas makes the gears themselves fade to a soft opacity (~0.34)
 * behind bare text and return smoothly to full opacity (~0.10 stroke alpha) in open corridors.
 * mask-image is applied ONLY to #gear-background-layer — never to body, text, or cards.
 */
(function initGearOpacityField() {
  const TARGET_SELECTORS = [
    '.work-nav a',
    '.hero > .hero-eyebrow-row',
    '.hero > .hero-lede',
    '.hero > .hero-meta',
    '.benchmark-note',
    'main .section-heading .eyebrow',
    'main .section-heading p',
    'main .catalog-heading',
    'main .crate-note',
    'main .performance-intro',
    'main .performance-versions',
    'main .performance-scope',
    'main .performance-sources',
    'main .compare-note',
    'main .compare-footnote',
    'main .donation-note',
    'main .submission-note',
    'main .plugin-detail-status',
    '.work-hero .work-copy > .work-status',
    '.work-hero .work-copy > .work-lede',
    '.work-hero .work-copy > .work-platforms',
    '.work-mobile-copy',
    '.work-devices figcaption',
    '.pair-intro',
    '.work-roam-note',
    '.packages-hero > .eyebrow',
    '.packages-hero > p',
    '.packages-install-note',
    '.compare-hero > .eyebrow',
    '.compare-hero > p',
    '.docs-hero > .eyebrow',
    '.docs-hero > p',
    '.guide-hero > .eyebrow',
    '.guide-hero > p',
    '.blog-hero > .eyebrow',
    '.blog-hero > p',
    'main .catalog-meta',
    'main #catalog-tag-label',
    'main [data-interface-note]',
  ];

  let layer = null;
  let maskCanvas = null;
  let mCtx = null;
  let rafId = 0;
  let lastSig = '';

  function ensureLayer() {
    if (!layer) {
      layer = document.createElement('div');
      layer.id = 'gear-background-layer';
      layer.setAttribute('aria-hidden', 'true');
      document.documentElement.appendChild(layer);
    }
    if (!maskCanvas) {
      maskCanvas = document.createElement('canvas');
      mCtx = maskCanvas.getContext('2d');
    }
    return layer;
  }

  function measureTextClusters(el) {
    const boxes = [];
    const range = document.createRange();
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walk.nextNode())) {
      if (!node.nodeValue || !node.nodeValue.trim()) continue;
      const p = node.parentElement;
      if (!p || p.closest('button, [hidden]')) continue;
      range.selectNodeContents(node);
      const rects = range.getClientRects();
      for (const r of rects) {
        if (r.width > 4 && r.height > 4) boxes.push(r);
      }
    }
    if (!boxes.length) {
      const r = el.getBoundingClientRect();
      if (r.width > 8 && r.height > 8) boxes.push(r);
    }
    boxes.sort((a, b) => a.top - b.top);
    const clusters = [];
    for (const r of boxes) {
      const last = clusters[clusters.length - 1];
      if (last && (r.top - last.bottom) < 26 && r.left < last.right + 36 && last.left < r.right + 36) {
        last.left = Math.min(last.left, r.left);
        last.right = Math.max(last.right, r.right);
        last.bottom = Math.max(last.bottom, r.bottom);
      } else {
        clusters.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom });
      }
    }
    return clusters;
  }

  function collectEllipses() {
    const els = new Set();
    TARGET_SELECTORS.forEach((sel) => document.querySelectorAll(sel).forEach((el) => els.add(el)));
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const out = [];
    els.forEach((el) => {
      if (el.closest('[hidden]')) return;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return;
      if (el.tagName === 'A' || el.tagName === 'BUTTON') return; // links/chips have their own hit boxes
      const r = el.getBoundingClientRect();
      if (r.width < 10 || r.height < 8) return;
      measureTextClusters(el).forEach((c) => {
        const w = c.right - c.left;
        const h = c.bottom - c.top;
        const cx = (c.left + c.right) / 2;
        const cy = (c.top + c.bottom) / 2 + scrollY;
        // Compact soft feather: gears stay at full strength right outside the text footprint
        const rx = Math.max(48, w * 0.5 + 38);
        const ry = Math.max(32, h * 0.5 + 26);
        out.push({ cx, cy, rx, ry });
      });
    });
    return out;
  }

  function redraw() {
    rafId = 0;
    ensureLayer();
    const vw = Math.max(1, window.innerWidth);
    const docH = Math.max(document.documentElement.scrollHeight, document.body ? document.body.scrollHeight : 0, vw);
    const ellipses = collectEllipses();

    // Quantized signature avoids redundant toDataURL work when nothing meaningful changed
    const sig = `${vw}x${Math.round(docH / 20)}:` + ellipses.map((e) => `${Math.round(e.cx)},${Math.round(e.cy)},${Math.round(e.rx)},${Math.round(e.ry)}`).join(';');
    if (sig === lastSig) return;
    lastSig = sig;

    layer.style.height = `${docH}px`;
    layer.style.backgroundSize = '1120px 1120px';
    layer.style.backgroundPosition = '50% 0';
    layer.style.backgroundRepeat = 'repeat';

    // Low-res mask canvas (1/4 scale): smooth gradients upsample bilinearly for free
    const S = 0.25;
    const mw = Math.max(1, Math.ceil(vw * S));
    const mh = Math.min(4096, Math.max(1, Math.ceil(docH * S)));
    if (maskCanvas.width !== mw || maskCanvas.height !== mh) {
      maskCanvas.width = mw;
      maskCanvas.height = mh;
    }
    mCtx.globalCompositeOperation = 'source-over';
    mCtx.clearRect(0, 0, mw, mh);
    // Mask alpha = gear opacity! White = opaque gear (1.0), dark = faint gear (never 0 -> never disappears).
    // Use luminance? CSS default mask-mode for image is 'match-source' -> alpha for PNG.
    // To avoid overlaps compounding below floor, use alpha=1 everywhere and destination-out with capped fill?
    // Instead draw on black background and paint radial gradients toward target floor color (gray), with lighter-wins:
    // Simplest & exact: fill white (gear opacity 1), draw radial gradient from rgba(0,0,0,0.62) (=> opacity 0.38 at center)
    // using 'source-over' won't go below 0.38 * base if overlaps, so clamp by compositing onto opaque white:
    // Use globalCompositeOperation='source-atop' over opaque white + radial gradients? Overlaps reduce further.
    // Solution: fill opaque white, draw each radial gradient with alpha peak 0.62 on a TEMP 1-color layer per cluster? Too slow.
    // Exact & fast: fill solid rgb(97,97,97) (gear opacity = 97/255 = 0.38!) everywhere, then use 'lighten' composite
    // to paint radial gradients rising to white (rgb 255)! 'lighten' takes MAX per pixel -> overlaps NEVER go below 0.38!
    mCtx.fillStyle = 'rgb(62,62,62)';
    mCtx.fillRect(0, 0, mw, mh);

    // 'lighten' blends by MAX(R,G,B) in non-premultiplied color: opaque gray -> white radial gradient works perfectly.
    mCtx.globalCompositeOperation = 'lighten';
    // Side corridors (outside the central 1180px content column) NEVER get attenuated:
    // clip attenuation strictly to [centerX - 590, centerX + 590] (on 1440px: x in [130, 1310]),
    // and also paint an extra corridor-boost band outside content so side gears show at 100% strength.
    const contentHalf = Math.min(vw * 0.46, 590);
    const contentLeft = vw / 2 - contentHalf;
    const contentRight = vw / 2 + contentHalf;
    mCtx.save();
    mCtx.beginPath();
    mCtx.rect(contentLeft * S, 0, (contentRight - contentLeft) * S, mh);
    mCtx.clip();
    ellipses.forEach(({ cx, cy, rx, ry }) => {
      const effRx = Math.min(rx, contentHalf - 8);
      mCtx.save();
      mCtx.translate(cx * S, cy * S);
      mCtx.scale(effRx * S, ry * S);
      const g = mCtx.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, 'rgb(255,255,255)');
      g.addColorStop(0.50, 'rgb(255,255,255)');
      g.addColorStop(0.72, 'rgb(180,180,180)');
      g.addColorStop(0.90, 'rgb(92,92,92)');
      g.addColorStop(1, 'rgb(62,62,62)');
      mCtx.fillStyle = g;
      mCtx.beginPath();
      mCtx.arc(0, 0, 1, 0, Math.PI * 2);
      mCtx.fill();
      mCtx.restore();
    });
    mCtx.restore();

    // Outside content column, ramp mask back to pure white (opacity 1.0 -> full crisp side gears)
    mCtx.globalCompositeOperation = 'source-over';
    mCtx.fillStyle = '#ffffff';
    mCtx.fillRect(0, 0, contentLeft * S, mh);
    mCtx.fillRect(contentRight * S, 0, (vw - contentRight) * S + 2, mh);
    mCtx.globalCompositeOperation = 'lighten';
    mCtx.globalCompositeOperation = 'source-over';

    // Soft pass for headings: gears remain visible behind titles at gentle watermark level (never 0)
    const headingEls = document.querySelectorAll(
      '.work-hero h1, .work-headline, main .section-heading h2, .packages-hero h1, .catalog-heading h2, .compare-hero h1, .docs-hero h1, .guide-hero h1, .blog-hero h1, main .work-start > h2, .pair-intro h2, .work-mobile-copy h2'
    );
    headingEls.forEach((el) => {
      if (el.closest('[hidden]')) return;
      const r = el.getBoundingClientRect();
      if (r.width < 12 || r.height < 8 || getComputedStyle(el).display === 'none') return;
      const w = r.width, h = r.height;
      const cx = r.left + w / 2;
      const cy = r.top + window.scrollY + h / 2;
      const rx = Math.min(w * 0.5 + 18, vw * 0.45);
      const ry = h * 0.5 + 14;
      mCtx.save();
      mCtx.translate(cx * S, cy * S);
      mCtx.scale(rx * S, ry * S);
      mCtx.globalCompositeOperation = 'source-over';
      const g = mCtx.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, 'rgb(140,140,140)');
      g.addColorStop(0.64, 'rgb(140,140,140)');
      g.addColorStop(0.86, 'rgb(206,206,206)');
      g.addColorStop(1, 'rgb(255,255,255)');
      mCtx.fillStyle = g;
      mCtx.beginPath();
      mCtx.arc(0, 0, 1, 0, Math.PI * 2);
      mCtx.fill();
      mCtx.restore();
    });

    // Hero main title: dedicated circular/elliptical aperture centered on the H1 line so the focal gear
    // behind it reads evenly as a soft watermark (~0.27 opacity), with surrounding gears crisp (alpha 1.0).
    const heroTitle = document.querySelector('.hero > .hero-title-rules');
    if (heroTitle) {
      const hr = heroTitle.getBoundingClientRect();
      const h1 = heroTitle.querySelector('h1');
      const tr = h1 ? h1.getBoundingClientRect() : hr;
      const cy = tr.top + window.scrollY + tr.height / 2;
      const rx = Math.max(170, Math.min(tr.width * 0.52, 340));
      const ry = Math.max(76, tr.height * 1.05);
      mCtx.save();
      mCtx.globalCompositeOperation = 'source-over';
      mCtx.translate((hr.left + hr.width / 2) * S, cy * S);
      mCtx.scale(rx * S, ry * S);
      const g = mCtx.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, 'rgb(70,70,70)');
      g.addColorStop(0.58, 'rgb(70,70,70)');
      g.addColorStop(0.82, 'rgb(150,150,150)');
      g.addColorStop(1, 'rgb(255,255,255)');
      mCtx.fillStyle = g;
      mCtx.beginPath();
      mCtx.arc(0, 0, 1, 0, Math.PI * 2);
      mCtx.fill();
      mCtx.restore();
    }

    // Convert luminance to alpha by encoding gray into alpha channel via 'luminosity'? No: use getImageData (tiny 390/4 x 5000/4 = 125k pixels -> <1ms)
    const img = mCtx.getImageData(0, 0, mw, mh);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const a = d[i]; // r == g == b
      d[i] = 20; d[i + 1] = 20; d[i + 2] = 20; // black RGB so alpha channel directly stores gear opacity
      d[i + 3] = a;
    }
    mCtx.putImageData(img, 0, 0);

    const url = maskCanvas.toDataURL('image/png');
    layer.style.webkitMaskImage = `url("${url}")`;
    layer.style.maskImage = `url("${url}")`;
    layer.style.webkitMaskSize = `${vw}px ${docH}px`;
    layer.style.maskSize = `${vw}px ${docH}px`;
    layer.style.webkitMaskRepeat = 'no-repeat';
    layer.style.maskRepeat = 'no-repeat';
    layer.style.webkitMaskPosition = '0 0';
    layer.style.maskPosition = '0 0';
  }

  function schedule() {
    if (rafId) return;
    rafId = requestAnimationFrame(redraw);
  }

  function boot() {
    // Extract gear URL from CSS before hiding body background-image
    const bi = getComputedStyle(document.body).backgroundImage;
    const urls = bi.match(/url\((?:"[^"]*"|'[^']*'|[^)]*)\)/g) || [];
    const found = urls.find((u) => u.length > 5000 || u.includes('gears-sparse-tile')) || urls[0];
    if (found) {
      ensureLayer().style.backgroundImage = found;
    }
    document.body.classList.add('gear-mask-active');
    lastSig = '';
    schedule();

    window.addEventListener('resize', () => { lastSig = ''; schedule(); }, { passive: true });
    window.addEventListener('load', () => { lastSig = ''; schedule(); }, { once: true });
    document.addEventListener('click', () => setTimeout(() => { lastSig = ''; schedule(); }, 180), { passive: true });
    document.addEventListener('change', () => { lastSig = ''; schedule(); }, { passive: true });
    if (window.ResizeObserver) {
      let lastH = document.documentElement.scrollHeight;
      const ro = new ResizeObserver(() => {
        const h = document.documentElement.scrollHeight;
        if (Math.abs(h - lastH) > 16) { lastH = h; lastSig = ''; schedule(); }
      });
      ro.observe(document.body);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
