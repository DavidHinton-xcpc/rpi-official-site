import { initI18n } from './i18n.js?v=zed-eng-r36c';

const $ = (selector, scope = document) => scope.querySelector(selector);

function showToast(message) {
  const toast = $('[data-toast]'); toast.textContent = message; toast.classList.add('is-visible');
  clearTimeout(showToast.timer); showToast.timer = setTimeout(() => toast.classList.remove('is-visible'), 2200);
}

function bindScrollEffects() {
  const header = $('[data-sticky-header]');
  if (!header) return;
  const marker = document.createElement('div'); marker.className = 'scroll-marker'; document.body.prepend(marker);
  new IntersectionObserver(([entry]) => header.classList.toggle('is-scrolled', !entry.isIntersecting), { threshold: 0 }).observe(marker);
}

async function init() {
  await initI18n();
  bindScrollEffects();
}

init().catch((error) => { console.error(error); showToast('Failed to load page data.'); });
