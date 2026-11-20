import Image from 'next/image';
import { logoUrl } from '@/lib/shared';

export function Brand({ compact = false, name = 'PowerXI' }: { compact?: boolean; name?: string }) {
  return <span className="inline-flex items-center gap-2 whitespace-nowrap">
    <Image
      src={logoUrl}
      alt=""
      width={compact ? 28 : 36}
      height={compact ? 28 : 36}
      unoptimized
      className={compact ? 'size-7 shrink-0 rounded-md' : 'size-9 shrink-0 rounded-lg'}
    />
    <span className={compact ? 'text-sm font-semibold' : 'text-lg font-semibold'}>{name}</span>
    {!compact ? <><span className="mx-1 h-4 w-px bg-fd-border max-lg:hidden" /><span className="text-sm text-fd-muted-foreground max-lg:hidden">帮助中心</span></> : null}
  </span>;
}
