import { readFile } from 'node:fs/promises';
import { validatePluginValue } from '@powerxi/contracts/schemas/plugins';
import type { PluginContext } from '@powerxi/plugin-sdk';
import { buildPluginFiles } from './build';
import { config, sourcePath, readManifest } from './project';
import { mockCall, upload, readFile as readMockFile } from './dev/platform';

const manifest = await readManifest();
const { default: plugin } = await import(sourcePath(config.serverEntry));
if (manifest.database) throw new Error('本地模拟不支持应用数据库，请在 PowerXI 测试应用中验证。');
const actions = new Map<string, Parameters<PluginContext['actions']['register']>[1]>();
const dispose: Array<() => void | Promise<void>> = [];
let page = '';
const context: PluginContext = {
  ui: { register(entry) {
    if (entry !== manifest.ui.entry || page) throw new Error('页面注册与清单不一致。');
    page = entry;
  } },
  actions: { register(name, handler) {
    if (!Object.hasOwn(manifest.actions, name) || actions.has(name)) throw new Error('动作未声明或重复注册。');
    actions.set(name, handler);
  } },
  effect(callback) { dispose.push(callback()); },
  on(_name, callback) { dispose.push(callback); },
};
const publicConfig = validatePluginValue(manifest.configSchema, {}) as Record<string, unknown>;
await plugin(context, Object.freeze(publicConfig));
if (!page || actions.size !== Object.keys(manifest.actions).length) throw new Error('请完成清单中的页面和动作注册。');

const port = Number(process.env.PLUGIN_DEV_PORT ?? config.dev.port);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PLUGIN_DEV_PORT 必须为有效端口。');
const origin = `http://127.0.0.1:${port}`;
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const server = Bun.serve({
  hostname: '127.0.0.1', port, maxRequestBodySize: 12 * 1024 * 1024,
  async fetch(request) {
    const url = new URL(request.url);
    try {
      if (request.method === 'GET' && url.pathname === '/') {
        return new Response((await readFile(new URL('./dev.html', import.meta.url), 'utf8')).replace('/*DEV_FEATURES*/', JSON.stringify(manifest.requires.features ?? [])), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
      }
      if (request.method === 'GET' && url.pathname === '/plugin') {
        const { files, manifest: current } = await buildPluginFiles();
        return new Response(new Uint8Array(files[current.ui.entry]), { headers: {
          'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store',
          'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:",
        } });
      }
      if (request.method === 'GET' && url.pathname === '/health') return json({ ready: true, mode: 'mock', pluginId: manifest.id });
      if (request.method === 'POST' && url.pathname === '/actions') {
        if (request.headers.get('origin') !== origin) return json({ error: '请求来源无效。' }, 403);
        const body = await request.json();
        const name = typeof body?.action === 'string' ? body.action : '';
        const handler = actions.get(name);
        const schema = manifest.actions[name];
        if (!handler || !schema) return json({ error: '动作不存在。' }, 404);
        const input = validatePluginValue(schema.input, body.input);
        const call = mockCall(manifest, publicConfig);
        return json({ result: validatePluginValue(schema.output, await handler(input, call)) });
      }
      if (request.method === 'POST' && url.pathname === '/files') {
        if (request.headers.get('origin') !== origin) return json({ error: '请求来源无效。' }, 403);
        const body = await request.json();
        if (body?.method === 'files.upload') return json({ result: upload(body.input) });
        if (body?.method === 'files.download') return json({ result: readMockFile(body.input) });
        return json({ error: '本地模拟未提供此方法。' }, 404);
      }
      if (url.pathname === '/favicon.ico') return new Response(null, { status: 204 });
      return new Response('Not found', { status: 404 });
    } catch (error) {
      return json({ error: error instanceof Error ? error.message : '本地调用失败。' }, 400);
    }
  },
});
console.info(`本地模拟预览（不连接 PowerXI 或模型）：${server.url}`);
console.info('修改文件后进程会重新加载，刷新浏览器查看。');
process.once('SIGINT', async () => {
  server.stop(true);
  await Promise.allSettled(dispose.map(callback => Promise.resolve().then(callback)));
  process.exit(0);
});
