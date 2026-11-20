import type { PluginCall } from '@powerxi/plugin-sdk';
import type { TaskInput } from '../../shared/contracts';
import { startTask, getTask, cancelTask } from '../tasks';
import { taskResult } from '../tasks/shared';

export async function start(input: unknown, call: PluginCall) {
  return taskResult(await startTask(input as TaskInput, call));
}

export async function get(input: unknown, call: PluginCall) {
  return taskResult(await getTask((input as { id: string }).id, call));
}

export async function cancel(input: unknown, call: PluginCall) {
  return taskResult(await cancelTask((input as { id: string }).id, call));
}
