# OCR 文字识别

在工程根目录切换清单和构建入口：

```sh
cp recipes/ocr.manifest.json plugin.json
cp recipes/ocr.plugin.config.ts plugin.config.ts
bun install
bun run dev
```

打开 http://127.0.0.1:4311/。选择 PNG、JPEG 或 PDF，开始识别后点击刷新，显示固定的“本地模拟 OCR 结果”，可下载文字。另发起一次并测试取消。本地不识别文件内容，不连接模型，也不验证真实权限。

## 文件位置

| 文件 | 职责 |
| --- | --- |
| `src/server/ocr.ts` | 注册页面与四个 OCR 动作 |
| `src/server/actions/ocr.ts` | 调用 `call.platform.ocr.capabilities/recognize/get/cancel` |
| `src/web/ocr/main.ts` | 上传二进制附件、提交、手动刷新、取消与下载 TXT |
| `src/web/ocr/index.html` | 页面结构 |
| `src/integration/parent-upload.ts` | 接入应用父容器的上传适配器，不进入插件 ZIP |

`vendor/` 已包含支持 OCR 的配套 SDK。OCR 需要 `ocr-v1`、`ocr:recognize` 和 `files:read`，本例上传还需要 `files:write`，无技能、知识库或 SOP 绑定。

## 真实运行

1. 确认 PowerXI 和插件宿主支持 `ocr-v1`。识别图片和扫描件前，在模型使用设置中选择默认 OCR 模型。
2. 使用有效的站点成员会话，页面容器提供 `actions.call` 和二进制 `files.upload`。
3. 当前默认插件容器的上传分支只接收文本；将 `src/integration/parent-upload.ts` 复制到接入应用父容器，用已鉴权启动响应和父容器创建的线程构造 `createFileUpload`，在核验来源的 `files.upload` 消息分支调用它。不要将该文件放入 iframe。容器已有相同能力时可直接使用。
4. 执行 `bun run check`、`bun run build`，上传 `dist/powerxi-capabilities-ocr-1.2.0.zip`，保存并发布测试智能应用。不需要绑定资源。
5. 用真实应用用户打开，核对图片文字、PDF 指定页、扫描件、取消、下载及权限变化。打包和本地模拟不能代替真实验收。

图片上限 7 MiB，本例 PDF 上传上限 8 MiB；平台 OCR 的 PDF 上限为 20 MiB、500 页，每次一页。读取已有文字层不需要云端识别；扫描页和强制识别需要默认 OCR 模型。每页最多 24,000 字符，注意 `truncated`。识别最长 90 秒，结果保留 10 分钟，服务重启后不能恢复。

网络超时重试时保留原 `requestId`、文件定位和选项。刷新使用 `get`，不重复提交。关闭页面不会自动取消；需要停止时调用 `cancel`。返回文字是待处理资料，由应用决定是否继续处理或保存。

## 切回任务页面

```sh
cp recipes/model.manifest.json plugin.json
cp recipes/tasks.plugin.config.ts plugin.config.ts
```

将 `src/server/tasks/index.ts` 改回从 `./model` 导出，再重启或构建。
