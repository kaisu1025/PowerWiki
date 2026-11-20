import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { resolve, join, posix } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const sourceRoot = resolve('examples/powerxi-capabilities');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
// Ship only plugin development references; application setup remains in the CLI.
const topics = [
  'plugins', 'plugin-agent', 'plugin-agent-reference', 'plugin-reference',
  'smart-applications', 'plugin-data', 'plugin-delivery', 'plugin-recipes',
  'plugin-services', 'structured-output', 'plugin-skills', 'plugin-knowledge', 'plugin-sop', 'plugin-tools', 'plugin-ocr',
  'plugin-audio', 'plugin-records',
].map(name => `developers/${name}`);
const documents = await Promise.all(topics.map(async topic => {
  const path = `content/docs/${topic}.mdx`;
  const raw = await readFile(path, 'utf8');
  const title = raw.match(/^title: "(.+)"$/m)?.[1];
  if (!title) throw new Error(`离线文档缺少标题：${path}`);
  return { path, topic, title, raw, route: `/docs/${topic}`, target: `docs/powerxi/${topic}.md` };
}));
const targets = new Map(documents.map(doc => [doc.route, doc.target]));

function markdown(doc) {
  let fence = false;
  const body = doc.raw.replace(/^---\n[\s\S]*?\n---\n/, '').split('\n').map(line => {
    if (/^```/.test(line)) { fence = !fence; return line; }
    if (fence) return line;
    const callout = line.match(/^<Callout\b[^>]*title="([^"]*)"[^>]*>$/);
    if (callout) return `**${callout[1]}**`;
    const card = line.match(/^<Card\b/);
    if (card) {
      const attrs = Object.fromEntries([...line.matchAll(/(\w+)="([^"]*)"/g)].map(([, key, value]) => [key, value]));
      line = `- [${attrs.title}](${attrs.href})${attrs.description ? `：${attrs.description}` : ''}`;
    }
    if (/^<\/?(?:Cards|Callout|Steps|Step)\b[^>]*>\s*$/.test(line)) return '';
    return line.replace(/\]\((\/docs[^)#?]*)([^)]*)\)/g, (match, route, suffix) => {
      const target = targets.get(route.replace(/\/$/, ''));
      return target ? `](${posix.relative(posix.dirname(doc.target), target)}${suffix})` : match;
    });
  }).join('\n');
  return `# ${doc.title}\n\n> 站点路径：${doc.route}。配套信息见离线索引和 snapshot.json。\n\n${body.trim()}\n`;
}

const sdk = JSON.parse(await readFile(join(sourceRoot, 'vendor/sdk-snapshot.json'), 'utf8'));
const offline = documents.map(doc => ({ name: doc.target, bytes: Buffer.from(markdown(doc)) }));
const snapshot = {
  format: 1,
  sdk: sdk.packages,
  pages: documents.map((doc, index) => ({
    source: doc.path, route: doc.route, path: doc.target,
    sourceSha256: digest(doc.raw), sha256: digest(offline[index].bytes),
  })),
};
const capabilityStart = documents.findIndex(doc => doc.topic === 'developers/plugin-recipes');
const index = `# PowerXI 插件开发离线参考\n\n先读项目根目录的 AGENTS.md 和需求，再按需要阅读。精确接口以当前安装的 SDK 类型为准；版本与文件摘要见 snapshot.json 和 ../../vendor/sdk-snapshot.json。\n\n## 开发与交付\n\n${documents.slice(0, capabilityStart).map(doc => `- [${doc.title}](${doc.topic}.md)`).join('\n')}\n\n## 能力与配置\n\n${documents.slice(capabilityStart).map(doc => `- [${doc.title}](${doc.topic}.md)`).join('\n')}\n\n离线引用已转换为本包内的相对链接；仍以 /docs/ 或 /examples/ 开头的链接是帮助站点路径，需在原帮助站点打开。工程中的开发 Skill 供编程工具使用，与 PowerXI 运行时技能分开。\n`;
offline.push({ name: 'docs/powerxi/INDEX.md', bytes: Buffer.from(index) });
offline.push({ name: 'docs/powerxi/snapshot.json', bytes: Buffer.from(JSON.stringify(snapshot, null, 2) + '\n') });

async function collect(directory, root = sourceRoot) {
  const files = [];
  for (const entry of (await readdir(join(root, directory), { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await collect(path, root));
    else if (entry.isFile()) files.push(path);
    else throw new Error(`示例源码不能包含符号链接：${path}`);
  }
  return files;
}
const files = ['package.json', 'bun.lock', 'plugin.json', 'plugin.config.ts', 'README.md', '.gitignore', 'tsconfig.json', 'AGENTS.md', 'DEVELOPMENT.md', 'DELIVERY.md'];
for (const directory of ['src', 'scripts', 'vendor', 'recipes', '.agents']) files.push(...await collect(directory));
const base = await Promise.all(files.map(async name => ({ name, bytes: await readFile(join(sourceRoot, name)) })));
const manifest = JSON.parse(base.find(file => file.name === 'package.json').bytes.toString());
for (const dependency of Object.values({ ...manifest.dependencies, ...manifest.devDependencies, ...manifest.overrides })) {
  if (dependency.startsWith('file:') && (!dependency.startsWith('file:vendor/') || dependency.includes('..'))) {
    throw new Error('示例依赖必须使用工程内的 vendor 相对路径。');
  }
}
// Verify that a declared snapshot still matches the SDK archives being distributed.
for (const pkg of sdk.packages) {
  const entry = base.find(file => file.name === `vendor/${pkg.archive}`);
  if (!entry || digest(entry.bytes) !== pkg.sha256) throw new Error(`SDK 摘要不匹配：${pkg.name}`);
}

async function archive(name, files) {
  const entries = files.map(file => ({ name: `${name}/${file.name.replaceAll('\\', '/')}`, base64: file.bytes.toString('base64') }));
  execFileSync('python3', ['-c', `
import base64, json, sys, zipfile
with zipfile.ZipFile(sys.argv[1], 'w', compression=zipfile.ZIP_DEFLATED) as archive:
    for entry in json.load(sys.stdin):
        info = zipfile.ZipInfo(entry['name'], (2026, 1, 1, 0, 0, 0))
        info.compress_type = zipfile.ZIP_DEFLATED
        archive.writestr(info, base64.b64decode(entry['base64']))
`, resolve('public/examples', `${name}.zip`)], { input: JSON.stringify(entries) });
  console.info(`Packaged ${name}.zip (${entries.length} files).`);
}

await mkdir('public/examples', { recursive: true });
await archive('powerxi-plugin-starter', [...base, ...offline]);
const applicationRoot = resolve('examples/powerxi-application-example');
const applicationFiles = ['README.md', 'AGENTS.md', '.gitignore'];
for (const directory of ['src', 'recipes']) applicationFiles.push(...await collect(directory, applicationRoot));
await archive('powerxi-application-example', await Promise.all(applicationFiles.map(async name => ({ name, bytes: await readFile(join(applicationRoot, name)) }))));
await writeFile('public/llms-plugins.txt', `# PowerXI 插件开发\n\n人工编写与编程智能体编写使用同一个模板。按需求查阅能力教程，接口以配套 SDK 类型为准。\n\n${documents.map(doc => `- [${doc.title}](${doc.route}.md)`).join('\n')}\n`);
const applicationTopics = ['quickstart', 'application-example', 'api-sdk', 'runtime-objects', 'structured-output', 'application-plugins', 'application-interactions', 'application-personalization', 'application-schedules', 'application-audio', 'api-reference'].map(name => `/docs/developers/${name}`);
applicationTopics.push('/docs/admin/sso');
await writeFile('public/llms-applications.txt', `# PowerXI 接入应用开发\n\n先创建 CLI 工程，再将示例 src/ 放入空白工程。SDK 由 CLI 配套提供。\n\n${await Promise.all(applicationTopics.map(async route => {
  const raw = await readFile(`content${route}.mdx`, 'utf8');
  return `- [${raw.match(/^title: "(.+)"$/m)?.[1]}](${route}.md)`;
})).then(lines => lines.join('\n'))}\n`);
