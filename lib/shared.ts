import { createGetUrl } from 'fumadocs-core/source';

export const appName = 'PowerXI 帮助中心';
export const logoUrl = '/brand/powerxi-logo.svg';
export const docsRoute = '/docs';
export const docsContentRoute = '/llms.mdx/docs';

const getContentUrl = createGetUrl(docsContentRoute);

export function getPageMarkdownUrl(page: { slugs: string[]; locale?: string }) {
  const segments = [...page.slugs, 'content.md'];

  return { segments, url: getContentUrl(segments, page.locale) };
}

