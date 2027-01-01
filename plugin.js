import { getLocale, initI18n, onLocaleChange, t } from './i18n.js?v=package-testing';
import { pluginDownload, pluginRepositoryUrl, pluginScreenshots, pluginSummary } from './plugin-media.js?v=stable-plugin-releases';

const $ = (selector) => document.querySelector(selector);
const status = $('[data-plugin-status]');
const gallery = $('.plugin-gallery');
const image = $('[data-main-image]');
const original = $('[data-original]');
const imageError = $('[data-image-error]');
const thumbnails = $('[data-thumbnails]');
let active = 0;

function renderGallery(item) {
  const shots = pluginScreenshots(item, getLocale());
  gallery.hidden = !shots.length;
  gallery.parentElement.classList.toggle('has-gallery', shots.length > 0);
  if (!shots.length) return;

  const buttons = shots.map((shot, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.title = shot.alt;
    button.setAttribute('aria-label', shot.alt);
    const preview = new Image();
    preview.alt = '';
    preview.loading = 'lazy';
    preview.decoding = 'async';
    preview.addEventListener('error', () => {
      button.textContent = String(index + 1);
    });
    preview.src = shot.thumbnail || shot.cover || shot.url;
    button.append(preview);
    button.addEventListener('click', () => show(index));
    return button;
  });

  function show(index) {
    active = index;
    const shot = shots[index];
    if (image.getAttribute('src') !== shot.url) {
      original.hidden = false;
      imageError.hidden = true;
      original.href = shot.url;
      image.src = shot.url;
    }
    image.alt = shot.alt;
    $('[data-caption]').textContent = `${index + 1} / ${shots.length} · ${shot.alt}`;
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
  }

  thumbnails.replaceChildren(...buttons);
  thumbnails.hidden = shots.length < 2;
  thumbnails.onkeydown = (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const from = buttons.indexOf(event.target);
    if (from < 0) return;
    event.preventDefault();
    const step = event.key === 'ArrowLeft' ? -1 : 1;
    const next = (from + step + shots.length) % shots.length;
    show(next);
    buttons[next].focus();
  };
  show(Math.min(active, shots.length - 1));
}

image.addEventListener('error', () => {
  original.hidden = true;
  imageError.hidden = false;
});

function render(item) {
  const locale = getLocale();
  const { name, description: summary, workVersions } = pluginSummary(item, locale);
  document.title = `${name} · rpi`;
  $('[data-name]').textContent = name;
  const id = $('[data-id]');
  id.textContent = item.name;
  id.hidden = name === item.name;
  const description = $('[data-description]');
  description.textContent = summary;
  description.hidden = !description.textContent.trim();
  $('[data-official]').hidden = !item.official;
  $('[data-testing]').hidden = !item.testing;
  $('[data-version]').hidden = !item.version;
  $('[data-version]').textContent = item.version ? `v${item.version}` : '';

  const compatibility = $('[data-compatibility]');
  compatibility.hidden = !workVersions;
  if (workVersions) compatibility.textContent = t('plugin.workVersions', { versions: workVersions });
  const artifact = pluginDownload(item);
  const download = $('[data-download]');
  download.hidden = !artifact;
  $('[data-install-steps]').hidden = !artifact;
  $('[data-install-unavailable]').hidden = Boolean(artifact);
  if (artifact) {
    download.href = artifact.url;
    download.textContent = t(artifact.expiresAt ? 'plugin.downloadZip' : 'plugin.downloadTar');
    $('[data-download-step]').textContent = t(artifact.expiresAt ? 'plugin.unzipStep' : 'plugin.tarStep');
  }
  const repo = $('[data-repository]');
  const repoUrl = pluginRepositoryUrl(item, locale);
  repo.hidden = !repoUrl;
  if (repoUrl) repo.href = repoUrl;
  const targets = $('[data-targets]');
  const platforms = [...new Set(Array.isArray(item.targets) ? item.targets : [])].filter((value) => typeof value === 'string' && value);
  targets.hidden = !platforms.length;
  targets.querySelector('ul').replaceChildren(...platforms.map((platform) => {
    const entry = document.createElement('li');
    entry.textContent = platform;
    return entry;
  }));

  renderGallery(item);
  status.hidden = true;
  $('[data-plugin-detail]').hidden = false;
}

function setStatus(key) {
  status.dataset.i18n = key;
  status.textContent = t(key);
}

async function init() {
  await initI18n();
  const name = new URLSearchParams(window.location.search).get('name');
  if (!name || !/^[a-z\d](?:[a-z\d.-]{0,62}[a-z\d])?$/.test(name)) return setStatus('plugin.notFound');

  let item = null;
  try {
    if (/(^|\.)github\.io$/i.test(window.location.hostname)) throw new Error('Static hosting');
    const response = await fetch(`./api/packages/${encodeURIComponent(name)}`, { headers: { accept: 'application/json' } });
    if (response.ok) item = await response.json();
    else if (response.status !== 404) throw new Error(`API ${response.status}`);
  } catch { /* API unreachable: use static snapshot */ }
  if (!item) {
    const fallback = await fetch('./data/packages.json', { headers: { accept: 'application/json' } });
    if (fallback.ok) {
      const list = await fallback.json();
      item = (Array.isArray(list) ? list : list.items || []).find((p) => p.name === name && p.type === 'plugin');
    }
  }
  if (!item) return setStatus('plugin.notFound');
  if (item.type !== 'plugin' || item.name !== name) return setStatus('plugin.notFound');
  render(item);
  onLocaleChange(() => render(item));
  if (window.location.hash === '#screenshots' && !gallery.hidden) gallery.scrollIntoView();
}

init().catch(() => {
  document.documentElement.dataset.i18nReady = 'true';
  setStatus('plugin.loadFailed');
  if (status.textContent === 'plugin.loadFailed') status.textContent = '插件详情暂时无法加载。 / Plugin details are temporarily unavailable.';
});
