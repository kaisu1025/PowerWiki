import { lstat, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { zipSync, strToU8 } from 'fflate';
import { pluginPathSchema } from '@powerxi/contracts/schemas/plugins';
import { config, sourcePath, readManifest } from './project';

async function bundle(entry: string, target: 'node' | 'browser') {
  const result = await Bun.build({ entrypoints: [sourcePath(entry)], target, format: 'esm' });
  if (!result.success) throw new Error(result.logs.map(String).join('\n'));
  return result.outputs;
}

export async function buildPluginFiles() {
  const manifest = await readManifest();
  const [server, web, template] = await Promise.all([
    bundle(config.serverEntry, 'node'), bundle(config.web.entry, 'browser'),
    readFile(sourcePath(config.web.template), 'utf8'),
  ]);
  if (server.length !== 1 || !server[0].path.endsWith('.js')) {
    throw new Error('服务端入口必须构建为单个 JavaScript 文件。');
  }
  const scripts = web.filter(file => file.path.endsWith('.js'));
  const styles = web.filter(file => file.path.endsWith('.css'));
  if (scripts.length !== 1 || scripts.length + styles.length !== web.length) {
    throw new Error('页面须构建为脚本和样式；图片请使用 data: URL，避免依赖单独的资源请求。');
  }
  if (!template.includes('/*PLUGIN_SCRIPT*/') || !template.includes('/*PLUGIN_STYLE*/')) {
    throw new Error('页面模板中需要保留 PLUGIN_SCRIPT 和 PLUGIN_STYLE 占位符。');
  }
  const browser = await scripts[0].text();
  const css = (await Promise.all(styles.map(file => file.text()))).join('\n');
  const html = template
    .replace('/*PLUGIN_SCRIPT*/', () => browser.replace(/<\/script/gi, '<\\/script'))
    .replace('/*PLUGIN_STYLE*/', () => css.replace(/<\/style/gi, '<\\/style'));

  const files: Record<string, Uint8Array> = {};
  const paths = new Set<string>();
  function add(path: string, bytes: Uint8Array) {
    pluginPathSchema.parse(path);
    const key = path.toLowerCase();
    if (paths.has(key) || path.split('/').includes('node_modules')) throw new Error(`包内路径重复或不可使用：${path}`);
    paths.add(key);
    files[path] = bytes;
  }
  async function copy(from: string, to: string) {
    const source = sourcePath(from);
    const stat = await lstat(source);
    if (stat.isDirectory()) {
      for (const name of (await readdir(source)).sort()) await copy(`${from}/${name}`, `${to}/${name}`);
    } else if (stat.isFile()) {
      add(to, new Uint8Array(await readFile(source)));
    } else {
      throw new Error(`只支持普通文件和目录：${from}`);
    }
  }
  add('plugin.json', strToU8(JSON.stringify(manifest, null, 2) + '\n'));
  add(manifest.entry, strToU8(await server[0].text()));
  add(manifest.ui.entry, strToU8(html));
  if (manifest.database) await copy(manifest.database.migrations, manifest.database.migrations);
  for (const file of config.files) await copy(file.from, file.to);
  return { manifest, files };
}

if (import.meta.main) {
  const { manifest, files } = await buildPluginFiles();
  const outputDir = sourcePath(config.outDir);
  await mkdir(outputDir, { recursive: true });
  const output = join(outputDir, `${manifest.id}-${manifest.version}.zip`);
  await writeFile(output, zipSync(files, { mtime: new Date('2026-01-01T00:00:00Z') }));
  console.info(`已生成 ${output}`);
}
