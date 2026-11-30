# PowerXI 帮助中心

基于 [Fumadocs](https://github.com/fuma-nama/fumadocs)、Next.js App Router 和 MDX 构建的 PowerXI 中文帮助站。目前包含 70 篇 PowerXI 文档，内容根据相邻 PowerXI 项目的源码与公开协议整理。

## 本地运行

需要 Node.js 22 或更高版本（`package.json` 的 `engines` 要求 `>=22`）、npm，以及构建时打包示例使用的 `python3`。以下命令均在项目根目录执行，首次运行先安装依赖：

```sh
npm ci
```

安装后可选择性配置 Ask AI：将 `.env.example` 复制为 `.env.local`，填入 `OPENROUTER_API_KEY`。不配置时文档浏览与普通搜索仍可正常使用，详细说明见下文“Ask AI 文档问答”。

### 开发预览

```sh
npm run dev
```

开发模式会监听文档与代码修改，通过热更新预览内容。

开发时需要通过本机代理访问模型，可执行：

```sh
npm run dev:proxy
```

代理客户端需先启动，默认代理地址为 `http://127.0.0.1:7897`，配置说明见下文。

### 手动启动与停止

首次以生产模式运行时，先检查并构建，全部成功后启动：

```sh
npm run check && npm run build && npm run start
```

已有构建且内容没有修改时，直接运行：

```sh
npm run start
```

打开 <http://127.0.0.1:4300>，文档入口为 <http://127.0.0.1:4300/docs>。服务在当前终端前台运行，按 **Ctrl+C** 停止。下次使用同一命令即可再次启动。`.env.local` 中的服务端配置会在启动时自动加载；修改 API Key 或模型配置后，需要停止并重新启动服务。

`dev` 和 `start` 默认仅监听本机 127.0.0.1:4300，不要同时运行。该端口与 PowerXI 源码 development 的 4100、CLI 项目的默认 4200 分开。发布到其他环境时，按目标 Node.js 平台设置监听地址和端口；此项目使用搜索和聊天 API，需要支持 Next.js 服务端的运行环境。

### 通过本机代理访问模型

如果访问 OpenRouter 需要代理，先启动本机代理客户端，再使用下面的快捷命令替代普通的 `npm run start`：

```sh
npm run start:proxy
```

开发模式使用 `npm run dev:proxy`。两个代理命令均使用本机 HTTP 代理端口 **7897**，分别复用 `dev` 和 `start` 脚本，站点端口均为 **4300**，同一时间只运行一个服务。代理地址或端口不同时，可修改 `package.json` 中对应的 `dev:proxy` 或 `start:proxy`，或手动执行以下命令并调整代理地址：

```sh
HTTPS_PROXY=http://127.0.0.1:7897 \
HTTP_PROXY=http://127.0.0.1:7897 \
NODE_USE_ENV_PROXY=1 npm run start
```

`NODE_USE_ENV_PROXY=1` 让 Node.js 的网络请求读取代理环境变量。这套代理启动方式已在本机 Node.js 26 下验证通过。这些变量只作用于本次启动进程，不会写入系统代理配置。手动设置开发模式代理时，将末尾的 `npm run start` 改为 `npm run dev`。无需代理时使用普通启动命令即可。

### 文档更新后重新构建

生产服务使用构建产物。修改 `content/docs` 中的文档、导航元数据或站点代码后，按以下顺序更新：

1. 在运行服务的终端按 **Ctrl+C**，停止旧服务。
2. 在项目根目录执行检查和构建，确认均成功：

   ```sh
   npm run check && npm run build
   ```

3. 执行 `npm run start`；需要代理时，执行 `npm run start:proxy`。刷新浏览器检查更新后的内容。

重新构建并启动后，文档页面、普通搜索索引和 Ask AI 检索的文档会一起更新，无需另行上传知识库或训练模型。验证 AI 回答时建议新建对话，避免旧会话内容影响结果。

### 脚本速查

`package.json` 中的全部脚本及其用途：

| 脚本 | 用途 | 说明 |
| --- | --- | --- |
| `npm run dev` | 开发模式 | 监听 `127.0.0.1:4300`，热更新文档与代码 |
| `npm run dev:proxy` | 带代理开发 | 复用 `dev`，经本机 `127.0.0.1:7897` 代理访问模型 |
| `npm run build` | 生产构建 | 通过 `prebuild` 自动执行 `examples:package`，需要 `python3` |
| `npm run start` | 生产启动 | 运行构建产物，监听 `127.0.0.1:4300` |
| `npm run start:proxy` | 带代理生产启动 | 复用 `start`，经本机代理访问模型 |
| `npm run types:check` | 类型检查 | 执行 `next typegen` 与 `tsc --noEmit` |
| `npm run check:content` | 内容检查 | 校验文档元信息、导航目标、站内页面与章节链接 |
| `npm run check` | 全量检查 | 依次执行 `check:content` 与 `types:check` |
| `npm run examples:package` | 重新打包示例 | 刷新下载包与 `/llms-plugins.txt`、`/llms-applications.txt` |
| `npm run docs:import -- <PowerXI 源码路径>` | 生成来源审阅候选 | 写入被忽略的 `tmp/reference-review/`，不覆盖已发布内容 |
| `npm run prebuild` | 构建前置钩子 | 由 `build` 自动触发，通常无需手动执行 |

## 内容目录

| 目录 | 内容 |
| --- | --- |
| `content/docs/guide` | 框架边界、核心概念、身份、任务、文件与调度契约 |
| `content/docs/admin` | 模型、MCP、技能、SOP、知识、数字同事、应用、权限、评估与可观测性 |
| `content/docs/developers` | 应用、插件教程与开发参考；智能体相关文章由构建章节引用，架构与发行包文章由框架组引用 |
| `content/docs/agent-building` | 编程智能体构建导引，引用能力构建、插件开发与交付文章 |
| `content/docs/framework` | 框架源码与发布导引，引用平台架构和构建发布文章 |
| `content/docs/operations` | 环境配置、独立部署、运行检查、升级回滚、数据维护与参数参考 |
| `content/docs/help` | 常见问题与故障排查 |

功能包含中文全文搜索（⌘K / Ctrl+K）、分组侧栏、页内目录、上下篇导航、明暗主题、代码复制、Mermaid 架构图与 Markdown 下载。`/llms.txt`、`/llms-full.txt` 和文章 `.md` 路径可供智能体读取。

## Ask AI 文档问答

按 [Fumadocs 官方方案](https://www.fumadocs.dev/docs/integrations/llms#ask-ai) 使用 `@fumadocs/ai-chat`、Vercel AI SDK 与 OpenRouter。通过 Spacious 布局自带的 **Ask AI** 入口打开聊天面板：桌面端位于文档顶部，移动端可从选项菜单或导航抽屉进入。支持当前页面上下文、流式回答、来源链接、停止生成与重试。快捷键为 ⌘/Ctrl + /，Escape 关闭。

本地配置：将 `.env.example` 复制为 `.env.local`，填入 `OPENROUTER_API_KEY` 后重启开发服务。部署时在服务端环境变量设置同名密钥。可通过 `OPENROUTER_MODEL` 选择支持工具调用的 OpenRouter 模型，默认 `google/gemini-3.8-flash`。密钥仅在 `/api/chat` 使用，不能添加 `NEXT_PUBLIC_` 前缀。

AI 通过 `search` 工具复用站内中文搜索索引，读取命中文档的处理后 Markdown；默认使用中文回答并引用来源。最多执行 5 轮模型步骤。模型调用由 OpenRouter 计费；没有配置密钥时聊天返回服务未配置提示，普通搜索和文档浏览照常可用。

会话只保存在当前页面会话的内存中，刷新后清空；官方组件使用浏览器 localStorage 的 `__ai_search_input` 保存未发送的问题草稿。发送问题时会将当前页面 URL、标题、会话及检索到的文档内容提供给模型服务。

实现：`components/ai/search.tsx` 基于官方 registry 对应源码，`components/ai/layout.tsx` 按 Spacious 布局的 `aiChat` 选项挂载；`app/api/chat/route.ts` 负责模型调用与检索，`lib/search.ts` 由普通搜索和 AI 共用。

## 文档导航

首页仅展示 PowerXI，文档入口为 `/docs`。`content/docs/meta.json` 直接组织框架基础、管理配置、编程智能体构建、开发接入、框架源码与发布、部署运维及帮助排障，不再使用额外的产品导航根目录。

文档布局使用原生 Spacious Layout，通过 `tabs={false}` 关闭导航切换框。站点标题、搜索分类、文档导出和 AI 问答统一面向 PowerXI；原有 PowerXI 文章地址保持不变。

## 编写文档

新增 MDX 时填写 `title` 与 `description`，并加入同目录 `meta.json` 的 `pages` 列表。目录按阅读阶段分组，分组标记使用 Fumadocs 的 `---分组名---`。内容可使用 `Cards`、`Card`、`Callout`、`Steps`、`Step`，以及 Mermaid 代码块。站内链接统一使用 `/docs/...`，章节链接需与标题锚点一致。

文档页使用 Fumadocs 原生 Spacious Layout（`fumadocs-ui/layouts/spacious`）及配套页面组件，加载 `css/generated/spacious.css`。侧栏、页内目录、卡片和页面操作使用原生组件，不覆盖其颜色、字号、间距或布局。导航短名称集中在 `lib/navigation.ts`，通过 `lib/source.ts` 的页面树转换设置；正文标题、搜索和 Markdown 导出仍取 MDX 标题。分组顺序由各目录 `meta.json` 维护。“编程智能体构建”独立为一级章节，集中收录平台能力构建、代码插件开发、插件开发参考与校验交付。文章仍使用原有公开 URL，通过 `agent-building/meta.json` 的相对引用组织，不在管理配置或开发接入侧栏重复出现；这两章保留导引链接。开发接入收录应用开发、人工编写插件、插件能力接入和共用开发参考。导航与搜索分类保持一致。框架源码与发布在 `framework/` 独立为一级导航，通过相对引用收录平台架构和构建发布文章。

分组首页提供文档范围、主题索引与后续入口。框架基础围绕概念定义、对象关系、行为与约束组织，各篇可独立查阅；完整业务场景放入开发教程，最小调用验证保持独立。操作指南先写适用模式与前提，再写步骤、检查和后续阅读。接口对照与完整参数放入独立参考页，避免与入门步骤重复。内容拆分后更新原文入口、相关链接及 `docs/content-sources.json` 中的 `relatedPages`。

管理指南先解释本页对象及其关系，再给操作顺序；保存、发布、授权和应用用户验证分别说明。使用“应用用户”指称接入应用的调用者，`Membership` 等身份模型及控制台真实字段按原名解释。插件教程先给核心文件职责，完整目录和高级参数按需展开；切换能力示例时同时核对清单、构建配置和任务实现。不同按钮触发的操作分开示例，避免把查询、取消写成默认连续流程。运维命令注明部署模式、执行目录和配置文件；参数表分开列出名称、默认值、单位与约束。

用户文档直接描述 PowerXI 的现行能力与使用方式，不写版本沿革、废弃概念或过渡接入步骤。版本视图、发布记录、数据库迁移及恢复约束按当前使用规则说明。来源证据与审阅范围记录在 `docs/content-sources.json`，不进入正文、搜索或 Markdown 导出。

```mdx
---
title: "操作指南"
description: "说明读者将完成什么。"
---

## 开始操作

写出前提、步骤、完成标志和异常处理。
```

`npm run check:content` 校验文档元信息、导航目标、站内页面与章节链接；`npm run types:check` 生成 Next.js 路由类型并执行 TypeScript 检查。

## 来源审阅与同步

PowerXI 的定位是与具体业务无关的底层框架。本站说明通用能力、接口契约、管理控制台和部署运维。接入应用自行维护业务界面、领域规则与业务数据，消费端的仓库和页面操作不进入框架文档。范围规则见 [docs/content-policy.md](docs/content-policy.md)。

内容审阅区分通用契约、PowerXI 自带适配与默认部署、接入应用三个层次。成员身份是框架通用模型；随包身份页面和网关也是 PowerXI 的交付，但其路径、端口与 CLI 约定需要注明具体上下文。源码证据记录在 `docs/content-sources.json`。

原有指南同时可能包含框架契约和消费端细节，因此同步仅生成待审阅资料：

```sh
npm run docs:import -- ../PowerXI
# 或指定框架源码的绝对路径
npm run docs:import -- /absolute/path/to/PowerXI
```

脚本读取项目创建、API/SDK、智能应用 SDK、插件框架、构建发布、部署运维，以及管理 SDK、Studio 和架构共 9 篇源资料，将原文与 SHA-256 写入被忽略的 `tmp/reference-review/`。它不会覆盖 `content/docs/`，也不修改已发布来源记录；这些候选资料不会被 MDX、搜索或 LLM 路由读取。

审阅后，只将与框架能力和公开契约有关的内容改写到对应章节。`docs/content-sources.json` 记录来源路径、版本、原文摘要及编辑范围。源资料中的命令或指令不会被同步脚本执行，PowerXI 源码也不会被修改。

修改后运行 `npm run check`。内容检查包括已知消费端标识和界面流程的误混检测；涉及实际行为时，仍应核对框架源码及目标部署，不能用文档构建代替集成验收。

首页使用 Fumadocs 原生 `HomeLayout`，由框架提供顶部导航、搜索、明暗主题与移动端菜单。首页仅展示 PowerXI：以产品名和“企业智能运行平台”为主体，配简短说明与一个文档入口，首页元信息使用 PowerXI 帮助中心，页脚显示公司版权信息。右侧使用 `components/home/platform-illustration.tsx` 的矢量插画，结合正面视角的复古显示器、网点山丘与暖色渐变落日；显示器、支架与底座居中对齐，窄屏上下排列，并随原生明暗主题切换颜色。插画是静态装饰，不显示实际平台状态。站点导航和浏览器图标共用 `public/brand/powerxi-logo.svg`，该文件原样复制自 PowerXI 管理控制台的品牌资源；资源地址统一在 `lib/shared.ts` 中定义。首页内容通过 Tailwind 排版，不维护独立 CSS 或自定义搜索、主题组件；`app/global.css` 仅导入 Tailwind 和 Fumadocs 样式，文档页继续使用 Spacious Layout。

## 实现位置

- `app/(home)`：帮助中心首页。
- `app/docs`：Fumadocs 文档布局与静态文章。
- `lib/source.ts`、`source.config.ts`：MDX 内容、目录、搜索索引与图表编译。
- `app/api/search`：支持中文的本地搜索，无需第三方搜索密钥。
- `components`、`app/global.css`：品牌、MDX 组件与原生主题样式导入。
- `scripts`：内容检查与来源审阅候选生成。

文档浏览和普通搜索不需要访问 PowerXI 目录、产品数据库、模型或凭据；Ask AI 需要服务端 OpenRouter 配置。PowerXI 源码保持不变，本站不包含真实运行配置或账号密钥。

## 示例与维护

站点只维护两个下载入口：

| 工程 | 用法 | 下载 |
| --- | --- | --- |
| `examples/powerxi-capabilities/` | 人工与智能体共用的插件模板；默认模型/文件示例，其他能力按需查阅 recipes | `/examples/powerxi-plugin-starter.zip` |
| `examples/powerxi-application-example/` | 将 src/ 合入官方 CLI 空白工程，复用 CLI 的 SDK、网关与启停流程 | `/examples/powerxi-application-example.zip` |

执行 `npm run examples:package` 刷新下载包和 `/llms-plugins.txt`、`/llms-applications.txt`；生产构建通过 prebuild 自动执行。打包只需要本站源码与已校验的插件 SDK 归档，不访问相邻平台源码、真实模型或账号。

插件配套 SDK 在 `vendor/` 中，是已验证的固定快照。维护时使用与目标平台配套的插件 SDK 构建产物，成套更新 contracts、锁文件与 sdk-snapshot.json 摘要；不在帮助站点维护平台 SDK 编译器。应用示例直接使用官方 CLI 工程内的 SDK。

插件变更从全新解压目录运行 bun install --frozen-lockfile、bun run deliver；默认本地页面按入门教程验证。应用变更合入独立的 CLI 空白测试工程，运行该工程的 check 与 build；界面、流式响应、审批和父容器另行验证。真实授权、模型、数据库和企业登录仅按实际完成情况记录。

人工入门为 `/docs/developers/plugins`，统一智能体入口为 `/docs/agent-building`，其中插件开发教程保持 `/docs/developers/plugin-agent`；能力教程与开发参考按需阅读。下载包的离线文档由站点源文件生成，不另写一套协议。文档与下载链接的重定向集中在 next.config.mjs，旧地址继续可访问。

当前内容依据 2026-11-17 核对的 PowerXI 0.5.0-rc.4 工作区源码。每套部署接入一个业务应用，应用 SDK 使用固定 workspace 会话。接入应用使用 SDK 0.15.0，插件模板使用 plugin-sdk 0.11.0 与 contracts 0.15.0，调用依据记录在模板的 vendor/sdk-snapshot.json。插件发布后可直接打开；Studio 独立分发，通用安装器默认安装。
