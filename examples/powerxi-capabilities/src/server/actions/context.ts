import type { PluginCall } from '@powerxi/plugin-sdk';
import type { ContextResult } from '../../shared/contracts';

export function context(_input: unknown, call: PluginCall): ContextResult {
  return {
    displayName: call.principal.displayName,
    heading: String(call.config.public.heading ?? 'PowerXI 实战笔记'),
    signature: String(call.config.personal.signature ?? ''),
  };
}
