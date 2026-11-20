// Copy to the trusted parent application and dispatch only on its verified plugin channel.
type AttachmentClient = { plugins: { attachments: {
  download(appId: string, id: string, options?: { signal?: AbortSignal }): Promise<Response>;
} } };

export function createSharedAttachmentDownload(
  platform: AttachmentClient, context: { appId: string; signal?: AbortSignal },
) {
  return async (value: unknown): Promise<{ bytes: ArrayBuffer; mediaType: string }> => {
    const id = value && typeof value === 'object' ? (value as { id?: unknown }).id : undefined;
    if (typeof id !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) throw new Error('附件 ID 无效。');
    // appId is fixed by the parent's launch context; the platform rechecks installation and record authorization.
    const response = await platform.plugins.attachments.download(context.appId, id, { signal: context.signal });
    return { bytes: await response.arrayBuffer(), mediaType: response.headers.get('content-type') ?? 'application/octet-stream' };
  };
}
