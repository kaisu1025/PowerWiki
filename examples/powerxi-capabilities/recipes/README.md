# 按需增加插件能力

先完成根目录 README 的默认示例。以下内容只在需要相应能力时阅读，命令均在工程根目录执行。

## 切换技能、知识库、SOP 或 MCP 工具

每次选择一种实现，同时恢复任务入口配置。例如技能：

```sh
cp recipes/tasks.plugin.config.ts plugin.config.ts
cp recipes/skill.manifest.json plugin.json
```

将 `src/server/tasks/index.ts` 改为：

```ts
export { startTask, getTask, cancelTask } from './skill';
```

重新构建，上传对应产物，并在发布草稿中绑定 `assistant` 到一个已发布且对测试用户可用的技能。

| 能力场景 | 完整清单 | index.ts 的导出来源 | 发布绑定 |
| --- | --- | --- | --- |
| 模型 | `recipes/model.manifest.json` | `./model` | 无 |
| 技能 | `recipes/skill.manifest.json` | `./skill` | `assistant` → 技能 |
| 知识库 | `recipes/knowledge.manifest.json` | `./knowledge` | `manual` → 知识库 |
| SOP | `recipes/sop.manifest.json` | `./sop` | `workflow` → SOP |
| MCP 工具 | `recipes/mcp.manifest.json` | `./mcp` | `toolLookup` → 工具查询技能 |

这些任务场景统一使用 `tasks-v1`。清单包含对应能力和功能声明，并使用不同插件 ID，便于创建测试智能应用。修改已有插件版本后应递增 `version`。

知识库实现让任务在 `manual` 范围内回答，页面展示实际 `citations`；它未增加独立 `knowledge.search` 动作。验证有依据与无依据的提问，不补造引用。

SOP 先选不需要人工暂停的简单流程验证。带交互的流程会显示“等待人工交互”，由接入应用的任务界面提交原交互，再返回刷新。插件中的“任务详情与人工交互”按钮请求父容器 tasks.open；完整界面在帮助站点配套的 powerxi-application-example 工程 src/lib/powerxi/interactions/。基础随包容器需接入该通道。

切换清单后重启本地开发服务。本地模拟不会检查绑定，也不生成真实知识引用。普通模型恢复时复制 `model.manifest.json`，并把导出改回 `./model`。

## 准备对应的测试资源

- 技能：将 `recipes/skill-quickstart/SKILL.md` 完整内容填入平台技能编辑器，保存并发布。它只整理文本，没有外部工具依赖。
- 知识库：上传 `recipes/knowledge/sample.md`，等待处理并发布；提问“示例校验码是什么”应命中 `KBASE-7391`，再测试资料中没有提供的发布日期。
- SOP：创建可用于通用 Agent 的流程，用 `recipes/sop/agent-instructions.md` 作为 Agent 处理节点指令，连接返回结果节点并发布。先验证不含人工暂停的简单流程。

这些资料由管理员用于在平台准备资源，不会随插件 ZIP 自动创建。资源准备完成后，再按能力场景表绑定、发布并通过真实应用用户验收。

## 使用 MCP 工具

本场景的完整清单为 `recipes/mcp.manifest.json`，任务入口为 `src/server/tasks/mcp.ts`，配置步骤见 `recipes/tool-lookup/README.md`。

管理员先在 PowerXI 配置连接、工具使用范围，把 `recipes/tool-lookup/SKILL.md` 中的占位信息替换为真实工具 ID 和调用名称，再创建并发布该技能。复制 MCP 清单后，让任务索引从 `./mcp` 导出，构建并上传，在发布草稿中将 `toolLookup` 绑定到工具查询技能。

`mcp.ts` 编译进最终服务端入口，经平台任务执行链使用工具；工具连接、鉴权及授权由 PowerXI 管理。构建包不会自动创建技能或绑定。通过原生运行记录核对实际工具调用，本地模拟不执行 MCP 工具。

## 使用独立 OCR

```sh
cp recipes/ocr.manifest.json plugin.json
cp recipes/ocr.plugin.config.ts plugin.config.ts
bun run dev
```

OCR 通过独立的页面和动作上传图片/PDF、提交识别、刷新状态、取消并下载 TXT，不修改任务索引。完整步骤见 `recipes/ocr/README.md`。本地只返回带模拟标记的固定文字，不识别附件内容。

真实运行需要默认 OCR 模型，以及支持二进制 `files.upload` 的父容器。当前默认插件容器的上传分支仅接收文本；接入应用可使用 `src/integration/parent-upload.ts` 适配，已有同等能力时无需重复接入。OCR 不需要资源绑定。构建产物为 `dist/powerxi-capabilities-ocr-1.2.0.zip`。

切回任务页面时，同时恢复 `recipes/model.manifest.json` 和 `recipes/tasks.plugin.config.ts` 到对应根文件，并将任务索引改回 `./model`。停止并重新启动本地服务。

## 使用语音输入

```sh
cp recipes/audio.manifest.json plugin.json
cp recipes/audio.plugin.config.ts plugin.config.ts
bun run deliver
```

产物为 `dist/powerxi-audio-example-1.2.0.zip`。插件页面 `src/web/audio/` 调用 `audio.open`，父容器提供转写与确认。接入应用复制 `src/integration/parent-audio.ts`，用当前启动上下文和应用 SDK 在受验证的消息通道中处理请求；文件不进入插件包。

示例使用 16 kHz、单声道、16-bit PCM、标准 44 字节头的 WAV，最长 180 秒，不提供麦克风录音。平台需有可用语音模型和有效成员会话，插件声明 audio:transcribe / audio-v1。本地模拟没有完整语音对话框，需在真实容器验收。

## 使用数据与共享附件

从新解压的工程切换，迁移目录仅保留本示例文件：

```sh
cp recipes/records.manifest.json plugin.json
cp recipes/records.plugin.config.ts plugin.config.ts
mkdir -p migrations
cp recipes/records/migrations/0001_records.sql migrations/
bun run deliver
```

产物为 `dist/powerxi-records-example-1.2.0.zip`。管理员先准备应用数据库再发布。此模式不支持 `bun run dev` 的本地数据库模拟，不能用本地构建证明真实数据权限通过。

- `src/server/actions/records.ts`：参数化 SQL、当前用户归属、共享文件提升与关联、下载授权。
- `src/web/records/`：私人草稿、共享记录、TXT/Markdown 上传和受控下载。
- `src/integration/parent-attachments.ts`：复制到接入应用，在已验证的父容器消息通道处理 attachments.download，返回下载字节。当前随包父容器尚无该分支。
- `recipes/records/migrations/0001_records.sql`：三张表与 RLS；草稿仅本人可见，共享记录在本应用内可见。

插件声明 files:read/write、attachments:share。仅记录创建者可添加附件，其他获授权用户可读已关联附件。失败保留 requestId 和原文件定位；页面关闭前核对待确认请求。生产应用需增加待确认操作的持久恢复。

使用两位真实测试用户验证私人隔离、共享读取、越权拒绝与重试；迁移不在插件加载或打开时执行。详细步骤见离线文档 `docs/powerxi/developers/plugin-records.md`。

## 使用联网工具

管理员完成 DeepSeek 官方联网配置和场景授权后，使用 `recipes/web-research/SKILL.md` 创建并发布联网技能。它声明平台工具 web-search、web-fetch。复用技能示例，把 assistant 绑定到该技能；核对真实工具调用及来源链接。插件没有直接 web SDK 方法，本地模拟不执行联网。

任务详情按钮使用 src/web/main.ts 的 tasks.open 分支。父容器完整教程：/docs/developers/application-plugins，人工交互：/docs/developers/application-interactions。本地插件模拟不包含完整父容器；可将应用示例源码合入 CLI 空白工程验证该流程。
