# PowerXI 代码插件开发

此工程交付上传到 PowerXI 的插件 ZIP。服务端运行于插件宿主，页面运行于接入应用的受控容器；`bun run dev` 仅提供本地模拟。

## 从这里开始

- 先读用户需求和 `DEVELOPMENT.md`，再按需查看 `README.md`。下载包内的 `docs/powerxi/INDEX.md` 是离线规范入口，不必一次读完全部参考。
- 使用 `.agents/skills/powerxi-plugin-develop/SKILL.md` 完成插件创建、修改与交付；它是开发工作流，不是上传到 PowerXI 的运行时技能。
- 以工程内 SDK 类型、`vendor/sdk-snapshot.json` 和配套规范为依据。维护 SDK 时成套更新 plugin-sdk、contracts 和锁文件。

## 实现边界

- 页面通过 `@powerxi/plugin-sdk/browser` 连接父容器，使用 `actions.call`；服务端动作使用 `@powerxi/plugin-sdk` 和 `call.platform`。不导入 PowerXI 内部包或在插件中创建另一套登录/模型服务。
- 同步修改 `plugin.json` 的动作输入输出、服务端注册及共享类型。需要的平台能力、功能和资源别名必须声明；资源由管理员在发布时绑定，不能编造真实资源 ID。
- 当前用户、站点应用、发布与个人配置从本次 `call` 获取，不接受页面伪造的身份，不放进共享全局变量。
- 发起、查询和取消任务由独立动作触发。同一提交重试保留 `requestId` 和参数；未知状态先查询原任务。关闭页面不取消执行，审批与 SOP 续办由原交互处理。
- 切换任务示例时同步修改构建配置、清单和任务索引；OCR 使用独立入口。图片/PDF 上传需要父容器二进制适配，不能仅修改插件动作来补齐。
- 声明 `database` 前先确定数据归属和访问规则；迁移由平台维护流程执行，插件加载和用户打开不执行 DDL。

## 验证与交付

在工程根目录执行 `bun install`、`bun run dev` 验证本地交互。完成修改后运行 `bun run deliver`：执行类型检查、静态包校验、构建，并生成 ZIP 和机器可读报告。

按 `DELIVERY.md` 填写交付说明，报告实际运行的检查、权限/资源/数据库要求及待验证项目。类型通过、本地模拟通过和真实平台验证分别记录。站点配置、授权和发布按用户明确授权及平台现有流程执行。
