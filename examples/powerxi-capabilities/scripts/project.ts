import { readFile } from 'node:fs/promises';
import { isAbsolute, relative, resolve } from 'node:path';
import { pluginManifestSchema } from '@powerxi/contracts/schemas/plugins';
import config from '../plugin.config';

export { config };
export const root = resolve(import.meta.dir, '..');

export function sourcePath(path: string) {
  const full = resolve(root, path);
  const rel = relative(root, full);
  if (!rel || rel.startsWith('..') || isAbsolute(rel)) throw new Error(`路径必须位于工程内：${path}`);
  return full;
}

export async function readManifest() {
  return pluginManifestSchema.parse(JSON.parse(await readFile(sourcePath('plugin.json'), 'utf8')));
}
