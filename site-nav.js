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

/* Drafting mesh ornaments placed strictly inside verified empty top/bottom whitespace (never touches text). */
(function () {
  function isDesktop() { return window.innerWidth >= 1241; }
  function decorate() {
    document.querySelectorAll('.draft-bottom-ornament, .draft-top-ornament').forEach((n) => n.remove());
    if (!isDesktop()) return;
    document.querySelectorAll('main > section').forEach((sec) => {
      if (sec.classList.contains('hero') || sec.classList.contains('signal-strip')) return;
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
      // Top ornament occupies y = 6..60px: require all content to start at >= 74px from section top
      if (minTop >= 74) {
        const topOrn = document.createElement('div');
        topOrn.className = 'draft-top-ornament';
        topOrn.setAttribute('aria-hidden', 'true');
        sec.appendChild(topOrn);
      }
      // Bottom ornament occupies bottom 4..56px: require last content to end >= 68px before section bottom
      if (sr.height - maxBottom >= 68) {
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
