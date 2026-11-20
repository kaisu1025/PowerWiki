# PowerXI 接入应用示例

把聊天页面加入官方 CLI 创建的空白应用，使用当前登录会话调用 PowerXI。示例复用工程配套 SDK；此目录是可合入的源码，不另建运行环境。

## 1. 创建空白工程

按帮助站点 `/docs/developers/quickstart` 创建并初始化 CLI 空白工程，确认网关可访问。管理员准备默认对话模型和有效的测试成员。

## 2. 复制源码并启动

在解压后的本目录执行：

```sh
cp -R src/. /absolute/path/to/my-app/src/
cd /absolute/path/to/my-app
bun run dev
```

复制会替换空白首页 `src/app/page.tsx`。已有应用请只合入需要的组件，不直接覆盖已有首页。

打开公开网关首页（默认 http://127.0.0.1:4200），通过平台登录页登录应用用户，再发送消息。管理员与应用用户使用不同账号。

## 3. 修改与构建

| 文件 | 负责什么 |
| --- | --- |
| `src/app/page.tsx` | 首页入口 |
| `src/components/powerxi-example/application.tsx` | 会话、登录入口和页面组合 |
| `src/components/powerxi-example/chat.tsx` | 聊天、历史和运行操作 |
| `src/components/powerxi-example/plugins.tsx` | 插件目录、打开、设置与页面生命周期 |
| `src/lib/powerxi/plugins/` | 受控 iframe 和消息适配 |
| `src/lib/powerxi/interactions/` | 工具审批、SOP 表单和确认 |
| `src/lib/powerxi/capabilities/` | 可选的记忆、偏好、定时任务和语音函数 |

在 CLI 工程执行 `bun run check`、`bun run build`。修改公开端口使用 `powerxi.json` 的 port，停止项目后重新启动；内部端口由 CLI 管理。

## 按需继续

- 插件容器：`/docs/developers/application-plugins`；先由管理员发布插件，授权用户即可打开。
- 审批与 SOP：`/docs/developers/application-interactions`；`recipes/sop/collect-approval.json` 是流程字段参考。
- 企业登录：`/docs/admin/sso`；平台处理认证与回调，应用不保存企业密钥。`recipes/sso/README.md` 仅用于可选的本地身份源测试。
- 更多能力：`/docs/guide/capabilities`，按需要接入 capabilities 中的模块，导入它们不会自动创建计划或保存设置。

上述站点路径需在原帮助站点打开。模型、身份源、资源授权和多用户隔离需在目标实例中验证。停止观察只断开连接；取消后台运行必须由用户明确操作。
