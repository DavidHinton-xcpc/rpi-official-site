const LOCALE_KEY = 'rpi-locale';
const FALLBACK_LOCALE = 'zh';
const listeners = new Set();
let dictionary = null;
let embeddedUi = null;

export function setEmbeddedHomeDictionary(map) {
  embeddedUi = map;
  if (!dictionary && embeddedUi) {
    dictionary = { zh: { ui: { ...(embeddedUi.zh || {}) } }, en: { ui: { ...(embeddedUi.en || {}) } } };
  } else if (dictionary && embeddedUi) {
    // Merge only keys not already present (full dict overrides)
    for (const lang of ['zh', 'en']) {
      dictionary[lang] = dictionary[lang] || { ui: {} };
      dictionary[lang].ui = { ...(embeddedUi[lang] || {}), ...dictionary[lang].ui };
    }
  }
  applyUi();
}
let locale = detectLocale();
let linkObserver = null;

function detectLocale() {
  const queryLocale = new URLSearchParams(window.location.search).get('lang');
  if (queryLocale === 'en' || queryLocale === 'zh') return queryLocale;
  let storedLocale = null;
  try { storedLocale = window.localStorage.getItem(LOCALE_KEY); } catch { /* Storage may be disabled in private browsing. */ }
  if (storedLocale === 'en' || storedLocale === 'zh') return storedLocale;
  return (navigator.language || '').toLowerCase().startsWith('zh') ? 'zh' : 'en';
}

export function getLocale() { return locale; }

const BUILTIN_ZH_UI = {"copy.failed": "复制失败，请手动选择文本", "packages.allTypes": "全部类型", "packages.catalogBody": "下载量合计 crates.io 累计下载和 GitHub 稳定 Release 安装归档下载。", "packages.catalogLabel": "软件包", "packages.catalogTitle": "最近更新的扩展与集合包。", "packages.copyInstall": "复制 {name} 安装命令", "packages.selectSkill": "选择技能", "packages.viewSkillRelease": "下载技能合集", "packages.copySuccess": "安装命令已复制", "packages.discover": "发现 /", "packages.downloads": "下载量", "packages.empty": "没有匹配的软件包，试试其他关键词或筛选条件。", "packages.extension": "扩展包", "packages.eyebrow": "RPI / 扩展目录", "packages.heroBody": "为现有工作流安装扩展，也可以安装包含技能、工具和指令的 Agent 集合包。", "packages.heroTitle": "扩展、技能与桌面插件目录", "packages.installNote": "集合包安装命令适用于 rpi 0.33.0 或更新版本。", "packages.name": "名称 A-Z", "packages.recent": "最近更新", "packages.reset": "重置筛选 ↺", "packages.results": "{count} 个结果", "packages.search": "搜索软件包名称、描述或作者", "packages.searchLabel": "搜索包", "packages.sort": "排序", "packages.type": "类型", "packages.type.crate": "crate", "packages.type.tool": "工具", "packages.type.package": "集合包", "packages.verified": "已验证安装", "packages.categoryAll": "全部分类", "packages.apiMeta": "共 {count} 个已发布包", "packages.type.extension": "扩展", "packages.type.prompt": "提示词", "packages.type.provider": "Provider", "packages.type.skill": "技能包", "packages.type.plugin": "桌面插件", "packages.desktopUnavailable": "当前没有可下载的构建产物。", "packages.screenshots": "查看截图", "packages.viewScreenshots": "查看 {name} 的截图", "packages.closeScreenshots": "关闭", "packages.screenshotUnavailable": "这张截图暂时无法加载。", "packages.previousScreenshot": "上一张", "packages.nextScreenshot": "下一张", "packages.updatedAt": "数据核验于 {date} · {extensions} 个已发布扩展", "packages.downloadExplanation": "该扩展在 crates.io 的累计下载与 GitHub 稳定 Release 安装包下载之和：{count} 次", "packages.type.other": "其他", "packages.official": "官方", "packages.testing": "测试", "packages.tags": "标签", "packages.tagWorkPi": "WorkrPi", "packages.tagUniversal": "通用", "packages.dedicatedOnly": "只看专属界面", "packages.interfaceNote": "WorkrPi 是桌面和手机共用的客户端分类。每个扩展的支持端组合按实际能力单独标注，通用扩展默认包含在筛选结果中。多选时须同时满足所选条件。", "packages.officialRepository": "查看 {name} 的官方 GitHub 仓库", "packages.queryBtn": "查询", "packages.submitBtn": "我要收录", "packages.category": "分类"};

export function t(key, variables = {}) {
  const builtinZh = (locale !== 'en' || !hasUiKey(key)) ? BUILTIN_ZH_UI[key] : undefined;
  const value = dictionary?.[locale]?.ui?.[key] ?? dictionary?.[FALLBACK_LOCALE]?.ui?.[key] ?? builtinZh ?? key;
  return Object.entries(variables).reduce((result, [name, replacement]) => result.replaceAll(`{${name}}`, String(replacement)), value);
}

export function hasUiKey(key) {
  return Boolean(
    (dictionary?.[locale]?.ui && Object.prototype.hasOwnProperty.call(dictionary[locale].ui, key)) ||
    (dictionary?.[FALLBACK_LOCALE]?.ui && Object.prototype.hasOwnProperty.call(dictionary[FALLBACK_LOCALE].ui, key))
  );
}

function mergeLocaleData(source, overrides) {
  if (!overrides) return source;
  const result = structuredClone(source);
  const merge = (target, patch) => Object.entries(patch).forEach(([key, value]) => {
    if (Array.isArray(value) && Array.isArray(target[key])) {
      target[key] = value.map((item, index) => {
        const original = item?.id ? target[key].find((candidate) => candidate.id === item.id) : target[key][index];
        return original && item && typeof item === 'object' ? { ...original, ...item } : item;
      });
    } else if (value && typeof value === 'object' && !Array.isArray(value) && target[key]) merge(target[key], value);
    else target[key] = value;
  });
  merge(result, overrides);
  return result;
}

export function localizeData(source, page) {
  if (locale === FALLBACK_LOCALE) return source;
  const overrides = dictionary?.[locale]?.[page];
  if (!overrides) return source;
  const localized = mergeLocaleData(source, overrides);
  if (page === 'packages') {
    localized.forEach((item) => {
      if (dictionary[locale].packages[item.name]) item.description = dictionary[locale].packages[item.name];
    });
  }
  if (page === 'docs') {
    Object.entries(overrides.modes || {}).forEach(([modeKey, modePatch]) => {
      const mode = localized.modes[modeKey];
      if (!mode) return;
      Object.entries(modePatch.sections || {}).forEach(([sectionId, sectionPatch]) => {
        const section = mode.sections.find((item) => item.id === sectionId);
        if (section) {
          const patch = { ...sectionPatch };
          if (Array.isArray(patch.links) && patch.links.every((link) => typeof link === 'string')) {
            patch.links = patch.links.map((label, index) => ({ ...(section.links[index] || {}), label }));
          }
          Object.assign(section, patch);
        }
      });
    });
  }
  return localized;
}

export function applyUi() {
  document.documentElement.lang = locale === 'en' ? 'en' : 'zh-CN';
  const hasKey = (key) => (dictionary?.[locale]?.ui && Object.prototype.hasOwnProperty.call(dictionary[locale].ui, key))
    || (dictionary?.[FALLBACK_LOCALE]?.ui && Object.prototype.hasOwnProperty.call(dictionary[FALLBACK_LOCALE].ui, key));
  document.querySelectorAll('[data-i18n]').forEach((element) => {
    if (hasKey(element.dataset.i18n)) element.textContent = t(element.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-html]').forEach((element) => {
    if (hasKey(element.dataset.i18nHtml)) element.innerHTML = t(element.dataset.i18nHtml).replaceAll('\n', '<br />');
  });
  document.querySelectorAll('[data-i18n-attr]').forEach((element) => {
    element.dataset.i18nAttr.split(';').forEach((mapping) => {
      const [attribute, key] = mapping.split('|');
      if (hasKey(key)) element.setAttribute(attribute, t(key));
    });
  });
  document.querySelectorAll('[data-language-toggle]').forEach((button) => {
    button.textContent = locale === 'en' ? '中' : 'EN';
    button.setAttribute('aria-label', locale === 'en' ? '切换为中文' : 'Switch to English');
    button.title = locale === 'en' ? '切换为中文' : 'Switch to English';
  });
  document.documentElement.dataset.i18nReady = 'true';
}

export function onLocaleChange(listener) { listeners.add(listener); return () => listeners.delete(listener); }

function persistLocale(nextLocale) {
  try { window.localStorage.setItem(LOCALE_KEY, nextLocale); } catch { /* URL state still keeps navigation consistent. */ }
  const url = new URL(window.location.href);
  url.searchParams.set('lang', nextLocale);
  window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
}

function syncLocaleLinks() {
  document.querySelectorAll('a[href]').forEach((link) => {
    const rawHref = link.getAttribute('href');
    if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('javascript:')) return;
    let target;
    try { target = new URL(rawHref, window.location.href); } catch { return; }
    if (target.origin === 'https://rpi-docs.bigfisharc.cn') {
      const path = target.pathname.replace(/^\/en(?=\/)/, '');
      target.pathname = locale === 'en' ? `/en${path}` : path;
      link.href = target.href;
      return;
    }
    if (target.origin !== window.location.origin || (!target.pathname.endsWith('.html') && target.pathname !== '/' && !target.pathname.endsWith('/'))) return;
    target.searchParams.set('lang', locale);
    link.setAttribute('href', `${target.pathname}${target.search}${target.hash}`);
  });
}

let fullDictLoaded = false;


let fullDictPromise = null;
let initBound = false;

function loadFullDictionary() {
  if (fullDictLoaded) return Promise.resolve();
  if (!fullDictPromise) {
    fullDictPromise = fetch('./data/locales.json?v=zed-eng-r9')
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!data) return;
        dictionary = data;
        if (embeddedUi) {
          for (const lang of ['zh', 'en']) {
            dictionary[lang] = dictionary[lang] || { ui: {} };
            dictionary[lang].ui = { ...(embeddedUi[lang] || {}), ...dictionary[lang].ui };
          }
        }
        fullDictLoaded = true;
        applyUi();
        syncLocaleLinks();
        listeners.forEach((listener) => listener(locale));
      })
      .catch(() => { /* Static HTML + embedded strings remain active */ });
  }
  return fullDictPromise;
}

export function initI18n() {
  // Apply synchronously from HTML + embedded strings — never block UI or images on locales.json.
  persistLocale(locale);
  applyUi();
  syncLocaleLinks();

  if (!initBound) {
    initBound = true;
    if (!linkObserver) {
      linkObserver = new MutationObserver(syncLocaleLinks);
      linkObserver.observe(document.body, { childList: true, subtree: true });
    }
    document.querySelectorAll('[data-language-toggle]').forEach((button) => {
      if (button.dataset.i18nBound) return;
      button.dataset.i18nBound = 'true';
      button.addEventListener('click', () => {
        locale = locale === 'en' ? 'zh' : 'en';
        persistLocale(locale);
        applyUi();
        syncLocaleLinks();
        listeners.forEach((listener) => listener(locale));
        if (!fullDictLoaded) {
          loadFullDictionary().then(() => {
            listeners.forEach((listener) => listener(locale));
          });
        }
      });
    });
  }

  if (!fullDictLoaded && locale === 'en') {
    return loadFullDictionary().then(() => locale, () => locale);
  }

  // For default Chinese, fetch full dictionary only after window load & idle so
  // fonts and screenshots get 100% of the network bandwidth first.
  if (!fullDictLoaded) {
    const isHome = document.body.classList.contains('home-page') || Boolean(document.querySelector('.hero-stage'));
    if (isHome) {
      // Homepage already renders all copy from embedded dictionary: defer full JSON until idle so hero images get bandwidth.
      const schedule = () => {
        const run = () => loadFullDictionary();
        if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 2000 });
        else window.setTimeout(run, 800);
      };
      if (document.readyState === 'complete') window.setTimeout(schedule, 600);
      else window.addEventListener('load', () => window.setTimeout(schedule, 600), { once: true });
    } else {
      // Subpages (packages, submit, etc.) rely on full dictionary for JS-rendered UI strings: start immediately.
      loadFullDictionary();
    }
  }
  return Promise.resolve(locale);
}
