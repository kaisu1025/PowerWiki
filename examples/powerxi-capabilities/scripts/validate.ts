import { zipSync } from 'fflate';
import { buildPluginFiles } from './build';
import { inspectPackage } from './package-validation';

const { manifest, files } = await buildPluginFiles();
const archive = zipSync(files, { mtime: new Date('2026-01-01T00:00:00Z') });
const summary = inspectPackage(manifest, files, archive.byteLength);
console.info(`静态包校验通过：${manifest.id}@${manifest.version}，${summary.entries} 个条目。`);
console.info('已校验清单、构建入口、默认包限制及包内文件；动作执行、页面交互和真实平台权限另行验证。');
