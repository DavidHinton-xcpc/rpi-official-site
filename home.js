import { getLocale, initI18n, onLocaleChange, t } from './i18n.js?v=iron-brush-1';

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
  { k: 1, shortKey: 'ent1Name', kickerKey: 'ent1Kicker', enKey: 'ent1En', bodyKey: 'ent1Body', b1: 'ent1B1', b2: 'ent1B2', b3: 'ent1B3', cmdKey: 'ent1Cmd', linkKey: 'ent1Link', href: 'https://rpi-docs.bigfisharc.cn/rpi/guide.html', pos: { x: 50, y: 9 } },
  { k: 2, shortKey: 'ent2Name', kickerKey: 'ent2Kicker', enKey: 'ent2En', bodyKey: 'ent2Body', b1: 'ent2B1', b2: 'ent2B2', b3: 'ent2B3', cmdKey: 'ent2Cmd', linkKey: 'ent2Link', href: './packages.html?type=extension', pos: { x: 86, y: 29 } },
  { k: 3, shortKey: 'ent3Name', kickerKey: 'ent3Kicker', enKey: 'ent3En', bodyKey: 'ent3Body', b1: 'ent3B1', b2: 'ent3B2', b3: 'ent3B3', cmdKey: 'ent3Cmd', linkKey: 'ent3Link', href: './workrpi.html', pos: { x: 86, y: 71 } },
  { k: 4, shortKey: 'ent4Name', kickerKey: 'ent4Kicker', enKey: 'ent4En', bodyKey: 'ent4Body', b1: 'ent4B1', b2: 'ent4B2', b3: 'ent4B3', cmdKey: 'ent4Cmd', linkKey: 'ent4Link', href: 'https://rpi-docs.bigfisharc.cn/extensions/guides/remote.html', pos: { x: 50, y: 91 } },
  { k: 5, shortKey: 'ent5Name', kickerKey: 'ent5Kicker', enKey: 'ent5En', bodyKey: 'ent5Body', b1: 'ent5B1', b2: 'ent5B2', b3: 'ent5B3', cmdKey: 'ent5Cmd', linkKey: 'ent5Link', href: 'https://rpi-docs.bigfisharc.cn/extensions/catalog.html', pos: { x: 14, y: 71 } },
  { k: 6, shortKey: 'ent6Name', kickerKey: 'ent6Kicker', enKey: 'ent6En', bodyKey: 'ent6Body', b1: 'ent6B1', b2: 'ent6B2', b3: 'ent6B3', cmdKey: 'ent6Cmd', linkKey: 'ent6Link', href: 'https://rpi-docs.bigfisharc.cn/rpi/sdk.html', pos: { x: 14, y: 29 } },
];

const HERO_ITEMS = [
  { labelZh: '终端 TUI', labelEn: 'Terminal', title: 'rpi · terminal', img: './images/gallery/tui-native-mono.webp', cmd: 'rpi', link: '#gallery', phone: false },
  { labelZh: '浏览器 Web', labelEn: 'Browser', title: 'rpi-web · workspace', img: './images/gallery/rpi-web-live-desktop.webp', cmd: 'rpi install rpi-web', link: './packages.html?type=extension', phone: false },
  { labelZh: 'WorkrPi 桌面', labelEn: 'WorkrPi Desktop', title: 'workrpi · GPUI desktop', img: './images/gallery/workrpi-dark.webp', cmd: 'WorkrPi', link: './workrpi.html', phone: false },
  { labelZh: '手机移动', labelEn: 'Mobile', title: 'rpi-web · mobile view', img: './images/gallery/rpi-web-live-mobile.webp', cmd: 'LAN / 4G / 5G', link: './workrpi.html#mobile', phone: true },
];

let activeEntrance = 0;
let activeHero = 0;

function renderEntrance(index) {
  activeEntrance = index;
  const item = ENTRANCES[index];
  const stage = $('[data-orbit-stage]');
  const detail = $('[data-entrance-detail]');
  if (!stage || !detail) return;

  $$('.orbit-node', stage).forEach((btn, i) => {
    btn.classList.toggle('is-active', i === index);
    btn.setAttribute('aria-pressed', String(i === index));
  });
  $$('.orbit-spoke', stage).forEach((line, i) => line.classList.toggle('is-active', i === index));

  detail.innerHTML = `
    <div>
      <div class="entrance-detail-head">
        <span class="entrance-detail-index">0${item.k}</span>
        <span class="entrance-detail-cmd">${esc(t(`home2.${item.cmdKey}`))}</span>
      </div>
      <h3>${esc(t(`home2.${item.shortKey}`))}</h3>
      <div class="ed-en">${esc(t(`home2.${item.enKey}`))}</div>
      <p class="ed-body">${esc(t(`home2.${item.bodyKey}`))}</p>
      <ul>
        <li>${esc(t(`home2.${item.b1}`))}</li>
        <li>${esc(t(`home2.${item.b2}`))}</li>
        <li>${esc(t(`home2.${item.b3}`))}</li>
      </ul>
    </div>
    <div class="entrance-detail-foot">
      <a href="${esc(item.href)}" target="_blank" rel="noopener noreferrer">${esc(t(`home2.${item.linkKey}`))}</a>
      <span class="note" style="font-size:12.5px">0${item.k} / 06</span>
    </div>
  `;
}

function setupEntrances() {
  const stage = $('[data-orbit-stage]');
  if (!stage) return;
  const spokes = $('[data-orbit-spokes]', stage);

  // SVG viewBox 600x520; core at (300, 260)
  ENTRANCES.forEach((item, i) => {
    // Stop spokes slightly inside the node card so they never poke out on narrow screens
    const cx = 300 + ((item.pos.x / 100) * 600 - 300) * 0.88;
    const cy = 260 + ((item.pos.y / 100) * 520 - 260) * 0.88;
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', '300');
    line.setAttribute('y1', '260');
    line.setAttribute('x2', String(cx));
    line.setAttribute('y2', String(cy));
    line.setAttribute('class', 'orbit-spoke');
    spokes.appendChild(line);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'orbit-node';
    const narrow = window.innerWidth <= 720;
    const nx = narrow ? Math.min(82, Math.max(18, item.pos.x)) : item.pos.x;
    const ny = narrow ? (item.pos.y === 9 ? 10 : item.pos.y === 91 ? 90 : item.pos.y) : item.pos.y;
    btn.style.left = `${nx}%`;
    btn.style.top = `${ny}%`;
    btn.setAttribute('aria-label', t(`home2.${item.shortKey}`));
    btn.addEventListener('click', () => renderEntrance(i));
    btn.addEventListener('mouseenter', () => renderEntrance(i));
    stage.appendChild(btn);
  });

  renderEntrance(0);
}

function syncEntrancesText() {
  const stage = $('[data-orbit-stage]');
  if (!stage) return;
  const nodes = $$('.orbit-node', stage);
  ENTRANCES.forEach((item, i) => {
    if (!nodes[i]) return;
    nodes[i].innerHTML = `<span class="node-kicker">${esc(t(`home2.${item.kickerKey}`))}</span><span class="node-name">${esc(t(`home2.${item.shortKey}`))}</span>`;
    nodes[i].setAttribute('aria-label', t(`home2.${item.shortKey}`));
  });
  renderEntrance(activeEntrance);
}

/* --------------------------------------------------------------------------
   Hero preview switcher
   -------------------------------------------------------------------------- */
function renderHeroTabs() {
  const tabs = $('[data-hero-tabs]');
  if (!tabs) return;
  const en = getLocale() === 'en';
  tabs.innerHTML = HERO_ITEMS.map((item, i) => `
    <button class="entry-tab ${i === activeHero ? 'is-active' : ''}" type="button" role="tab" aria-selected="${i === activeHero}" data-hero-index="${i}">
      <span class="dot"></span>${esc(en ? item.labelEn : item.labelZh)}
    </button>
  `).join('');
  $$('[data-hero-index]', tabs).forEach((btn) => {
    btn.addEventListener('click', () => selectHero(Number(btn.dataset.heroIndex)));
  });
}

function selectHero(index) {
  activeHero = index;
  const item = HERO_ITEMS[index];
  renderHeroTabs();
  const img = $('[data-hero-img]');
  const media = $('[data-hero-media]');
  if (img) {
    img.style.opacity = '0';
    const nextSrc = item.img;
    const pre = new Image();
    pre.onload = () => { img.src = nextSrc; img.alt = item.title; img.style.opacity = '1'; };
    pre.onerror = () => { img.src = nextSrc; img.style.opacity = '1'; };
    pre.src = nextSrc;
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

# Headless server on a remote dev machine + local TUI client
rpi --server --port 7777
rpi --connect 127.0.0.1:7777 --token <token>`,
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
  if (content) content.textContent = ex.code;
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
function copyText(text) {
  navigator.clipboard?.writeText(text).then(
    () => showToast(t('home2.toastCopied')),
    () => showToast(t('home2.toastCopyFail')),
  );
}

async function init() {
  await initI18n();
  setupHeader();
  setupEntrances();
  syncEntrancesText();
  renderHeroTabs();
  selectHero(0);
  renderCodeTabs();
  updateCode();
  renderInstall();
  setupGallery();

  $('[data-copy-code]')?.addEventListener('click', () => copyText(CODE_EXAMPLES[activeCode].code));
  $('[data-copy-install]')?.addEventListener('click', () => copyText(INSTALL_COMMANDS[activeInstall].cmd));
  $('[data-copy-next]')?.addEventListener('click', () => copyText('rpi auth login && rpi'));
  $$('[data-install]').forEach((btn) => btn.addEventListener('click', () => {
    activeInstall = btn.dataset.install;
    renderInstall();
  }));

  onLocaleChange(() => {
    syncEntrancesText();
    renderHeroTabs();
    renderInstall();
  });

  loadLivePackageCount();
}

init().catch((err) => {
  console.error('Home init failed:', err);
});
