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
      fetch('./data/gear-bands.json?v=zed-eng-r51')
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
      var grpEl = el.querySelector('g');
      var scM = grpEl && (grpEl.getAttribute('transform') || '').match(/scale\(([\d.]+)\)/);
      var scNow = scM ? parseFloat(scM[1]) : 1;
      var useEl = el.querySelector('use');
      var hrefStr = useEl ? (useEl.getAttribute('href') || '') : '';
      var tiIdx = parseInt(hrefStr.replace('#gg', ''), 10);
      var trKnown = (L.t && L.t[tiIdx]) ? L.t[tiIdx] : 0;
      var rad = trKnown ? (scNow * trKnown) : ((vb[2] || 100) / 2 - 12);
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
    if (window.innerWidth < 768) return ALPHA.mobileCenter;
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
  // ---- Shared deterministic gear field core (static prerender + live extension use the SAME rules) ----
/* GEAR_CORE_START */
function computeGearField(opts) {
  // Pure deterministic layout function — shared by static HTML generator (Node) and browser gear-boot.js.
  var vw = opts.vw, L = opts.L;
  var minY = opts.minY !== undefined ? opts.minY : 0;
  var maxY = opts.maxY !== undefined ? opts.maxY : opts.footerTop;
  var footerTop = Math.min(opts.footerTop, maxY);
  var preGears = opts.preGears || [];       // already on page (never moved/removed)
  var contL = opts.contL, contR = opts.contR;
  var titles = opts.titles || [];
  var isMobile = vw < 768;
  var BIG_SCALE = 1.15, SMALL_SCALE = 1.05;
  var CENTER_RATIO = 0.80;
  var lBand = L.l || [], rBand = L.r || [], cList = L.c && L.c.length ? L.c : [[0, 0, 0, 0, 97, 0.86]];
  var cLen = cList.length, P = L.p || 1680;

  function scaledR(r0, intr) {
    return Math.round(r0 * ((r0 >= 80 || intr >= 0.85) ? BIG_SCALE : SMALL_SCALE) * 10) / 10;
  }

  var placed = []; // {cx, cy, r, kind, intrinsic, isNew}
  for (var i0 = 0; i0 < preGears.length; i0++) {
    placed.push({ cx: preGears[i0].cx, cy: preGears[i0].cy, r: preGears[i0].r, kind: preGears[i0].kind || 'center', intrinsic: preGears[i0].intrinsic || 0.9, isNew: false });
  }

  // Spatial hash for O(1) collision checks
  var HC = 220, hMap = {};
  function hk(gx, gy) { return gx + ',' + gy; }
  function addH(g) {
    var k = hk(Math.floor(g.cx / HC), Math.floor(g.cy / HC));
    if (!hMap[k]) hMap[k] = [];
    hMap[k].push(g);
  }
  for (var ih = 0; ih < placed.length; ih++) addH(placed[ih]);

  function collides(cx, cy, r, sep) {
    var gx = Math.floor(cx / HC), gy = Math.floor(cy / HC);
    for (var ox = -1; ox <= 1; ox++) for (var oy = -1; oy <= 1; oy++) {
      var arr = hMap[hk(gx + ox, gy + oy)];
      if (!arr) continue;
      for (var k = 0; k < arr.length; k++) {
        var q = arr[k], dx = cx - q.cx, dy = cy - q.cy;
        var lim = sep * (r + q.r);
        if (dx * dx + dy * dy < lim * lim) return true;
      }
    }
    return false;
  }

  function pushG(g) {
    var item = { cx: g.cx, cy: g.cy, r: g.r, kind: g.kind, intrinsic: g.intrinsic, isNew: true, ti: g.ti, rot: g.rot, cssMode: g.cssMode || '' };
    placed.push(item); addH(item);
    return item;
  }

  // Title quota (central decoration budget per title): ONLY central-region gears count against title quota.
  var sideEdgeW_q = isMobile ? 44 : Math.round(vw * 0.11);
  function isCenterRegionGear(cx) { return cx >= sideEdgeW_q && cx <= (vw - sideEdgeW_q); }

  function titleQuotaHits(cx, cy, r) {
    var out = [];
    for (var i = 0; i < titles.length; i++) {
      var t = titles[i];
      var nx = Math.max(t.l - 40, Math.min(cx, t.r + 40));
      var ny = Math.max(t.t - 28, Math.min(cy, t.b + 28));
      if ((cx - nx) * (cx - nx) + (cy - ny) * (cy - ny) <= r * r) out.push(i);
    }
    return out;
  }
  function titleTextOverlap(cx, cy, r) {
    for (var i = 0; i < titles.length; i++) {
      var t = titles[i];
      var nx = Math.max(t.l - 10, Math.min(cx, t.r + 10));
      var ny = Math.max(t.t - 10, Math.min(cy, t.b + 10));
      if ((cx - nx) * (cx - nx) + (cy - ny) * (cy - ny) <= r * r) return true;
    }
    return false;
  }
  var tCounts = [];
  for (var tc0 = 0; tc0 < titles.length; tc0++) tCounts.push(0);
  for (var gp = 0; gp < placed.length; gp++) {
    if (!isCenterRegionGear(placed[gp].cx)) continue;
    var th0 = titleQuotaHits(placed[gp].cx, placed[gp].cy, placed[gp].r);
    for (var q0 = 0; q0 < th0.length; q0++) tCounts[th0[q0]]++;
  }
  function titleOk(cx, cy, r, isSide) {
    if (isSide) return !titleTextOverlap(cx, cy, r);
    var th = titleQuotaHits(cx, cy, r);
    for (var i = 0; i < th.length; i++) if (tCounts[th[i]] >= 2) return false;
    return true;
  }
  function bumpTitles(cx, cy, r) {
    if (!isCenterRegionGear(cx)) return;
    var th = titleQuotaHits(cx, cy, r);
    for (var i = 0; i < th.length; i++) tCounts[th[i]]++;
  }

  var fresh = [];

  // ---------- 1. Side corridor chains (clean alternating big +15% / small +5% along corridor midline) ----------
  if (!isMobile) {
    var sideEdgeW_init = Math.round(vw * 0.11);
    for (var s = 0; s < 2; s++) {
      // Two staggered columns inside each side strip [0, sideEdgeW]: outer at 30% of strip width, inner at 78% of strip width
      var laneOuter = sideEdgeW_init * (s === 0 ? 0.30 : 0) ;
      var xOuter = sideEdgeW_init * (s === 0 ? 0.28 : 0) + (s === 1 ? (vw - sideEdgeW_init * 0.28) : 0);
      var xInner = sideEdgeW_init * (s === 0 ? 0.80 : 0) + (s === 1 ? (vw - sideEdgeW_init * 0.80) : 0);
      // Outer lane: big gears (+15%) every 225px
      for (var yO = 52 + s * 40, io = 0; yO < opts.footerTop - 30; yO += 245, io++) {
        if (yO < minY || yO > maxY || yO + 135 > opts.footerTop - 20) continue;
        var rO = scaledR(88, 1); // ~101px (+15%)
        if (!titleOk(xOuter, yO, rO, true) || collides(xOuter, yO, rO, 1.05)) continue;
        var biO = lBand.length ? lBand[io % lBand.length][0] : cList[io % cLen][0];
        bumpTitles(xOuter, yO, rO);
        fresh.push(pushG({ ti: biO, cx: xOuter, cy: yO, r: rO, rot: (io * 37 + s * 61) % 360, kind: 'side', intrinsic: (ii % 2 === 0 ? 0.36 : 0.95) }));
      }
      // Inner lane: small gears (+5%, r~49..54) every 250px offset so they interleave with outer big gears without touching
      for (var yI = 170 + s * 50, ii = 0; yI < opts.footerTop - 30; yI += 330, ii++) {
        if (yI < minY || yI > maxY || yI + 60 > opts.footerTop - 20) continue;
        var rI = scaledR(46 + (ii % 2) * 4, 0.4); // 48..52 (+5%)
        if (!titleOk(xInner, yI, rI, true) || collides(xInner, yI, rI, 1.05)) continue;
        bumpTitles(xInner, yI, rI);
        fresh.push(pushG({ ti: cList[(ii + s) % cLen][0], cx: xInner, cy: yI, r: rI, rot: (ii * 53 + s * 29) % 360, kind: 'side', intrinsic: (ii % 2 === 0 ? 0.36 : 0.52) }));
      }
    }
  } else {
    // Mobile: side accent gears along left/right outer strips (all marked kind='center' for uniform mobile opacity 0.20)
    for (var my = 80, mi = 0; my < footerTop - 20; my += 340, mi++) {
      for (var ms = 0; ms < 2; ms++) {
        var cxM = ms === 0 ? (24 + (mi % 2) * 10) : (vw - 24 - (mi % 2) * 10);
        var rM = scaledR(42, 0.4); // 44.1 small (+5%)
        var cyM = my + (ms === 0 ? 0 : 155);
        if (cyM < minY - 40 || cyM > maxY + 40 || cyM > opts.footerTop - 30 || collides(cxM, cyM, rM, 1.08)) continue;
        fresh.push(pushG({ ti: cList[mi % cLen][0], cx: cxM, cy: cyM, r: rM, rot: (mi * 41 + ms * 60) % 360, kind: 'center', intrinsic: 0.9 }));
      }
    }
  }

  // Helper to classify a point's region for density accounting:
  //   On desktop: side = (cx < contL || cx > contR), center = inside
  //   On mobile: side = cx < 46 || cx > vw - 46 (outer strips), center = middle body
  var sideEdgeW = isMobile ? 44 : Math.round(vw * 0.11);
  function regionOf(cx) {
    return (cx < sideEdgeW || cx > vw - sideEdgeW) ? 'side' : 'center';
  }
  var sideW = sideEdgeW * 2;
  var centL = sideEdgeW, centR = vw - sideEdgeW;
  var centW = Math.max(60, centR - centL);

  // ---------- 2. Title presence guarantee ("不能没有，但不能太多") ----------
  // Run BEFORE density budgets so guaranteed gears count toward the 80% budget!
  for (var ti5 = 0; ti5 < titles.length; ti5++) {
    var t = titles[ti5];
    var tMidY = (t.t + t.b) / 2;
    if (tMidY < minY || tMidY >= maxY) continue;
    var hasNear = false;
    for (var g2 = 0; g2 < placed.length; g2++) {
      var pg2 = placed[g2];
      var nx2 = Math.max(t.l - 40, Math.min(pg2.cx, t.r + 40));
      var ny2 = Math.max(t.t - 28, Math.min(pg2.cy, t.b + 28));
      if (isCenterRegionGear(pg2.cx) && (pg2.cx - nx2) * (pg2.cx - nx2) + (pg2.cy - ny2) * (pg2.cy - ny2) <= pg2.r * pg2.r) { hasNear = true; break; }
    }
    if (hasNear) continue;
    var rSm = scaledR(isMobile ? 34 : 46, 0.4);
    var cxMid = (t.l + t.r) / 2, cyMid = (t.t + t.b) / 2, tw = t.r - t.l;
    // Place center of small gear so its disk overlaps [t.l-40 .. t.r+40] x [t.t-28 .. t.b+28] by ~15px (guaranteed near title, never covering text center)
    var spots = [];
    var angles = [0, 180, 15, 165, 90, 270, -15, -165, 30, 150, 210, 330, 60, 120, 240, 300, 5, 175, 45, 135, 225, 315];
    for (var ai = 0; ai < angles.length; ai++) {
      var radA = angles[ai] * Math.PI / 180;
      var thR = t.b - t.t;
      var padX = isMobile ? 20 : 32, padY = isMobile ? 18 : 24;
      var rx = (tw * 0.5 + padX) + rSm * (ai < 11 ? 0.22 : 0.1), ry = (thR * 0.5 + padY) + rSm * (ai < 11 ? 0.22 : 0.1);
      spots.push([cxMid + Math.cos(radA) * rx, cyMid + Math.sin(radA) * ry]);
    }
    for (var sp = 0; sp < spots.length; sp++) {
      var sx = Math.max(rSm * 0.7, Math.min(vw - rSm * 0.7, spots[sp][0]));
      var sy2 = Math.max(rSm + 4, Math.min(footerTop - rSm - 16, spots[sp][1]));
      if (collides(sx, sy2, rSm, 1.08)) continue;
      if (!titleOk(sx, sy2, rSm, false)) continue;
      var gN = pushG({ ti: cList[ti5 % cLen][0], cx: sx, cy: sy2, r: rSm, rot: (ti5 * 53) % 360, kind: 'center', intrinsic: 0.9 });
      bumpTitles(sx, sy2, rSm);
      fresh.push(gN);
      break;
    }
  }

  // ---------- 3. Central body density budget per 320px band: target = 80% of local side count density ----------
  // Candidate pool builder for a band: mix of big (+15%) and small (+5%) ornaments so mixed sizes pack cleanly to budget.
  function buildBandCandidates(b0, b1) {
    var list = [];
    var ri = 0;
    for (var cy = b0 + 22; cy <= b1 - 10; cy += 68, ri++) {
      var nCols = isMobile ? 7 : 12;
      var cw = centW / nCols;
      for (var ci = 0; ci < nCols; ci++) {
        var bx = centL + cw * (ci + 0.5 + (ri % 2 ? 0.32 : -0.32));
        var cx = Math.max(centL + 24, Math.min(centR - 24, bx));
        var yy = cy + ((ci * 17 + ri * 11) % 25) - 12;
        var big = ((ri + ci) % 2 === 0);
        var item = cList[(ri * 2 + ci) % cLen];
        var r = big ? scaledR(isMobile ? 52 : 80, 1) : scaledR(isMobile ? 36 : 48, 0.4);
        list.push({ ti: item[0], cx: cx, cy: yy, r: r, rot: (ri * 29 + ci * 37) % 360, kind: 'center', intrinsic: 0.9 });
      }
    }
    // Order center-out within row, then interleave rows so additions spread evenly over the band
    var rm = {}, ks = [];
    for (var i = 0; i < list.length; i++) {
      var k = Math.round(list[i].cy / 84);
      if (!rm[k]) { rm[k] = []; ks.push(k); }
      rm[k].push(list[i]);
    }
    ks.sort(function (a, b) { return a - b; });
    var mid = (centL + centR) / 2;
    for (var j = 0; j < ks.length; j++) rm[ks[j]].sort(function (a, b) { return Math.abs(a.cx - mid) - Math.abs(b.cx - mid); });
    var ml = 0;
    for (var j2 = 0; j2 < ks.length; j2++) if (rm[ks[j2]].length > ml) ml = rm[ks[j2]].length;
    var out = [];
    for (var c = 0; c < ml; c++) for (var j3 = 0; j3 < ks.length; j3++) if (rm[ks[j3]][c]) out.push(rm[ks[j3]][c]);
    return out;
  }

  var BAND_H = 320;
  for (var b0 = Math.floor(minY / BAND_H) * BAND_H; b0 < maxY; b0 += BAND_H) {
    var b1 = Math.min(maxY, b0 + BAND_H);
    var effH = Math.max(60, b1 - b0);
    var sAreaB = sideW * effH, cAreaB = centW * effH;
    var cands = buildBandCandidates(b0, b1);

    // Allow new placements in band margin [b0-40, b1+40]; count only those whose centers are inside [b0, b1)
    for (var ci2 = 0; ci2 < cands.length + 10; ci2++) {
      // Live count of side & center gears in this band
      var sB = 0, cB = 0;
      for (var kB = 0; kB < placed.length; kB++) {
        var pgB = placed[kB];
        if (pgB.cy < b0 || pgB.cy >= b1) continue;
        if (regionOf(pgB.cx) === 'side') sB++; else cB++;
      }
      var targetB = (sB / Math.max(1, sAreaB)) * CENTER_RATIO * cAreaB;
      if (cB + 0.35 >= targetB) break;
      if (ci2 >= cands.length) break;
      var c = cands[ci2];
      if (c.cy < b0 || c.cy >= b1 || c.cy < minY || c.cy > maxY || c.cy < 10 || c.cy > opts.footerTop - 25) continue;
      if (regionOf(c.cx) !== 'center') continue;
      if (!titleOk(c.cx, c.cy, c.r, false)) continue;
      if (collides(c.cx, c.cy, c.r, 1.04)) continue;
      bumpTitles(c.cx, c.cy, c.r);
      fresh.push(pushG(c));
    }
  }

  return fresh;
}
/* GEAR_CORE_END */















  function isPointOccluded(x, y, bucketIdx) { return false; }

  function ensureNodesUpTo(docH, vw) {
    hydratePrerendered();
    var footerTopDoc = docH;
    var footerEl = doc.querySelector('footer.footer') || doc.querySelector('footer');
    if (footerEl) footerTopDoc = footerEl.getBoundingClientRect().top + (window.scrollY || window.pageYOffset || 0);

    var isMobile = vw < 768;
    var contL = vw * 0.135, contR = vw * 0.865;
    if (!isMobile) {
      var probes = doc.querySelectorAll('.hero-showcase, .work-preview, .package-grid, .package-list, .submit-grid, main .submit-card, .work-hero-grid, .why-grid, .architecture-map');
      var bestL = Infinity, bestR = -Infinity;
      for (var pi = 0; pi < probes.length; pi++) {
        if (getComputedStyle(probes[pi]).display === 'none') continue;
        var pr = probes[pi].getBoundingClientRect();
        if (pr.width > vw * 0.5 && pr.width < vw * 0.94) { bestL = Math.min(bestL, pr.left); bestR = Math.max(bestR, pr.right); }
      }
      if (bestL < Infinity && bestR > bestL) { contL = bestL; contR = bestR; }
    }

    // Collect visible prerendered gears (already in HTML) so extension never overlaps or shifts them
    var sy = window.scrollY || window.pageYOffset || 0;
    var preList = [];
    for (var n0 = 0; n0 < nodes.length; n0++) {
      var g0 = nodes[n0];
      if (g0.prerendered && g0.el) {
        var er0 = g0.el.getBoundingClientRect();
        if (er0.width > 0) { g0.cx = er0.left + er0.width / 2; g0.cy = er0.top + (window.scrollY || window.pageYOffset || 0) + er0.height / 2; }
      }
      preList.push({ cx: g0.cx, cy: g0.cy, r: g0.r, kind: g0.kind || 'center', intrinsic: g0.intrinsic || 0.9 });
    }

    var titles = [];
    var tNodes = doc.querySelectorAll('main h1, main h2');
    for (var ti = 0; ti < tNodes.length; ti++) {
      var elT = tNodes[ti];
      if (getComputedStyle(elT).display === 'none') continue;
      var rT = elT.getBoundingClientRect();
      if (rT.width < 40 || rT.height < 14) continue;
      var topT = rT.top + sy, botT = rT.bottom + sy;
      // Skip headings nested inside an already-added heading box
      var dup = false;
      for (var tj = 0; tj < titles.length; tj++) {
        var o = titles[tj];
        if (o.l <= rT.left + 2 && o.r >= rT.right - 2 && o.t <= topT + 2 && o.b >= botT - 2) { dup = true; break; }
      }
      if (!dup) titles.push({ l: rT.left, r: rT.right, t: topT, b: botT });
    }

    // Extend from y=1700 to footer bottom (static prerender covers y=0..1750)
    var fresh = computeGearField({
      vw: vw, footerTop: footerTopDoc, minY: 1750, maxY: footerTopDoc,
      L: L, preGears: preList, contL: vw * 0.11, contR: vw * 0.89, titles: titles
    });

    if (!fresh.length) return;

    // Ensure shared <defs> exists
    var defsSvg = layer.querySelector('.bg-gear-defs');
    if (!defsSvg || !defsSvg.querySelector('defs')) {
      if (defsSvg && defsSvg.parentNode) defsSvg.parentNode.removeChild(defsSvg);
      defsSvg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
      defsSvg.setAttribute('class', 'bg-gear-defs');
      defsSvg.setAttribute('aria-hidden', 'true');
      defsSvg.setAttribute('width', '0');
      defsSvg.setAttribute('height', '0');
      defsSvg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
      var defsElNew = doc.createElementNS('http://www.w3.org/2000/svg', 'defs');
      defsSvg.appendChild(defsElNew);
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
      var R = targetR + 14;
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
      // Mobile discipline: on narrow screens all gears render at uniform mobile center opacity 0.20 (no heavy side wheels)
      if (isMobile) op = 0.2;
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
