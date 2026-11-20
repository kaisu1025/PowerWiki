# 配套 SDK

此目录是模板已验证的 `@powerxi/plugin-sdk` 与 `@powerxi/contracts` 固定快照。版本、归档摘要和构建来源记录在 `sdk-snapshot.json`，打包时会核对归档摘要。

在工程根目录执行 `bun install --frozen-lockfile` 即可使用，不需要 PowerXI 源码或全局 SDK。保持 package.json 中的相对依赖和 contracts override 配套。

维护者更新时使用与目标平台配套的插件 SDK 构建产物，同步两个包、归档摘要和锁文件，再验证类型、预览与构建。不要仅替换单个包或按文件名推断兼容性。
