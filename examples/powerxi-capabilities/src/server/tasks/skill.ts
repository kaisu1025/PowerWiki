import type { PluginCall } from '@powerxi/plugin-sdk';
import type { TaskInput } from '../../shared/contracts';
import { tasks } from './shared';

export const startTask = (input: TaskInput, call: PluginCall) =>
  tasks(call).start({ ...input, target: { binding: 'assistant' } });

export const getTask = (id: string, call: PluginCall) => tasks(call).get(id);
export const cancelTask = (id: string, call: PluginCall) => tasks(call).cancel(id);
