import { getLocale, initI18n, onLocaleChange, setEmbeddedHomeDictionary, t } from './i18n.js?v=zed-eng-r36c';

const EMBEDDED_HOME_DICT = { zh: {}, en: {} }; // home2 strings are built into i18n.js BUILTIN_UI

const $ = (sel, scope = document) => scope.querySelector(sel);
const $$ = (sel, scope = document) => [...scope.querySelectorAll(sel)];

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function showToast(message) {
  const el = $('[data-toast]');
  if (!el) return;
  el.textContent = message;
  el.classList.add('is-visible');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => el.classList.remove('is-visible'), 2200);
}

/* --------------------------------------------------------------------------
   Sticky header & mobile navigation
   -------------------------------------------------------------------------- */
function setupHeader() {
  const header = $('[data-sticky-header]');
  if (header) {
    const marker = document.createElement('div');
    marker.className = 'scroll-marker';
    document.body.prepend(marker);
    new IntersectionObserver(([entry]) => header.classList.toggle('is-scrolled', !entry.isIntersecting), { threshold: 0 }).observe(marker);
  }

}

/* --------------------------------------------------------------------------
   Six entrances data (bilingual via home2.ent* keys in locales.json)
   -------------------------------------------------------------------------- */
const ENTRANCES = [
  { k: 1, shortKey: 'ent1Name', img: './images/entrances/hero-tui-hd.webp', zoomImg: './images/entrances/tui-window-hd.png', kickerKey: 'ent1Kicker', enKey: 'ent1En', bodyKey: 'ent1Body', b1: 'ent1B1', b2: 'ent1B2', b3: 'ent1B3', cmdKey: 'ent1Cmd', linkKey: 'ent1Link', href: 'https://rpi-docs.bigfisharc.cn/rpi/guide.html', pos: { x: 50, y: 9 } },
  { k: 2, shortKey: 'ent2Name', img: './images/entrances/hero-web-hd.webp', zoomImg: './images/entrances/web-desktop-hd.webp', kickerKey: 'ent2Kicker', enKey: 'ent2En', bodyKey: 'ent2Body', b1: 'ent2B1', b2: 'ent2B2', b3: 'ent2B3', cmdKey: 'ent2Cmd', linkKey: 'ent2Link', href: './packages.html?type=extension', pos: { x: 86, y: 29 } },
  { k: 3, shortKey: 'ent3Name', img: './images/entrances/workrpi-desktop-hd.webp', zoomImg: './images/workrpi/workbench-zh-hd.webp', kickerKey: 'ent3Kicker', enKey: 'ent3En', bodyKey: 'ent3Body', b1: 'ent3B1', b2: 'ent3B2', b3: 'ent3B3', cmdKey: 'ent3Cmd', linkKey: 'ent3Link', href: './workrpi.html', pos: { x: 86, y: 71 } },
  { k: 4, shortKey: 'ent4Name', img: './images/entrances/ent4-workrpi-devices-v2.webp', zoomImg: './images/entrances/ent4-workrpi-devices-v2.webp', kickerKey: 'ent4Kicker', enKey: 'ent4En', bodyKey: 'ent4Body', b1: 'ent4B1', b2: 'ent4B2', b3: 'ent4B3', cmdKey: 'ent4Cmd', linkKey: 'ent4Link', href: './workrpi.html#mobile', pos: { x: 50, y: 91 } },
  { k: 5, shortKey: 'ent5Name', img: './images/entrances/ent6-mcp.webp', kickerKey: 'ent5Kicker', enKey: 'ent5En', bodyKey: 'ent5Body', b1: 'ent5B1', b2: 'ent5B2', b3: 'ent5B3', cmdKey: 'ent5Cmd', linkKey: 'ent5Link', href: './packages.html?type=extension', pos: { x: 14, y: 71 } },
  { k: 6, shortKey: 'ent6Name', img: './images/entrances/ent7-sdk.webp', kickerKey: 'ent6Kicker', enKey: 'ent6En', bodyKey: 'ent6Body', b1: 'ent6B1', b2: 'ent6B2', b3: 'ent6B3', cmdKey: 'ent6Cmd', linkKey: 'ent6Link', href: 'https://rpi-docs.bigfisharc.cn/rpi/sdk.html', pos: { x: 14, y: 29 } },
];

const HERO_ITEMS = [
  { labelZh: 'WorkrPi', labelEn: 'WorkrPi', title: 'WorkrPi · desktop + mobile app', img: './images/entrances/hero-workrpi-hd.webp', zoomImg: './images/entrances/hero-workrpi-hd.webp', cmd: 'WorkrPi v0.1.93 · desktop & Android', link: './workrpi.html', phone: false },
  { labelZh: '浏览器 Web', labelEn: 'Browser (rpi-web)', title: 'rpi-web · desktop + mobile browser', img: './images/entrances/hero-web-hd.webp', zoomImg: './images/entrances/hero-web-hd.webp', cmd: 'rpi install rpi-web', link: './packages.html?type=extension', phone: false },
  { labelZh: '终端 TUI', labelEn: 'Terminal', title: 'rpi · terminal', img: './images/entrances/hero-tui-hd.webp', zoomImg: './images/entrances/tui-window-hd.png', cmd: 'rpi', link: '#entrances', phone: false },
];

let activeEntrance = 0;
let activeHero = 0;

function renderEntrance(index) {
  activeEntrance = index;
  const item = ENTRANCES[index];
  const detail = $('[data-entrance-detail]');
  const img = $('[data-entrance-img]');
  if (!detail) return;

  $$('[data-entrance-tab]').forEach((btn, i) => {
    const active = i === index;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
    btn.tabIndex = active ? 0 : -1;
  });

  if (img && item.img) {
    const nextSrc = item.img;
    img.alt = t(`home2.${item.shortKey}`);
    img.dataset.zoomSrc = item.zoomImg || nextSrc;
    if (img.getAttribute('src') !== nextSrc) {
      img.src = nextSrc;
    }
  }

  detail.innerHTML = `
    <div class="entrance-info-top">
      <div style="min-width:0;flex:1">
        <h3>${esc(t(`home2.${item.shortKey}`))}</h3>
        <div class="ed-en">${esc(t(`home2.${item.enKey}`))}</div>
      </div>
      <code class="entrance-cmd-chip">${esc(t(`home2.${item.cmdKey}`))}</code>
    </div>
    <p class="ed-body">${esc(t(`home2.${item.bodyKey}`))}</p>
    <ul class="entrance-points">
      <li>${esc(t(`home2.${item.b1}`))}</li>
      <li>${esc(t(`home2.${item.b2}`))}</li>
      <li>${esc(t(`home2.${item.b3}`))}</li>
    </ul>
    <div class="entrance-info-foot">
      <a href="${esc(item.href)}" ${item.href.startsWith('http') ? 'target="_blank" rel="noopener noreferrer"' : ''}>${esc(t(`home2.${item.linkKey}`))}</a>
      <span style="font-family:var(--font-mono);font-size:12px;color:var(--muted)">0${item.k} / 06</span>
    </div>
  `;
}

function setupEntrances() {
  const tabsWrap = $('[data-entrances-tabs]');
  if (!tabsWrap) return;
  tabsWrap.innerHTML = ENTRANCES.map((item, i) => `
    <button type="button" role="tab" class="entrance-tab ${i === 0 ? 'is-active' : ''}" data-entrance-tab="${i}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">
      <span class="et-kicker">0${item.k}</span>
      <span class="et-name">${esc(t(`home2.${item.shortKey}`))}</span>
    </button>
  `).join('');

  const buttons = $$('[data-entrance-tab]', tabsWrap);
  buttons.forEach((btn, i) => {
    btn.addEventListener('click', () => renderEntrance(i));
    btn.addEventListener('keydown', (ev) => {
      let next = null;
      if (ev.key === 'ArrowRight') next = (i + 1) % ENTRANCES.length;
      if (ev.key === 'ArrowLeft') next = (i - 1 + ENTRANCES.length) % ENTRANCES.length;
      if (ev.key === 'Home') next = 0;
      if (ev.key === 'End') next = ENTRANCES.length - 1;
      if (next !== null) {
        ev.preventDefault();
        renderEntrance(next);
        buttons[next].focus();
      }
    });
  });
  renderEntrance(activeEntrance || 0);
}

function syncEntrancesText() {
  const tabsWrap = $('[data-entrances-tabs]');
  if (!tabsWrap) return;
  $$('[data-entrance-tab]', tabsWrap).forEach((btn, i) => {
    const nameEl = btn.querySelector('.et-name');
    if (nameEl) { const nv = t(`home2.${ENTRANCES[i].shortKey}`); if (nameEl.textContent !== nv) nameEl.textContent = nv; }
  });
  renderEntrance(activeEntrance || 0);
}

/* --------------------------------------------------------------------------
   Hero preview switcher
   -------------------------------------------------------------------------- */
let heroTabsBound = false;
function renderHeroTabs() {
  const tabs = $('[data-hero-tabs]');
  if (!tabs) return;
  const en = getLocale() === 'en';
  const existing = $$('[data-hero-index]', tabs);
  if (existing.length === HERO_ITEMS.length) {
    existing.forEach((btn, i) => {
      const label = en ? HERO_ITEMS[i].labelEn : HERO_ITEMS[i].labelZh;
      if (btn.textContent !== label) btn.textContent = label;
      btn.classList.toggle('is-active', i === activeHero);
      btn.setAttribute('aria-selected', String(i === activeHero));
    });
  } else {
    tabs.innerHTML = HERO_ITEMS.map((item, i) => `
      <button class="entry-tab ${i === activeHero ? 'is-active' : ''}" type="button" role="tab" aria-selected="${i === activeHero}" data-hero-index="${i}">${esc(en ? item.labelEn : item.labelZh)}</button>
    `).join('');
  }
  if (!heroTabsBound) {
    heroTabsBound = true;
    tabs.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-hero-index]');
      if (btn) selectHero(Number(btn.dataset.heroIndex));
    });
  }
}

function selectHero(index) {
  activeHero = index;
  const item = HERO_ITEMS[index];
  renderHeroTabs();
  const img = $('[data-hero-img]');
  const media = $('[data-hero-media]');
  if (img) {
    const nextSrc = item.img;
    img.alt = item.title;
    img.dataset.zoomSrc = item.zoomImg || nextSrc;
    if (img.getAttribute('src') !== nextSrc) {
      img.src = nextSrc;
    }
  }
  if (media) media.classList.toggle('is-phone', item.phone);
  const title = $('[data-hero-stage-title]');
  const cmd = $('[data-hero-cmd]');
  const link = $('[data-hero-link]');
  if (title) title.textContent = item.title;
  if (cmd) cmd.textContent = item.cmd;
  if (link) link.href = item.link;
}

/* --------------------------------------------------------------------------
   Code examples (official docs snippets)
   -------------------------------------------------------------------------- */
const CODE_EXAMPLES = [
  {
    label: 'Agent + Events',
    file: 'src/main.rs',
    code: `use rpi_agent::{stream_fn, AgentBuilder};
use rpi_ai::providers::faux::{FauxProvider, FauxScript};
use rpi_ai::Provider;

#[tokio::main]
async fn main() {
    let provider = FauxProvider::new(FauxScript::new().with_text("Hello from rpi!"));
    let model = provider.default_model().clone();
    let agent = AgentBuilder::new()
        .model(model)
        .stream_fn(stream_fn(move |m, ctx, opts| {
            tokio::task::block_in_place(|| {
                tokio::runtime::Handle::current()
                    .block_on(provider.stream_simple(m, ctx, opts))
            })
        }))
        .build()
        .expect("build agent");

    let mut events = agent.subscribe();
    agent.prompt("Hi").await.expect("run prompt");
    while let Ok(ev) = events.try_recv() {
        println!("{}", ev.type_tag());
        if ev.is_terminal() { break; }
    }
}`,
  },
  {
    label: 'Cargo.toml',
    file: 'Cargo.toml',
    code: `[package]
name = "my-rpi-agent"
version = "0.1.0"
edition = "2021"

# Only two product crates for the core loop:
# rpi-ai (models/streaming) + rpi-agent (loop/tools).
# Add rpi-tools and rpi-harness when you need files & sessions.
[dependencies]
rpi-agent = "1.6.1"
rpi-ai = "1.6.1"
tokio = { version = "1", features = ["macros", "rt-multi-thread"] }`,
  },
  {
    label: 'CLI & Remote',
    file: 'terminal.sh',
    code: `# Interactive TUI in the current project
rpi

# One-shot question, exits after completion
rpi -p "Summarize this project's directory structure"

# Machine-readable JSON event stream for pipelines
rpi --mode json -p "List the risks in src/lib.rs"

# Resume the most recent session after an interruption
rpi --continue

# Headless stdio host driven by extensions / MCP bridge
rpi --mode rpc`,
  },
];

let activeCode = 0;

function renderCodeTabs() {
  const tabs = $('[data-code-tabs]');
  if (!tabs) return;
  tabs.innerHTML = CODE_EXAMPLES.map((ex, i) => `
    <button class="code-tab ${i === activeCode ? 'is-active' : ''}" type="button" role="tab" aria-selected="${i === activeCode}" data-code-index="${i}">
      <span class="tab-dot"></span>${esc(ex.label)}
    </button>
  `).join('');
  $$('[data-code-index]', tabs).forEach((btn) => btn.addEventListener('click', () => {
    activeCode = Number(btn.dataset.codeIndex);
    renderCodeTabs();
    updateCode();
  }));
}

function updateCode() {
  const ex = CODE_EXAMPLES[activeCode];
  const file = $('[data-code-file]');
  const content = $('[data-code-content]');
  if (file) file.textContent = ex.file;
  if (content) {
    content.innerHTML = highlightCode(ex.code, ex.file);
    $$('[data-code-index]').forEach((b) => b.classList.remove('is-active'));
  }
}

function escapeHtml(v) {
  return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function highlightCode(src, file) {
  const isToml = file.endsWith('.toml');
  const isShell = file.endsWith('.sh');
  const pattern = isToml
    ? /(#[^\n]*)|("[^"\n]*")|(^\s*\[[^\]\n]+\])|(^\s*[a-zA-Z0-9_-]+)(?=\s*=)|(\b\d+(?:\.\d+)*\b)/gm
    : isShell
      ? /(#[^\n]*)|("[^"\n]*")|^(rpi\b)/gm
      : /(\/\/[^\n]*)|("(?:\\.|[^"\\])*")|(#\[[^\]]*\])|\b(use|mod|pub|struct|impl|fn|let|mut|async|await|move|for|in|while|if|else|return|match|trait|type|const|static|crate|self|Self|tokio)\b|\b(i32|u32|usize|String|Vec|Option|Result|Box|Self)\b|\b([a-zA-Z_][a-zA-Z0-9_]*)\s*(?=\()|\b(\d+)\b/g;

  let out = '';
  let last = 0;
  let m;
  while ((m = pattern.exec(src)) !== null) {
    out += escapeHtml(src.slice(last, m.index));
    const [full, cm, str, extra3, kw, type, fn, num] = m;
    if (isToml) {
      if (cm) out += `<span class="tok-cm">${escapeHtml(cm)}</span>`;
      else if (str) out += `<span class="tok-str">${escapeHtml(str)}</span>`;
      else if (extra3) out += `<span class="tok-type">${escapeHtml(extra3)}</span>`;
      else if (kw) out += `<span class="tok-kw">${escapeHtml(kw)}</span>`;
      else out += `<span class="tok-num">${escapeHtml(full)}</span>`;
    } else if (isShell) {
      if (cm) out += `<span class="tok-cm">${escapeHtml(cm)}</span>`;
      else if (str) out += `<span class="tok-str">${escapeHtml(str)}</span>`;
      else out += `<span class="tok-fn">${escapeHtml(full)}</span>`;
    } else {
      if (cm) out += `<span class="tok-cm">${escapeHtml(cm)}</span>`;
      else if (str) out += `<span class="tok-str">${escapeHtml(str)}</span>`;
      else if (extra3) out += `<span class="tok-attr">${escapeHtml(extra3)}</span>`;
      else if (kw) out += `<span class="tok-kw">${escapeHtml(kw)}</span>`;
      else if (type) out += `<span class="tok-type">${escapeHtml(type)}</span>`;
      else if (fn) out += `<span class="tok-fn">${escapeHtml(fn)}</span>`;
      else out += `<span class="tok-num">${escapeHtml(num || full)}</span>`;
    }
    last = pattern.lastIndex;
  }
  out += escapeHtml(src.slice(last));
  return out;
}

/* --------------------------------------------------------------------------
   Install tabs
   -------------------------------------------------------------------------- */
const INSTALL_COMMANDS = {
  script: { labelZh: '预编译二进制 · 自动校验 SHA-256', labelEn: 'Prebuilt binary · SHA-256 verified', cmd: 'curl -fsSL https://raw.githubusercontent.com/bigfish1913/pi-rust/v1.6.1/scripts/install.sh | sh' },
  brew: { labelZh: 'Homebrew · Apple Silicon / Linux (glibc)', labelEn: 'Homebrew · Apple Silicon / Linux (glibc)', cmd: 'brew tap bigfish1913/tap && brew install bigfish1913/tap/rpi' },
  npm: { labelZh: 'npm · 需要 Node.js 20+，自动下载原生二进制', labelEn: 'npm · needs Node.js 20+, downloads native binary', cmd: 'npm install -g @bigfishnpm/rpi@1.6.1' },
  scoop: { labelZh: 'Windows x64 · Scoop', labelEn: 'Windows x64 · Scoop', cmd: 'scoop bucket add bigfish1913 https://github.com/bigfish1913/scoop-bucket; scoop install bigfish1913/rpi' },
  ps: { labelZh: 'Windows x64 · PowerShell 5.1+ 脚本', labelEn: 'Windows x64 · PowerShell 5.1+ script', cmd: "irm https://raw.githubusercontent.com/bigfish1913/pi-rust/v1.6.1/scripts/install.ps1 | iex" },
  cargo: { labelZh: '从 crates.io 编译 · 需要 Rust 1.101+', labelEn: 'Build from crates.io · requires Rust 1.101+', cmd: 'cargo install rpi-cli --version 1.6.1 --locked' },
};

let activeInstall = 'script';

function renderInstall() {
  const info = INSTALL_COMMANDS[activeInstall];
  $$('[data-install]').forEach((btn) => btn.classList.toggle('is-active', btn.dataset.install === activeInstall));
  const cmdEl = $('[data-install-cmd]');
  if (cmdEl) cmdEl.textContent = info.cmd;
  const label = $('.install-tabs + .command-label');
  if (label) label.textContent = getLocale() === 'en' ? info.labelEn : info.labelZh;
}

/* --------------------------------------------------------------------------
   Gallery filter & lightbox
   -------------------------------------------------------------------------- */
function setupGallery() {
  $$('[data-gallery-tabs] [data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const f = btn.dataset.filter;
      $$('[data-gallery-tabs] [data-filter]').forEach((b) => b.classList.toggle('is-active', b === btn));
      $$('[data-gallery-grid] [data-cat]').forEach((card) => {
        card.hidden = f !== 'all' && card.dataset.cat !== f;
      });
    });
  });

  const dialog = $('[data-lightbox]');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  const img = $('img', dialog);
  $$('[data-zoom]').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      img.src = a.getAttribute('href');
      img.alt = $('img', a)?.alt || '';
      dialog.showModal();
    });
  });
  const close = () => dialog.close();
  $('[data-lightbox-close]', dialog)?.addEventListener('click', close);
  dialog.addEventListener('click', (e) => { if (e.target === dialog) close(); });
}

/* --------------------------------------------------------------------------
   Live package count (graceful fallback to embedded 64)
   -------------------------------------------------------------------------- */
async function loadLivePackageCount() {
  if (/(^|\.)github\.io$/i.test(window.location.hostname)) return;
  try {
    const resp = await fetch('./api/meta', { headers: { accept: 'application/json' } });
    if (!resp.ok) return;
    const meta = await resp.json();
    // Try packages endpoint for accurate published total
    const r2 = await fetch('./api/packages?perPage=1&page=1', { headers: { accept: 'application/json' } });
    if (r2.ok) {
      const d = await r2.json();
      const total = d?.meta?.total;
      if (typeof total === 'number' && total > 0) {
        $$('[data-live-package-count]').forEach((el) => { el.textContent = String(total); });
      }
    }
    void meta;
  } catch { /* Static snapshot fallback is already rendered */ }
}

/* --------------------------------------------------------------------------
   Copy buttons
   -------------------------------------------------------------------------- */
const COPY_ICON_HTML = '<svg class="icon-copy" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="9" y="9" width="12" height="12" rx="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>';
const CHECK_ICON_HTML = '<svg class="icon-check" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20 6 9 17l-5-5"></path></svg>';

function flashCopyButton(btn) {
  if (!btn) return;
  btn.classList.add('is-copied');
  const hadText = btn.textContent.trim().length > 0 && btn.querySelector('span');
  if (hadText) {
    // Keep label, only swap icon part at end
    const svg = btn.querySelector('svg.icon-copy');
    if (svg) svg.outerHTML = CHECK_ICON_HTML;
  } else {
    btn.innerHTML = CHECK_ICON_HTML;
  }
  clearTimeout(btn._flashTimer);
  btn._flashTimer = setTimeout(() => {
    btn.classList.remove('is-copied');
    const svg = btn.querySelector('svg.icon-check');
    if (svg) svg.outerHTML = COPY_ICON_HTML;
  }, 1600);
}

async function copyText(text, btn) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;left:-9999px;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    flashCopyButton(btn);
    showToast(t('home2.toastCopied'));
  } catch {
    showToast(t('home2.toastCopyFail'));
  }
}

function bootHomeUi() {
  setupHeader();
  setupEntrances();
  syncEntrancesText();
  renderHeroTabs();
  selectHero(activeHero);
  renderCodeTabs();
  updateCode();
  renderInstall();
  setupGallery();
}

function bindHomeActions() {
  if (bindHomeActions.bound) return;
  bindHomeActions.bound = true;
  $$('[data-copy-code]').forEach((btn) => btn.addEventListener('click', () => copyText(CODE_EXAMPLES[activeCode].code, btn)));
  $$('[data-copy-install]').forEach((btn) => btn.addEventListener('click', () => copyText(INSTALL_COMMANDS[activeInstall].cmd, btn)));
  $$('[data-copy-next]').forEach((btn) => btn.addEventListener('click', () => copyText('rpi auth login && rpi', btn)));
  $$('[data-install]').forEach((btn) => btn.addEventListener('click', () => {
    activeInstall = btn.dataset.install;
    renderInstall();
  }));
}

function syncHomeLabels() {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const k = el.dataset.i18n;
    if (k.startsWith('home2.')) {
      const v = t(k);
      if (v && v !== k && el.textContent !== v) el.textContent = v;
    }
  });
  document.querySelectorAll('[data-i18n-html]').forEach((el) => {
    const k = el.dataset.i18nHtml;
    if (k.startsWith('home2.')) {
      const raw = t(k);
      if (!raw || raw === k) return;
      const next = raw.replaceAll('\n', '<br />');
      const norm = (x) => String(x || '').replace(/<br\s*\/?>/gi, '<br>').replace(/\s+/g, ' ').trim();
      if (norm(el.innerHTML) !== norm(next)) el.innerHTML = next;
    }
  });
  $$('[data-entrance-tab]').forEach((btn, i) => {
    const item = ENTRANCES[i];
    const nameEl = btn.querySelector('.et-name');
    if (nameEl && item) {
      const v = t(`home2.${item.shortKey}`);
      if (v && v !== `home2.${item.shortKey}`) nameEl.textContent = v;
    }
  });
  renderEntrance(activeEntrance);
  renderHeroTabs();
  renderInstall();
}

function bootHomeUiFirstPaint() {
  setupHeader();
  renderHeroTabs();
  selectHero(activeHero);
}

async function init() {
  bootHomeUiFirstPaint();
  bindHomeActions();

  onLocaleChange(() => {
    syncEntrancesText();
    renderHeroTabs();
    renderInstall();
    syncHomeLabels();
  });

  initI18n().then(() => {
    // Avoid re-rendering DOM when strings are identical (applyUi already skips unchanged nodes)
    renderInstall();
  }).catch(() => {});

  // Defer non-above-the-fold DOM work (code highlighter, gallery bindings, install tabs) to idle time
  const idleWork = () => {
    try { renderCodeTabs(); updateCode(); renderInstall(); setupGallery(); setupEntrances(); syncEntrancesText(); } catch (e) {}
  };
  if ('requestIdleCallback' in window) window.requestIdleCallback(idleWork, { timeout: 1200 });
  else setTimeout(idleWork, 120);

  loadLivePackageCount();
}

init().catch((err) => {
  console.error('Home init failed:', err);
});
