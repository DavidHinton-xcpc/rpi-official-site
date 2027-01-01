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
