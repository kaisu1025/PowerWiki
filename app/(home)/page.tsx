import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { buttonVariants } from 'fumadocs-ui/components/ui/button';
import { PlatformIllustration } from '@/components/home/platform-illustration';

export const metadata: Metadata = {
  title: { absolute: 'PowerXI 帮助中心' },
  description: '查阅 PowerXI 企业智能运行平台的框架基础、开发接入、编程智能体构建、管理配置与部署运维文档。',
};

export default function HomePage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-6">
      <section className="grid flex-1 items-center gap-8 py-12 sm:py-14 lg:grid-cols-[0.8fr_1.2fr] lg:gap-4" aria-labelledby="main-content">
        <div className="max-w-xl lg:pb-4">
          <p className="text-sm text-fd-muted-foreground">企业智能运行平台</p>
          <h1 id="main-content" tabIndex={-1} className="mt-5 text-6xl leading-none font-medium tracking-[-0.045em] outline-none sm:text-8xl lg:text-[5.5rem]">
            PowerXI
          </h1>
          <p className="mt-6 max-w-md text-base leading-8 text-fd-muted-foreground sm:text-lg">
            统一身份、模型、工具与智能执行，通过 API、SDK 和代码插件，为应用提供可复用的底层能力。
          </p>
          <div className="mt-9">
            <Link href="/docs" aria-label="阅读 PowerXI 文档" className={buttonVariants({ variant: 'primary', className: 'group h-11 gap-3 rounded-lg px-5' })}>
              阅读文档
              <ArrowRight aria-hidden="true" className="size-4 transition-transform motion-safe:group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
        <div className="mx-auto w-full min-w-0 max-w-xl lg:max-w-none">
          <PlatformIllustration />
        </div>
      </section>

      <footer className="mt-auto flex flex-wrap items-center justify-between gap-4 border-t border-fd-border py-6 text-xs text-fd-muted-foreground">
        <span>© 2026 上海普华科技发展股份有限公司</span>
        <a href="https://www.fumadocs.dev/" target="_blank" rel="noreferrer" className="underline-offset-4 hover:text-fd-foreground hover:underline">基于 Fumadocs 构建</a>
      </footer>
    </div>
  );
}
