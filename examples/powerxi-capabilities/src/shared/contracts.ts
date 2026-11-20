import type { PluginKnowledgeCitation, PluginTask } from '@powerxi/plugin-sdk';

export type TaskInput = { requestId: string; prompt: string };
export type TaskResult = Pick<PluginTask, 'id' | 'status' | 'text'> & { citations: PluginKnowledgeCitation[] };
export type FileLocator = { threadId: string; id: string };
export type ContextResult = { displayName: string; heading: string; signature: string };
