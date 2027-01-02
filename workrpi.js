import { hasUiKey, initI18n, onLocaleChange, t } from './i18n.js?v=zed-eng-r36c';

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
  if (!demo) return;
  const stage = demo.querySelector('.pair-stage');
  const steps = [...demo.querySelectorAll('[data-pair-step]')];
  const caption = demo.querySelector('[data-pair-caption]');
  const play = demo.querySelector('[data-pair-play]');
  const screens = demo.querySelectorAll('[data-pair-screen]');
  const path = demo.querySelector('[data-pair-path]');
  const device = demo.querySelector('[data-pair-device]');
  if (!stage || !steps.length) return;

  const pathKeys = ['work.pairScanPath', 'work.pairConfirmPath', 'work.pairLanPath', 'work.pairRoamPath'];
  const pathFallback = {
    zh: ['扫码', '核对地址', 'Wi-Fi 直连', 'EasyTier · NAT 穿透'],
    en: ['Scan QR code', 'Verify address', 'Direct Wi-Fi', 'EasyTier · NAT traversal'],
  };
  const getLocaleSafe = () => (document.documentElement.lang || 'zh').toLowerCase().startsWith('en') ? 'en' : 'zh';
  const translate = (key, fallback = '') => (hasUiKey(key) ? t(key) : (fallback || key));

  // Preload pairing frames once the demo approaches the viewport (600px ahead):
  // keeps initial hero bandwidth free, yet every frame is ready before the user can tap a step.
  let pairPreloaded = false;
  function preloadPairFrames() {
    if (pairPreloaded) return;
    pairPreloaded = true;
    demo.querySelectorAll('img.pair-capture').forEach((img) => {
      img.loading = 'eager';
      if (!img.complete) {
        const pre = new Image();
        pre.src = img.getAttribute('src');
      }
    });
  }
  if ('IntersectionObserver' in window) {
    const preObserver = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        preloadPairFrames();
        preObserver.disconnect();
      }
    }, { rootMargin: '150px 0px 150px 0px' });
    preObserver.observe(stage);
  } else {
    preloadPairFrames();
  }
  // Also preload immediately when user reaches for a step button (pointerdown/focus gives ~150ms head start)
  steps.forEach((s) => s.addEventListener('pointerdown', preloadPairFrames, { passive: true }));
  demo.addEventListener('focusin', preloadPairFrames);

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = motion.matches;
  let inView = false;
  let currentIndex = Math.max(0, steps.findIndex((s) => s.dataset.pairStep === (demo.dataset.step || '1')));
  if (currentIndex < 0) currentIndex = 0;
  let timer;

  function showStep(index) {
    currentIndex = Math.max(0, Math.min(steps.length - 1, index));
    const step = steps[currentIndex];
    const current = step.dataset.pairStep;
    demo.dataset.step = current;

    screens.forEach((screen) => {
      let activeSrc = '';
      screen.querySelectorAll('[data-frames]').forEach((image) => {
        const visible = image.dataset.frames.split(' ').includes(current);
        image.setAttribute('aria-hidden', String(!visible));
        if (visible) activeSrc = image.getAttribute('src');
      });
      if (activeSrc) screen.href = activeSrc;
    });

    const lang = getLocaleSafe();
    path.dataset.i18n = pathKeys[currentIndex] || pathKeys[0];
    path.textContent = translate(path.dataset.i18n, (pathFallback[lang] || pathFallback.zh)[currentIndex] || '');
    device.textContent = current === '4' ? '4G / 5G' : 'Android';

    steps.forEach((btn, i) => {
      btn.setAttribute('aria-pressed', String(i === currentIndex));
      btn.classList.toggle('is-active', i === currentIndex);
    });

    const title = step.querySelector('strong');
    if (title) {
      caption.dataset.i18n = title.dataset.i18n || '';
      caption.textContent = translate(title.dataset.i18n, title.textContent);
    }
    const count = demo.querySelector('[data-pair-count]');
    if (count) {
      const n = currentIndex + 1;
      count.textContent = `0${n} / 0${steps.length}`;
    }
  }

  function updatePlayback() {
    window.clearInterval(timer);
    const playing = inView && !paused && !document.hidden;
    demo.classList.toggle('is-playing', playing);
    if (play) {
      const label = play.querySelector('span');
      label.dataset.i18n = paused ? 'work.pairPlay' : 'work.pairPause';
      label.textContent = translate(label.dataset.i18n, paused ? '播放演示' : '暂停演示');
    }
    if (playing) {
      timer = window.setInterval(() => showStep((currentIndex + 1) % steps.length), 4500);
    }
  }

  function scrollStageIntoView() {
    // Always bring the demo stage to the top (below sticky header) when a step is tapped on narrow screens,
    // or when the stage is partly/fully out of view.
    const isNarrow = window.innerWidth <= 1024;
    const rect = stage.getBoundingClientRect();
    const header = document.querySelector('.topbar');
    const headerH = header ? header.getBoundingClientRect().height : 68;
    const marginTop = headerH + 14;
    if (!isNarrow && rect.top >= headerH && rect.bottom <= window.innerHeight) return;

    const targetY = Math.max(0, window.scrollY + rect.top - marginTop);
    window.scrollTo({
      top: targetY,
      behavior: motion.matches ? 'auto' : 'smooth',
    });
  }

  steps.forEach((step, index) => {
    step.addEventListener('click', (event) => {
      event.preventDefault();
      // Pause auto-advance so the user's chosen step never gets overwritten by the 4.5s timer.
      paused = true;
      showStep(index);
      updatePlayback();
      scrollStageIntoView();
    });
  });

  if (play) {
    play.hidden = false;
    play.addEventListener('click', () => {
      paused = !paused;
      updatePlayback();
    });
  }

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
  }, { threshold: 0.15 }).observe(stage);

  // Re-translate visible dynamic labels on language change while keeping the user's selected step index.
  onLocaleChange(() => {
    showStep(currentIndex);
    updatePlayback();
  });

  // Do NOT gate interactive click handlers behind locales.json network fetches.
  initI18n().catch(() => {});
  showStep(currentIndex);
  updatePlayback();
}

setupPairingDemo();
