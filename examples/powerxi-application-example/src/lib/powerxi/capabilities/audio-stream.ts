import type { TranscriptionEvent } from '@powerxi/sdk';
import type { Platform } from './types';

async function* events(response: Response): AsyncGenerator<TranscriptionEvent> {
  if (!response.body) throw new Error('语音接口没有返回事件流。');
  const reader = response.body.getReader(), decoder = new TextDecoder();
  let buffer = '';
  try {
    while (true) {
      const { value, done } = await reader.read();
      buffer += decoder.decode(value, { stream: !done });
      let newline: number;
      while ((newline = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, newline).trim(); buffer = buffer.slice(newline + 1);
        if (line) yield JSON.parse(line) as TranscriptionEvent;
      }
      if (done) break;
      if (buffer.length > 1024 * 1024) throw new Error('语音事件过大。');
    }
    if (buffer.trim()) yield JSON.parse(buffer) as TranscriptionEvent;
  } finally { await reader.cancel().catch(() => {}); reader.releaseLock(); }
}

// Supply 16 kHz, mono, signed 16-bit little-endian PCM frames from the application's recorder.
// Each frame contains at most one second (32,000 bytes); WAV headers are not sent here.
export async function transcribePcm(
  platform: Platform, frames: AsyncIterable<Uint8Array>,
  onEvent: (event: TranscriptionEvent) => void, signal?: AbortSignal,
) {
  const capabilities = await platform.audio.capabilities({ signal });
  if (!capabilities.streaming) throw new Error('当前模型不支持实时转写。');
  const controller = new AbortController();
  const abort = () => controller.abort(signal?.reason);
  if (signal?.aborted) abort(); else signal?.addEventListener('abort', abort, { once: true });
  let sessionId: string | undefined, sequence = 0, completed = false, isReady = false;
  const iterator = frames[Symbol.asyncIterator]();
  let bytes = 0;
  const interrupted = new Promise<never>((_, reject) => {
    const fail = () => reject(controller.signal.reason ?? new Error('转写已取消。'));
    if (controller.signal.aborted) fail(); else controller.signal.addEventListener('abort', fail, { once: true });
  });
  void interrupted.catch(() => {});
  let readyResolve!: () => void, readyReject!: (error: unknown) => void;
  const ready = new Promise<void>((resolve, reject) => { readyResolve = resolve; readyReject = reject; });
  let pump: Promise<void> | undefined;
  try {
    const response = await platform.audio.open({ signal: controller.signal });
    pump = (async () => {
      try {
        for await (const event of events(response)) {
          if (event.type === 'created' || event.type === 'ready') sessionId = event.sessionId;
          if (event.type === 'ready') { isReady = true; readyResolve(); }
          if (event.type === 'done') {
            if (!isReady) throw new Error('转写在准备完成前结束。');
            completed = true;
          }
          if (event.type === 'error') throw new Error(event.error);
          onEvent(event);
          if (completed) break;
        }
        if (!completed) throw new Error('转写流在完成前中断，请核对原会话。');
      } catch (error) { readyReject(error); throw error; }
    })();
    // Attach immediately: the stream may fail before the recorder yields a frame.
    void pump.catch(() => {});
    await Promise.race([ready, interrupted]);
    const ended = pump.then(() => { throw new Error('音频发送完成前，转写会话已结束。'); });
    void ended.catch(() => {});
    while (true) {
      const next = await Promise.race([iterator.next(), ended, interrupted]);
      if (next.done) break;
      const frame = next.value;
      if (!frame.length || frame.length % 2 || frame.length > 32_000) throw new Error('PCM 分片须为偶数字节，且不超过 32,000 字节。');
      bytes += frame.length;
      if (bytes > 16_000 * 2 * 180) throw new Error('语音最长为 180 秒。');
      const audio = btoa(String.fromCharCode(...frame));
      await platform.audio.append({ sessionId: sessionId!, sequence: sequence++, audio, finish: false }, { signal: controller.signal });
    }
    await platform.audio.append({ sessionId: sessionId!, sequence: sequence++, audio: '', finish: true }, { signal: controller.signal });
    await Promise.race([pump, interrupted]);
  } finally {
    // Cancel server-side capacity explicitly; aborting the HTTP reader alone is insufficient.
    if (sessionId && !completed) await platform.audio.cancel(sessionId, { signal: AbortSignal.timeout(10_000) }).catch(() => {});
    controller.abort();
    // The caller must stop its microphone/producer when its signal is aborted.
    void iterator.return?.().catch(() => {});
    await pump?.catch(() => {});
    signal?.removeEventListener('abort', abort);
  }
}
