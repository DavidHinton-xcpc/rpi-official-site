/* Gear field enhancer: hydrates prerendered gears immediately; downloads compact geometry JSON ONLY after window load + idle.
 * Also strictly clamps gear layer height to the bottom of the black footer so background decorations never push out a blank page below it.
 */
(function () {
  function markTransitionsReady() {
    var layer = document.getElementById('gear-background-layer');
    if (layer && !layer.classList.contains('gear-transitions-on')) {
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { layer.classList.add('gear-transitions-on'); });
      });
    }
  }
  function loadDataAndExtend() {
    var run = function () {
      fetch('./data/gear-bands.json?v=zed-eng-r35')
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) {
          if (!data) return;
          window.RPI_GEAR_LAYOUT = data;
          (function initGearBoot() {

  var L = window.RPI_GEAR_LAYOUT;
  var doc = document;
  var root = doc.documentElement;

  // ---------- 1. Synchronous first-paint text (same dictionary values as i18n.js) ----------
  var locale = window.__RPI_BOOT_LOCALE__;
  if (locale !== 'en' && locale !== 'zh') {
    try {
      var qm = window.location.search.match(/[?&]lang=(zh|en)(?:&|$)/);
      if (qm) locale = qm[1];
      if (!locale) {
        var st = window.localStorage.getItem('rpi-locale');
        if (st === 'en' || st === 'zh') locale = st;
      }
    } catch (e) {}
  }
  if (!locale) locale = (navigator.language || '').toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en';
  window.__RPI_BOOT_LOCALE__ = locale;
  root.lang = locale === 'en' ? 'en' : 'zh-CN';

  var bootTexts = window.RPI_BOOT_TEXTS || {};
  var dict = (bootTexts[locale]) || {};
  function paintBootTexts() {
    var nodes = doc.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var v = dict[el.getAttribute('data-i18n')];
      if (v !== undefined && el.textContent !== v) el.textContent = v;
    }
    var htmlNodes = doc.querySelectorAll('[data-i18n-html]');
    for (var j = 0; j < htmlNodes.length; j++) {
      var h = htmlNodes[j];
      var hv = dict[h.getAttribute('data-i18n-html')];
      if (hv !== undefined) {
        var html = hv.replace(/\n/g, '<br />');
        if (h.getAttribute('data-i18n-last') !== html) {
          h.innerHTML = html;
          h.setAttribute('data-i18n-last', html);
        }
      }
    }
    var btns = doc.querySelectorAll('[data-language-toggle]');
    for (var k = 0; k < btns.length; k++) btns[k].textContent = locale === 'en' ? '中' : 'EN';
  }
  if (L && dict && Object.keys(dict).length) paintBootTexts();

  // Also tell i18n.js not to re-write data-i18n-html elements whose HTML we already set identically
  if (L) {
    var initHtmls = doc.querySelectorAll('[data-i18n-html]');
    // i18n.js applyUi checks dataset.lastI18nHtml; mark those values as already applied
    // (we set via setAttribute above; also mirror into dataset property for direct comparison)
    for (var m0 = 0; m0 < initHtmls.length; m0++) {
      var he = initHtmls[m0];
      var hk = he.getAttribute('data-i18n-html');
      if (dict[hk] !== undefined) he.dataset.lastI18nHtml = dict[hk].replace(/\n/g, '<br />');
    }
  }

  if (!L || !L.d || !L.d.length) return;

  // ---------- 2. Gear layout & opacity model (one opacity per gear, never internal gradient) ----------
  var PRIORITY_SELECTORS = [
    '.hero > .hero-eyebrow-row', '.hero > .hero-title-rules', '.hero > .hero-lede', '.hero > .hero-meta',
    '.work-hero .work-status', '.work-hero .work-copy > h1', '.work-hero .work-copy > .work-headline',
    '.work-hero .work-lede', '.work-hero .work-platforms', '.section-heading', '.catalog-heading',
    '.packages-hero > .eyebrow', '.packages-hero > h1', '.packages-hero > p',
    '.compare-hero > .eyebrow', '.compare-hero > h1', '.compare-hero > p',
    '.docs-hero > .eyebrow', '.docs-hero > h1', '.docs-hero > p',
    '.guide-hero > .eyebrow', '.guide-hero > h1', '.guide-hero > p',
    '.blog-hero > .eyebrow', '.blog-hero > h1', '.blog-hero > p',
    'main .work-start > h2', 'main .work-start > p', '.pair-intro', '.work-mobile-copy',
    'main h2', 'main h3', 'main .eyebrow', 'main .caption', 'main figcaption', '.work-roam-note',
  ];
  var BODY_SELECTORS = [
    'main p', 'main li', '.benchmark-note', 'main .catalog-meta', 'main #catalog-tag-label',
    'main .crate-note', 'main .performance-note', 'main .performance-versions',
    'main .performance-scope', 'main .performance-sources', 'main .compare-note',
    'main .compare-footnote', 'main .donation-note', 'main .submission-note',
    'main .plugin-detail-status', 'main .work-devices figcaption',
  ];

  // Side corridors softened (max 0.56, min tier unchanged at 0.26).
  // Center ornament gears sit near centerCap (0.22 max unchanged) so cutout patterns read richer in text band.
  var ALPHA = {
    centerUniform: 0.22, // Center text band: EVERY gear renders whole at uniform 0.22 opacity
    centerCap: 0.22,
    mobileCenter: 0.2,   // Mobile center uniform opacity 0.20
    sideHigh: 0.36,      // Narrow opacity range [0.28 .. 0.36]: max/min = 1.29x (minimal transparency spread)
    sideMid: 0.32,
    sideLow: 0.3,
    sideGhost: 0.28,
  };

  var layer = doc.getElementById('gear-background-layer');
  if (!layer) {
    layer = doc.createElement('div');
    layer.id = 'gear-background-layer';
    layer.setAttribute('aria-hidden', 'true');
    doc.body.insertBefore(layer, doc.body.firstChild);
  }
  root.classList.add('gears-booted');
  doc.body.classList.add('gear-mask-active');

  var nodes = []; // { el, cx, cy, r, intrinsic, kind }
  var placedPoints = [];
  var lastVw = Math.max(1, window.innerWidth);

  function hydratePrerendered() {
    var existing = layer.querySelectorAll('svg.bg-gear-pre');
    var defsSvg = layer.querySelector('.bg-gear-defs');
    for (var i = 0; i < existing.length; i++) {
      var el = existing[i];
      if (el.dataset.hydrated) continue;
      if (getComputedStyle(el).display === 'none') continue;
      el.dataset.hydrated = '1';
      var r = el.getBoundingClientRect();
      // Measure document-space center from current layout
      var cy = r.top + window.scrollY + r.height / 2;
      var cx = r.left + r.width / 2;
      // Recover radius from viewBox
      var vb = (el.getAttribute('viewBox') || '0 0 100 100').split(' ').map(Number);
      var rad = (vb[2] || 100) / 2 - 8;
      var op = parseFloat(el.style.opacity || '0.2');
      var intr = parseFloat(el.getAttribute('data-intr') || (op >= 0.4 ? '0.95' : '0.3'));
      nodes.push({ el: el, cx: cx, cy: cy, r: rad, intrinsic: intr, kind: el.dataset.kind || 'center', applied: op, prerendered: true });
      placedPoints.push({ cx: cx, cy: cy, r: rad, pre: true });
    }
  }

  function measureContentSpan(vw) {
    var left = vw * 0.135, right = vw * 0.865;
    var probes = doc.querySelectorAll('.hero .hero-stage, .section-heading, .why-grid, .package-grid, .work-hero-grid, .submission-layout, main .card, main article');
    var bestL = Infinity, bestR = -Infinity;
    for (var i = 0; i < probes.length; i++) {
      var el = probes[i];
      if (getComputedStyle(el).display === 'none') continue;
      var r = el.getBoundingClientRect();
      if (r.width > vw * 0.55 && r.width < vw * 0.95) {
        if (r.left < bestL) bestL = r.left;
        if (r.right > bestR) bestR = r.right;
      }
    }
    if (bestL < Infinity && bestR > bestL) { left = bestL; right = bestR; }
    return { left: left, right: right };
  }

  function isOpaqueSurfaceBlocked(el) {
    if (el.closest('a, button, [hidden], .topbar, .hero-stage, .entrance-card, .package-card, .work-frame, .work-stage, dialog, [role="dialog"]')) return true;
    var p = el.parentElement, hops = 0;
    while (p && p !== doc.body && hops < 7) {
      var bg = getComputedStyle(p).backgroundColor;
      if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') {
        var mm = bg.match(/rgba?\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+(?:\s*,\s*([\d.]+))?\s*\)/);
        var a = mm && mm[1] !== undefined ? parseFloat(mm[1]) : 1;
        if (a >= 0.92) return true;
      }
      p = p.parentElement; hops++;
    }
    return false;
  }

  function collectTextRects(selectors) {
    var seen = [];
    var rects = [];
    var range = doc.createRange();
    var scrollY = window.scrollY || window.pageYOffset || 0;
    for (var s = 0; s < selectors.length; s++) {
      var list = doc.querySelectorAll(selectors[s]);
      for (var j = 0; j < list.length; j++) {
        var el = list[j];
        if (seen.indexOf(el) !== -1) continue;
        seen.push(el);
        if (isOpaqueSurfaceBlocked(el)) continue;
        var cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') < 0.1) continue;
        var r0 = el.getBoundingClientRect();
        if (r0.width < 6 || r0.height < 6) continue;
        if (el.tagName === 'A' || el.tagName === 'BUTTON') continue;
        var found = false;
        var walk = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
        var node;
        while ((node = walk.nextNode())) {
          if (!node.nodeValue || !node.nodeValue.trim()) continue;
          if (node.parentElement && node.parentElement.closest('a, button')) continue;
          range.selectNodeContents(node);
          var rlist = range.getClientRects();
          for (var k = 0; k < rlist.length; k++) {
            var rr = rlist[k];
            if (rr.width > 3 && rr.height > 3) {
              rects.push({ left: rr.left, right: rr.right, top: rr.top + scrollY, bottom: rr.bottom + scrollY });
              found = true;
            }
          }
        }
        if (!found) rects.push({ left: r0.left, right: r0.right, top: r0.top + scrollY, bottom: r0.bottom + scrollY });
      }
    }
    return rects;
  }

  function bucketRects(rects) {
    var B = 120, map = {};
    for (var i = 0; i < rects.length; i++) {
      var r = rects[i];
      var b0 = Math.floor(r.top / B) - 1, b1 = Math.floor(r.bottom / B) + 1;
      for (var b = b0; b <= b1; b++) {
        if (!map[b]) map[b] = [];
        map[b].push(r);
      }
    }
    return { map: map, B: B };
  }

  function nearestRects(bucket, cy) {
    var b = Math.floor(cy / bucket.B), out = [];
    for (var k = b - 1; k <= b + 1; k++) {
      var arr = bucket.map[k];
      if (arr) out = out.concat(arr);
    }
    return out;
  }

  function circleHitsRect(cx, cy, r, rc, padX, padY) {
    var nx = Math.max(rc.left - padX, Math.min(cx, rc.right + padX));
    var ny = Math.max(rc.top - padY, Math.min(cy, rc.bottom + padY));
    var dx = cx - nx, dy = cy - ny;
    return dx * dx + dy * dy <= r * r;
  }

  function sideBase(alpha) {
    if (alpha >= 0.9) return ALPHA.sideHigh;
    if (alpha >= 0.5) return ALPHA.sideMid;
    if (alpha >= 0.4) return ALPHA.sideLow;
    return ALPHA.sideGhost;
  }

  function computeOpacity(g, prioB, bodyB, left, right) {
    // Determine whether the gear belongs to the central column (not side corridor)
    var cx = g.cx;
    // A gear belongs to the side corridor if its class/placement is side AND it is not deep inside the central text column.
    // Use a stable band boundary anchored to viewport center so prerendered & live values agree across font loads.
    var vw = window.innerWidth || 1440;
    var inCenterColumn = (cx > vw * 0.18 && cx < vw * 0.82);
    if (g.kind === 'center' || (g.kind !== 'side' && inCenterColumn)) {
      // Whole-gear, continuous faint rendering so circles never break apart around text lines
      if (window.innerWidth < 768) return ALPHA.mobileCenter;
      return ALPHA.centerUniform;
    }
    // Side corridor gear: compressed range [0.30 .. 0.44], overall lighter than previous [0.26 .. 0.60]
    if (g.intrinsic >= 0.9) return ALPHA.sideHigh;
    if (g.intrinsic >= 0.5) return ALPHA.sideMid;
    if (g.intrinsic >= 0.4) return ALPHA.sideLow;
    return ALPHA.sideGhost;
  }

  function getFooterBottomDoc() {
    var footer = doc.querySelector('footer.footer');
    if (footer) {
      var fr = footer.getBoundingClientRect();
      return fr.bottom + (window.scrollY || window.pageYOffset || 0);
    }
    return Math.max(root.scrollHeight, doc.body ? doc.body.offsetHeight : 0);
  }
  function ensureNodesUpTo(docH, vw) {
    hydratePrerendered();
    // Avoid duplicating gears near already placed prerendered ones (within +-40px vertical proximity)
    var periodY = L.p || 1680;
    var cands = [];
    // Start extension below the prerendered region
    for (var ty = periodY; ty < docH + periodY; ty += periodY) {
      if (vw >= 900) {
        var span0 = measureContentSpan(vw);
        var lW = Math.max(0, span0.left), rW = Math.max(0, vw - span0.right);
        var lc = lW >= 110 ? Math.min(92, lW * 0.46) : lW * 0.48;
        var rc = rW >= 110 ? Math.max(vw - 92, vw - rW * 0.46) : vw - rW * 0.52;
        (L.l || []).forEach(function (g) {
          cands.push({ ti: g[0], cx: lc + g[1], cy: ty + g[2], rot: g[3], r: g[4], intrinsic: g[5], kind: 'side' });
        });
        (L.r || []).forEach(function (g) {
          cands.push({ ti: g[0], cx: rc + g[1], cy: ty + g[2], rot: g[3], r: g[4], intrinsic: g[5], kind: 'side' });
        });
      }
      if (vw < 768) {
        for (var my = ty; my < ty + periodY; my += 175) {
          var mRowIdx = Math.round(my / 175);
          var sideX = (mRowIdx % 2 === 0) ? -56 : 60;
          var cLen = L.c ? L.c.length : 1;
          var mg = (L.c && L.c.length) ? L.c[mRowIdx % cLen] : [0, 0, 0, 0, 40, 0.9];
          cands.push({ ti: mg[0], cx: vw / 2 + sideX, cy: my + (mg[2] % 50), rot: (mRowIdx * 41) % 360, r: 34, intrinsic: 0.9, kind: 'center' });
        }
      } else if (vw >= 768) {
        // Extension center rows use the SAME full-scale sizes & spacing as the prerendered first screen
        var baseRows = [78, 240, 405, 570, 735, 900];
        for (var br = 0; br < baseRows.length; br++) {
          var yBase = ty + baseRows[br];
          for (var sideIdx = 0; sideIdx < 2; sideIdx++) {
            var xOff = (sideIdx === 0) ? -220 + (br % 2) * 110 : 235 - (br % 2) * 95;
            if (L.c && L.c.length) {
              var itemC = L.c[(br * 2 + sideIdx) % L.c.length];
              cands.push({ ti: itemC[0], cx: vw / 2 + xOff, cy: yBase, rot: (br * 37 + sideIdx * 19) % 360, r: 88 + (br % 3) * 3, intrinsic: 0.9, kind: 'center' });
            }
          }
        }
      }
    }

    var fresh = [];
    var spanF = measureContentSpan(vw);
    var prioRectsAll = collectTextRects(PRIORITY_SELECTORS);
    var bodyRectsAll = collectTextRects(BODY_SELECTORS);
    var sorted = cands.sort(function (a, b) {
      if ((a.kind === 'side') !== (b.kind === 'side')) return b.kind === 'side' ? 1 : -1;
      // Prefer primary center candidate then gap candidates in deterministic order
      return (a.rot - b.rot);
    });
    for (var i = 0; i < sorted.length; i++) {
      var p = sorted[i];
      if (p.cy < -p.r || p.cy - p.r > docH - 50) continue;
      // For center ornament candidates, require the gear not to sit on text (so it shows its pattern!)
      // To avoid placing 9 copies of the same slot, cap density via vertical spacing check against accepted fresh center items.
      // Center ornaments render at uniform 0.13 regardless of text overlap (complete, unbroken wheels).
      var cxOk = true;
      for (var k = 0; k < placedPoints.length; k++) {
        var q = placedPoints[k];
        var dx = p.cx - q.cx, dy = p.cy - q.cy;
        var factor = (p.kind === 'center' && q.kind === 'center') ? 1.1 : ((p.kind !== q.kind) ? 0.98 : 0.78);
        var lim = factor * (p.r + q.r);
        if (dx * dx + dy * dy < lim * lim) { cxOk = false; break; }
      }
      if (cxOk) {
        placedPoints.push({ cx: p.cx, cy: p.cy, r: p.r });
        fresh.push(p);
      }
    }
    if (!fresh.length) return;

    // Ensure a shared <defs> block exists for extension nodes
    var defsSvg = layer.querySelector('.bg-gear-defs');
    if (!defsSvg) {
      defsSvg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
      defsSvg.setAttribute('class', 'bg-gear-defs');
      defsSvg.setAttribute('aria-hidden', 'true');
      defsSvg.setAttribute('width', '0');
      defsSvg.setAttribute('height', '0');
      defsSvg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
      var defsEl = doc.createElementNS('http://www.w3.org/2000/svg', 'defs');
      for (var t = 0; t < L.d.length; t++) {
        var pd = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
        pd.setAttribute('id', 'gg' + t);
        pd.setAttribute('d', L.d[t]);
        defsEl.appendChild(pd);
      }
      defsSvg.appendChild(defsEl);
      layer.insertBefore(defsSvg, layer.firstChild);
    } else {
      // Ensure missing defs are appended (extension may reference types not in initial pre-render subset)
      var existingIds = {};
      var eps = defsSvg.querySelectorAll('path[id]');
      for (var e0 = 0; e0 < eps.length; e0++) existingIds[eps[e0].getAttribute('id')] = true;
      for (var t2 = 0; t2 < L.d.length; t2++) {
        if (existingIds['gg' + t2]) continue;
        var pd2 = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
        pd2.setAttribute('id', 'gg' + t2);
        pd2.setAttribute('d', L.d[t2]);
        defsSvg.firstChild.appendChild(pd2);
      }
    }

    var prioB = bucketRects(collectTextRects(PRIORITY_SELECTORS));
    var bodyB = bucketRects(collectTextRects(BODY_SELECTORS));
    var span = measureContentSpan(vw);
    var frag = doc.createDocumentFragment();
    var ns = 'http://www.w3.org/2000/svg';
    for (var f = 0; f < fresh.length; f++) {
      var m = fresh[f];
      var targetR = m.r;
      var tr = (L.t && L.t[m.ti]) ? L.t[m.ti] : targetR;
      var sc = Math.round((targetR / tr) * 10000) / 10000;
      var R = targetR + 10;
      var svg = doc.createElementNS(ns, 'svg');
      svg.setAttribute('class', 'bg-gear');
      svg.setAttribute('data-gear', '1');
      svg.setAttribute('data-kind', m.kind);
      svg.setAttribute('viewBox', (-R) + ' ' + (-R) + ' ' + (2 * R) + ' ' + (2 * R));
      svg.setAttribute('width', String(Math.round(2 * R)));
      svg.setAttribute('height', String(Math.round(2 * R)));
      svg.setAttribute('aria-hidden', 'true');
      svg.style.left = (m.cx - R).toFixed(1) + 'px';
      svg.style.top = (m.cy - R).toFixed(1) + 'px';
      svg.style.overflow = 'visible';
      var grp = doc.createElementNS(ns, 'g');
      grp.setAttribute('transform', 'scale(' + sc + ')');
      var use = doc.createElementNS(ns, 'use');
      use.setAttribute('href', '#gg' + m.ti);
      use.setAttribute('transform', 'rotate(' + m.rot + ')');
      grp.appendChild(use);
      svg.appendChild(grp);
      var rec = { el: svg, cx: m.cx, cy: m.cy, r: m.r, intrinsic: m.intrinsic, kind: m.kind };
      var op = computeOpacity(rec, prioB, bodyB, span.left, span.right);
      svg.style.opacity = String(op);
      rec.applied = op;
      nodes.push(rec);
      frag.appendChild(svg);
    }
    layer.appendChild(frag);
  }

  // Adjust opacities in place ONLY (never remove/reposition existing gears -> zero visual jump)
  function refreshOpacities() {
    if (!nodes.length) return;
    var vw = Math.max(1, window.innerWidth);
    var docH = Math.max(root.scrollHeight, doc.body ? doc.body.scrollHeight : 0, vw);
    var span = measureContentSpan(vw);
    var prioB = bucketRects(collectTextRects(PRIORITY_SELECTORS));
    var bodyB = bucketRects(collectTextRects(BODY_SELECTORS));
    for (var i = 0; i < nodes.length; i++) {
      var g = nodes[i];
      if (g.prerendered) {
        var br = g.el.getBoundingClientRect();
        g.cx = br.left + br.width / 2;
        g.cy = br.top + (window.scrollY || window.pageYOffset || 0) + br.height / 2;
      }
      var a = computeOpacity(g, prioB, bodyB, span.left, span.right);
      if (g.applied !== a) {
        g.el.style.opacity = String(a);
        g.applied = a;
      }
    }
  }

  // Hydrate prerendered above-the-fold gears immediately (zero network, zero rebuild).
  hydratePrerendered();
  refreshOpacities();
  // Build remaining below-the-fold gears deferred to idle time and bounded strictly to footer bottom.
  var extendBelowFold = function () {
    var cb = getFooterBottomDoc();
    ensureNodesUpTo(cb, Math.max(1, window.innerWidth));
  };

  // Subsequent updates: smooth opacity transitions enabled only AFTER first paint (class added on next frame)
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      layer.classList.add('gear-transitions-on');
      extendBelowFold();
      refreshOpacities();
    });
  });

  var debounceTimer = 0;
  function scheduleSoftUpdate() {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(function () {
      var vw = Math.max(1, window.innerWidth);
      lastVw = vw;
      ensureNodesUpTo(Math.max(root.scrollHeight, window.innerHeight), vw);
      refreshOpacities();
    }, 140);
  }

  window.addEventListener('resize', scheduleSoftUpdate, { passive: true });
  window.addEventListener('load', scheduleSoftUpdate, { once: true });
  doc.addEventListener('click', function () { setTimeout(scheduleSoftUpdate, 160); }, { passive: true });
  doc.addEventListener('change', function () { setTimeout(scheduleSoftUpdate, 120); }, { passive: true });
  if (doc.fonts) {
    if (doc.fonts.ready) doc.fonts.ready.then(function () { setTimeout(scheduleSoftUpdate, 30); }).catch(function () {});
    if (doc.fonts.addEventListener) doc.fonts.addEventListener('loadingdone', function () { setTimeout(scheduleSoftUpdate, 30); });
  }
  if (window.ResizeObserver) {
    var lastH = getFooterBottomDoc();
    var ro = new ResizeObserver(function () {
      var h = getFooterBottomDoc();
      if (Math.abs(h - lastH) > 24) { lastH = h; scheduleSoftUpdate(); }
    });
    var shellEl = doc.querySelector('.site-shell');
    if (shellEl) ro.observe(shellEl);
  }
  // React to language switches (EN <-> ZH button click or html[lang] attribute change)
  if (window.MutationObserver) {
    var langObs = new MutationObserver(function () { setTimeout(scheduleSoftUpdate, 60); });
    langObs.observe(root, { attributes: true, attributeFilter: ['lang'] });
  }
          })();
        })
        .catch(function () {});
    };
    setTimeout(function () {
      if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 2500 });
      else run();
    }, 150);
  }
  markTransitionsReady();
  if (document.readyState === 'complete') loadDataAndExtend();
  else window.addEventListener('load', loadDataAndExtend, { once: true });
})();
