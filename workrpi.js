import { hasUiKey, initI18n, onLocaleChange, t } from './i18n.js?v=zed-eng-r10';

const preview = document.querySelector('[data-preview]');
const links = document.querySelectorAll('[data-preview-link]');
const controls = document.querySelector('.work-switch');
const buttons = controls.querySelectorAll('button');

function showTheme(theme) {
  const path = `./images/workrpi/workbench-${theme}.webp`;
  preview.src = path;
  links.forEach((link) => { link.href = path; });
  buttons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.theme === theme)));
}

buttons.forEach((button) => button.addEventListener('click', () => showTheme(button.dataset.theme)));
controls.hidden = false;

function setupImagePreview() {
  const dialog = document.querySelector('.work-lightbox');
  if (typeof dialog?.showModal !== 'function') return;

  const image = dialog.querySelector('img');
  let opener;
  document.querySelectorAll('[data-image-preview]').forEach((link) => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      event.preventDefault();
      opener = link;
      const thumbnail = link.querySelector('img:not([aria-hidden="true"])') ?? preview;
      image.alt = thumbnail.alt;
      image.src = link.href;
      dialog.showModal();
    });
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => opener?.focus({ preventScroll: true }));
}

setupImagePreview();

function setupPairingDemo() {
  const demo = document.querySelector('[data-pair-demo]');
  const stage = demo.querySelector('.pair-stage');
  const steps = [...demo.querySelectorAll('[data-pair-step]')];
  const caption = demo.querySelector('[data-pair-caption]');
  const play = demo.querySelector('[data-pair-play]');
  const screens = demo.querySelectorAll('[data-pair-screen]');
  const path = demo.querySelector('[data-pair-path]');
  const device = demo.querySelector('[data-pair-device]');
  const paths = ['work.pairScanPath', 'work.pairConfirmPath', 'work.pairLanPath', 'work.pairRoamPath'];
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = motion.matches;
  let inView = false;
  let timer;

  function showStep(index) {
    const current = steps[index].dataset.pairStep;
    demo.dataset.step = current;
    screens.forEach((screen) => {
      screen.querySelectorAll('[data-frames]').forEach((image) => {
        const visible = image.dataset.frames.split(' ').includes(current);
        image.setAttribute('aria-hidden', String(!visible));
        if (visible) screen.href = image.src;
      });
    });
    path.dataset.i18n = paths[index];
    if (hasUiKey(paths[index])) path.textContent = t(paths[index]);
    device.textContent = current === '4' ? '4G / 5G' : 'Android';
    steps.forEach((step, i) => step.setAttribute('aria-pressed', String(i === index)));
    const title = steps[index].querySelector('strong');
    caption.dataset.i18n = title.dataset.i18n;
    caption.textContent = title.textContent;
    if (hasUiKey(caption.dataset.i18n)) caption.textContent = t(caption.dataset.i18n);
    demo.querySelector('[data-pair-count]').textContent = `0${index + 1} / 0${steps.length}`;
  }

  function updatePlayback() {
    window.clearInterval(timer);
    const playing = inView && !paused && !document.hidden;
    demo.classList.toggle('is-playing', playing);
    const label = play.querySelector('span');
    label.dataset.i18n = paused ? 'work.pairPlay' : 'work.pairPause';
    if (hasUiKey(label.dataset.i18n)) label.textContent = t(label.dataset.i18n);
    if (playing) {
      timer = window.setInterval(() => showStep(Number(demo.dataset.step) % steps.length), 4500);
    }
  }

  steps.forEach((step, index) => step.addEventListener('click', () => {
    paused = true;
    showStep(index);
    updatePlayback();
    if (stage.getBoundingClientRect().bottom < 100) {
      stage.scrollIntoView({ block: 'nearest' });
    }
  }));
  play.addEventListener('click', () => {
    paused = !paused;
    updatePlayback();
  });
  motion.addEventListener('change', () => {
    if (motion.matches) {
      paused = true;
      updatePlayback();
    }
  });
  document.addEventListener('visibilitychange', updatePlayback);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    updatePlayback();
  }).observe(stage);
  play.hidden = false;
  updatePlayback();
}

initI18n().then(setupPairingDemo).catch((error) => console.error('WorkrPi setup failed', error));
