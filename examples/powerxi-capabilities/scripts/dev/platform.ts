// 仅供本地演示，构建入口不会引用此文件。这里不连接 PowerXI 或模型服务。
import { createHash, randomUUID } from 'node:crypto';
import { createPluginRuntime } from '@powerxi/plugin-sdk';
import type { PluginCall, PluginFile, PluginTask, PluginOcrInput, PluginOcrJob } from '@powerxi/plugin-sdk';
import type { PluginManifest } from '@powerxi/contracts/schemas/plugins';

const files = new Map<string, PluginFile & { bytes: Uint8Array }>();
const recognitions = new Map<string, PluginOcrJob>();
const ocrRequests = new Map<string, { fingerprint: string; id: string }>();
const tasks = new Map<string, { task: PluginTask; prompt: string }>();
const requests = new Map<string, { prompt: string; id: string }>();
const principal = { productId: 'workspace', organizationId: 'local-site', membershipId: 'local-user', accountId: 'local-account', displayName: '本地模拟用户' };

export function upload(input: { name: string; text?: string; base64?: string; threadId?: string; mediaType?: string }) {
  if (typeof input?.name !== 'string') throw new Error('请选择文件。');
  const binary = typeof input.base64 === 'string';
  if (!binary && typeof input.text !== 'string') throw new Error('文件内容无效。');
  const bytes = binary ? Buffer.from(input.base64!, 'base64') : Buffer.from(input.text!);
  const limit = binary ? (input.mediaType === 'application/pdf' ? 8 : 7) * 1024 * 1024 : 1024 * 1024;
  if (bytes.length > limit) throw new Error('本地模拟文件超过上传上限。');
  const file: PluginFile & { bytes: Uint8Array } = {
    threadId: input.threadId ?? randomUUID(), id: randomUUID(), name: input.name, bytes,
    mediaType: input.mediaType ?? 'text/plain', size: bytes.length,
    sha256: createHash('sha256').update(bytes).digest('hex'), createdAt: new Date().toISOString(),
  };
  files.set(`${file.threadId}/${file.id}`, file);
  const { bytes: _bytes, ...metadata } = file;
  return metadata;
}

export function readFile(file: { threadId: string; id: string }) {
  const found = files.get(`${file?.threadId}/${file?.id}`);
  if (!found) throw new Error('本地模拟文件不存在。');
  return { name: found.name, text: new TextDecoder('utf-8', { fatal: true }).decode(found.bytes) };
}

export function mockCall(manifest: PluginManifest, config: Record<string, unknown>): PluginCall {
  const get = (id: string) => {
    const found = tasks.get(id);
    if (!found) throw new Error('本地模拟任务不存在。');
    return found;
  };
  const getRecognition = (id: string) => {
    const found = recognitions.get(id);
    if (!found) throw new Error('本地模拟识别请求不存在。');
    return found;
  };
  // 这个适配器只模拟教程用到的 SDK 边界，不实现原生执行引擎。
  const platform = {
    me: async () => principal,
    ocr: manifest.capabilities.includes('ocr:recognize') ? {
      async capabilities() {
        return { modelConfigured: true, mediaTypes: ['image/png', 'image/jpeg', 'application/pdf'],
          maxFileBytes: 20 * 1024 * 1024, maxImageBytes: 7 * 1024 * 1024, maxPage: 500,
          pagesPerJob: 1, maxTextLength: 24_000, timeoutMs: 90_000, retentionMs: 600_000 };
      },
      async recognize(input: PluginOcrInput) {
        const file = files.get(`${input.file.threadId}/${input.file.id}`);
        if (!file) throw new Error('请先上传本地模拟附件。');
        if (!['application/pdf', 'image/png', 'image/jpeg'].includes(file.mediaType)) throw new Error('请选择 PNG、JPEG 或 PDF。');
        const page = input.page ?? 1;
        if (file.mediaType !== 'application/pdf' && page !== 1) throw new Error('图片页码须为 1。');
        const normalized = { ...input, page, forceOcr: input.forceOcr ?? false };
        const fingerprint = JSON.stringify(normalized);
        const previous = ocrRequests.get(input.requestId);
        if (previous) {
          if (previous.fingerprint !== fingerprint) throw new Error('同一 requestId 不能更换识别参数。');
          return getRecognition(previous.id);
        }
        const now = new Date().toISOString();
        const job: PluginOcrJob = { ...normalized, id: randomUUID(), status: 'running',
          createdAt: now, updatedAt: now, expiresAt: new Date(Date.now() + 600_000).toISOString() };
        recognitions.set(job.id, job);
        ocrRequests.set(input.requestId, { fingerprint, id: job.id });
        return job;
      },
      async get(id: string) {
        const found = getRecognition(id);
        if (found.status === 'running') {
          const completed: PluginOcrJob = { ...found, status: 'completed', updatedAt: new Date().toISOString(), result: {
            pages: [{ page: found.page, text: '【本地模拟 OCR 结果，未识别附件内容】\n这是一段固定的演示文字。请在 PowerXI 测试应用中核对真实识别结果。', truncated: false }],
          } };
          recognitions.set(id, completed);
          return completed;
        }
        return found;
      },
      async cancel(id: string) {
        const found = getRecognition(id);
        if (found.status === 'running') recognitions.set(id, { ...found, status: 'cancelled', updatedAt: new Date().toISOString() });
        return { id, status: getRecognition(id).status as 'completed' | 'failed' | 'cancelled' };
      },
    } : undefined,
    files: { read: async (file: { threadId: string; id: string }) => readFile(file), write: async (input: Parameters<typeof upload>[0]) => upload(input) },
    tasks: {
      async start(input: { prompt: string; requestId?: string; target?: { binding: string } }) {
        const previous = input.requestId ? requests.get(input.requestId) : undefined;
        if (previous) {
          if (previous.prompt !== input.prompt) throw new Error('本地模拟：相同 requestId 的参数不同。');
          return get(previous.id).task;
        }
        const id = randomUUID();
        const task: PluginTask = { id, status: input.target?.binding === 'workflow' ? 'suspended' : 'running', runId: randomUUID(), text: '', runs: [], resources: [], citations: [], sopRuns: [],
          source: { appId: 'local-app', releaseId: 'local-release', membershipId: principal.membershipId, productId: principal.productId } };
        tasks.set(id, { task, prompt: input.prompt });
        if (input.requestId) requests.set(input.requestId, { prompt: input.prompt, id });
        return task;
      },
      async get(id: string) {
        const found = get(id);
        if (found.task.status === 'running') {
          found.task.status = 'completed';
          found.task.text = `【本地模拟结果，未调用模型】\n已收到输入：${found.prompt.slice(0, 180)}\n真实模型、资源、权限与执行状态请在 PowerXI 测试应用中验证。`;
        }
        return found.task;
      },
      async cancel(id: string) {
        const found = get(id);
        if (!['completed', 'failed', 'cancelled'].includes(found.task.status)) found.task.status = 'cancelled';
        return found.task;
      },
    },
  };
  return {
    appId: 'local-app', releaseId: 'local-release', principal,
    config: { public: config, personal: { signature: '' } },
    platform: { ...platform, ...(manifest.requires.features?.includes('runtime-objects-v1') ? createPluginRuntime(platform.tasks as unknown as NonNullable<PluginCall['platform']['tasks']>, { list: async () => ({ resources: [] }) }) : {}) } as unknown as PluginCall['platform'],
  };
}
