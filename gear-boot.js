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
      fetch('./data/gear-bands.json?v=zed-eng-r37')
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
  // ---- Visibility-aware uniform gear field (r38) ----
  // Rules preserved:
  //  - Prerendered <svg class="bg-gear-pre"> nodes are never removed, moved or reset.
  //  - Each gear is one complete closed SVG with a single style.opacity (no internal gradients/masks).
  //  - Opacity stays coupled to kind only (center uniform 0.22 / mobile 0.20, side [0.28..0.36]); size & position never change opacity.
  // Design goal: every 120px band of the page shows >=2 background gears (>=1 on narrow cards) so there are
  // no empty horizontal "cut bands" and no overcrowded clusters.

  var occluderCache = null;
  var occluderBuckets = null;
  var OC_BUCKET = 120;

  function collectOpaqueOccluders() {
    // Only opaque surfaces painted ABOVE #gear-background-layer can hide a gear (white cards, dark footer).
    // Plain text does NOT occlude gears because background gears sit behind copy at uniform light opacity.
    var rects = [];
    var all = doc.querySelectorAll('body *');
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      var tag = el.tagName;
      if (tag === 'svg' || tag === 'path' || tag === 'use' || tag === 'g' || tag === 'defs') continue;
      if (el.closest && el.closest('#gear-background-layer')) continue;
      if (el.classList && (el.classList.contains('lightbox-v2') || el.classList.contains('work-lightbox'))) continue;
      var cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      var bg = cs.backgroundColor;
      if (!bg || bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent') continue;
      var m = bg.match(/rgba?\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+(?:\s*,\s*([\d.]+))?\s*\)/);
      var a = m ? (m[1] !== undefined ? parseFloat(m[1]) : 1) : 1;
      if (a < 0.86) continue;
      // Must sit above the gear layer in stacking order
      var cur = el, above = false, hops = 0;
      while (cur && cur !== doc.body && hops < 12) {
        if (cur.classList && cur.classList.contains('site-shell')) { above = true; break; }
        if (cur.tagName === 'FOOTER' || cur.tagName === 'MAIN') { above = true; break; }
        var c = getComputedStyle(cur);
        if (c.position !== 'static' && parseInt(c.zIndex || '0', 10) >= 1) { above = true; break; }
        cur = cur.parentElement; hops++;
      }
      if (!above) continue;
      var r = el.getBoundingClientRect();
      if (r.width < 24 || r.height < 10) continue;
      var sy = window.scrollY || window.pageYOffset || 0;
      var sx = window.scrollX || window.pageXOffset || 0;
      rects.push({ l: r.left + sx, r: r.right + sx, t: r.top + sy, b: r.bottom + sy });
    }
    // Bucket occluders by 120px bands for fast lookup
    var buckets = {};
    for (var k = 0; k < rects.length; k++) {
      var rc = rects[k];
      var b0 = Math.floor(rc.t / OC_BUCKET) - 1, b1 = Math.floor(rc.b / OC_BUCKET) + 1;
      for (var bb = b0; bb <= b1; bb++) {
        if (!buckets[bb]) buckets[bb] = [];
        buckets[bb].push(rc);
      }
    }
    occluderCache = rects;
    occluderBuckets = buckets;
    return rects;
  }

  // Sample points on concentric rings inside a gear circle (strokes live on rings, not filled disk)
  function gearSampleOffsets() {
    var pts = [];
    var rings = [0.95, 0.68];
    for (var ri = 0; ri < rings.length; ri++) {
      var n = ri === 0 ? 20 : 12;
      for (var k = 0; k < n; k++) {
        var a = (k / n) * Math.PI * 2;
        pts.push([Math.cos(a) * rings[ri], Math.sin(a) * rings[ri]]);
      }
    }
    return pts;
  }
  var SAMPLE_OFF = gearSampleOffsets();

  function isPointOccluded(x, y, bucketIdx) {
    var list = occluderBuckets && occluderBuckets[bucketIdx];
    if (!list) return false;
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (x >= r.l && x <= r.r && y >= r.t && y <= r.b) return true;
    }
    return false;
  }

  function visibleRatioAt(cx, cy, r) {
    if (!occluderCache) return 1;
    var vis = 0;
    for (var i = 0; i < SAMPLE_OFF.length; i++) {
      var x = cx + SAMPLE_OFF[i][0] * r;
      var y = cy + SAMPLE_OFF[i][1] * r;
      if (!isPointOccluded(x, y, Math.floor(y / OC_BUCKET))) vis++;
    }
    return vis / SAMPLE_OFF.length;
  }

  // Count visible sample points of a placed gear that fall inside horizontal band [y0, y1]
  function visiblePtsInBand(g, y0, y1) {
    if (!occluderCache) return SAMPLE_OFF.length;
    var cnt = 0;
    for (var i = 0; i < SAMPLE_OFF.length; i++) {
      var x = g.cx + SAMPLE_OFF[i][0] * g.r;
      var y = g.cy + SAMPLE_OFF[i][1] * g.r;
      if (y >= y0 && y < y1 && !isPointOccluded(x, y, Math.floor(y / OC_BUCKET))) cnt++;
    }
    return cnt;
  }

  function collidesWithPlaced(cx, cy, r, kind) {
    for (var k = 0; k < placedPoints.length; k++) {
      var q = placedPoints[k];
      var dx = cx - q.cx, dy = cy - q.cy;
      var factor = (kind === 'center' && q.kind === 'center') ? 1.06
        : ((kind !== q.kind) ? 0.92 : 0.86);
      var lim = factor * (r + q.r);
      if (dx * dx + dy * dy < lim * lim) return true;
    }
    return false;
  }

  function pushPlacedPoint(cx, cy, r, kind) {
    placedPoints.push({ cx: cx, cy: cy, r: r, kind: kind });
  }

  function ensureNodesUpTo(docH, vw) {
    hydratePrerendered();
    collectOpaqueOccluders();

    var isMobile = vw < 768;
    var cLen = (L.c && L.c.length) ? L.c.length : 7;

    var textBucketsPrio = null, textBucketsBody = null;
    try {
      textBucketsPrio = bucketRects(collectTextRects(PRIORITY_SELECTORS)).map;
      textBucketsBody = bucketRects(collectTextRects(BODY_SELECTORS)).map;
    } catch (e0) {}

    function textOverlap(cx, cy, r) {
      var hits = 0, total = 0;
      if (!textBucketsPrio && !textBucketsBody) return 0;
      // Check ring + mid ring points against text line rects
      for (var i = 0; i < SAMPLE_OFF.length; i += 2) {
        total++;
        var x = cx + SAMPLE_OFF[i][0] * r * 0.85, y = cy + SAMPLE_OFF[i][1] * r * 0.85;
        var b = Math.floor(y / 120);
        var lists = [];
        for (var bb = b - 1; bb <= b + 1; bb++) {
          if (textBucketsPrio && textBucketsPrio[bb]) lists.push(textBucketsPrio[bb]);
          if (textBucketsBody && textBucketsBody[bb]) lists.push(textBucketsBody[bb]);
        }
        var hit = false;
        for (var li = 0; li < lists.length && !hit; li++) {
          var arr = lists[li];
          for (var j = 0; j < arr.length; j++) {
            var rc = arr[j];
            if (x >= rc.left - 6 && x <= rc.right + 6 && y >= rc.top - 3 && y <= rc.bottom + 3) { hit = true; break; }
          }
        }
        if (hit) hits++;
      }
      return total ? hits / total : 0;
    }

    function collides(cx, cy, r, kind, relax) {
      var relaxF = relax ? 0.86 : 1.0;
      for (var k = 0; k < placedPoints.length; k++) {
        var q = placedPoints[k];
        var dx = cx - q.cx, dy = cy - q.cy;
        // No big-gear-on-big-gear overlaps: clean separation so silhouettes read clearly
        var base = (kind === 'center' && q.kind === 'center') ? 1.06
          : (kind === 'side' && q.kind === 'side' ? 1.06 : 0.92);
        var lim = base * relaxF * (r + q.r);
        if (dx * dx + dy * dy < lim * lim) return true;
      }
      return false;
    }

    function accept(p, list) {
      placedPoints.push({ cx: p.cx, cy: p.cy, r: p.r, kind: p.kind });
      list.push(p);
    }

    var fresh = [];

    // 1. Side corridors (desktop / landscape tablet >= 900px):
    //    Steady chain every ~236px along each edge so wide cards never create long empty bands.
    //    Outer lane carries full-size wheels (r 90..104); inner lane carries smaller accent wheels (r 50..58).
    if (vw >= 900) {
      var sp = measureContentSpan(vw);
      // Anchor outer lane to viewport edge corridors (matches prerender lc/rc exactly),
      // inner accent lane stays strictly OUTSIDE the content column so it never stacks onto center gears.
      var lcBase = sp.left >= 110 ? Math.min(92, sp.left * 0.46) : Math.max(48, sp.left * 0.48);
      var rcBase = vw - lcBase;
      var lanesL = [lcBase, Math.min(sp.left - 62, lcBase + 74)];
      var lanesR = [rcBase, Math.max(sp.right + 62, rcBase - 74)];

      var lBand = L.l || [], rBand = R_SAFE();
      for (var i = 0, y = 24; y < docH + 80; y += 252, i++) {
        var giL = lBand.length ? lBand[i % lBand.length] : [0, 0, 0, 0, 96, 1];
        var giR = rBand.length ? rBand[i % rBand.length] : [1, 0, 0, 0, 96, 1];
        var yyL = y + (i % 2) * 16, yyR = y + ((i + 1) % 2) * 16;
        var rL = Math.min(104, giL[4] || 98), rR = Math.min(106, giR[4] || 98);
        var sL = { ti: giL[0], cx: lanesL[0], cy: yyL, r: rL, rot: (i * 23) % 360, kind: 'side', intrinsic: giL[5] };
        var sR = { ti: giR[0], cx: lanesR[0], cy: yyR, r: rR, rot: (i * 29 + 41) % 360, kind: 'side', intrinsic: giR[5] };
        if (!collides(sL.cx, sL.cy, sL.r, 'side', false) && sL.cy - sL.r < docH - 30) accept(sL, fresh);
        if (!collides(sR.cx, sR.cy, sR.r, 'side', false) && sR.cy - sR.r < docH - 30) accept(sR, fresh);
        // Smaller companion wheel between outer wheels, offset closer to content edge
        var yy2 = y + 126;
        if (yy2 < docH - 40) {
          var giL2 = lBand.length ? lBand[(i + 1) % lBand.length] : [2, 0, 0, 0, 54, 0.4];
          var giR2 = rBand.length ? rBand[(i + 1) % rBand.length] : [3, 0, 0, 0, 54, 0.4];
          var s2L = { ti: giL2[0], cx: lanesL[1], cy: yy2, r: 42 + (i % 2) * 4, rot: (i * 37 + 12) % 360, kind: 'side', intrinsic: giL2[5] };
          var s2R = { ti: giR2[0], cx: lanesR[1], cy: yy2 + 16, r: 40 + ((i + 1) % 2) * 4, rot: (i * 31 + 88) % 360, kind: 'side', intrinsic: giR2[5] };
          if (!collides(s2L.cx, s2L.cy, s2L.r, 'side', false)) accept(s2L, fresh);
          if (!collides(s2R.cx, s2R.cy, s2R.r, 'side', false)) accept(s2R, fresh);
        }
      }
    }

    function R_SAFE() { return L.r || []; }

    // 2. Interior lattice rows: ordered row-by-row (never globally re-sorted which causes vertical clumping),
    //    pick up to 2 per row on desktop, 1 on mobile, preferring candidates that peek out beside white panels.
    var slots = isMobile
      ? [-0.36, -0.22, 0.22, 0.36, -0.06, 0.08]
      : (vw >= 1200 ? [-380, -285, -190, -95, 0, 95, 190, 285, 380] : [-290, -215, -140, -65, 0, 65, 140, 215, 290]);
    var rowStep = isMobile ? 192 : 168;
    for (var cy = 96, ri = 0; cy < docH + 40; cy += rowStep, ri++) {
      var rowList = [];
      for (var si = 0; si < slots.length; si++) {
        var x = vw / 2 + slots[si] * (isMobile ? vw : Math.min(1, vw / 1440));
        var r = isMobile ? (36 + ((ri + si) % 3) * 3) : (74 + ((ri + si) % 3) * 4);
        var yy = cy + (((ri * 7 + si * 13) % 23) - 11);
        var itemC = L.c[(ri * 3 + si) % cLen];
        var vr = visibleRatioAt(x, yy, r);
        var tr = textOverlap(x, yy, r);
        rowList.push({ ti: itemC[0], cx: x, cy: yy, r: r, rot: (ri * 37 + si * 19) % 360, kind: 'center', intrinsic: 0.9, vr: vr, tr: tr, score: vr * 100 - tr * 95 });
      }
      rowList.sort(function (a, b) { return b.score - a.score; });
      var taken = 0, maxRow = isMobile ? 1 : 2;
      for (var k = 0; k < rowList.length && taken < maxRow; k++) {
        var c = rowList[k];
        if (c.cy + c.r > docH - 20) continue;
        if (c.vr < (isMobile ? 0.14 : 0.18) || c.tr > 0.55) continue;
        if (collides(c.cx, c.cy, c.r, 'center', false)) continue;
        // Ensure two in same row are horizontally well separated
        if (maxRow === 2) {
          var alreadyInRow = fresh.filter(function (f) { return f.kind === 'center' && Math.abs(f.cy - c.cy) < rowStep * 0.6; });
          var tooClose = false;
          for (var z = 0; z < alreadyInRow.length; z++) {
            if (Math.abs(alreadyInRow[z].cx - c.cx) < 210) tooClose = true;
          }
          if (tooClose) continue;
        }
        accept(c, fresh);
        taken++;
      }
    }

    // 3. Gap-repair pass: sweep a 120px-tall window every 40px; wherever fewer than 2 gears have visible strokes,
    //    place one compact gear in the least crowded visible spot (including left/right edge lanes so it is never
    //    swallowed by wide opaque cards).
    function visCountInWindow(y0, y1) {
      var n = 0, lo = y0 - 130, hi = y1 + 130;
      for (var a = 0; a < nodes.length; a++) {
        var g = nodes[a];
        if (g.cy + g.r < lo || g.cy - g.r > hi) continue;
        if (visiblePtsInBand(g, y0, y1) >= 3) n++;
      }
      for (var b = 0; b < fresh.length; b++) {
        var f = fresh[b];
        if (f.cy + f.r < lo || f.cy - f.r > hi) continue;
        if (visiblePtsInBand(f, y0, y1) >= 3) n++;
      }
      return n;
    }

    for (var w0 = 0; w0 < docH - 45; w0 += 40) {
      var w1 = Math.min(docH - 25, w0 + 120);
      if (visCountInWindow(w0, w1) >= 2) continue;
      var midY = (w0 + w1) / 2;
      var yOffs = [0, -22, 22, -38, 38];
      var radii = isMobile ? [32, 24] : [46, 34];
      var best = null, bestScore = -999;
      var xsFrac = isMobile ? [-0.46, -0.40, 0.40, 0.46, -0.30, 0.30, -0.14, 0.14] : [-0.47, -0.43, -0.38, 0.38, 0.43, 0.47, -0.22, 0.22, -0.12, 0.12, 0];
      for (var ri2 = 0; ri2 < radii.length; ri2++) {
        var rTry = radii[ri2];
        for (var yo = 0; yo < yOffs.length; yo++) {
          var yy = midY + yOffs[yo];
          if (yy < 16 || yy > docH - 16) continue;
          for (var xf = 0; xf < xsFrac.length; xf++) {
            var xx = vw * (0.5 + xsFrac[xf]);
            if (xx - rTry < 2 || xx + rTry > vw - 2) continue;
            if (collides(xx, yy, rTry, 'center', ri2 === 1)) continue;
            var vr = visibleRatioAt(xx, yy, rTry);
            if (vr < 0.12) continue;
            var score = vr * 100 - textOverlap(xx, yy, rTry) * 90 - Math.abs(yOffs[yo]) * 0.6;
            if (score > bestScore) { bestScore = score; best = { cx: xx, cy: yy, r: rTry }; }
          }
        }
        if (best && bestScore > 85) break;
      }
      if (best) {
        var itemR = L.c[(Math.floor(w0 / 40)) % cLen];
        accept({ ti: itemR[0], cx: best.cx, cy: best.cy, r: best.r, rot: (Math.floor(w0 / 40) * 47) % 360, kind: 'center', intrinsic: 0.9 }, fresh);
      }
    }

    if (!fresh.length) return;

    // Ensure shared <defs> exists (all path geometries)
    var defsSvg = layer.querySelector('.bg-gear-defs');
    if (!defsSvg || !defsSvg.querySelector('defs')) {
      if (defsSvg && defsSvg.parentNode) defsSvg.parentNode.removeChild(defsSvg);
      defsSvg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
      defsSvg.setAttribute('class', 'bg-gear-defs');
      defsSvg.setAttribute('aria-hidden', 'true');
      defsSvg.setAttribute('width', '0');
      defsSvg.setAttribute('height', '0');
      defsSvg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
      var defsEl = doc.createElementNS('http://www.w3.org/2000/svg', 'defs');
      defsSvg.appendChild(defsEl);
      layer.insertBefore(defsSvg, layer.firstChild);
    }
    var defsElMain = defsSvg.querySelector('defs');
    var existingIds = {};
    var eps = defsElMain.querySelectorAll('path[id]');
    for (var e0 = 0; e0 < eps.length; e0++) existingIds[eps[e0].getAttribute('id')] = true;
    for (var t2 = 0; t2 < L.d.length; t2++) {
      if (existingIds['gg' + t2]) continue;
      var pd2 = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
      pd2.setAttribute('id', 'gg' + t2);
      pd2.setAttribute('d', L.d[t2]);
      defsElMain.appendChild(pd2);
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
