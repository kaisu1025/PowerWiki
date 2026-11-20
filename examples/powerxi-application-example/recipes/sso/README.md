# 可选：本地 OIDC 身份源

此目录用于调试企业 SSO，不是运行应用示例的前提。企业环境直接使用自己的身份系统，按帮助站点 `/docs/admin/sso` 配置。

配方仅供 PowerXI 源码 development 环境：公开网关 http://127.0.0.1:4100，身份源 http://127.0.0.1:8180/realms/powerxi-demo。发行包 production 服务要求 HTTPS，不能直接使用此 HTTP Issuer。

在示例目录执行：

```sh
docker compose -f recipes/sso/compose.yaml up -d
```

客户端 powerxi-example，公开测试密钥 local-client-demo-only；回调 http://127.0.0.1:4100/auth/callback；范围 openid profile email，认证方式 client_secret_basic。测试用户 demo.user，公开测试密码 local-user-demo-only。site-settings.example.json 提供字段参考，不能直接覆盖已有站点配置。

改变网关地址时同步调整 realm 的回调、源地址与平台公开地址，重新创建测试容器。测试完成后执行：

```sh
docker compose -f recipes/sso/compose.yaml down
```

容器与 Realm 导入依据：https://www.keycloak.org/server/containers 。通过企业身份源登录后，还需核对 PowerXI 的用户会话与授权。
