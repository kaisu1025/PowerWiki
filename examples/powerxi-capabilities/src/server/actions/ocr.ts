import type { PluginCall, PluginOcrInput } from '@powerxi/plugin-sdk';

const ocr = (call: PluginCall) => {
  if (!call.platform.ocr) throw new Error('当前 PowerXI 未提供 OCR 接口，请使用支持 ocr-v1 的配套版本。');
  return call.platform.ocr;
};

export const capabilities = (_input: unknown, call: PluginCall) => ocr(call).capabilities();
export const recognize = (input: unknown, call: PluginCall) => ocr(call).recognize(input as PluginOcrInput);
export const get = (input: unknown, call: PluginCall) => ocr(call).get((input as { id: string }).id);
export const cancel = (input: unknown, call: PluginCall) => ocr(call).cancel((input as { id: string }).id);
