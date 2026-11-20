import { readFile, readdir, stat } from 'node:fs/promises';
import { join, relative } from 'node:path';
import GithubSlugger from 'github-slugger';

const root = 'content/docs';
const errors = [];
async function filesIn(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  return (await Promise.all(entries.map(entry => entry.isDirectory() ? filesIn(join(dir, entry.name)) : join(dir, entry.name)))).flat();
}
const files = await filesIn(root);
const pages = new Map();
function prose(text) { return text.replace(/^---\n[\s\S]*?\n---/, '').replace(/^```[^\n]*\n[\s\S]*?^```/gm, ''); }
for (const path of files.filter(path => path.endsWith('.mdx'))) {
  const text = await readFile(path, 'utf8');
  const contentPath = relative(root, path).replaceAll('\\', '/').replace(/\.mdx$/, '');
  if (/plugin-apps-context\.tsx|assistant-ui\/approval-request\.tsx|sop-interaction\.tsx/i.test(text)) {
    errors.push(`${path}: consumer UI implementation leaked into framework documentation`);
  }
  if (/当前(?:成员)?工作台|左侧应用菜单|固定侧边栏/.test(text)) {
    errors.push(`${path}: consumer UI flow presented as a framework feature`);
  }
  if (/首版|首期|旧平台|旧客户端|旧接口|旧路径|历史\s*API|历史兼容|兼容字段|更新旧清单|\bpersistence\b|\bPluginData\b/.test(text)) {
    errors.push(`${path}: historical version narrative or removed plugin terminology; describe current behavior`);
  }
  const route = `/docs/${contentPath}`.replace(/\/index$/, '').replace(/\/$/, '');
  if (pages.has(route)) errors.push(`${path}: duplicate route ${route}`);
  if (!/^---\ntitle: .+\ndescription: .+\n/m.test(text)) errors.push(`${path}: missing title or description`);
  const slugger = new GithubSlugger();
  const headings = new Set([...prose(text).matchAll(/^#{1,6}\s+(.+)$/gm)].map(([, title]) => slugger.slug(title.replace(/`([^`]+)`/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1'))));
  pages.set(route, { path, text, headings });
}
let links = 0;
for (const { path, text } of pages.values()) {
  const body = prose(text);
  const destinations = [...body.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)].map(match => match[1]);
  destinations.push(...[...body.matchAll(/href=["']([^"']+)["']/g)].map(match => match[1]));
  for (const destination of destinations) {
    if (destination.startsWith('/examples/')) {
      const file = join('public', destination.split(/[?#]/)[0]);
      if (!await stat(file).then(value => value.isFile(), () => false)) errors.push(`${path}: missing example download ${destination}`);
      continue;
    }
    if (!destination.startsWith('/docs') && !destination.startsWith('#')) continue;
    links++;
    const self = [...pages].find(([, page]) => page.path === path)?.[0];
    const [target, hash] = destination.split('#');
    const route = (target || self).split('?')[0].replace(/\/$/, '');
    const page = pages.get(route);
    if (!page) errors.push(`${path}: missing page ${destination}`);
    else if (hash && !page.headings.has(decodeURIComponent(hash))) errors.push(`${path}: missing heading ${destination}`);
  }
}
for (const path of files.filter(path => path.endsWith('meta.json'))) {
  const meta = JSON.parse(await readFile(path, 'utf8'));
  for (const name of [...(meta.pagesIndex ? [meta.pagesIndex] : []), ...(meta.pages ?? [])]) {
    if (name === '...' || name.startsWith('--')) continue;
    const directory = path.slice(0, -'meta.json'.length);
    if (!files.includes(join(directory, `${name}.mdx`)) && !files.includes(join(directory, name, 'index.mdx')) && !files.includes(join(directory, name, 'meta.json'))) errors.push(`${path}: missing navigation entry ${name}`);
  }
}
for (const path of ['app/(home)/page.tsx', 'lib/layout.shared.tsx']) {
  const text = await readFile(path, 'utf8');
  for (const [, route] of text.matchAll(/["'](\/docs[^"']*)["']/g)) {
    if (!pages.has(route)) errors.push(`${path}: missing navigation target ${route}`);
  }
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else console.log(`Content check passed: ${pages.size} pages, ${links} internal document links, all navigation targets valid.`);
