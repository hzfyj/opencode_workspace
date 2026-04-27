# Windows 客户端 Skills 与私有 RAG 二开方案

## Summary

基于现有 `packages/desktop-electron` 做 Windows 客户端主线，复用 `packages/app` 的 Solid UI 和 `packages/opencode` 的本地 sidecar server。第一阶段新增两类能力：

- 随客户端内置一组 skills。
- 通过 MCP 协议接入私有 RAG 知识库。

RAG 默认以工具调用方式进入对话，不做每轮自动注入，避免上下文噪声和延迟失控。

## Key Changes

- 桌面端继续使用 Electron、现有内嵌 server 启动逻辑、Windows NSIS 打包和 `electron-store` 设置存储。
- 新增打包目录 `packages/desktop-electron/resources/skills`。
- 桌面端启动 sidecar 前解析 bundled skills 目录，并注入 `OPENCODE_BUNDLED_SKILLS_DIR`。
- `packages/opencode/src/skill` 增加 bundled skill 扫描源，和现有 `skills.paths`、`skills.urls`、项目 `.opencode/skills` 合并。
- Skill 市场继续沿用 `skills.urls` 的 `index.json + SKILL.md` 机制。
- 设置页新增 `Skills` tab，用来查看内置、远程、本地 skill 来源和当前可用列表。
- 私有 RAG 统一复用现有 MCP 配置模型，不新增独立 RAG 协议。
- 设置页新增 `Knowledge` tab，用来写入全局 `config.mcp`。
- 知识库 MCP server 约定至少暴露 `knowledge_search` 工具，可选 `knowledge_fetch`、resources、prompts；模型侧实际工具名按现有规则变为 `{serverName}_knowledge_search`。
- 随包内置 `knowledge-rag` skill，说明何时使用知识库工具、如何引用检索来源、如何避免把检索结果当成绝对事实。

## Public Interfaces

新增内部环境变量：

- `OPENCODE_BUNDLED_SKILLS_DIR`

该变量仅由桌面端启动 sidecar 时设置，用于指向客户端内置 skills 目录。

复用现有配置：

- `skills.paths`
- `skills.urls`
- `mcp.{name}` local/remote/OAuth/headers/timeout
- `permission.skill`

复用现有 API/SDK：

- `global.config.get/update`
- `config.get/update`
- `mcp.status/add/connect/disconnect/auth.*`
- `app.skills`

本阶段没有新增 OpenAPI 字段，因此没有重新生成 SDK。

## Implementation Completed

### Desktop Electron

- 新增 bundled skills 目录解析 helper：
  - `packages/desktop-electron/src/main/bundled-skills.ts`
- sidecar server 环境变量注入：
  - `packages/desktop-electron/src/main/server.ts`
- Electron 打包配置加入 bundled skills：
  - `packages/desktop-electron/electron-builder.config.ts`
- 新增内置默认 skill：
  - `packages/desktop-electron/resources/skills/knowledge-rag/SKILL.md`

### OpenCode Core

- 新增 env flag：
  - `packages/core/src/flag/flag.ts`
- `Skill.discovery` 增加 bundled skills 扫描源：
  - `packages/opencode/src/skill/index.ts`
- 扫描规则仍为 `**/SKILL.md`，加载、重复名覆盖和权限逻辑继续复用现有 `Skill.Service`。
- 当前优先级保持现有后写入覆盖行为：bundled skills 先加载，用户配置路径或远程来源里的同名 skill 可覆盖内置版本。

### App Settings UI

- 设置弹窗新增两个 server 分组 tab：
  - `Skills`
  - `Knowledge`
- `Skills` tab：
  - 展示可用 skill 名称、描述、位置和来源。
  - 支持添加/移除远程 skill index URL。
  - 支持添加/移除本地 skill path。
  - 配置保存走 `globalSync.updateConfig({ skills })`。
- `Knowledge` tab：
  - 展示 remote MCP 知识库 server。
  - 支持名称、URL、headers、OAuth 自动检测、timeout、启用状态。
  - 支持 OAuth 认证按钮。
  - 展示 MCP 连接状态和约定工具名 `{serverName}_knowledge_search`。
  - 配置保存走 `globalSync.updateConfig({ mcp })`。
- 相关文件：
  - `packages/app/src/components/dialog-settings.tsx`
  - `packages/app/src/components/settings-skills.tsx`
  - `packages/app/src/components/settings-skills-source.ts`
  - `packages/app/src/components/settings-knowledge.tsx`
  - `packages/app/src/components/settings-knowledge-form.ts`
  - `packages/app/src/components/dialog-select-mcp.tsx`

### I18n

新增英文、简体中文、繁体中文文案：

- `packages/app/src/i18n/en.ts`
- `packages/app/src/i18n/zh.ts`
- `packages/app/src/i18n/zht.ts`

同时补充 `mcp.status.needs_client_registration` 的 UI 文案。

## Tests Added

- bundled skills 路径解析：
  - `packages/desktop-electron/src/main/bundled-skills.test.ts`
- bundled skill discovery 和同名覆盖优先级：
  - `packages/opencode/test/skill/skill.test.ts`
- Knowledge headers 解析/回填：
  - `packages/app/src/components/settings-knowledge.test.ts`
- Skill 来源分类：
  - `packages/app/src/components/settings-skills.test.ts`

## Verification Status

已完成：

- 检查新增/修改文件中没有冲突标记。
- 核对新增 UI 组件使用现有 `@opencode-ai/ui` 组件和 settings vertical tabs 风格。
- 核对当前实现未新增 OpenAPI surface，不需要执行 SDK 生成。
- 已安装 Bun `1.3.13`，安装位置为 `C:\Users\feiyingjie\.bun\bin\bun.exe`。
- 已安装 Visual Studio Build Tools 2022 和 C++ workload，安装位置为 `C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools`。
- 已通过 VS 开发环境脚本验证 `cl.exe` 可用，版本为 `Microsoft C/C++ Optimizing Compiler 19.44.35226`。
- 已执行完整 `bun install`，native install scripts 通过。
- 已完成三处包级 typecheck。
- 已完成新增 focused tests。

已通过的命令：

```powershell
cd packages/opencode
bun typecheck
bun test test/skill/skill.test.ts

cd packages/app
bun typecheck
bun test src/components/settings-knowledge.test.ts src/components/settings-skills.test.ts

cd packages/desktop-electron
bun typecheck
bun test src/main/bundled-skills.test.ts
```

补充说明：

- 初次执行完整 `bun install` 时，`tree-sitter-powershell` 的 native build 脚本因缺少 Visual Studio C++ Build Tools 失败。
- 安装 Build Tools 后再次执行完整 `bun install` 已通过。
- `packages/app/src/custom-elements.d.ts` 在当前 workspace 中是普通文本路径文件，导致 TS 解析失败；已修正为合法 triple-slash reference。
- Skill 加载原先使用无界并发，导致同名 skill 覆盖顺序不稳定；已改为按 discovery 顺序加载，确保用户配置来源可以稳定覆盖 bundled skill。
- 当前 workspace 没有 `.git` 目录，无法生成 `git diff` 或 `git status` 摘要。

## Manual Acceptance Checklist

- 从 `packages/desktop-electron` 启动客户端。
- 确认 sidecar 环境中存在 `OPENCODE_BUNDLED_SKILLS_DIR`。
- 确认 `app.skills` 返回 `knowledge-rag`。
- 在设置页 `Skills` tab 中确认内置 skill 显示为 bundled 来源。
- 添加一个远程 skill index URL，确认保存后刷新列表。
- 在设置页 `Knowledge` tab 添加 remote MCP 知识库 server。
- 确认 `mcp.status` 返回 connected 或需要认证状态。
- 若需要 OAuth，点击认证按钮并完成授权。
- 聊天中确认模型可调用 `{serverName}_knowledge_search`。

## Assumptions

- Windows 客户端主线采用 Electron，不同时改 Tauri。
- 私有 RAG 统一通过 MCP 接入，第一版不实现自动检索注入。
- 配置默认支持全局 + 项目两级；企业强管控、策略锁定、集中下发留到后续版本。
- 第一版不内置向量库或索引器，知识库检索、鉴权和召回质量由外部 MCP server 负责。
