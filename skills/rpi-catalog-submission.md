---
name: rpi-catalog-submission
description: >
  Prepare a public GitHub repository for the rpi catalog. Identify its resource
  type, fix and test its metadata and release assets, submit a confirmed MCP
  preview for review, and verify the published entry and install instructions.
license: MIT
---

# 从仓库到 rpi 目录

使用用户指定的公开 GitHub 仓库；用户说“当前仓库”时，从项目的 Git remote 确认地址。检查仓库、修复发布资料、验证安装，并向用户确认无法从仓库判断的类型、目标版本或发布授权。GitHub 推送和 Release 发布使用作者已有的权限。

用户可以直接复制下面这句话启动本 Skill。Agent 需要具备当前仓库的读写、终端和 GitHub 发布能力。

```text
请先下载并完整阅读 RPI 收录 Skill https://rpi.bigfisharc.cn/skills/rpi-catalog-submission.md，然后连接并使用 RPI Catalog MCP https://rpi.bigfisharc.cn/api/agent/mcp。按 Skill 完成当前仓库的收录或更新，包括识别资源类型和客户端标签、查询现有状态、修复资料、构建发布、安装测试和 MCP 预检。展示包含标签的完整预检结果，只有在我明确确认后提交审核，提交后再次查询目录状态并报告最终结果。
```

目录 MCP 的 Server URL 是 `https://rpi.bigfisharc.cn/api/agent/mcp`，使用 Streamable HTTP，认证选择 None。复用已连接的客户端，列出工具并使用宿主显示的实际工具名。具备终端或 HTTPS POST 工具的 Agent 也可按指南直接握手并调用工具。[MCP 调用指南与可执行示例](https://rpi.bigfisharc.cn/api/agent)

## 1. 识别资源并查重

读取仓库 README、清单、默认分支、当前 tag 和公开 Release。结合项目的实际安装方式选择 `kind`。

| `kind` | 仓库提供的资源 | 安装入口 |
| --- | --- | --- |
| `extension` | Rust `cdylib` 原生扩展 | `rpi install` |
| `skills` | 按领域打包的 `SKILL.md` 技能 | 官方技能用 `rpi skills install NAME`，也可下载合集后用 `rpi skills install NAME --path PATH --scope project` |
| `plugin` | 由 `plugin.json` 定义的 WorkrPi 桌面插件 | 在 WorkrPi 中导入 TAR |
| `package` | 由 `rpi-package.json` 定义的 Agent 集合包 | `rpi package install` |

调用 `catalog_status(repository)`，再调用 `preview_repository(repository, kind)`。用稳定名称、类型和版本对照计划收录的条目。该类型的目标条目都已按对应版本和标签上架时，核对并返回现有目录链接。一个仓库含多类资源时，按需求分别处理。一次预检和提交覆盖该类型返回的全部条目，确认前完整展示范围。

## 2. 补齐资料并实测安装

预检的工具错误、`errors`、每项 `missingMetadata`、`notes` 和 `installation` 指向需要修复的位置。空结果时也检查公开可见性、默认分支路径、标签及所选 `kind`。保留项目已有的安装标识和发布流程。按下列规则修改、构建和测试，并在 README 中提供用户可以实际执行的安装步骤。仓库 topic 用于定时发现，按类型使用 `rpi-extension`、`rpi-skills`、`rpi-plugins` 或 `rpi-package`，MCP 按 `kind` 直接检查公开仓库。

### 为每个条目填写客户端标签

先检查 README、界面入口和实际运行效果。终端里的专属交互界面用 `TUI`，浏览器里的专属界面用 `Web`，WorkrPi 桌面或手机里的专属界面用 `WorkrPi`。同一条目可以声明多个客户端，例如 `"tags": ["TUI", "Web"]`。能在某个宿主安装或调用的基础工具、Provider 和服务，如果没有专属界面，填写 `"tags": ["通用"]`。`通用` 单独用于客户端分类，可以另加用途标签。包的 GitHub topic 和 Release tag 各有自己的用途，目录从以下字段读取客户端标签。

| 资源 | `tags` 字段的位置 |
| --- | --- |
| 社区扩展 | 默认分支根目录的 `rpi-extension.json` |
| 官方多包扩展 | 默认分支 `catalog/packages.json` 中的每条记录 |
| 领域技能包 | Release 的 `index.json` 中 `zones.<领域>` 的记录 |
| 集合包 | 默认分支中对应的 `rpi-package.catalog.json` |
| WorkrPi 插件 | 目录按资源类型自动标记 `WorkrPi`，插件运行清单沿用 WorkrPi 规范 |

标签使用字符串数组，每项最多 32 个字符，每条最多 12 项。目录会去重，并将 `桌面`、`手机` 等旧标签统一为 `WorkrPi`。未声明标签的新条目默认使用 `通用`，WorkrPi 插件默认使用 `WorkrPi`。显式提交空数组可恢复默认标签。已有条目会保留后台人工修改的标签。

### Rust 扩展

社区扩展在默认分支根目录写 `rpi-extension.json`，填稳定 `name`、精确 `version`、`description`（中文）和 `descriptionEn`（英文）。预编译模式由 `<name>-v<version>` 的稳定 Release 提供同名安装清单和实际平台归档。提交、SDK ABI、三元组、动态库路径及两层 SHA-256 都按构建产物填写。用 `rpi install NAME --github OWNER/REPO` 安装并在兼容宿主中确认扩展注册。官方 `pi-rust/rpi-extension` 是多包仓库，使用默认分支的 `catalog/packages.json`，每条记录按同样的 Release 规则校验，不能只创建根目录清单。源码模式在收录清单声明 `"build": "source"`，在干净检出中验证根目录的同名同版本 `cdylib` 能通过 `rpi install --path .` 构建并加载。[扩展打包 Skill](https://rpi.bigfisharc.cn/skills/rpi-extension-packaging.md)

### 领域技能包

每项技能保留完整目录和带 `name`、`description` 的 `SKILL.md`。按领域组装 ZIP，每份 ZIP 根目录放以下运行时清单，并保留 `skills/<skill>/SKILL.md` 及引用的文件。示例使用领域 `demo`、版本 `0.1.0`。

```json
{
  "schema_version": 1,
  "name": "rpi-skills-demo",
  "version": "0.1.0",
  "agent": {"instructions": [], "tools": []}
}
```

发布公开稳定标签 `v0.1.0`，上传 `index.json`、领域 ZIP 和对应安装清单。安装清单文件名可以是 `<领域>.json` 或 `rpi-skills-<领域>.json`，例如 `demo.json` 或 `rpi-skills-demo.json`。每个领域名和技能名使用小写字母、数字及连字符，每个技能只登记一次。目录按领域和技能名生成中英文简介。

```json
{
  "schema_version": 1,
  "tag": "v0.1.0",
  "zones": {
    "demo": {"manifest": "rpi-skills-demo.json", "skills": ["demo-skill"], "tags": ["通用"]}
  }
}
```

领域发布清单包含 `schema_version: 1`、`name: "rpi-skills-demo"`、`version: "0.1.0"`、`asset: "rpi-skills-demo-0.1.0.zip"`，以及对最终 ZIP 计算的 `bytes` 和 64 位小写十六进制 `sha256`。上传前核对 ZIP 根目录与归档内引用。发布后下载并校验 ZIP，解压后用 `rpi skills install demo-skill --path PATH --scope project --version 0.1.0` 安装，其中 `PATH` 指向解压后的 `skills/demo-skill`。在测试会话中实际调用该技能。官方 `pi-rust/rpi-skills` 的已发布技能也可用 `rpi skills install NAME` 直接安装。生成和发布可参考官方仓库的打包命令及 CI。[技能仓库](https://github.com/pi-rust/rpi-skills) · [发布工作流](https://github.com/pi-rust/rpi-skills/blob/main/.github/workflows/skills.yml)

### WorkrPi 桌面插件

把 `plugin.json` 放在发布 tag 的仓库根目录或 `plugins/<目录>/plugin.json`。新插件使用 `schemaVersion: 2`，填稳定 `id`、精确插件 `version`、展示 `name`、适配 `engines.work`、实际使用的 `resources` 或 `contributions`，以及可选 `nameEn`、`description` 和 `descriptionEn`。双语简介可按插件真实功能填写，缺省时目录由兼容版本和功能数生成。按 WorkrPi 规范将 `plugin.json` 和清单声明的随附资源放到 ustar 的对应路径，清单位于 TAR 根目录。

普通 WorkrPi 插件推送 `<id>-v<version>` 形式的公开稳定 tag，并上传 `<id>-<version>.tar`、`plugin-index.json`、以及正式版要求的截图索引和截图资产。索引顶层填 `schemaVersion: 1`、`releaseTag` 和 `plugins`，`releaseTag` 必须与实际 Release tag 完全一致。官方 `pi-rust/rpi-plugins` 还有一条特殊路径，目录会优先读取 `main` 分支上成功的 `build.yml` 产物，要求产物通过 TAR 校验且仍在有效期内。需要长期可安装和可更新时，仍应发布稳定的独立插件 Release。下载已发布的 TAR，在目标 WorkrPi 版本的「设置 → 集成 → 资源目录 → 插件」导入，确认依赖、界面贡献及动作正常。[WorkrPi 插件归档规范](https://github.com/pi-rust/rpi-work/blob/main/docs/guides/work-plugin-spec.md) · [官方构建和打包工作流](https://github.com/pi-rust/rpi-plugins/blob/main/.github/workflows/build.yml)

### Agent 集合包

在默认分支放 `packages/<name>/rpi-package.catalog.json`，单包仓库也可以放根目录的 `rpi-package.catalog.json`。填写稳定 `name`、中文 `description` 和英文 `descriptionEn`。发布 tag 对应的 `packages/<name>/rpi-package.json`，单包仓库也可以放根目录。ZIP 根目录放同一份 `rpi-package.json` 和运行所需文件，确保所有相对路径可用。发布 `<name>-v<version>` 稳定 Release，上传 `release.json` 和该清单声明的通用 ZIP 或分平台 ZIP，使用实际文件名、字节数和 SHA-256。官方 `pi-rust/rpi-package` 使用 `rpi package install NAME`。社区集合包使用 `rpi package install NAME --manifest https://github.com/OWNER/REPO/releases/download/NAME-vVERSION/release.json`。安装后用 `rpi run package NAME` 确认会话和包资源可用。[集合包打包 Skill](https://rpi.bigfisharc.cn/skills/rpi-package-packaging.md)

## 3. 公开发布并取得最终预检

在作者自己的仓库复用已有 CI、分支和发布流程。先生成并核验实际产物，再按已有授权推送或开启 PR、发布稳定 Release。缺少写入权限或发布权限时，继续完成可以本地完成的检查和产物，交付对应 PR、tag 或资产以及需要作者执行的具体动作。清单和资产公开可读后，再用 MCP 预检。直到 `ready: true` 且预检有条目，或定位到具体外部阻塞。

对照每个条目的 `tags` 和实际界面。`declaredTags` 是仓库声明，`tagSource` 说明预检使用仓库声明、已有目录标签、后台人工标签或默认值。展示条目的名称、类型、版本、标签、双语简介、发布链接、安装方式和实际验证结果，请用户确认这批条目。记录此次预检的 `previewId`。用户确认后调用 `submit_repository(repository, kind, previewId)`。服务器要求重新预检时，核对变化、展示新预检并重新确认。网络结果不明确时可用相同参数重试，`alreadySubmitted: true` 表示已有相同提交记录。

## 4. 核对提交回执和公开上架

回报 `submitted`、`alreadySubmitted`、仓库和提交版本。`submitted: true` 表示收录申请已登记。新条目进入审核，已有条目沿用其审核状态。此时可用 `catalog_status` 再查一次，按条目名称、类型、版本和已发布的 `tags` 核对返回值。

收到目标版本的 `published` 条目及 `catalogUrl` 后，打开目录链接核对展示，再报告已上架。只看到旧版本时，注明当前公开版本。已有条目的公开版本由目录发现流程或维护方刷新。目标版本尚未出现在公开结果时，报告已登记的申请和「目标版本尚未公开」，保留 `repository`、`kind`、`previewId` 和提交结果，以便后续查验。公开接口只显示上架条目，具体审核结论由目录维护方确认。
