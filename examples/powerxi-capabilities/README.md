# PowerXI 插件模板

默认示例：输入文字 → 提交模型任务 → 查看结果 → 保存并下载 Markdown。其他能力的代码在需要时查阅，不影响默认运行。

## 1. 本地运行

需要 Bun 1.3.14，首次安装依赖需要联网。在本工程根目录执行：

```sh
bun install --frozen-lockfile
bun run dev
```

打开 http://127.0.0.1:4311，提交文字、刷新状态，再保存并下载结果。本地预览使用模拟数据；真实模型在 PowerXI 中发布后验证。端口在 `plugin.config.ts` 的 `dev.port` 修改。

## 2. 修改这几个文件

| 文件 | 用途 |
| --- | --- |
| `src/web/index.html` | 页面文字和布局 |
| `src/web/main.ts` | 按钮、请求和结果展示 |
| `src/server/tasks/model.ts` | PowerXI 模型任务 |
| `src/server/actions/files.ts` | 读取和保存工作文件 |
| `plugin.json` | 插件标识、名称、能力与动作声明 |

页面通过父容器调用动作，动作通过当前 `call.platform` 使用 PowerXI。身份、配置和安装信息由平台提供。

## 3. 打包发布

```sh
bun run check
bun run build
```

默认得到 `dist/powerxi-capabilities-1.2.0.zip`。管理员上传并发布智能应用，应用用户打开后验证真实模型与文件。更新同一插件时保留 id，并递增 version。

## 按需继续

- 更多能力：阅读 [recipes/README.md](recipes/README.md)，选择技能、知识库、SOP、MCP、OCR、语音或数据示例。
- 完整教程与协议：下载包的 `docs/powerxi/INDEX.md`；源码检出中见站点 `content/docs/developers/`。
- 交给编程智能体：让它读取 `AGENTS.md`，填写 `DEVELOPMENT.md`；完成后运行 `bun run deliver`，填写 `DELIVERY.md`。人工入门无需先填写这些模板。

类型与本地模拟通过只表示相应检查完成。真实身份、资源绑定、模型、父容器和数据库在目标平台中验收。
