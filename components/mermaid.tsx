'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useTheme } from 'next-themes';

// Only diagrams from the local documentation are rendered. The renderer is loaded
// on diagram pages, keeping it out of the landing page and ordinary articles.
export function Mermaid({ chart }: { chart: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const container = useRef<HTMLDivElement>(null);
  const { resolvedTheme } = useTheme();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    async function render() {
      try {
        const { default: mermaid } = await import('mermaid');
        if (!active) return;
        mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: resolvedTheme === 'dark' ? 'dark' : 'neutral', fontFamily: 'system-ui, sans-serif' });
        const { svg } = await mermaid.render(`diagram-${id}`, chart);
        if (active && container.current) {
          container.current.innerHTML = svg;
          setFailed(false);
        }
      } catch {
        if (active) setFailed(true);
      }
    }
    void render();
    return () => { active = false; };
  }, [chart, id, resolvedTheme]);

  return <figure className="my-6 overflow-x-auto rounded-xl border bg-fd-card p-5">
    {failed ? <pre><code>{chart}</code></pre> : <div className="grid min-h-30 place-items-center [&_svg]:h-auto [&_svg]:max-w-full" ref={container} role="img" aria-label="架构与调用关系图" />}
    <details className="mt-4 text-xs text-fd-muted-foreground"><summary className="cursor-pointer">查看图表源代码</summary><pre><code>{chart}</code></pre></details>
  </figure>;
}
