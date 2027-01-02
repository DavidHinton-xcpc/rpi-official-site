import { getLocale, initI18n, localizeData, onLocaleChange, t } from './i18n.js?v=zed-eng-r36c';
import { pluginDetailUrl, pluginScreenshots, pluginSummary } from './plugin-media.js?v=zed-eng-r15';

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

const TYPES = ['crate', 'tool', 'skill', 'package', 'extension', 'plugin', 'provider', 'prompt', 'other'];
const ALLOWED_HOSTS = ['github.com', 'www.github.com', 'crates.io', 'docs.rs'];

const PAGE_SIZE = 12;

const state = {
  rawPackages: [],
  packages: [],
  categories: [],
  metadata: null,
  skillIndex: null,
  selectedSkills: new Map(),
  query: '',
  type: 'all',
  category: 'all',
  tags: new Set(),
  dedicatedOnly: false,
  sort: 'recent',
  page: 1,
};

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

/** Only HTTPS links on known hosts may become anchors. */
function safeUrl(value) {
  try {
    const url = new URL(String(value ?? ''));
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return '';
    return ALLOWED_HOSTS.includes(url.hostname) ? url.toString() : '';
  } catch {
    return '';
  }
}

const GITHUB_ACCOUNT = /^[a-z\d]+(?:-[a-z\d]+)*$/i;

function githubRepository(item, repository) {
  if (repository) {
    const url = new URL(repository);
    if (['github.com', 'www.github.com'].includes(url.hostname)) {
      const [, owner, name] = url.pathname.split('/');
      if (GITHUB_ACCOUNT.test(owner ?? '') && /^[\w.-]+$/.test(name ?? '')) return url.href;
    }
  }
  const parts = String(item.repo ?? '').split('/');
  const [owner, name] = parts;
  if (parts.length !== 2 || !GITHUB_ACCOUNT.test(owner) || !/^[\w.-]+$/.test(name) || /^\.+$/.test(name)) return '';
  return `https://github.com/${owner}/${name}`;
}

function officialSkillZone(item) {
  if (item.type !== 'skill' || item.repo !== 'pi-rust/rpi-skills') return;
  return /^rpi-skills-([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(item.name)?.[1];
}

function skillRepository(item, repository) {
  const zone = officialSkillZone(item);
  if (zone) {
    return `https://github.com/pi-rust/rpi-skills/tree/main/skills/${zone}`;
  }
  return githubRepository(item, repository) || repository;
}

function packageAuthor(item, github) {
  const [, owner = '', repoName = ''] = github ? new URL(github).pathname.split('/') : [];
  if (item.type === 'extension' && item.official && item.source === 'github' && repoName) {
    return { label: repoName, url: `https://github.com/${owner}/${repoName}` };
  }
  const author = String(item.author ?? '').trim();
  const handle = author.replace(/^@/, '');
  if (handle.length <= 39 && GITHUB_ACCOUNT.test(handle) && (author.startsWith('@') || handle.toLowerCase() === owner.toLowerCase())) {
    return { label: author, url: `https://github.com/${handle}` };
  }
  if (author.endsWith(' / crates.io') && /^[\w-]+$/.test(item.name ?? '')) {
    return { label: author, url: `https://crates.io/crates/${item.name}` };
  }
  return { label: author, url: '' };
}

function typeOf(item) {
  return TYPES.includes(item.type) ? item.type : 'tool';
}

function showToast(message) {
  const toast = $('[data-toast]');
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('is-visible'), 2200);
}

function bindScrollEffects() {
  const header = $('[data-sticky-header]');
  const marker = document.createElement('div');
  marker.className = 'scroll-marker';
  document.body.prepend(marker);
  new IntersectionObserver(([entry]) => header.classList.toggle('is-scrolled', !entry.isIntersecting), { threshold: 0 }).observe(marker);
}

function sortedPackages() {
  const query = state.query.trim().toLowerCase();
  return state.packages
    .filter((item) => {
      const tags = packageTags(item);
      const universal = item.type === 'extension' && tags.some((tag) => tag.key === '通用');
      for (const key of state.tags) {
        if (universal && !state.dedicatedOnly && clients.includes(key)) continue;
        if (!tags.some((tag) => tag.key === key)) return false;
      }
      const cat = state.categories.find((c) => c.slug === item.category);
      const typeLabel = t(`packages.type.${typeOf(item)}`);
      const text = item.type === 'plugin' ? pluginSummary(item, getLocale()) : null;
      const haystack = [
        item.name, item.nameZh, item.nameEn, item.description, item.descriptionZh, item.descriptionEn,
        item.author, item.category, cat?.nameZh, cat?.nameEn, typeLabel, text?.name, text?.description,
        ...tags.map((tag) => tag.label),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      const typeOk = state.type === 'all' || typeOf(item) === state.type;
      const categoryOk = state.category === 'all' || item.category === state.category;
      const queryOk = !query || haystack.includes(query);
      return typeOk && categoryOk && queryOk;
    })
    .sort((a, b) => {
      if (state.sort === 'name') return String(a.name).localeCompare(String(b.name));
      if (state.sort === 'recent') return (a.age ?? 0) - (b.age ?? 0) || String(a.name).localeCompare(String(b.name));
      const left = downloadCount(a);
      const right = downloadCount(b);
      if (left == null || right == null) return left == null ? 1 : -1;
      return right - left || String(a.name).localeCompare(String(b.name));
    });
}

/** crates.io 累计下载 + GitHub 稳定 Release 安装包下载。 */
function downloadCount(item) {
  return item.installDownloads ?? null;
}

function metric(item) {
  const count = downloadCount(item);
  return count == null ? '—' : `${count} ↓`;
}

/** 按当前语言取展示名/描述：name 仍是安装标识，不参与翻译。 */
function localized(item) {
  if (item.type === 'plugin') return pluginSummary(item, getLocale());
  const zh = getLocale() === 'zh';
  return {
    name: (zh ? item.nameZh : item.nameEn) || item.name,
    description: zh ? (item.descriptionZh || item.description || '') : (item.descriptionEn || ''),
  };
}

function packageDisplayName(item, text) {
  const name = String(text.name ?? item.name).trim();
  const duplicate = state.packages.filter((candidate) => {
    const candidateName = String(localized(candidate).name ?? candidate.name).trim();
    return candidateName.toLocaleLowerCase() === name.toLocaleLowerCase();
  }).length > 1;
  return duplicate && item.repo ? `${name} · ${item.repo}` : name;
}

function screenshotCover(item, name) {
  const [cover] = pluginScreenshots(item, getLocale());
  if (!cover) return '';
  return `<a class="package-screenshot-cover" href="${esc(pluginDetailUrl(item))}#screenshots"
      aria-label="${esc(t('packages.viewScreenshots', { name }))}">
    <img src="${esc(cover.cover || cover.url)}" alt="${esc(cover.alt)}" loading="lazy" decoding="async" />
  </a>`;
}

const clients = ['tui', 'web', 'workrpi'];
const interfaceOrder = [...clients, '通用'];

function normalizeTag(tag) {
  if (['桌面', '手机', '移动端', '桌面 / 手机', 'WorkrPi'].includes(tag) || tag.toLowerCase() === 'workrpi') return 'workrpi';
  if (tag === '无专属界面') return '通用';
  return tag;
}

function tagLabel(label) {
  if (label === 'workrpi') return t('packages.tagWorkPi');
  if (label === '通用') return t('packages.tagUniversal');
  return label;
}

function packageTags(item) {
  const tags = [...new Set((item.tags ?? []).map(normalizeTag))].map((label) => ({ key: label.toLowerCase(), label: tagLabel(label) }));
  if (item.testing) tags.unshift({ key: 'testing', label: t('packages.testing') });
  return tags;
}

function tagBadges(item) {
  const tags = packageTags(item);
  if (!tags.length) return '';
  const badges = tags.map(({ key, label }) => `<span class="package-badge${key === 'testing' ? ' is-testing' : ''}" data-tag-key="${esc(key)}">${esc(label)}</span>`).join('');
  return `<div class="package-badges package-tags">${badges}</div>`;
}

function pluginCard(item, text) {
  const displayName = packageDisplayName(item, text);
  const details = esc(pluginDetailUrl(item));
  return `<article class="package-card desktop-plugin-card package-card-plugin">
    <div class="desktop-plugin-card-body">
      <div class="package-card-top">
        <span class="package-type type-plugin">${esc(t('packages.type.plugin'))}</span>
        ${item.official ? `<span class="package-badge is-official">${esc(t('packages.official'))}</span>` : ''}
        ${item.version ? `<span class="package-age">v${esc(item.version)}</span>` : ''}
      </div>
      ${tagBadges(item)}
      <h3><a href="${details}">${esc(displayName)}</a></h3>
      ${text.description.trim() ? `<p>${esc(text.description)}</p>` : ''}
      <div class="desktop-plugin-card-actions">
        <a class="button button-small button-ghost" href="${details}">${esc(t('plugin.details'))} <span aria-hidden="true">→</span></a>
      </div>
    </div>
    ${screenshotCover(item, displayName)}
  </article>`;
}

const COPY_ICON_SVG = '<svg class="icon-copy" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="9" y="9" width="12" height="12" rx="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>';
const CHECK_ICON_SVG = '<svg class="icon-check" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20 6 9 17l-5-5"></path></svg>';

function installCommand(command, name) {
  return `<div class="package-command">
    <code>${esc(command)}</code>
    <button type="button" class="pkg-copy-btn" title="${esc(t('packages.copyInstall', { name }))}" aria-label="${esc(t('packages.copyInstall', { name }))}" data-copy-package="${esc(command)}">${COPY_ICON_SVG}</button>
  </div>`;
}

function skillInstall(item, github) {
  const zone = officialSkillZone(item);
  const zoneNames = zone ? state.skillIndex?.zones?.[zone] : null;
  const names = zone && state.skillIndex?.version === item.version ? zoneNames : null;
  const repoPath = github && new URL(github).pathname.split('/').slice(0, 3).join('/');
  const releaseLink = safeUrl(item.skillReleaseUrl) || (repoPath && `https://github.com${repoPath}/releases`);
  const selected = Array.isArray(names) && (state.selectedSkills.get(item.name) ?? names[0]);
  // Official skills can be installed directly by skill name even when the local zone index lags the release.
  const fallbackSkill = !selected && zone ? (Array.isArray(zoneNames) && zoneNames[0]) || zone : '';
  if (!selected && !fallbackSkill && !releaseLink) return '';
  return `<div class="skill-install">
    ${selected ? `<label class="select-field">
      <span>${esc(t('packages.selectSkill'))}</span>
      <select data-skill-bundle="${esc(item.name)}">
        ${names.map((name) => `<option${name === selected ? ' selected' : ''}>${esc(name)}</option>`).join('')}
      </select>
    </label>
    ${installCommand(`rpi skills install ${selected}`, selected)}` : fallbackSkill ? installCommand(`rpi skills install ${fallbackSkill}`, fallbackSkill) : ''}
    ${releaseLink ? `<a class="skill-release-link" href="${esc(releaseLink)}" target="_blank" rel="noreferrer">${esc(t('packages.viewSkillRelease'))} <span aria-hidden="true">↗</span></a>` : ''}
  </div>`;
}

function packageCard(item) {
  const type = typeOf(item);
  const text = localized(item);
  const displayName = packageDisplayName(item, text);
  if (type === 'plugin') return pluginCard(item, text);
  const repository = safeUrl(item.repository);
  const github = githubRepository(item, repository);
  const detailsUrl = type === 'skill' ? skillRepository(item, repository) : repository || github;
  const title = (type === 'skill' || !item.official) && detailsUrl
    ? `<a href="${esc(detailsUrl)}" target="_blank" rel="noreferrer">${esc(displayName)} <span aria-hidden="true">↗</span></a>`
    : esc(displayName);
  const author = packageAuthor(item, github);
  const authorMarkup = author.url
    ? `<a class="package-author" href="${esc(author.url)}" target="_blank" rel="noreferrer">${esc(author.label)} <span aria-hidden="true">↗</span></a>`
    : `<span class="package-author">${esc(author.label)}</span>`;

  const badges = [];
  if (item.official) {
    const official = esc(t('packages.official'));
    const officialUrl = type === 'skill' ? detailsUrl : github;
    badges.push(officialUrl
      ? `<a class="package-badge is-official" href="${esc(officialUrl)}" target="_blank" rel="noreferrer" aria-label="${esc(t('packages.officialRepository', { name: displayName }))}">${official} <span aria-hidden="true">↗</span></a>`
      : `<span class="package-badge is-official">${official}</span>`);
  }
  if (item.verified) badges.push(`<span class="package-badge is-verified">${esc(t('packages.verified'))}</span>`);
  if (item.onCrates) badges.push('<span class="package-badge is-crates">crates.io</span>');
  if (item.onGithub) badges.push('<span class="package-badge is-github">GitHub</span>');
  if (item.onNpm) badges.push('<span class="package-badge is-npm">npm</span>');
  const downloadTitle = t('packages.downloadExplanation', { count: downloadCount(item) ?? '—' });

  return `<article class="package-card package-card-${esc(type)}">
    <div class="package-card-top">
      <span class="package-type type-${esc(type)}">${esc(t(`packages.type.${type}`))}</span>
      <span class="package-age">${esc(item.ageLabel ?? '')}</span>
    </div>
    ${tagBadges(item)}
    <h3>${title}</h3>
    ${text.description.trim() ? `<p>${esc(text.description)}</p>` : ''}
    <div class="package-card-bottom">
      ${authorMarkup}
      <span class="package-downloads" title="${esc(downloadTitle)}">${esc(metric(item))}</span>
    </div>
    <div class="package-badges">${badges.join('')}</div>
    ${type === 'skill' && (item.skillReleaseUrl || !item.install || /^(rpi package install|rpi install package) /.test(item.install))
      ? skillInstall(item, github)
      : item.install ? installCommand(item.install, item.name) : ''}
  </article>`;
}

function renderRecent() {
  const recent = state.packages
    .slice()
    .sort((a, b) => (a.age ?? 0) - (b.age ?? 0))
    .slice(0, 4);
  $('[data-recent-packages]').innerHTML = recent
    .map((item) => {
      const url = safeUrl(item.repository);
      const repository = item.type === 'skill' ? skillRepository(item, url) : url;
      const cardClass = `recent-package recent-type-${typeOf(item)}`;
      const brand = item.type === 'plugin' ? `<a class="${cardClass}" href="${esc(pluginDetailUrl(item))}">` : repository ? `<a class="${cardClass}" href="${esc(repository)}" target="_blank" rel="noreferrer">` : `<div class="${cardClass}">`;
      const close = item.type === 'plugin' || repository ? '</a>' : '</div>';
      const text = localized(item);
      const displayName = packageDisplayName(item, text);
      const typeBadge = `<span class="package-type type-${esc(typeOf(item))}">${esc(t(`packages.type.${typeOf(item)}`))}</span>`;
      return `${brand}${typeBadge}${tagBadges(item)}<strong>${esc(displayName)}</strong><span class="recent-desc">${esc(text.description)}</span><small class="recent-age">${esc(item.ageLabel ?? '')}</small>${close}`;
    })
    .join('');
}

/** 把筛选条件写进 URL（保留 lang），便于分享与刷新恢复。 */
function syncUrl() {
  const url = new URL(window.location.href);
  const set = (key, value, keep = '') => {
    if (!value || value === keep) url.searchParams.delete(key);
    else url.searchParams.set(key, value);
  };
  set('type', state.type, 'all');
  set('category', state.category, 'all');
  url.searchParams.delete('tag');
  state.tags.forEach((tag) => url.searchParams.append('tag', tag));
  set('dedicated', state.dedicatedOnly ? '1' : '');
  set('q', state.query.trim(), '');
  set('sort', state.sort, 'recent');
  set('page', state.page > 1 ? String(state.page) : '', '');
  window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
}

function readUrlState() {
  const params = new URLSearchParams(window.location.search);
  const type = params.get('type');
  if (Array.from($('[data-package-type]').options).some((option) => option.value === type)) state.type = type;
  state.category = params.get('category') || 'all';
  state.tags = new Set(params.getAll('tag').filter(Boolean).map((tag) => normalizeTag(tag).toLowerCase()));
  state.dedicatedOnly = params.get('dedicated') === '1';
  state.query = params.get('q') || '';
  const sort = params.get('sort');
  if (['downloads', 'recent', 'name'].includes(sort)) state.sort = sort;
  const page = Number(params.get('page'));
  if (Number.isInteger(page) && page > 0) state.page = page;
}

function renderCategories() {
  const pluginsOnly = state.type === 'plugin';
  const items = pluginsOnly ? state.packages.filter((item) => item.type === 'plugin') : state.packages;
  const counts = new Map();
  if (pluginsOnly) {
    for (const item of items) counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
  }
  const zh = getLocale() === 'zh';
  const categories = state.categories.map((item) => ({
    slug: item.slug,
    label: zh ? item.nameZh : item.nameEn,
    description: zh ? item.descriptionZh : item.descriptionEn,
    count: pluginsOnly ? counts.get(item.slug) ?? 0 : item.count,
  })).filter((item) => item.count > 0);
  const chips = [{ slug: 'all', label: t('packages.categoryAll'), count: items.length }, ...categories];
  if (pluginsOnly && !chips.some((item) => item.slug === state.category)) state.category = 'all';

  const select = $('[data-package-category]');
  select.innerHTML = chips.map(({ slug, label, count }) => `<option value="${esc(slug)}">${esc(label)} (${count})</option>`).join('');
  select.value = state.category;

  const holder = $('[data-category-chips]');
  holder.hidden = pluginsOnly ? categories.length <= 1 : !state.categories.length;
  const toneMap = {
    all: 'ink', runtime: 'purple', interface: 'blue', workflow: 'orange', 'code-intel': 'mint',
    integration: 'amber', models: 'purple', observability: 'blue', safety: 'mint', web: 'orange', other: 'amber',
    extension: 'orange', skill: 'mint', package: 'amber', plugin: 'blue',
  };
  const fallbackTones = ['orange', 'mint', 'blue', 'amber', 'purple'];
  holder.innerHTML = chips
    .map((chip, index) => {
      const tone = toneMap[chip.slug] || fallbackTones[index % fallbackTones.length];
      return `<button type="button" class="chip ${state.category === chip.slug ? 'is-active' : ''}" data-category="${esc(chip.slug)}" data-tone="${tone}"${chip.description ? ` title="${esc(chip.description)}"` : ''}>${esc(chip.label)} <i>${chip.count}</i></button>`;
    })
    .join('');
  $$('[data-category]', holder).forEach((button) => button.addEventListener('click', () => {
    state.category = button.dataset.category;
    state.page = 1;
    renderCategories();
    renderList();
    syncUrl();
  }));
}

function syncClientFilter() {
  const selected = clients.some((key) => state.tags.has(key));
  if (!selected || state.tags.has('通用')) state.dedicatedOnly = false;
  const toggle = $('[data-dedicated-only]');
  toggle.parentElement.hidden = !selected || state.tags.has('通用');
  toggle.checked = state.dedicatedOnly;
}

function renderTagFilters({ onTypeChange = false } = {}) {
  const labels = new Map();
  for (const item of state.packages) {
    if (state.type !== 'all' && typeOf(item) !== state.type) continue;
    for (const { key, label } of packageTags(item)) {
      if (!labels.has(key)) labels.set(key, label);
    }
  }
  for (const key of state.tags) {
    if (labels.has(key)) continue;
    if (onTypeChange) state.tags.delete(key);
    else labels.set(key, key === 'testing' ? t('packages.testing') : tagLabel(key));
  }
  const filter = $('[data-tag-filters]');
  filter.hidden = labels.size === 0;
  syncClientFilter();
  $('[data-interface-note]', filter).hidden = !interfaceOrder.some((key) => labels.has(key));
  const rank = (key) => interfaceOrder.includes(key) ? interfaceOrder.indexOf(key) : interfaceOrder.length;
  const tags = [...labels].sort((a, b) => rank(a[0]) - rank(b[0]) || a[1].localeCompare(b[1], getLocale()));
  $('[data-tag-chips]', filter).innerHTML = tags.map(([key, label]) => {
    const active = state.tags.has(key);
    return `<button type="button" class="chip${active ? ' is-active' : ''}" data-tag="${esc(key)}" aria-pressed="${active}">${esc(label)}</button>`;
  }).join('');
}

function renderMetaLine() {
  const holder = $('[data-catalog-updated]');
  if (!holder) return;
  if (state.metadata?.checkedAt) {
    const date = new Intl.DateTimeFormat(getLocale() === 'zh' ? 'zh-CN' : 'en', { dateStyle: 'medium', timeZone: 'Asia/Shanghai' }).format(new Date(state.metadata.checkedAt));
    holder.textContent = t('packages.updatedAt', { date, extensions: state.metadata.extensionCount });
    return;
  }
  holder.textContent = t('packages.apiMeta', { count: state.packages.length });
}

function renderPagination(total) {
  const holder = $('[data-pagination]');
  if (!holder) return;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (pages <= 1) {
    holder.hidden = true;
    holder.innerHTML = '';
    return;
  }
  holder.hidden = false;
  const buttons = [];
  buttons.push(`<button type="button" class="page-btn" data-page="${state.page - 1}" ${state.page === 1 ? 'disabled' : ''}>${getLocale() === 'zh' ? '上一页' : 'Previous'}</button>`);
  for (let p = 1; p <= pages; p += 1) {
    // 页数多时只显示当前页附近
    if (pages > 7 && Math.abs(p - state.page) > 2 && p !== 1 && p !== pages) {
      if (buttons[buttons.length - 1] !== '<span class="page-gap">…</span>') buttons.push('<span class="page-gap">…</span>');
      continue;
    }
    buttons.push(`<button type="button" class="page-btn ${p === state.page ? 'is-active' : ''}" data-page="${p}">${p}</button>`);
  }
  buttons.push(`<button type="button" class="page-btn" data-page="${state.page + 1}" ${state.page === pages ? 'disabled' : ''}>${getLocale() === 'zh' ? '下一页' : 'Next'}</button>`);
  holder.innerHTML = buttons.join('');
  $$('[data-page]', holder).forEach((button) => button.addEventListener('click', () => {
    const target = Number(button.dataset.page);
    if (!Number.isInteger(target) || target < 1 || target > pages || target === state.page) return;
    state.page = target;
    renderList();
    syncUrl();
    $('.package-catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
}

function renderList() {
  const all = sortedPackages();
  const pages = Math.max(1, Math.ceil(all.length / PAGE_SIZE));
  if (state.page > pages) state.page = pages;
  const offset = (state.page - 1) * PAGE_SIZE;
  const items = all.slice(offset, offset + PAGE_SIZE);
  const pluginsOnly = state.type === 'plugin';
  $('.packages-hero').hidden = pluginsOnly;
  $('.catalog-heading').hidden = pluginsOnly;
  $('[data-recent-packages]').hidden = pluginsOnly;
  $('[data-plugin-catalog-title]').hidden = !pluginsOnly;
  $('[data-package-count]').textContent = String(state.packages.length);
  $('[data-results-count]').textContent = t('packages.results', { count: all.length });
  $('[data-package-list]').innerHTML = items.map(packageCard).join('');
  renderPagination(all.length);
  $('[data-empty-state]').hidden = items.length > 0;
  renderMetaLine();

  $$('[data-skill-bundle]').forEach((select) => select.addEventListener('change', () => {
    const name = select.value;
    state.selectedSkills.set(select.dataset.skillBundle, name);
    const command = select.parentElement.nextElementSibling;
    const button = $('[data-copy-package]', command);
    const value = `rpi skills install ${name}`;
    $('code', command).textContent = value;
    button.dataset.copyPackage = value;
    button.setAttribute('aria-label', t('packages.copyInstall', { name }));
  }));

  // data-copy-package clicks handled by delegated listener in setupCopyDelegation()
}

const HAS_LIVE_CATALOG_API = !/(^|\.)github\.io$/i.test(window.location.hostname);

function fetchWithTimeout(url, ms = 4500, extra = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return fetch(url, { ...extra, signal: controller.signal }).finally(() => clearTimeout(timer));
}

async function loadSnapshotCatalog() {
  const [items, meta] = await Promise.all(
    ['./data/packages.json', './data/packages-meta.json'].map(async (url) => {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Failed to load ${url}: ${response.status}`);
      return response.json();
    }),
  );
  return { packages: items, metadata: meta, categories: meta.categories ?? [] };
}

async function fetchLiveCatalogApi() {
  const packages = new Map();
  for (let page = 1; ; page += 1) {
    const response = await fetchWithTimeout(`./api/packages?sort=name&perPage=100&page=${page}`, 4500, {
      headers: { accept: 'application/json' },
    });
    if (!response.ok) throw new Error(`API ${response.status}`);
    const { items, meta } = await response.json();
    if (!Array.isArray(items) || !items.length) throw new Error('Empty API response');
    for (const item of items) {
      const kind = ['package', 'plugin'].includes(item.type) ? item.type : 'extension';
      packages.set(`${kind}:${item.name}`, item);
    }
    if (!meta || page * meta.per_page >= meta.total) break;
  }
  return { packages: [...packages.values()], metadata: null, categories: await loadApiMeta() };
}

async function loadCatalog() {
  if (!HAS_LIVE_CATALOG_API) return loadSnapshotCatalog();
  // Race snapshot and live API: snapshot renders immediately (or vice versa) so catalog never stalls on slow API.
  const snapshotPromise = loadSnapshotCatalog();
  const livePromise = fetchLiveCatalogApi().catch(() => null);
  const first = await Promise.race([
    snapshotPromise.then((v) => ({ source: 'snapshot', value: v })).catch(() => null),
    livePromise.then((v) => (v ? { source: 'live', value: v } : null)),
  ]);
  const initial = first?.value || (await snapshotPromise);
  if (first?.source !== 'live') {
    livePromise.then((live) => {
      if (live && live.packages.length) {
        state.packages = localizeData(live.packages, 'packages');
        state.rawPackages = live.packages;
        renderRecent();
        renderCategories();
        renderTagFilters();
        renderList();
      }
    }).catch(() => {});
  }
  return initial;
}

async function loadApiMeta() {
  try {
    const response = await fetchWithTimeout('./api/meta', 3500, { headers: { accept: 'application/json' } });
    if (!response.ok) return [];
    const data = await response.json();
    return data.categories ?? [];
  } catch {
    return [];
  }
}

async function loadSkillIndex() {
  try {
    const response = await fetch('./data/official-skills.json?v=0.1.4');
    if (response.ok) return await response.json();
  } catch { /* The catalog can still show its bundle install commands. */ }
  return null;
}

async function init() {
  const [, catalog, skillIndex] = await Promise.all([initI18n(), loadCatalog(), loadSkillIndex()]);
  state.skillIndex = skillIndex;
  // 核心 crate 是库（cargo add），不混进可安装资源目录。
  const catalogOnly = catalog.packages.filter((item) => item.type !== 'crate');
  if (catalogOnly.some((item) => item.type === 'plugin')) {
    const option = new Option(t('packages.type.plugin'), 'plugin');
    option.dataset.i18n = 'packages.type.plugin';
    $('[data-package-type]').add(option);
  }
  state.rawPackages = catalogOnly;
  state.packages = localizeData(catalogOnly, 'packages');
  state.metadata = catalog.metadata;
  state.categories = catalog.categories;

  readUrlState();
  if (state.type !== 'all') $('[data-package-type]').value = state.type;
  if (state.sort !== 'recent') $('[data-package-sort]').value = state.sort;
  if (state.query) $('[data-package-search]').value = state.query;

  renderRecent();
  renderCategories();
  renderTagFilters();
  $('[data-tag-chips]').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-tag]');
    if (!button) return;
    const { tag } = button.dataset;
    const active = !state.tags.delete(tag);
    if (active) state.tags.add(tag);
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
    syncClientFilter();
    state.page = 1;
    renderList();
    syncUrl();
  });
  $('[data-dedicated-only]').addEventListener('change', (event) => {
    state.dedicatedOnly = event.target.checked;
    state.page = 1;
    renderList();
    syncUrl();
  });
  $('[data-package-list]').addEventListener('error', (event) => {
    if (event.target.matches('.package-screenshot-cover img')) event.target.closest('a').hidden = true;
  }, true);
  renderList();
  syncUrl();
  bindScrollEffects();

  $('[data-package-search]').addEventListener('input', (event) => {
    state.query = event.target.value;
    state.page = 1;
    renderList();
    syncUrl();
  });
  $('[data-package-type]').addEventListener('change', (event) => {
    state.type = event.target.value;
    state.page = 1;
    renderCategories();
    renderTagFilters({ onTypeChange: true });
    renderList();
    syncUrl();
  });
  $('[data-package-sort]').addEventListener('change', (event) => {
    state.sort = event.target.value;
    state.page = 1;
    renderList();
    syncUrl();
  });
  $('[data-package-category]').addEventListener('change', (event) => {
    state.category = event.target.value;
    state.page = 1;
    renderCategories();
    renderList();
    syncUrl();
  });
  $('[data-reset]').addEventListener('click', () => {
    state.query = '';
    state.type = 'all';
    state.category = 'all';
    state.tags.clear();
    state.sort = 'recent';
    state.page = 1;
    const categorySelect = $('[data-package-category]');
    if (categorySelect) categorySelect.value = 'all';
    $('[data-package-search]').value = '';
    $('[data-package-type]').value = 'all';
    $('[data-package-sort]').value = 'recent';
    renderCategories();
    renderTagFilters();
    renderList();
    syncUrl();
  });
  const jump = $('[data-jump-search]');
  jump?.addEventListener('click', () => {
    syncUrl();
    const input = $('[data-package-search]');
    $('.package-catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => input?.focus({ preventScroll: true }), 350);
  });

  setupCopyDelegation();

  onLocaleChange(() => {
    state.packages = localizeData(state.rawPackages, 'packages');
    renderRecent();
    renderCategories();
    renderTagFilters();
    renderList();
  });
}

let copyDelegationBound = false;

async function writeClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none;left:-9999px';
  document.body.appendChild(ta);
  ta.select();
  const ok = document.execCommand('copy');
  ta.remove();
  if (!ok) throw new Error('copy failed');
}

function flashCopiedIcon(btn) {
  btn.classList.add('is-copied');
  btn.innerHTML = CHECK_ICON_SVG;
  clearTimeout(btn._copiedTimer);
  btn._copiedTimer = setTimeout(() => {
    btn.classList.remove('is-copied');
    btn.innerHTML = COPY_ICON_SVG;
  }, 1600);
}

function setupCopyDelegation() {
  if (copyDelegationBound) return;
  copyDelegationBound = true;
  document.addEventListener('click', async (event) => {
    const pkgBtn = event.target.closest('[data-copy-package]');
    if (pkgBtn) {
      event.preventDefault();
      const cmd = pkgBtn.getAttribute('data-copy-package') || '';
      try {
        await writeClipboard(cmd);
        flashCopiedIcon(pkgBtn);
        showToast(t('packages.copySuccess'));
      } catch {
        showToast(t('copy.failed'));
      }
      return;
    }
    const cmdBtn = event.target.closest('[data-copy-command]');
    if (cmdBtn) {
      event.preventDefault();
      const wrap = cmdBtn.closest('.packages-install, .command-box, .command-box-wrap') || cmdBtn.parentElement;
      const codeEl = wrap ? wrap.querySelector('code') : null;
      const text = (codeEl ? codeEl.textContent : '').trim();
      if (!text) return;
      try {
        await writeClipboard(text);
        flashCopiedIcon(cmdBtn);
        showToast(t('copy.commandSuccess'));
      } catch {
        showToast(t('copy.failed'));
      }
    }
  });
}

init().catch((error) => { console.error(error); showToast(t('error.data')); });
