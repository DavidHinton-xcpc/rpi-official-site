import { getLocale, initI18n, onLocaleChange, setEmbeddedHomeDictionary, t } from './i18n.js?v=zed-eng-r31';

const EMBEDDED_HOME_DICT = {"zh": {"action.copy": "复制", "home2.title": "rpi — Rust, Rich and Reusable Agent", "home2.heroKickerEn": "Rust-native · Library-first · Boundless shells", "home2.eyebrow": "RUST NATIVE · LIBRARY-FIRST · ABI v1", "home2.heroTitle": "<em>Rust, Rich and Reusable Agent</em>", "home2.heroLead": "一个用 Rust 编写的原生编程 Agent。下载独立二进制，配置模型就能在终端使用；同一内核也支持浏览器、桌面与手机客户端，以及 MCP、远程连接和 Rust SDK 嵌入。", "home2.ctaStart": "开始使用", "home2.ctaDocs": "阅读文档", "home2.benefit1": "更小", "home2.benefit1Sub": "独立二进制 · 21.8 MiB 安装体积", "home2.benefit2": "更快", "home2.benefit2Sub": "17.7 ms 冷启动 · 12 MiB 就绪内存", "home2.benefit3": "多入口", "home2.benefit3Sub": "终端、Web、桌面与手机共用内核", "home2.heroTagLabel": "ONE CORE · MULTIPLE SHELLS", "home2.stageReady": "就绪", "home2.stat1Label": "单任务就绪驻留内存 RSS · vs pi 91.5 MiB", "home2.stat2Label": "1,000 并发 Agent 共享宿主整组物理内存", "home2.stat3Label": "冷启动至会话就绪 · vs pi 189.5 ms", "home2.stat4Label": "官网实时收录的扩展、技能、桌面插件与集合包", "home2.benchNote": "离线基准：rpi vs pi 同机测试（21.8 MiB vs 384.9 MiB 安装体积）；1,000 Agent 并发基准（Apple M6，三轮中位数）。", "home2.benchLink": "查看完整基准与测试口径 →", "home2.whyEyebrow": "01 / 设计原则 · WHY RPI", "home2.whyTitle": "一个轻量的核心，<br />按需组合能力。", "home2.whyBody": "rpi 把模型接入、Agent 循环、工具和会话管理拆成独立的 Rust crate，再通过稳定 ABI 暴露插件接口。你可以直接用命令行，也可以把它嵌进自己的程序。", "home2.rRustTitle": "原生性能", "home2.rRustBody": "没有垃圾回收停顿，没有 Node.js 运行时。单个原生二进制，scp 到服务器或容器里即可运行。", "home2.rRichTitle": "丰富扩展", "home2.rRichBody": "通过稳定 C ABI 加载 cdylib 插件扩展工具、模型和命令；Skills 与 Package 支持纯配置分发。", "home2.rReusableTitle": "可复用内核", "home2.rReusableBody": "在 Cargo.toml 里引入 rpi-agent 和 rpi-ai，即可在你的进程里运行 Agent 循环，用 FauxProvider 做离线测试。", "home2.f1Title": "单文件分发", "home2.f1Desc": "安装包仅 21.8 MiB（同机对比 pi 为 384.9 MiB），无需预装 Node 或 Python。", "home2.f2Title": "会话持久化", "home2.f2Desc": "会话按帧写入 JSONL。进程中断后可以从最后一帧恢复，也可以分叉或导出。", "home2.f3Title": "离线确定性测试", "home2.f3Desc": "内置 FauxProvider 和内存执行环境，不联网、不需要 API Key 也能测试工具循环。", "home2.f4Title": "多模型接入", "home2.f4Desc": "支持 Anthropic、OpenAI 兼容接口、DeepSeek、Codex、OpenRouter，以及本地 llama.cpp 和自建网关。", "home2.entryEyebrow": "02 / 多入口 · ONE CORE, MANY INTERFACES", "home2.entryTitle": "六种方式接入，<br />共用同一个运行时。", "home2.entryBody": "终端、浏览器、桌面应用、手机或你自己的 Rust 程序都只是前端界面，Agent 循环与工具执行统一由 rpi 内核完成。", "home2.orbitCoreSub": "LIBRARY-FIRST", "home2.ent1Kicker": "01 · TERMINAL", "home2.ent1Name": "终端 TUI", "home2.ent1En": "Official terminal interface, keyboard-driven and fast.", "home2.ent1Body": "在项目目录运行 rpi，进入官方终端界面（rpi-tui 扩展驱动）：支持斜杠命令、文件路径补全、工具调用面板与多套主题。也支持 rpi -p 单次执行和 --mode json 管道输出。", "home2.ent1B1": "快捷键、草稿恢复、会话分叉一应俱全", "home2.ent1B2": "rpi -p 单次执行，--mode json 输出 JSONL 事件流", "home2.ent1B3": "修 Bug 任务峰值 RSS 实测约 40.5 MiB", "home2.ent1Cmd": "rpi", "home2.ent1Link": "终端使用指南 ↗", "home2.ent2Kicker": "02 · BROWSER", "home2.ent2Name": "浏览器 rpi-web", "home2.ent2En": "A thin browser shell. The server does the lifting.", "home2.ent2Body": "安装 rpi-web 扩展后，在浏览器里获得完整工作区：按项目管理会话、流式查看 Markdown 与代码 Diff、预览文件，手机浏览器也会自动切换为窄屏布局。", "home2.ent2B1": "后端直接复用 rpi 进程，不额外引入 Node 前端服务", "home2.ent2B2": "逐行 Diff 审阅、文件预览、工具调用卡片折叠", "home2.ent2B3": "密码保护 + Host 白名单，可安全在局域网开放", "home2.ent2Cmd": "rpi install rpi-web", "home2.ent2Link": "Web 扩展详情 ↗", "home2.ent3Kicker": "03 · DESKTOP", "home2.ent3Name": "WorkrPi 桌面端", "home2.ent3En": "WorkrPi desktop workbench and mobile companion app, built with Rust + GPUI.", "home2.ent3Body": "WorkrPi 提供桌面端（macOS / Windows / Linux）与 Android 手机 App：桌面工作台负责代码差异审阅与项目管理，手机 App 扫码即可接上同一台电脑继续会话。", "home2.ent3B1": "GPUI 原生渲染文件树、对话流与 Git 差异审查面板", "home2.ent3B2": "支持经 ACP 切换 Claude / Codex / OpenCode / Pi 后端", "home2.ent3B3": "桌面插件市场 + 扫码绑定 + 平板多窗格工作台", "home2.ent3Cmd": "WorkrPi v0.1.93", "home2.ent3Link": "了解 WorkrPi ↗", "home2.ent4Kicker": "04 · REMOTE", "home2.ent4Name": "手机移动端", "home2.ent4En": "Continue the same session from your phone or a remote terminal.", "home2.ent4Body": "离开电脑后可以继续跟进任务：用 WorkrPi 手机 App（Android）扫码配对桌面端，或在手机浏览器打开 rpi-web 工作区审阅 Diff、确认权限请求。", "home2.ent4B1": "WorkrPi 手机 App 扫码绑定，同一 Wi-Fi 即扫即连", "home2.ent4B2": "窄屏专门优化：折叠工具卡片、逐行审阅 Diff", "home2.ent4B3": "局域网直连与 EasyTier 跨网漫游（手机 App 实测画面）", "home2.ent4Cmd": "手机扫码绑定 · LAN 直连", "home2.ent4Link": "手机与远程连接指南 ↗", "home2.ent5Kicker": "05 · MCP / ACP", "home2.ent5Name": "MCP / ACP 协议", "home2.ent5En": "Expose rpi as a tool for other clients and editors.", "home2.ent5Body": "通过 rpi-mcp-bridge 把 rpi 的能力以 MCP 服务器形式提供给 Claude Desktop、Zed 等客户端；通过 rpi-acp 作为 ACP 后端接入编辑器，或使用 HTTP/SSE 接口与其他 Agent 协作。", "home2.ent5B1": "rpi-mcp-bridge 独立可执行文件，支持 stdio 与 Streamable HTTP", "home2.ent5B2": "rpi-acp 接入 Zed 等 ACP 客户端，rpi-http 提供 HTTP/SSE API", "home2.ent5B3": "同一套工具与技能，在别的 Agent 工作流里直接复用", "home2.ent5Cmd": "rpi-mcp-bridge", "home2.ent5Link": "查看扩展与协议适配器 ↗", "home2.ent6Kicker": "06 · SDK", "home2.ent6Name": "Rust SDK 嵌入", "home2.ent6En": "No subprocess. Just Rust crates.", "home2.ent6Body": "最轻量的接入方式：不启动子进程，直接在 Cargo.toml 里依赖 rpi-agent 与 rpi-ai，用 AgentBuilder 组装模型、工具和会话，在你的应用进程内部运行。", "home2.ent6B1": "11 个产品 crate 单向分层，只按需依赖你用到的那一层", "home2.ent6B2": "ExecutionEnv 隔离执行环境，测试可用 InMemoryExecutionEnv", "home2.ent6B3": "rpi-harness 提供会话树、上下文压缩与结算恢复", "home2.ent6Cmd": "cargo add rpi-agent rpi-ai", "home2.ent6Link": "Rust SDK 文档 ↗", "home2.archEyebrow": "03 / 架构 · CRATE ARCHITECTURE", "home2.archTitle": "按需依赖的 Crate 分层。", "home2.archBody": "产品 crate 之间单向依赖，层次清晰。只引入你需要的层，减小编译体积。", "home2.layer1Label": "Models & stream", "home2.layer1Desc": "消息类型、Provider 适配与流式事件", "home2.layer2Label": "Agent loop", "home2.layer2Desc": "工具调用、事件总线、队列与取消", "home2.layer3Label": "Built-in tools", "home2.layer3Desc": "read / write / edit / bash 与执行环境", "home2.layer4Label": "Session & durable", "home2.layer4Desc": "会话树、JSONL 持久化、压缩与恢复", "home2.layer5Label": "Host assembly", "home2.layer5Desc": "CLI、TUI、RPC、JSON 模式与插件加载", "home2.archNote": "另有 rpi-runtime、rpi-durable、rpi-plugin-sdk、rpi-extensions、rpi-tui 组件库与 rpi-telemetry 等 crate，完整依赖图见 SDK 文档。", "home2.codeEyebrow": "04 / 嵌入式 SDK · START SMALL", "home2.codeTitle": "几十行 Rust，<br />跑通 Agent 循环。", "home2.codeBody": "不需要先搭服务器，也不需要申请 API Key。用内置的离线 FauxProvider 跑通事件循环，再按需替换为真实模型与工具。", "home2.codeNote": "离线 FauxProvider 示例，不需要 API Key；在仓库 examples 目录中可直接运行。", "home2.galleryEyebrow": "05 / 真实界面 · INTERFACES", "home2.galleryTitle": "真实运行界面。", "home2.galleryBody": "以下截图来自本机 rpi 1.6.x 和官方发布版本的真实界面：终端 TUI、浏览器工作区、Diff 审阅、WorkrPi 桌面端与手机端。", "home2.gTabAll": "全部现场", "home2.gTabTui": "终端 TUI", "home2.gTabWeb": "浏览器 Web", "home2.gTabWork": "WorkrPi 桌面与移动", "home2.g1Kicker": "LIVE CAPTURE · rpi 1.6.x TUI", "home2.g1Title": "终端 TUI：读取代码并执行测试", "home2.g1Desc": "本机隔离环境实拍：绿色字标、read 与 bash 工具调用块折叠展示输出，底部实时显示工作目录与上下文占用。", "home2.g1Link": "安装并开始使用 ↓", "home2.g2Kicker": "LIVE CAPTURE · rpi-web v0.2.22", "home2.g2Title": "浏览器里的工具卡片与代码 Diff", "home2.g2Desc": "左侧按项目组织会话，右侧展开 edit 工具的红绿行级差异与执行结果。", "home2.g2Link": "查看 rpi-web 扩展 ↗", "home2.g3Kicker": "MOBILE · 同一工作区", "home2.g3Title": "手机浏览器接着审阅 Diff", "home2.g3Desc": "窄屏下工具卡片自动折叠、Diff 红绿高亮完整展开，手机上可以直接追问或确认权限。", "home2.g3Link": "远程会话与访问控制 ↗", "home2.g4Kicker": "WORKRPI · GPUI DESKTOP", "home2.g4Title": "WorkrPi 桌面工作台", "home2.g4Desc": "左栏项目与会话，中间对话流，右侧逐行 Git 差异与审阅面板。浅色界面由 Rust + GPUI 原生绘制，无 Electron。", "home2.g4Link": "进入 WorkrPi 专页 ↗", "home2.g5Kicker": "FROM rpi-docs · LIVE SDK DEMO", "home2.g5Title": "SDK 离线演示", "home2.g5Desc": "官方 examples/minimal 与 tools-example 运行实录：不连接模型 API，离线验证 Agent 循环与真实文件工具。", "home2.g5Link": "查看示例源码 ↗", "home2.benchEyebrow": "06 / 性能基准 · BENCHMARKS", "home2.benchTitle": "性能数据与测试口径。", "home2.benchBody": "同一道真实修 Bug 题（shop_tdd，5 个 pytest 全绿 + 外部独立验收），使用 cgroup v2 采样三轮中位数；另有 1,000 个 Agent 并发压测数据。", "home2.benchPanel1Title": "九个入口 · 峰值内存 RSS 对比", "home2.benchPanel1Sub": "同一修 Bug 任务，cgroup v2 采样 · 越小越轻", "home2.benchPanel2Title": "1,000 Agent 并发 · 共享宿主省内存", "home2.benchPanel2Sub": "物理内存占用（footprint，三轮中位数）", "home2.benchFoot1": "数据快照 2026-12-25：WorkrPi 桌面真堆 Anon 121.1 MiB vs OpenCode Rune 329.4 MiB。", "home2.benchFoot2": "共享宿主用 5 个进程完成 1,000 个请求（4 宿主 + 1 客户端），较 1,000 个独立进程节省 89.7% 内存。", "home2.benchReportLink": "查看完整基准报告 ↗", "home2.benchJsonLink": "下载原始测试 JSON ↗", "home2.benchBlogLink": "阅读真堆内存分析文章 ↗", "home2.extEyebrow": "07 / 扩展生态 · PLUGINS & PACKAGES", "home2.extTitle": "用插件扩展你的 Agent。", "home2.extBody": "Rust cdylib 插件通过稳定 ABI 注册工具、模型 Provider、斜杠命令、事件钩子和资源。也可以在扩展目录安装社区现成的扩展、技能与桌面插件。", "home2.extCta": "浏览扩展与技能目录 →", "home2.extCta2": "提交你的作品 ↗", "home2.journalEyebrow": "08 / 技术博客 · FROM THE BLOG", "home2.journalTitle": "架构笔记与深度文章。", "home2.journalBody": "来自官方文档与维护者博客的技术文章：设计取舍、内存分析、协议原理与可复现的实验。", "home2.journalAll": "进入完整博客 ↗", "home2.startEyebrow": "09 / 安装 · GET STARTED", "home2.startTitle": "快速安装", "home2.startBody": "当前稳定版 v1.6.1。macOS / Linux 支持安装脚本、Homebrew 或 npm；Windows x64 支持 Scoop 或 PowerShell 脚本；已有 Rust 1.101+ 也可直接用 Cargo 安装。", "home2.cmdLabel": "预编译二进制 · 自动校验 SHA-256", "home2.startCtaDocs": "首次运行与模型配置指南", "home2.startCtaCrates": "crates.io 包页 ↗", "home2.startCtaGithub": "GitHub · Star 支持 ↗", "home2.startCtaDemo": "在线试玩官方三界面 ↗", "home2.toastCopied": "已复制到剪贴板", "home2.toastCopyFail": "复制失败，请手动选择复制", "home2.closeZoom": "关闭大图"}, "en": {"action.copy": "Copy", "home2.title": "rpi — Rust, Rich and Reusable Agent", "home2.heroKickerEn": "Rust-native · Library-first · Boundless shells", "home2.eyebrow": "RUST NATIVE · LIBRARY-FIRST · ABI v1", "home2.heroTitle": "<em>Rust, Rich and Reusable Agent</em>", "home2.heroLead": "A coding agent written in Rust. Download one binary, set a model, and run it in your terminal — or use the same kernel in the browser, on desktop and mobile, over MCP, remotely, or inside your own Rust app.", "home2.ctaStart": "Get started", "home2.ctaDocs": "Read the docs", "home2.benefit1": "Smaller", "home2.benefit1Sub": "Single binary · 21.8 MiB install size", "home2.benefit2": "Faster", "home2.benefit2Sub": "17.7 ms cold start · 12 MiB ready RSS", "home2.benefit3": "Multi-entry", "home2.benefit3Sub": "Terminal, Web, desktop & mobile share one core", "home2.heroTagLabel": "ONE CORE · MULTIPLE SHELLS", "home2.stageReady": "Ready", "home2.stat1Label": "Resident memory at ready · vs pi 91.5 MiB", "home2.stat2Label": "1,000 concurrent Agents on shared hosts", "home2.stat3Label": "Cold start to session ready · vs pi 189.5 ms", "home2.stat4Label": "Packages live in catalog: extensions, skills, plugins", "home2.benchNote": "Offline benchmarks: rpi vs pi same-machine runs (21.8 MiB vs 384.9 MiB install footprint); 1,000-Agent host benchmark (Apple M6, median of 3).", "home2.benchLink": "Benchmarks & methodology →", "home2.whyEyebrow": "01 / PRINCIPLES · WHY RPI", "home2.whyTitle": "A lean core.<br />Compose what you need.", "home2.whyBody": "rpi separates model providers, the agent loop, tools, and session state into small Rust crates with a stable C ABI plugin layer. Use it as a CLI, or embed the parts you need in your own application.", "home2.rRustTitle": "Rust core", "home2.rRustBody": "No garbage collector pauses and no Node.js runtime. Ship one native binary to a server, container, or SBC and run it.", "home2.rRichTitle": "Rich ecosystem", "home2.rRichBody": "Extend tools, model providers, and slash commands with cdylib plugins over a stable ABI. Ship skills and instructions as data-only packages.", "home2.rReusableTitle": "Reusable library", "home2.rReusableBody": "Add rpi-agent and rpi-ai to Cargo.toml to run the agent loop in-process, and test offline with the built-in FauxProvider.", "home2.f1Title": "Single binary", "home2.f1Desc": "21.8 MiB install footprint (vs 384.9 MiB for pi on the same machine). No Node or Python required.", "home2.f2Title": "Durable sessions", "home2.f2Desc": "Sessions are written as JSONL frames. Resume after a crash from the last committed frame, fork, or export.", "home2.f3Title": "Deterministic offline tests", "home2.f3Desc": "FauxProvider and an in-memory execution environment let you test tool loops in CI with no network and no API keys.", "home2.f4Title": "Bring your own model", "home2.f4Desc": "Works with Anthropic, OpenAI-compatible APIs, DeepSeek, Codex, OpenRouter, local llama.cpp, and custom gateways.", "home2.entryEyebrow": "02 / MULTI-ENTRY · ONE CORE, MANY INTERFACES", "home2.entryTitle": "Six ways to connect.<br />One runtime underneath.", "home2.entryBody": "Terminal, browser, desktop app, phone, or your own Rust program — each is a frontend shell. The agent loop and tool execution live in the same rpi runtime.", "home2.orbitCoreSub": "LIBRARY-FIRST", "home2.ent1Kicker": "01 · TERMINAL", "home2.ent1Name": "Terminal TUI", "home2.ent1En": "Official terminal interface, keyboard-driven and fast.", "home2.ent1Body": "Run rpi in a project directory to open the official terminal UI (powered by the rpi-tui extension) with slash commands, file completion, tool cards, and themes. Use rpi -p for one-shot runs or --mode json to pipe events into scripts.", "home2.ent1B1": "Keybindings, draft recovery, and session branching", "home2.ent1B2": "One-shot mode via rpi -p and JSONL events via --mode json", "home2.ent1B3": "Measured ~40.5 MiB peak RSS on a real bug-fix task", "home2.ent1Cmd": "rpi", "home2.ent1Link": "Terminal guide ↗", "home2.ent2Kicker": "02 · BROWSER", "home2.ent2Name": "Browser (rpi-web)", "home2.ent2En": "A thin browser shell. The server does the lifting.", "home2.ent2Body": "Install the rpi-web extension for a full browser workspace: project-scoped sessions, streaming Markdown, inline code diffs, and file previews. On narrow screens it switches to a dedicated mobile layout.", "home2.ent2B1": "Reuses rpi processes directly — no separate Node backend", "home2.ent2B2": "Line-by-line diff review, file preview, collapsible tool cards", "home2.ent2B3": "Password auth and Host allowlist for LAN access", "home2.ent2Cmd": "rpi install rpi-web", "home2.ent2Link": "rpi-web extension ↗", "home2.ent3Kicker": "03 · DESKTOP", "home2.ent3Name": "WorkrPi Desktop", "home2.ent3En": "GPUI on the desk, companion in your pocket.", "home2.ent3Body": "WorkrPi is a native desktop workbench built with Rust + GPUI (macOS / Windows / Linux), with a project sidebar, transcript stream, Git review pane, and switchable ACP agent backends.", "home2.ent3B1": "Native GPUI rendering for files, transcripts and Git diff review", "home2.ent3B2": "Switch ACP backends across rpi, Claude, Codex, OpenCode and Pi", "home2.ent3B3": "Desktop plugins, QR pairing and tablet multi-pane layouts", "home2.ent3Cmd": "WorkrPi v0.1.93", "home2.ent3Link": "Explore WorkrPi ↗", "home2.ent4Kicker": "04 · REMOTE", "home2.ent4Name": "Mobile & Remote", "home2.ent4En": "Continue the same session from your phone or a remote terminal.", "home2.ent4Body": "Pick up work away from your desk: pair the WorkrPi Android app with your desktop via QR code, or open rpi-web in your phone browser to review diffs and approve permission prompts.", "home2.ent4B1": "Scan-to-pair from the WorkrPi phone app over Wi-Fi", "home2.ent4B2": "Mobile layout with compact tool cards and full-width diffs", "home2.ent4B3": "LAN direct and EasyTier roaming (actual app screenshots)", "home2.ent4Cmd": "QR pairing · LAN direct", "home2.ent4Link": "Mobile & remote guide ↗", "home2.ent5Kicker": "05 · MCP / ACP", "home2.ent5Name": "MCP / ACP Protocols", "home2.ent5En": "Expose rpi as a tool for other clients and editors.", "home2.ent5Body": "Expose rpi as an MCP server to clients like Claude Desktop or Zed via rpi-mcp-bridge, plug into editors as an ACP agent via rpi-acp, or integrate over HTTP/SSE endpoints.", "home2.ent5B1": "rpi-mcp-bridge standalone binary supports stdio and Streamable HTTP", "home2.ent5B2": "rpi-acp plugs into Zed; rpi-http serves HTTP/SSE endpoints", "home2.ent5B3": "Reuse your local tools and skills inside other agent workflows", "home2.ent5Cmd": "rpi-mcp-bridge", "home2.ent5Link": "Browse adapters in catalog ↗", "home2.ent6Kicker": "06 · SDK", "home2.ent6Name": "Rust SDK", "home2.ent6En": "No subprocess. Just Rust crates.", "home2.ent6Body": "The most lightweight integration: no subprocess at all. Depend on rpi-agent and rpi-ai in Cargo.toml and build your agent in-process with AgentBuilder.", "home2.ent6B1": "11 product crates with acyclic layering — depend only on what you need", "home2.ent6B2": "ExecutionEnv abstracts execution; InMemoryExecutionEnv for tests", "home2.ent6B3": "rpi-harness brings session trees, compaction and settlement recovery", "home2.ent6Cmd": "cargo add rpi-agent rpi-ai", "home2.ent6Link": "Rust SDK docs ↗", "home2.archEyebrow": "03 / ARCHITECTURE · CRATE ARCHITECTURE", "home2.archTitle": "Crate layers you can adopt piece by piece.", "home2.archBody": "Product crates depend in one direction with clear boundaries. Import only the layers you need to keep builds small.", "home2.layer1Label": "Models & stream", "home2.layer1Desc": "Message types, Provider adapters and streaming events", "home2.layer2Label": "Agent loop", "home2.layer2Desc": "Tool calls, event bus, queues and cancellation", "home2.layer3Label": "Built-in tools", "home2.layer3Desc": "read / write / edit / bash and ExecutionEnv", "home2.layer4Label": "Session & durable", "home2.layer4Desc": "Session tree, JSONL log, compaction and resume", "home2.layer5Label": "Host assembly", "home2.layer5Desc": "CLI, TUI, RPC, JSON mode and plugin loading", "home2.archNote": "Also includes rpi-runtime, rpi-durable, rpi-plugin-sdk, rpi-extensions, rpi-tui (widget crate) and rpi-telemetry. Full dependency graph in the SDK docs.", "home2.codeEyebrow": "04 / EMBEDDED SDK · START SMALL", "home2.codeTitle": "Run an agent loop<br />in a few lines of Rust.", "home2.codeBody": "No server to stand up and no API key needed. Drive the event loop with the offline FauxProvider first, then swap in real models and tools.", "home2.codeNote": "Offline FauxProvider example — no API key needed. Runnable from the repository.", "home2.galleryEyebrow": "05 / REAL INTERFACES · SCREENS", "home2.galleryTitle": "Real running interfaces.", "home2.galleryBody": "Screens captured from local rpi 1.6.x and official releases: terminal TUI, browser workspace, diff review, WorkrPi desktop, and mobile.", "home2.gTabAll": "All scenes", "home2.gTabTui": "Terminal TUI", "home2.gTabWeb": "Browser Web", "home2.gTabWork": "WorkrPi & mobile", "home2.g1Kicker": "LIVE CAPTURE · rpi 1.6.x TUI", "home2.g1Title": "Terminal TUI: read files and run tests", "home2.g1Desc": "Captured locally: read and bash tool cards with collapsible output, plus working directory and live context usage.", "home2.g1Link": "Install & run ↓", "home2.g2Kicker": "LIVE CAPTURE · rpi-web v0.2.22", "home2.g2Title": "Tool cards and code diffs in the browser", "home2.g2Desc": "Projects and sessions on the left; line-level red/green edit diffs and results on the right.", "home2.g2Link": "View rpi-web extension ↗", "home2.g3Kicker": "MOBILE · SAME WORKSPACE", "home2.g3Title": "Review diffs on your phone", "home2.g3Desc": "Compact tool cards and full red/green diffs on narrow screens — reply or approve permissions on the go.", "home2.g3Link": "Remote access & security ↗", "home2.g4Kicker": "WORKRPI · GPUI DESKTOP", "home2.g4Title": "WorkrPi desktop workbench", "home2.g4Desc": "Projects on the left, transcripts in the middle, line-level Git review on the right. Light theme rendered natively in Rust + GPUI — no Electron.", "home2.g4Link": "WorkrPi page ↗", "home2.g5Kicker": "FROM rpi-docs · LIVE SDK DEMO", "home2.g5Title": "SDK offline demo", "home2.g5Desc": "Official examples/minimal and tools-example output: offline FauxProvider agent loop driving real file and shell tools.", "home2.g5Link": "Example source ↗", "home2.benchEyebrow": "06 / BENCHMARKS · MEASURED", "home2.benchTitle": "Performance, with reproducible numbers.", "home2.benchBody": "Identical bug-fix task (shop_tdd, 5 pytest suites green plus external acceptance), cgroup v2 sampled median of 3 runs — plus a 1,000-agent concurrency benchmark.", "home2.benchPanel1Title": "Nine entry points · peak RSS", "home2.benchPanel1Sub": "Same bug-fix task, cgroup v2 · lower is lighter", "home2.benchPanel2Title": "1,000 Agents · shared host memory", "home2.benchPanel2Sub": "Physical footprint, median of 3 rounds", "home2.benchFoot1": "Snapshot 2026-12-25: WorkrPi desktop true heap Anon 121.1 MiB vs OpenCode Rune 329.4 MiB.", "home2.benchFoot2": "Shared hosts complete 1,000 requests with 5 processes (4 hosts + 1 client), using 89.7% less memory.", "home2.benchReportLink": "Full benchmark report ↗", "home2.benchJsonLink": "Raw JSON ↗", "home2.benchBlogLink": "Memory analysis post ↗", "home2.extEyebrow": "07 / ECOSYSTEM · PLUGINS & PACKAGES", "home2.extTitle": "Extend your agent with plugins.", "home2.extBody": "Rust cdylib plugins register tools, model providers, slash commands, event hooks, and resources over a stable ABI. Browse ready-made community extensions, skills, and desktop plugins in the catalog.", "home2.extCta": "Browse extensions & skills →", "home2.extCta2": "Submit your work ↗", "home2.journalEyebrow": "08 / BLOG · ENGINEERING NOTES", "home2.journalTitle": "Architecture notes and deep dives.", "home2.journalBody": "Technical articles from the official docs and maintainer blog: design trade-offs, memory analysis, protocol details, and reproducible experiments.", "home2.journalAll": "Full blog archive ↗", "home2.startEyebrow": "09 / INSTALL · GET STARTED", "home2.startTitle": "Quick install", "home2.startBody": "Current stable release: v1.6.1. Use the install script, Homebrew, or npm on macOS / Linux; Scoop or PowerShell on Windows x64; or Cargo with Rust 1.101+.", "home2.cmdLabel": "Prebuilt binary · SHA-256 verified", "home2.startCtaDocs": "First run & model setup guide", "home2.startCtaCrates": "crates.io ↗", "home2.startCtaGithub": "GitHub · Star ↗", "home2.startCtaDemo": "Try all 3 UIs online ↗", "home2.toastCopied": "Copied to clipboard", "home2.toastCopyFail": "Copy failed — please copy manually", "home2.closeZoom": "Close preview"}};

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
  { k: 1, shortKey: 'ent1Name', img: './images/entrances/ent1-tui.webp', kickerKey: 'ent1Kicker', enKey: 'ent1En', bodyKey: 'ent1Body', b1: 'ent1B1', b2: 'ent1B2', b3: 'ent1B3', cmdKey: 'ent1Cmd', linkKey: 'ent1Link', href: 'https://rpi-docs.bigfisharc.cn/rpi/guide.html', pos: { x: 50, y: 9 } },
  { k: 2, shortKey: 'ent2Name', img: './images/entrances/hero-web-duo-s.webp', kickerKey: 'ent2Kicker', enKey: 'ent2En', bodyKey: 'ent2Body', b1: 'ent2B1', b2: 'ent2B2', b3: 'ent2B3', cmdKey: 'ent2Cmd', linkKey: 'ent2Link', href: './packages.html?type=extension', pos: { x: 86, y: 29 } },
  { k: 3, shortKey: 'ent3Name', img: './images/entrances/ent3-workrpi-light-v2.webp', kickerKey: 'ent3Kicker', enKey: 'ent3En', bodyKey: 'ent3Body', b1: 'ent3B1', b2: 'ent3B2', b3: 'ent3B3', cmdKey: 'ent3Cmd', linkKey: 'ent3Link', href: './workrpi.html', pos: { x: 86, y: 71 } },
  { k: 4, shortKey: 'ent4Name', img: './images/entrances/ent4-workrpi-devices-v2.webp', kickerKey: 'ent4Kicker', enKey: 'ent4En', bodyKey: 'ent4Body', b1: 'ent4B1', b2: 'ent4B2', b3: 'ent4B3', cmdKey: 'ent4Cmd', linkKey: 'ent4Link', href: './workrpi.html#mobile', pos: { x: 50, y: 91 } },
  { k: 5, shortKey: 'ent5Name', img: './images/entrances/ent6-mcp.webp', kickerKey: 'ent5Kicker', enKey: 'ent5En', bodyKey: 'ent5Body', b1: 'ent5B1', b2: 'ent5B2', b3: 'ent5B3', cmdKey: 'ent5Cmd', linkKey: 'ent5Link', href: './packages.html?type=extension', pos: { x: 14, y: 71 } },
  { k: 6, shortKey: 'ent6Name', img: './images/entrances/ent7-sdk.webp', kickerKey: 'ent6Kicker', enKey: 'ent6En', bodyKey: 'ent6Body', b1: 'ent6B1', b2: 'ent6B2', b3: 'ent6B3', cmdKey: 'ent6Cmd', linkKey: 'ent6Link', href: 'https://rpi-docs.bigfisharc.cn/rpi/sdk.html', pos: { x: 14, y: 29 } },
];

const HERO_ITEMS = [
  { labelZh: '终端 TUI', labelEn: 'Terminal', title: 'rpi · terminal', img: './images/entrances/hero-tui-s.webp', cmd: 'rpi', link: '#entrances', phone: false },
  { labelZh: '浏览器 Web', labelEn: 'Browser (rpi-web)', title: 'rpi-web · desktop + mobile browser', img: './images/entrances/hero-web-duo-s.webp', cmd: 'rpi install rpi-web', link: './packages.html?type=extension', phone: false },
  { labelZh: 'WorkrPi', labelEn: 'WorkrPi', title: 'WorkrPi · desktop + mobile app', img: './images/entrances/hero-workrpi-duo-s.webp', cmd: 'WorkrPi v0.1.93 · desktop & Android', link: './workrpi.html', phone: false },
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
    if (img.getAttribute('src') !== nextSrc) {
      const pre = new Image();
      pre.onload = () => { if (activeEntrance === index) img.src = nextSrc; };
      pre.onerror = () => { if (activeEntrance === index) img.src = nextSrc; };
      pre.src = nextSrc;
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
    if (img.getAttribute('src') !== nextSrc) {
      // Only swap src once the new image is ready; never hide the currently visible image
      const pre = new Image();
      pre.onload = () => { if (activeHero === index) img.src = nextSrc; };
      pre.onerror = () => { if (activeHero === index) img.src = nextSrc; };
      pre.src = nextSrc;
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
function copyText(text) {
  navigator.clipboard?.writeText(text).then(
    () => showToast(t('home2.toastCopied')),
    () => showToast(t('home2.toastCopyFail')),
  );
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
  $('[data-copy-code]')?.addEventListener('click', () => copyText(CODE_EXAMPLES[activeCode].code));
  $('[data-copy-install]')?.addEventListener('click', () => copyText(INSTALL_COMMANDS[activeInstall].cmd));
  $('[data-copy-next]')?.addEventListener('click', () => copyText('rpi auth login && rpi'));
  $$('[data-install]').forEach((btn) => btn.addEventListener('click', () => {
    activeInstall = btn.dataset.install;
    renderInstall();
  }));
}

function syncHomeLabels() {
  // Re-apply home2 strings from our embedded dictionary even before full locales.json arrives
  const dict = EMBEDDED_HOME_DICT[getLocale()] || EMBEDDED_HOME_DICT.zh;
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const k = el.dataset.i18n;
    if (k.startsWith('home2.') && dict[k] !== undefined && el.textContent !== dict[k]) el.textContent = dict[k];
  });
  document.querySelectorAll('[data-i18n-html]').forEach((el) => {
    const k = el.dataset.i18nHtml;
    if (k.startsWith('home2.') && dict[k] !== undefined) {
      const next = dict[k].replaceAll('\n', '<br />');
      const norm = (s) => String(s || '').replace(/<br\s*\/?>/gi, '<br>').replace(/\s+/g, ' ').trim();
      if (norm(el.innerHTML) !== norm(next)) el.innerHTML = next;
    }
  });
  $$('[data-entrance-tab]').forEach((btn, i) => {
    const nameEl = btn.querySelector('.et-name');
    if (nameEl) nameEl.textContent = dict[`home2.${ENTRANCES[i].shortKey}`] || '';
  });
  renderEntrance(activeEntrance);
  renderHeroTabs();
  renderInstall();
}

async function init() {
  // Render immediately from embedded dictionary (no network blocking)
  setEmbeddedHomeDictionary(EMBEDDED_HOME_DICT);
  syncHomeLabels();
  bootHomeUi();
  bindHomeActions();

  onLocaleChange(() => {
    syncEntrancesText();
    renderHeroTabs();
    renderInstall();
  });

  // Full locale dictionary loads asynchronously in background
  initI18n().then(() => {
    syncEntrancesText();
    renderHeroTabs();
    renderInstall();
    renderEntrance(activeEntrance);
  }).catch(() => { /* Embedded dictionary already rendered everything */ });

  loadLivePackageCount();
}

init().catch((err) => {
  console.error('Home init failed:', err);
});
