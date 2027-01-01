---
name: rpi-package-packaging
description: >
  Package an rpi Agent with its skills, instructions, prompt commands and optional
  native extensions. Prepare catalog metadata, build and verify Release archives,
  and test installation and startup with the rpi host.
license: MIT
metadata:
  target: rpi-package
  schema: v1
  reference_repo: https://github.com/pi-rust/rpi-package
---

# 打包并收录 rpi Agent 集合包

先盘点 Agent 需要的技能、常驻指令、工具和原生命令。确认哪些文件随包发布，哪些由用户的工作目录或环境提供。仅打包运行需要的文件，保留技能用到的配套脚本与资源，排除凭据、本地配置、会话和工作区数据。

## 1. 默认分支提供目录收录清单

为公开 GitHub 仓库加上 `rpi-package` topic。目录按这个 topic 发现仓库，从同一仓库的公开稳定 Release 中识别 `<name>-v<version>`，并读取默认分支的 `packages/<name>/rpi-package.catalog.json`。单包仓库可以把收录清单放在根目录。

```json
{
  "name": "example-agent",
  "description": "整理工作区笔记并提炼待办事项的 Agent 集合包。",
  "descriptionEn": "An agent package that organizes workspace notes and extracts action items.",
  "tags": ["通用"]
}
```

- `name` 是安装标识，使用以小写字母开头的小写 ASCII 名称，可含数字、连字符和下划线。它须与发布标签和运行时清单一致，也是默认显示名。
- `description` 和 `descriptionEn` 分别是中文和英文简介，均须为非空 JSON 字符串。`nameEn` 可选，`nameZh` 可以省略。
- `tags` 填实际提供专属界面的客户端，支持 `TUI`、`Web` 和 `WorkrPi` 多选。没有专属界面时填写 `["通用"]`。
- 提交到默认分支后重新发现，目录会重新检查简介和标签。后台手工编辑的文案和标签会保留。目录根据 Release 校验结果生成安装命令并判定上架资格。

## 2. 发布标签提供运行时清单

把 `rpi-package.json` 放在发布标签对应的 `packages/<name>/` 中，单包仓库也可放在根目录。打 ZIP 时，包目录里的 `rpi-package.json` 和资源按原相对路径放在 ZIP 根目录。

```json
{
  "schema_version": 1,
  "name": "example-agent",
  "version": "0.1.0",
  "agent": {
    "instructions": ["instructions/SYSTEM.md"],
    "tools": ["read"]
  }
}
```

- `agent.instructions` 填包内相对路径。`agent.tools` 填运行所需的工具名，确保宿主实际提供这些工具。技能按 `skills/<skill>/SKILL.md` 放置，可附上技能引用的文件。
- 可选的 `commands` 可将名称映射到 prompt 命令。每个条目包括 `description`、`kind`（`prompt`）和 `template`（包内路径），可选 `args` 定义字符串参数。参考 [blogs 运行时清单](https://github.com/pi-rust/rpi-package/blob/blogs-v0.1.0/packages/blogs/rpi-package.json)。
- 收录文案集中在 `rpi-package.catalog.json`。宿主严格校验 `rpi-package.json`，只接受运行时契约声明的字段。
- 所有路径必须指向包内文件。归档使用普通文件和目录，排除符号链接、绝对路径、`..` 路径和重复条目。

## 3. GitHub Release 提供安装清单和 ZIP

发布 `<name>-v<version>`，上传 `release.json` 和清单声明的所有 ZIP，再公开稳定 Release。清单的 `schema_version` 固定为 `1`，`name` 和 `version` 与 tag 和 ZIP 里的运行时清单一致。`bytes` 和 `sha256` 由最终上传的 ZIP 字节计算，SHA-256 使用小写十六进制。目录接受的每份 ZIP 上限为 64 MiB，`release.json` 上限为 64 KiB。

- **通用 ZIP**适用于同一份归档可运行在各平台的包。`release.json` 顶层填 `asset`、`bytes` 和 `sha256`，资产名是 `<name>-<version>.zip`。
- **分平台 ZIP**适用于带原生扩展或其他平台专用文件的包。用 `targets` 对象，键为实际目标三元组，如 `aarch64-apple-darwin` 或 `x86_64-pc-windows-msvc`。每个目标包含 `asset`、`bytes`、`sha256`，资产名是 `<name>-<version>-<target>.zip`。
- 两种格式任选一种。目录对照该 Release 的资产名、URL、大小和 GitHub 提供的摘要。安装器按平台选档，下载后重新验证大小和 SHA-256，解包并校验运行时清单。
- 用 CI 从 tag 构建 ZIP 并生成清单。带原生库时锁定来源和版本，校验归档及库文件哈希，把兼容的库放入对应 ZIP 的 `extensions/`，再实测加载。参考 [官方构建脚本](https://github.com/pi-rust/rpi-package/blob/main/scripts/build_package.py)和[发布工作流](https://github.com/pi-rust/rpi-package/blob/main/.github/workflows/package.yml)，按自己的目录和资源调整。

## 4. 验证收录与安装

把 `OWNER/REPO`、`NAME`、`VERSION` 和 `CATALOG_PATH` 替换为真实值。发布前可用本地 HTTP 服务托管生成的 `release.json` 和 ZIP，在独立的 rpi 环境测试安装与启动。发布后从 GitHub 再测一次。检查需要的工具、技能和命令是否能实际使用。

```sh
gh api repos/OWNER/REPO/contents/CATALOG_PATH -H 'Accept: application/vnd.github.raw+json' |
  jq -e '[.name, .description, .descriptionEn] | all(type == "string" and test("[^[:space:]]"))'
gh release view NAME-vVERSION --repo OWNER/REPO --json assets --jq '.assets[].name'
rpi package install NAME --manifest https://github.com/OWNER/REPO/releases/download/NAME-vVERSION/release.json
```

请使用 rpi 0.33.0 或更新版本。官方集合包可直接运行 `rpi package install NAME`。安装完成后，先为 rpi 配置模型凭据，再在准备好的工作目录启动 JSONL RPC 会话。下面的命令通过标准输入发送 `get_state`，返回的对应 `response` 应含 `"success": true`。继续测试交互时，由 RPC 客户端发送提示和包命令。

```sh
cd /path/to/workspace
printf '%s\n' '{"id":"package-smoke","type":"get_state"}' | rpi run package NAME
```

| 现象 | 检查 |
| --- | --- |
| 目录报缺简介 | 检查默认分支、包名对应目录及 `description`、`descriptionEn` 的拼写和内容 |
| 目录发现不到 Release | 检查 `rpi-package` topic、tag 格式及 Release 是否公开且为稳定版 |
| 安装找不到平台或哈希不符 | 检查 `targets` 的精确三元组以及实际上传 ZIP 的文件名、字节数和哈希 |
| 安装或启动报清单错误 | 检查 ZIP 根目录的 `rpi-package.json`、包名和版本，以及指令、命令模板和工具是否可用 |

交付时列出收录清单、运行时清单、Release 资产、CI 配置和实际安装测试结果。若 Release 尚未发布，明确标出待发布的 tag 和资产。

公开发布后，按收录 Skill 使用 `kind: package` 查重和预检。展示该仓库预检返回的全部集合包，用户确认后提交审核。核对目标版本的公开条目后再报告已上架。[收录 Skill](https://rpi.bigfisharc.cn/skills/rpi-catalog-submission.md)
