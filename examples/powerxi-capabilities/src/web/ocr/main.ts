import { connectPlugin } from '@powerxi/plugin-sdk/browser';
import type { PluginOcrCapabilities, PluginOcrInput, PluginOcrJob, PluginOcrCancellation } from '@powerxi/plugin-sdk';
import '../styles.css';

const element = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const fileInput = element<HTMLInputElement>('file');
const pageInput = element<HTMLInputElement>('page');
const forceInput = element<HTMLInputElement>('force');
const startButton = element<HTMLButtonElement>('start');
const refreshButton = element<HTMLButtonElement>('refresh');
const cancelButton = element<HTMLButtonElement>('cancel');
const checkButton = element<HTMLButtonElement>('capabilities');
const status = element<HTMLElement>('status');
const capabilityStatus = element<HTMLElement>('capability-status');
const output = element<HTMLElement>('output');
const download = element<HTMLAnchorElement>('download');

async function main() {
  // ocr-v1 is checked by the server, rather than requested as a new browser method.
  const api = await connectPlugin();
  const action = <T>(name: string, input: unknown = {}) => api.call<T>('actions.call', { action: name, input });
  let capabilities: PluginOcrCapabilities | undefined;
  let job: PluginOcrJob | undefined;
  let pending: { source: File; input: PluginOcrInput } | undefined;
  let busy = false;
  let downloadUrl: string | undefined;

  function controls() {
    const running = job?.status === 'running';
    startButton.disabled = api.readOnly || busy || running || !capabilities;
    fileInput.disabled = pageInput.disabled = forceInput.disabled = api.readOnly || busy || running;
    refreshButton.disabled = busy || !job;
    cancelButton.disabled = api.readOnly || busy || !running;
    checkButton.disabled = busy;
  }
  function clearDownload() {
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    downloadUrl = undefined;
    download.hidden = true;
    download.removeAttribute('href');
  }
  function show(value: PluginOcrJob) {
    job = value;
    clearDownload();
    output.textContent = '';
    if (value.status === 'completed') {
      const text = value.result.pages.map(page => `第 ${page.page} 页${page.truncated ? '（内容较长，已截取）' : ''}\n\n${page.text}`).join('\n\n');
      output.textContent = text || '本页没有文字。';
      status.textContent = '识别完成，可下载文字。';
      if (text) {
        downloadUrl = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
        download.href = downloadUrl;
        download.hidden = false;
      }
    } else if (value.status === 'failed') {
      status.textContent = `识别失败：${value.error.message}${value.error.retryable ? ' 可重新提交。' : ''}`;
    } else status.textContent = value.status === 'cancelled' ? '识别已取消。' : '正在识别，点击“刷新结果”查看进度。';
    if (value.status !== 'running') pending = undefined;
  }
  async function run(operation: () => Promise<void>) {
    if (busy) return;
    busy = true; controls();
    try { await operation(); }
    catch (error) { status.textContent = error instanceof Error ? error.message : '调用失败，请重试。'; }
    finally { busy = false; controls(); }
  }
  async function check() {
    capabilities = await action<PluginOcrCapabilities>('ocrCapabilities');
    capabilityStatus.textContent = capabilities.modelConfigured
      ? '已配置 OCR 模型，可识别图片和扫描 PDF。'
      : '尚未配置 OCR 模型：可提取 PDF 原生文字层；图片和扫描页需先配置默认 OCR 模型。';
    if (api.readOnly) status.textContent = '当前为只读模式，无法上传或提交识别。';
  }

  startButton.addEventListener('click', () => void run(async () => {
    const source = fileInput.files?.[0];
    const page = Number(pageInput.value);
    const forceOcr = forceInput.checked;
    if (!source || !capabilities?.mediaTypes.includes(source.type as 'image/png' | 'image/jpeg' | 'application/pdf')) throw new Error('请选择 PNG、JPEG 或 PDF 文件。');
    const pdf = source.type === 'application/pdf';
    const limit = Math.min(pdf ? capabilities.maxFileBytes : capabilities.maxImageBytes, 8 * 1024 * 1024);
    if (!source.size || source.size > limit) throw new Error(`文件不能为空，大小不能超过 ${limit / 1024 / 1024} MiB。`);
    if (!Number.isInteger(page) || page < 1 || page > capabilities.maxPage || (!pdf && page !== 1)) throw new Error('PDF 页码应在允许范围内，图片页码须为 1。');
    if (!capabilities.modelConfigured && (!pdf || forceOcr)) throw new Error('请先在 PowerXI 的模型使用设置中选择默认 OCR 模型，再检查配置。');
    if (!pending || pending.source !== source || pending.input.page !== page || pending.input.forceOcr !== forceOcr) {
      status.textContent = '正在上传附件…';
      const file = await api.call<{ threadId: string; id: string }>('files.upload', {
        name: source.name, mediaType: source.type, bytes: await source.arrayBuffer(),
      });
      pending = { source, input: { requestId: crypto.randomUUID(), file: { threadId: file.threadId, id: file.id }, page, forceOcr } };
    }
    // A timed-out submission keeps this input: retrying uses the same requestId and locator.
    status.textContent = '正在提交识别…';
    const value = await action<PluginOcrJob>('recognize', pending.input);
    show(value);
  }));
  refreshButton.addEventListener('click', () => void run(async () => {
    if (job) show(await action<PluginOcrJob>('getRecognition', { id: job.id }));
  }));
  cancelButton.addEventListener('click', () => void run(async () => {
    if (!job) return;
    const receipt = await action<PluginOcrCancellation>('cancelRecognition', { id: job.id });
    if (receipt.status === 'cancelled' && job.status === 'running') show({ ...job, status: 'cancelled' });
    else {
      status.textContent = '识别已经结束，正在查询实际结果…';
      show(await action<PluginOcrJob>('getRecognition', { id: job.id }));
    }
  }));
  checkButton.addEventListener('click', () => void run(check));
  window.addEventListener('pagehide', clearDownload);
  controls();
  await run(check);
}

void main().catch(error => { status.textContent = error instanceof Error ? error.message : '无法连接插件容器。'; });
