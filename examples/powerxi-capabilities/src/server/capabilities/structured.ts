import { z } from 'zod';
import { PluginActionError, type PluginCall } from '@powerxi/plugin-sdk';

export const summarySchema = z.object({ summary: z.string(), facts: z.array(z.string()) });
export async function extractSummary(prompt: string, requestId: string, call: PluginCall) {
  if (!call.platform.getAgent) throw new PluginActionError('请声明对象接口及结构化输出功能。', 409);
  // Pending/failed errors retain taskId: callers must open/query that task, never resubmit it.
  const result = await call.platform.getAgent().generate(prompt, {
    requestId, structuredOutput: { schema: summarySchema },
  });
  return result.object;
}
