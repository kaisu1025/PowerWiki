import { source } from '@/lib/source';
import { createFromSource } from 'fumadocs-core/search/server';
import { appName } from '@/lib/shared';

const categories: Record<string, string> = { guide: '框架基础', admin: '管理配置', 'agent-building': '编程智能体构建', developers: '开发接入', framework: '框架源码与发布', operations: '部署运维', help: '帮助与排障' };
// These articles keep their public URLs while moving into one navigation chapter.
const agentBuildingArticles = new Set([
  '/docs/admin/authoring',
  '/docs/developers/plugin-agent',
  '/docs/developers/plugin-agent-reference',
  '/docs/developers/plugin-delivery',
]);

export const search = createFromSource(source, {
  buildIndex(page) {
    const data = page.data.structuredData;
    return {
      id: page.url,
      url: page.url,
      title: page.data.title,
      description: page.data.description,
      breadcrumbs: [appName, agentBuildingArticles.has(page.url) ? '编程智能体构建' : categories[page.slugs[0]]].filter(Boolean),
      structuredData: {
        ...data,
        contents: data.contents.map(item => ({
          ...item,
          content: item.content.replace(/<Card\s+([^>]+)\/>/g, (_match, attributes: string) => {
            const title = /title="([^"]+)"/.exec(attributes)?.[1];
            const description = /description="([^"]+)"/.exec(attributes)?.[1];
            return [title, description].filter(Boolean).join('：');
          }),
        })),
      },
    };
  },
});
