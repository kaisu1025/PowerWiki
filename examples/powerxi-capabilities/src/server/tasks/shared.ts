import { PluginActionError, type PluginCall, type PluginTask } from '@powerxi/plugin-sdk';
import type { TaskResult } from '../../shared/contracts';

export function tasks(call: PluginCall) {
  if (!call.platform.tasks) throw new PluginActionError('当前宿主未提供任务能力，请核对配套版本。', 409);
  return call.platform.tasks;
}

export function taskResult(task: PluginTask): TaskResult {
  return { id: task.id, status: task.status, text: task.text, citations: task.citations };
}
