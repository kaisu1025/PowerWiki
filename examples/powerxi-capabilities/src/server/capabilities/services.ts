import { PluginActionError, type PluginCall } from '@powerxi/plugin-sdk';
import type { PreferenceWrite } from '@powerxi/contracts/schemas/preferences';
import type { ToolExecuteInput } from '@powerxi/contracts/runtime';
import type { UserWorkingMemory } from '@powerxi/contracts/schemas/user-memory';

export function memory(call: PluginCall) {
  if (!call.platform.getMemory) throw new PluginActionError('请声明 runtime-services-v1 和记忆权限。', 409);
  return call.platform.getMemory();
}
export const readMemory = (call: PluginCall) => memory(call).read();
export const saveMemory = (value: UserWorkingMemory, call: PluginCall) => memory(call).save(value);
export const clearMemory = (call: PluginCall) => memory(call).clear();
export async function readPreferences(namespace: string, call: PluginCall) {
  if (!call.platform.preferences) throw new PluginActionError('请声明 runtime-services-v1 和偏好权限。', 409);
  return call.platform.preferences.read(namespace);
}
export async function savePreferences(namespace: string, revision: number, value: PreferenceWrite['value'], call: PluginCall) {
  if (!call.platform.preferences) throw new PluginActionError('当前宿主未提供偏好接口。', 409);
  return call.platform.preferences.write({ namespace, revision, value });
}
export async function executeReadOnlyTool(id: string, requestId: string, input: ToolExecuteInput['input'], call: PluginCall) {
  if (!call.platform.getTool) throw new PluginActionError('请声明 runtime-services-v1 和工具权限。', 409);
  // The server rechecks the tool's schema, version, read-only policy and authorization.
  const tool = call.platform.getTool(id);
  await tool.get();
  return tool.execute({ requestId, input });
}
