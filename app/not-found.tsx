import Link from 'next/link';
import { Brand } from '@/components/brand';

export default function NotFound() {
  return <main className="grid min-h-[85vh] content-center justify-center gap-6 p-10" id="main-content"><Brand /><p className="text-sm text-fd-muted-foreground">404 · PAGE NOT FOUND</p><h1 className="text-3xl font-semibold">这篇文档暂时找不到。</h1><p className="text-fd-muted-foreground">链接可能已更新，你可以从帮助中心重新查找。</p><div className="flex items-center gap-6 text-sm"><Link className="rounded-md border px-4 py-2" href="/">返回帮助中心</Link><Link href="/docs">浏览全部文档 →</Link></div></main>;
}
