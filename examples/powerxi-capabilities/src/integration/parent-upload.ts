// 接入应用父容器使用此适配器；不打包进插件，也不在 iframe 中执行。
type LaunchContext = {
  appId: string; releaseId: string; threadId: string; readOnly: boolean; signal?: AbortSignal;
};

export function createFileUpload(context: LaunchContext) {
  return async (value: unknown) => {
    if (context.readOnly) throw new Error('只读页面不能上传附件。');
    if (!value || typeof value !== 'object') throw new Error('上传参数无效。');
    const input = value as { name?: unknown; mediaType?: unknown; bytes?: unknown; text?: unknown };
    if (typeof input.name !== 'string' || !input.name.trim() || input.name.length > 255) throw new Error('文件名称无效。');
    let file: File;
    if (input.bytes instanceof ArrayBuffer) {
      if (typeof input.mediaType !== 'string' || !['image/png', 'image/jpeg', 'application/pdf'].includes(input.mediaType)) throw new Error('仅支持 PNG、JPEG 和 PDF。');
      const limit = (input.mediaType === 'application/pdf' ? 8 : 7) * 1024 * 1024;
      if (!input.bytes.byteLength || input.bytes.byteLength > limit) throw new Error('附件为空或超过上传上限。');
      file = new File([input.bytes], input.name, { type: input.mediaType });
    } else {
      if (typeof input.text !== 'string' || new Blob([input.text]).size > 1024 * 1024) throw new Error('文本文件上限为 1 MiB。');
      file = new File([input.text], input.name, { type: 'text/plain' });
    }
    const body = new FormData();
    body.set('threadId', context.threadId);
    body.set('file', file);
    const query = new URLSearchParams({ releaseId: context.releaseId });
    const response = await fetch(`/platform/v2/plugins/${encodeURIComponent(context.appId)}/file-upload?${query}`, {
      method: 'POST', credentials: 'same-origin', body, signal: context.signal,
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || '附件上传失败。');
    return result.file as { threadId: string; id: string; name: string; mediaType: string; size: number };
  };
}
