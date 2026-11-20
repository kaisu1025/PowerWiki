export type StreamEvent = { type?: string; [key: string]: unknown };
// SSE is a framed protocol: neither network chunks nor individual lines are whole events.
export async function consumeEvents(response: Response, onEvent: (event: StreamEvent) => void, signal?: AbortSignal) {
  if (!response.body) throw new Error('未返回事件流。');
  const reader = response.body.getReader(), decoder = new TextDecoder();
  let buffer = '', data: string[] = [], finished = false, eventType = 'message';
  const dispatch = () => {
    if (!data.length) return; const raw = data.join('\n'); data = [];
    if (raw === '[DONE]') return;
    const parsed:unknown = JSON.parse(raw);
    if(!parsed || typeof parsed!=='object' || Array.isArray(parsed))throw new Error('事件格式无效。');
    const event = parsed as StreamEvent;
    if(!event.type && eventType!=='message')event.type=eventType;
    eventType='message';
    if (event.type === 'error') throw new Error(typeof event.errorText === 'string' ? event.errorText : typeof event.error === 'string' ? event.error : '流内执行失败。');
    if (event.type === 'finish') finished = true;
    onEvent(event);
  };
  const line = (value: string) => {
    if (!value) dispatch();
    else if(value.startsWith('event:'))eventType=value.slice(6).trim();
    else if (value.startsWith('data:')) data.push(value.slice(5).replace(/^ /, ''));
  };
  const abort = () => { void reader.cancel().catch(() => {}); };
  signal?.addEventListener('abort', abort, { once: true });
  try {
    while (true) {
      signal?.throwIfAborted(); const next = await reader.read();
      buffer += decoder.decode(next.value, { stream: !next.done });
      let end: number;
      while ((end = buffer.indexOf('\n')) >= 0) { line(buffer.slice(0, end).replace(/\r$/, '')); buffer = buffer.slice(end + 1); }
      if (buffer.length + data.join('').length > 2 * 1024 * 1024) throw new Error('事件超出示例显示上限。');
      if (next.done) { if (buffer) line(buffer.replace(/\r$/, '')); dispatch(); break; }
    }
    signal?.throwIfAborted(); return { finished };
  } finally { signal?.removeEventListener('abort', abort); await reader.cancel().catch(() => {}); reader.releaseLock(); }
}
