const OFFICIAL_REPOSITORY = 'pi-rust/rpi-plugins';
const LOCAL_PLUGIN_SHOTS = {"job-scheduler@0.2.9": [{"url": "./images/plugins/job-scheduler/shot-01.webp", "thumbnail": "./images/plugins/job-scheduler/shot-01.webp", "alt": "项目定时任务列表显示每天的运行时间和暂停状态"}, {"url": "./images/plugins/job-scheduler/shot-02.webp", "thumbnail": "./images/plugins/job-scheduler/shot-02.webp", "alt": "在定时任务面板中填写任务名称、运行时间和任务指令"}, {"url": "./images/plugins/job-scheduler/shot-03.webp", "thumbnail": "./images/plugins/job-scheduler/shot-03.webp", "alt": "桌面定时任务面板显示真实试跑结果和标准输出"}, {"url": "./images/plugins/job-scheduler/shot-04.webp", "thumbnail": "./images/plugins/job-scheduler/shot-04.webp", "alt": "计划已暂停时可停止本轮，或确认停止并删除任务"}, {"url": "./images/plugins/job-scheduler/shot-05.webp", "thumbnail": "./images/plugins/job-scheduler/shot-05.webp", "alt": "The WorkrPi scheduler lists active and paused jobs from the clock rail entry"}, {"url": "./images/plugins/job-scheduler/shot-06.webp", "thumbnail": "./images/plugins/job-scheduler/shot-06.webp", "alt": "The desktop scheduler form is filled with a daily job"}, {"url": "./images/plugins/job-scheduler/shot-07.webp", "thumbnail": "./images/plugins/job-scheduler/shot-07.webp", "alt": "A successful desktop scheduler run shows exit code zero and Git status output"}, {"url": "./images/plugins/job-scheduler/shot-08.webp", "thumbnail": "./images/plugins/job-scheduler/shot-08.webp", "alt": "The paused schedule still has an active run. Confirm stopping and deleting the job or cancel."}], "session-trace@0.2.2": [{"url": "./images/plugins/session-trace/shot-01.webp", "thumbnail": "./images/plugins/session-trace/shot-01.webp", "alt": "Langfuse 调用树和耗时瀑布图展示一次模型请求和嵌套的子 Agent 调用"}, {"url": "./images/plugins/session-trace/shot-02.webp", "thumbnail": "./images/plugins/session-trace/shot-02.webp", "alt": "选中成功的工具节点，查看调用参数和返回结果"}, {"url": "./images/plugins/session-trace/shot-03.webp", "thumbnail": "./images/plugins/session-trace/shot-03.webp", "alt": "Langfuse 面板显示失败工具的状态、输入和错误输出"}], "token-usage@2.1.3": [{"url": "./images/plugins/token-usage/shot-01.webp", "thumbnail": "./images/plugins/token-usage/shot-01.webp", "alt": "Token 用量面板显示近七天的每日趋势、构成、缓存命中率和费用"}, {"url": "./images/plugins/token-usage/shot-02.webp", "thumbnail": "./images/plugins/token-usage/shot-02.webp", "alt": "展开 demo-analytics-01，查看单条会话的输入、输出、缓存、请求和费用"}, {"url": "./images/plugins/token-usage/shot-03.webp", "thumbnail": "./images/plugins/token-usage/shot-03.webp", "alt": "选择 demo / Cedar 和「5h」后，汇总、模型和会话列表显示匹配记录"}, {"url": "./images/plugins/token-usage/shot-04.webp", "thumbnail": "./images/plugins/token-usage/shot-04.webp", "alt": "Seven days of token trends, token mix, cache hits, and cost in the WorkrPi dashboard"}, {"url": "./images/plugins/token-usage/shot-05.webp", "thumbnail": "./images/plugins/token-usage/shot-05.webp", "alt": "Token, cache, request, and cost breakdown for demo-analytics-01"}, {"url": "./images/plugins/token-usage/shot-06.webp", "thumbnail": "./images/plugins/token-usage/shot-06.webp", "alt": "The dashboard filters usage to demo / Cedar over the last 5 hours"}]};



const groupChatImages = [
  ['group-creation', '在 WorkrPi 会话中创建 Agent 群聊', 'Create an Agent group in a WorkrPi session'],
  ['member-settings', '设置群成员的昵称、角色和运行资源', 'Configure a member’s display name, role and runtime resources'],
  ['group-replies', '三位 Agent 分别回复同一个问题', 'Three agents respond to the same question'],
  ['slash-menu', '从会话输入框打开 Agent 群聊命令', 'Open the Agent group chat commands from the composer'],
  ['mention-reply', '点名一位 Agent 后收到回复', 'Mention an agent to get a reply'],
  ['custom-profile-mention', '显示自定义昵称和头像的成员回复', 'An agent replies with a custom display name and avatar'],
];

const tokenUsageImages = [
  ['token-overview', '查看 Token 趋势、构成、缓存和费用总览', 'Review token trends, breakdown, cache activity and costs'],
  ['token-session', '展开会话，查看 Token、请求和费用明细', 'Expand a session to see tokens, requests and costs'],
  ['token-filter', '按节点、模型和时间范围筛选用量', 'Filter usage by node, model and date range'],
];

function isTokenUsage(item) {
  return item.repo === OFFICIAL_REPOSITORY && item.name === 'token-usage';
}

export function pluginSummary(item, locale) {
  const en = locale === 'en';
  const summary = {
    name: (en ? item.nameEn : item.nameZh) || item.name,
    description: en ? item.descriptionEn || item.description || '' : item.descriptionZh || item.description || '',
  };
  if (isTokenUsage(item)) {
    if (item.version === '1.0.2') summary.workVersions = '>=0.1.39, <0.2.0';
    if (en && summary.name === item.name) summary.name = 'Token Usage';
    const generated = en
      ? /^Desktop plugin for .+ with \d+ native resources and \d+ desktop contributions\.$/
      : /^适用于 .+ 的桌面插件，包含 \d+ 项资源和 \d+ 项桌面功能。$/;
    if (!summary.description.trim() || generated.test(summary.description)) {
      summary.description = en
        ? 'Track token usage, cache activity and costs across connected nodes. Filter by model and date, then open a session for details.'
        : '查看各个已连接节点的 Token 趋势、缓存和费用，按模型和日期筛选，并展开查看单个会话的用量。';
    }
  }
  return summary;
}

export function pluginDetailUrl(item) {
  return `./plugin.html?name=${encodeURIComponent(item.name)}`;
}

export function pluginRepositoryUrl(item, locale) {
  if (!/^[a-z\d]+(?:-[a-z\d]+)*\/(?!\.+$)[\w.-]+$/i.test(item.repo ?? '')) return '';
  const root = `https://github.com/${item.repo}`;
  if (isTokenUsage(item)) return `${root}/blob/main/plugins/token-usage/README${locale === 'en' ? '.en' : ''}.md`;
  if (item.repo === OFFICIAL_REPOSITORY && item.name === 'agent-group-chat') return `${root}/tree/main/plugins/agent-group-chat`;
  return root;
}

export function pluginScreenshots(item, locale) {
  if (item.type !== 'plugin') return [];

  // Prefer self-hosted WebP mirrors so screenshots load fast without GitHub access.
  const cached = LOCAL_PLUGIN_SHOTS[`${item.name}@${item.version}`];
  if (Array.isArray(cached) && cached.length) return cached;

  if (item.repo !== OFFICIAL_REPOSITORY
    || !/^[a-z0-9.-]+$/.test(item.name) || !/^\d+\.\d+\.\d+$/.test(item.version)) return [];

  const prefix = `https://github.com/${OFFICIAL_REPOSITORY}/releases/download/`;
  const published = (Array.isArray(item.screenshots) ? item.screenshots : []).slice(0, 10).filter((shot, index) => {
    if (typeof shot?.alt !== 'string' || typeof shot.url !== 'string') return false;
    if (shot.url.startsWith('./images/')) return true;
    if (!shot.url.startsWith(prefix)) return false;
    const [tag, file] = shot.url.slice(prefix.length).split('/', 2);
    const number = String(index + 1).padStart(2, '0');
    const releaseMatches = /^v\d+\.\d+\.\d+$/.test(tag) || tag === `${item.name}-v${item.version}`;
    return releaseMatches && file === `${item.name}-${item.version}-screenshot-${number}.png`
      && shot.url === `${prefix}${tag}/${file}`;
  });
  if (published.length) return published;

  const tokenUsage = isTokenUsage(item) && item.version === '1.0.2';
  if (!tokenUsage && (item.name !== 'agent-group-chat' || item.version !== '0.3.1')) return [];
  const folder = `./images/plugins/${item.name}/${item.version}`;
  const languageSuffix = tokenUsage && locale === 'en' ? '-en' : '';
  return (tokenUsage ? tokenUsageImages : groupChatImages).map(([file, zh, en], index) => ({
    url: `${folder}/${file}${languageSuffix}.webp`,
    thumbnail: `${folder}/${file}${languageSuffix}-thumb.webp`,
    alt: locale === 'en' ? en : zh,
    ...(index === 0 ? { cover: `${folder}/cover${languageSuffix}.webp` } : {}),
  }));
}

export function pluginDownload(item) {
  const { url, expiresAt } = item.desktopArtifact ?? {};
  if (expiresAt && !(Date.parse(expiresAt) > Date.now())) return null;
  try {
    const link = new URL(url);
    if (link.origin === 'https://github.com' && !link.username && !link.password) {
      return { url: link.href, expiresAt };
    }
  } catch { /* No valid URL is available for this entry. */ }
  return null;
}
