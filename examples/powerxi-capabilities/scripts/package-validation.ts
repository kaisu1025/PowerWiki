import { pluginPathSchema } from '@powerxi/contracts/schemas/plugins';
import type { readManifest } from './project';

type Manifest = Awaited<ReturnType<typeof readManifest>>;

export function inspectPackage(manifest: Manifest, files: Record<string, Uint8Array>, archiveBytes: number) {
  const paths = Object.keys(files);
  const folded = new Set<string>();
  for (const path of paths) {
    pluginPathSchema.parse(path);
    const key = path.toLowerCase();
    if (folded.has(key)) throw new Error(`包内路径忽略大小写后重复：${path}`);
    folded.add(key);
    const segments = path.split('/');
    if (segments.includes('node_modules') || segments.includes('.agents') ||
        segments.some(segment => segment === '.env' || segment.startsWith('.env.')) ||
        ['AGENTS.md', 'DEVELOPMENT.md', 'DELIVERY.md', 'scripts/dev.ts', 'scripts/dev.html'].includes(path) ||
        path.startsWith('scripts/dev/')) {
      throw new Error(`插件包包含工程指引、环境配置或本地模拟文件：${path}`);
    }
  }
  if (!files[manifest.entry]) throw new Error(`缺少服务端入口：${manifest.entry}`);
  if (!files[manifest.ui.entry]) throw new Error(`缺少页面入口：${manifest.ui.entry}`);
  const exports = new Bun.Transpiler({ loader: 'js' }).scan(files[manifest.entry]).exports;
  if (!exports.includes('default')) throw new Error('服务端入口需要默认导出插件函数。');
  const expandedBytes = Object.values(files).reduce((total, bytes) => total + bytes.byteLength, 0);
  // These are the platform defaults, not a probe of the destination deployment.
  if (archiveBytes > 32 * 1024 * 1024 || expandedBytes > 128 * 1024 * 1024 || paths.length > 2048) {
    throw new Error('插件包超过默认限制：ZIP 32 MiB、解压 128 MiB、2048 条目。核对目标部署设置后再调整本地检查。');
  }
  return { entries: paths.length, expandedBytes, archiveBytes };
}
