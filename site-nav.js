// Build the mobile menu from .desktop-nav and handle sticky-header elevation.
// Loaded with `defer` on every page before page modules run, so i18n.js updates
// labels inside both menus from the same data-i18n attributes.
(() => {
  const header = document.querySelector('.topbar');
  const toggle = document.querySelector('[data-menu-toggle]');
  const desktopNav = document.querySelector('.desktop-nav');

  if (header) {
    const updateSticky = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
    window.addEventListener('scroll', updateSticky, { passive: true });
    updateSticky();
  }

  if (!header || !toggle || !desktopNav || document.querySelector('.mobile-menu')) return;

  const menu = desktopNav.cloneNode(true);
  menu.className = 'mobile-menu';
  menu.id = 'mobile-menu';
  menu.removeAttribute('aria-label');
  header.after(menu);
  toggle.setAttribute('aria-controls', menu.id);

  function setOpen(open) {
    toggle.setAttribute('aria-expanded', String(open));
    menu.classList.toggle('is-open', open);
  }

  toggle.addEventListener('click', () => {
    setOpen(toggle.getAttribute('aria-expanded') !== 'true');
  });
  document.addEventListener('click', (event) => {
    if (!header.contains(event.target) && !menu.contains(event.target)) setOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.classList.contains('is-open')) {
      setOpen(false);
      toggle.focus();
    }
  });
  window.matchMedia('(max-width: 1024px)').addEventListener('change', (event) => {
    if (!event.matches) setOpen(false);
  });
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

/* r25: Soft paper-white radial halos painted as multiple backgrounds ABOVE the gear tile on body.
 * Each halo is sized from ACTUAL text line boxes (Range.getClientRects), NOT container width,
 * so two-column headings and full-width title rules never blanket-wash the side corridors.
 * Background painting order guarantees halos sit above gears and BELOW all DOM text/cards/dividers. */
(function initGearCopyHalos() {
  const CONTAINER_SELECTORS = [
    '.work-nav a',
    '.hero > .hero-eyebrow-row',
    '.hero > .hero-title-rules',
    '.hero > .hero-lede',
    '.hero > .hero-meta',
    '.benchmark-note',
    'main .section-heading',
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
    '.work-hero .work-copy > h1',
    '.work-hero .work-copy > .work-headline',
    '.work-hero .work-copy > .work-lede',
    '.work-hero .work-copy > .work-platforms',
    '.work-mobile-copy',
    '.work-devices figcaption',
    '.pair-intro',
    '.work-roam-note',
    'main .work-start > h2',
    '.packages-hero > .eyebrow',
    '.packages-hero > h1',
    '.packages-hero > p',
    '.compare-hero > .eyebrow',
    '.compare-hero > h1',
    '.compare-hero > p',
    '.docs-hero > .eyebrow',
    '.docs-hero > h1',
    '.docs-hero > p',
    '.guide-hero > .eyebrow',
    '.guide-hero > h1',
    '.guide-hero > p',
    '.blog-hero > .eyebrow',
    '.blog-hero > h1',
    '.blog-hero > p',
    '.docs-hero > p',
    'main .catalog-meta',
    'main #catalog-tag-label',
    'main [data-interface-note]',
  ];

  let gearLayerCss = null;
  function getGearLayerCss() {
    if (gearLayerCss) return gearLayerCss;
    const bi = getComputedStyle(document.body).backgroundImage;
    const urls = bi.match(/url\((?:"[^"]*"|'[^']*'|[^)]*)\)/g) || [];
    const found = urls.find((u) => u.length > 5000 || u.includes('gears-sparse-tile')) || urls[0];
    if (found && found.includes('data:image/svg+xml')) {
      gearLayerCss = found;
      return gearLayerCss;
    }
    return null;
  }

  // Measure actual text glyph boxes, grouped by proximity so one text block gets ONE compact ellipse
  function measureTextClusters(el) {
    const boxes = [];
    const range = document.createRange();
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walk.nextNode())) {
      if (!node.nodeValue || !node.nodeValue.trim()) continue;
      const p = node.parentElement;
      if (!p || p.closest('button, code, [hidden]')) continue;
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
    // Group lines that belong to the same heading/paragraph (gap < 28px vertically and overlapping horizontally)
    boxes.sort((a, b) => a.top - b.top);
    const clusters = [];
    for (const r of boxes) {
      const last = clusters[clusters.length - 1];
      if (last && (r.top - last.bottom) < 28 && r.left < last.right + 40 && last.left < r.right + 40) {
        last.left = Math.min(last.left, r.left);
        last.right = Math.max(last.right, r.right);
        last.bottom = Math.max(last.bottom, r.bottom);
      } else {
        clusters.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom });
      }
    }
    return clusters;
  }

  function applyHalos() {
    const gear = getGearLayerCss();
    if (!gear) return;
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const PAPER = '245,244,243';
    const ellipses = [];
    for (const sel of CONTAINER_SELECTORS) {
      document.querySelectorAll(sel).forEach((el) => {
        if (el.closest('[hidden]')) return;
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden') return;
        const r = el.getBoundingClientRect();
        if (r.width < 8 || r.height < 8) return;
        const clusters = measureTextClusters(el);
        clusters.forEach((c) => {
          const w = c.right - c.left;
          const h = c.bottom - c.top;
          const padX = Math.round(Math.min(72, Math.max(34, w * 0.06)));
          const padY = Math.round(Math.min(48, Math.max(26, h * 0.32)));
          const rx = Math.round(w / 2 + padX);
          const ry = Math.round(h / 2 + padY);
          // Inside fraction pCore (covers 100% of glyph extents on X and Y axes), color is 100% opaque paper.
          const pCore = Math.min(94, Math.hypot(w / (2 * rx), h / (2 * ry)) * 100);
          const span = 100 - pCore;
          const stops = `radial-gradient(closest-side, rgba(${PAPER},1) 0%, rgba(${PAPER},1) ${pCore.toFixed(1)}%, rgba(${PAPER},0.86) ${(pCore + span * 0.3).toFixed(1)}%, rgba(${PAPER},0.48) ${(pCore + span * 0.62).toFixed(1)}%, rgba(${PAPER},0.14) ${(pCore + span * 0.88).toFixed(1)}%, rgba(${PAPER},0) 100%)`;
          const cx = Math.round((c.left + c.right) / 2);
          const cy = Math.round((c.top + c.bottom) / 2 + scrollY);
          ellipses.push({ cx, cy, rx, ry, stops });
        });
      });
    }

    const bgImg = [];
    const bgRep = [];
    const bgPos = [];
    const bgSize = [];
    ellipses.forEach(({ cx, cy, rx, ry, stops }) => {
      bgImg.push(stops);
      bgRep.push('no-repeat');
      bgPos.push(`${cx - rx}px ${cy - ry}px`);
      bgSize.push(`${rx * 2}px ${ry * 2}px`);
    });
    bgImg.push(gear);
    bgRep.push('repeat');
    bgPos.push('50% 0%');
    bgSize.push('1120px 1120px');

    document.body.style.setProperty('background-image', bgImg.join(', '), 'important');
    document.body.style.setProperty('background-repeat', bgRep.join(', '), 'important');
    document.body.style.setProperty('background-position', bgPos.join(', '), 'important');
    document.body.style.setProperty('background-size', bgSize.join(', '), 'important');
  }

  let timer = null;
  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(applyHalos, 100);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyHalos);
  } else {
    applyHalos();
  }
  window.addEventListener('load', () => setTimeout(applyHalos, 200));
  window.addEventListener('resize', schedule, { passive: true });
  document.addEventListener('click', schedule, { passive: true });
  document.addEventListener('change', schedule, { passive: true });
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(schedule);
    ro.observe(document.documentElement);
  }
})();
