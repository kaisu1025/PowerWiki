# MCP 工具接入示例

本场景通过已绑定的工具查询技能，在 PowerXI 执行链中使用 MCP 工具。

## 文件对应

| 文件 | 用途 |
| --- | --- |
| `recipes/mcp.manifest.json` | MCP 场景的完整插件清单 |
| `src/server/tasks/mcp.ts` | 提交工具查询任务、查询状态与取消 |
| `recipes/tool-lookup/SKILL.md` | 在平台创建工具查询技能的模板 |
| `src/server/tasks/index.ts` | 选择本场景作为当前任务实现 |

## 1. 在 PowerXI 准备资源

1. 管理员配置 MCP 连接、鉴权，启用一个只读查询工具，核对输入参数并测试返回。
2. 配置通用 Agent 工具使用范围，并确认测试成员有相应资源权限。
3. 将本目录 `SKILL.md` 中的 `YOUR_TOOL_ID`、`YOUR_TOOL_NAME` 替换为实际工具 ID 和调用名称。
4. 在平台创建技能，填入修改后的完整内容，保存并发布。

连接地址、服务凭据和工具授权在 PowerXI 管理控制台配置。模板通过技能资源别名引用工具查询方法。

## 2. 切换并构建

在工程根目录执行：

```sh
cp recipes/mcp.manifest.json plugin.json
```

将 `src/server/tasks/index.ts` 改为：

```ts
export { startTask, getTask, cancelTask } from './mcp';
```

执行：

```sh
bun install
bun run check
bun run build
```

产物为 `dist/powerxi-capabilities-mcp-1.2.0.zip`。`mcp.ts` 被编译进 `dist/plugin.mjs`，页面复用现有任务与文件界面。

## 3. 绑定并验证

1. 创建测试智能应用，上传包并保存，在发布草稿中将 `toolLookup` 绑定到已发布的工具查询技能。
2. 发布后，由测试应用用户打开，输入符合实际工具参数要求的查询条件。
3. 提交并刷新任务，在原生运行记录或 Traces 中核对工具名称、参数和实际返回。

本地 `bun run dev` 使用模拟数据，不执行 MCP 工具。技能模板、连接和绑定不会由上传 ZIP 自动创建。模型文字中提到“已查询”不能代替真实工具执行记录。

需要固定工具步骤与参数来源时，使用 SOP 能力示例，在平台流程中配置“调用工具”节点。
