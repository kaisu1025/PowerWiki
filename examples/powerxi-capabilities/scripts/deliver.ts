import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { relative, join } from 'node:path';
import { createHash } from 'node:crypto';
import { unzipSync } from 'fflate';
import { pluginManifestSchema } from '@powerxi/contracts/schemas/plugins';
import { config, root, sourcePath } from './project';
import { inspectPackage } from './package-validation';

const directory = sourcePath(config.outDir);
const reportPath = join(directory, 'delivery-report.json');
const checks = ['check', 'validate', 'build'].map(command => ({ command: `bun run ${command}`, status: 'not_run' }));
const report: {
  format: number; status: string; createdAt: string; toolchain: Record<string, string>;
  checks: typeof checks; artifact: unknown; package: unknown; requirements: unknown;
  liveVerification: { status: string; items: string[] }; error?: string;
} = {
  format: 1, status: 'running', createdAt: new Date().toISOString(), checks,
  toolchain: {
    bun: Bun.version,
    pluginSdk: JSON.parse(await readFile(sourcePath('node_modules/@powerxi/plugin-sdk/package.json'), 'utf8')).version,
    contracts: JSON.parse(await readFile(sourcePath('node_modules/@powerxi/contracts/package.json'), 'utf8')).version,
  },
  artifact: null, package: null, requirements: null,
  liveVerification: {
    status: 'not_run',
    items: ['页面与动作功能', '真实模型、联网、语音或 OCR 调用', '应用用户安装、权限与文件归属', '资源绑定、数据库维护与父容器支持（按需）'],
  },
};
const save = () => writeFile(reportPath, JSON.stringify(report, null, 2) + '\n');
await mkdir(directory, { recursive: true });
await save();
try {
  for (const [index, command] of ['check', 'validate', 'build'].entries()) {
    checks[index].status = 'running';
    await save();
    const result = Bun.spawnSync([process.execPath, 'run', command], { cwd: root, stdout: 'inherit', stderr: 'inherit' });
    checks[index].status = result.exitCode === 0 ? 'passed' : 'failed';
    if (result.exitCode !== 0) throw new Error(`bun run ${command} 失败，请查看上方输出。`);
  }
  const manifest = pluginManifestSchema.parse(JSON.parse(await readFile(sourcePath('plugin.json'), 'utf8')));
  const output = join(directory, `${manifest.id}-${manifest.version}.zip`);
  const bytes = new Uint8Array(await readFile(output));
  const files = unzipSync(bytes);
  const packed = pluginManifestSchema.parse(JSON.parse(new TextDecoder().decode(files['plugin.json'])));
  if (JSON.stringify(packed) !== JSON.stringify(manifest)) throw new Error('ZIP 内清单与当前清单不同，请重新构建。');
  report.package = inspectPackage(manifest, files, bytes.byteLength);
  report.artifact = { path: relative(root, output).replaceAll('\\', '/'), bytes: bytes.byteLength, sha256: createHash('sha256').update(bytes).digest('hex') };
  report.requirements = {
    id: manifest.id, version: manifest.version, requires: manifest.requires,
    capabilities: manifest.capabilities, resources: manifest.resources ?? {}, database: manifest.database ?? null,
  };
  report.status = 'passed';
  await save();
  console.info(`交付检查完成：${reportPath}`);
  console.info('请填写 DELIVERY.md。报告中的 passed 仅指本地类型与静态包检查，真实平台验证仍为 not_run。');
} catch (error) {
  report.status = 'failed';
  for (const check of checks) if (check.status === 'running') check.status = 'failed';
  report.artifact = null;
  report.error = error instanceof Error ? error.message : '交付检查失败。';
  await save();
  console.error(report.error);
  process.exitCode = 1;
}
