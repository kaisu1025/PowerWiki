import { connectPlugin } from '@powerxi/plugin-sdk/browser';
import type { ContextResult, FileLocator, TaskResult } from '../shared/contracts';
import './styles.css';

const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const prompt = el<HTMLTextAreaElement>('prompt');
const status = document.querySelector<HTMLElement>('[role="status"]')!;
const buttons = Object.fromEntries(['start', 'refresh', 'cancel', 'import', 'save', 'details'].map(id => [id, el<HTMLButtonElement>(id)]));
const download = el<HTMLAnchorElement>('download');
const terminal = new Set(['completed', 'failed', 'cancelled']);
const labels: Record<TaskResult['status'], string> = {
  starting: '启动中', unconfirmed: '启动结果待确认', running: '执行中', orphaned: '执行连接待核对',
  suspended: '等待人工交互', completed: '已完成', failed: '失败', cancelled: '已取消',
};
let task: TaskResult | undefined;
let pending: { prompt: string; requestId: string } | undefined;
let threadId: string = crypto.randomUUID();
let downloadUrl: string | undefined;

try {
  const api = await connectPlugin({ requires: ['tasks-v1'] });
  const action = <T>(name: string, input: unknown) => api.call<T>('actions.call', { action: name, input });
  const sync = () => {
    buttons.start.disabled = api.readOnly || !!task && !terminal.has(task.status);
    buttons.import.disabled = api.readOnly;
    buttons.refresh.disabled = !task;
    buttons.details.disabled = !task;
    buttons.cancel.disabled = api.readOnly || !task || terminal.has(task.status);
    buttons.save.disabled = api.readOnly || task?.status !== 'completed' || !task.text;
  };
  const show = (result: TaskResult) => {
    task = result;
    el('task').textContent = `${labels[result.status]} · ${result.id}`;
    el('result').textContent = result.text || '暂无输出，请刷新状态。';
    el('citations').replaceChildren(...result.citations.map(citation => {
      const item = document.createElement('li');
      item.textContent = `${citation.title} · ${citation.pageOrSection}：${citation.excerpt}`;
      return item;
    }));
    if (result.status === 'suspended') status.textContent = '请在接入应用的任务交互界面处理本次暂停，再刷新状态。';
    else if (result.status === 'orphaned' || result.status === 'unconfirmed') status.textContent = '执行状态待核对，请查询原任务，避免重复提交。';
  };
  const run = async (work: () => Promise<void>) => {
    Object.values(buttons).forEach(button => { button.disabled = true; });
    try { await work(); }
    catch (error) { status.textContent = error instanceof Error ? error.message : '调用失败。'; }
    finally { sync(); }
  };
  const clearDownload = () => {
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    downloadUrl = undefined;
    download.hidden = true;
    download.removeAttribute('href');
  };
  buttons.start.addEventListener('click', () => void run(async () => {
    const text = prompt.value.trim();
    if (!text) throw new Error('请输入任务内容。');
    if (!pending || pending.prompt !== text) pending = { prompt: text, requestId: crypto.randomUUID() };
    clearDownload();
    status.textContent = '正在提交；任务由 PowerXI 在后台执行。';
    show(await action<TaskResult>('startTask', pending));
    pending = undefined;
    if (task?.status === 'running' || task?.status === 'starting') status.textContent = '任务已提交，点击“刷新状态”查看进展。';
  }));
  buttons.refresh.addEventListener('click', () => void run(async () => {
    if (!task) return;
    status.textContent = '正在查询原任务…';
    show(await action<TaskResult>('getTask', { id: task.id }));
    if (task.status === 'completed') status.textContent = '任务已完成，可以保存结果。';
  }));
  buttons.details.addEventListener('click', () => void run(async () => {
    if (!task) return;
    await api.call('tasks.open', { taskId: task.id });
    status.textContent = '请在父容器详情中处理，完成后点击刷新状态。';
  }));
  buttons.cancel.addEventListener('click', () => void run(async () => {
    if (!task) return;
    show(await action<TaskResult>('cancelTask', { id: task.id }));
    status.textContent = '已请求取消，请以返回状态为准。';
  }));
  buttons.import.addEventListener('click', () => void run(async () => {
    const file = el<HTMLInputElement>('file').files?.[0];
    if (!file || !/\.(txt|md)$/i.test(file.name) || file.size > 1024 * 1024) throw new Error('请选择 1 MiB 以内的 UTF-8 TXT 或 Markdown 文件。');
    const text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
    if (!text.trim() || text.length > 19000) throw new Error('本示例的任务输入限 1 至 19000 个字符。');
    const uploaded = await api.call<FileLocator>('files.upload', { name: file.name, text });
    const result = await action<{ name: string; text: string }>('readFile', { file: { threadId: uploaded.threadId, id: uploaded.id } });
    threadId = uploaded.threadId;
    prompt.value = result.text;
    pending = undefined;
    status.textContent = `已通过工作文件接口读取 ${result.name}，可编辑后提交任务。`;
  }));
  buttons.save.addEventListener('click', () => void run(async () => {
    if (!task?.text) return;
    const { file } = await action<{ file: FileLocator }>('saveFile', { threadId, text: task.text });
    const saved = await api.call<{ text: string }>('files.download', file);
    clearDownload();
    downloadUrl = URL.createObjectURL(new Blob([saved.text], { type: 'text/markdown' }));
    download.href = downloadUrl; download.download = 'summary.md'; download.hidden = false;
    status.textContent = '结果已保存到工作文件，可以下载。';
  }));
  window.addEventListener('pagehide', clearDownload);
  const user = await action<ContextResult>('context', {});
  el('identity').textContent = `当前应用用户：${user.displayName} · 导出标题：${user.heading}${api.readOnly ? ' · 只读模式' : ''}`;
  document.querySelectorAll('fieldset').forEach(fieldset => { fieldset.disabled = false; });
  status.textContent = '已连接。先提交任务，再刷新状态和导出结果。';
  sync();
} catch (error) {
  status.textContent = error instanceof Error ? error.message : '连接失败。';
}
