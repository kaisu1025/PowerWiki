import type { PluginCall } from '@powerxi/plugin-sdk';
import type { FileLocator } from '../../shared/contracts';
import { context } from './context';

export async function read(input: unknown, call: PluginCall) {
  const { file } = input as { file: FileLocator };
  return call.platform.files.read(file);
}

export async function save(input: unknown, call: PluginCall) {
  const { threadId, text } = input as { threadId: string; text: string };
  const { heading, signature } = context({}, call);
  const content = `# ${heading}\n\n${text}${signature ? `\n\n${signature}` : ''}\n`;
  return { file: await call.platform.files.write({ threadId, name: 'summary.md', text: content, mediaType: 'text/markdown' }) };
}
