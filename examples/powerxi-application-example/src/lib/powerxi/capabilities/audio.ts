import type { Platform } from './types';

export async function transcribeWav(platform: Platform, wav: Blob, signal?: AbortSignal) {
  const capabilities = await platform.audio.capabilities({ signal });
  if (!capabilities.enabled) throw new Error('站点尚未配置可用的语音识别模型。');
  // The server validates the WAV header, duration and actual PCM format.
  return platform.audio.transcribe(wav, { signal });
}
