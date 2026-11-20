import { PluginActionError, type PluginCall } from '@powerxi/plugin-sdk';
import type { TaskInput } from '../../shared/contracts';
import { tasks } from './shared';

export const startTask = (input: TaskInput, call: PluginCall) => {
  if (!call.platform.getAgent) throw new PluginActionError('当前发布未提供 runtime-objects-v1，请核对清单与宿主。', 409);
  return call.platform.getAgent().startAsync({
    requestId: input.requestId,
    prompt: `请概括以下内容，保留关键事实，不补充原文没有的信息：\n${input.prompt}`,
  });
};
export const getTask = (id: string, call: PluginCall) => tasks(call).get(id);
export const cancelTask = (id: string, call: PluginCall) => tasks(call).cancel(id);
