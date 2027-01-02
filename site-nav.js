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

  function syncMenuTop() {
    if (!header || !menu.classList.contains('is-open')) return;
    const bottom = Math.max(0, Math.round(header.getBoundingClientRect().bottom));
    const px = bottom + 'px';
    if (menu.style.top !== px) menu.style.top = px;
  }

  function setOpen(open, returnFocus = false) {
    toggle.setAttribute('aria-expanded', String(open));
    const [closeLabel, openLabel] = labels();
    toggle.setAttribute('aria-label', open ? closeLabel : openLabel);
    menu.classList.toggle('is-open', open);
    document.documentElement.classList.toggle('menu-open', open);
    if (open) {
      syncMenuTop();
    }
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

  window.addEventListener('resize', syncMenuTop, { passive: true });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', syncMenuTop, { passive: true });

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
