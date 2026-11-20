import { RootProvider } from 'fumadocs-ui/provider/next';
import './global.css';
import type { Metadata } from 'next';
import { translations } from '@/lib/translations';
import { appName, logoUrl } from '@/lib/shared';

export const metadata: Metadata = {
  title: { default: appName, template: `%s · ${appName}` },
  description: '查阅 PowerXI 企业智能运行平台的框架基础、开发接入、编程智能体构建、管理配置与部署运维文档。',
  applicationName: appName,
  icons: { icon: { url: logoUrl, type: 'image/svg+xml' } },
};

export default function Layout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body className="flex flex-col min-h-screen">
        <a className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-md focus:border focus:bg-fd-background focus:p-3" href="#main-content">跳到正文</a>
        <RootProvider i18n={{ translations }}>{children}</RootProvider>
      </body>
    </html>
  );
}
