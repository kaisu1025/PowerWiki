import type { PluginCall } from '@powerxi/plugin-sdk';
import type { TaskInput } from '../../shared/contracts';
import { tasks } from './shared';

// 通过绑定的工具查询技能使用 MCP，连接与鉴权由 PowerXI 管理。
export const startTask = (input: TaskInput, call: PluginCall) =>
  tasks(call).start({
    requestId: input.requestId,
    prompt: `请使用本次绑定技能完成以下只读工具查询。根据实际工具返回回答；缺少必填参数或调用失败时明确说明。\n${input.prompt}`,
    target: { binding: 'toolLookup' },
  });

export const getTask = (id: string, call: PluginCall) => tasks(call).get(id);
export const cancelTask = (id: string, call: PluginCall) => tasks(call).cancel(id);
