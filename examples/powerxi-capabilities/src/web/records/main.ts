import { connectPlugin } from '@powerxi/plugin-sdk/browser';
import type { AttachmentRow, RecordRow } from '../../shared/record-contracts';
import '../styles.css';

const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const status = document.querySelector<HTMLElement>('[role="status"]')!;
const title = el<HTMLInputElement>('title'), body = el<HTMLTextAreaElement>('body');
const select = el<HTMLSelectElement>('recordId'), input = el<HTMLInputElement>('file');
const writes = new Set(['draft', 'record', 'share']);
let pending: { recordId: string; requestId: string; file: { threadId: string; id: string } } | undefined;
const urls = new Set<string>();
try {
  const api = await connectPlugin();
  const action = <T>(name: string, input: unknown = {}) => api.call<T>('actions.call', { action: name, input });
  const user = await action<{ displayName: string; membershipId: string }>('context');
  el('identity').textContent = `当前应用用户：${user.displayName}`;
  let ownedRecords = new Set<string>();
  const controls = (busy: boolean) => {
    document.querySelectorAll<HTMLButtonElement>('button').forEach(button => {
      button.disabled = busy || api.readOnly && writes.has(button.id) || button.id === 'share' && !ownedRecords.has(select.value);
    });
    input.disabled = busy || !!pending || api.readOnly;
    select.disabled = busy || !!pending;
  };
  const run = async (work: () => Promise<void>) => {
    controls(true);
    try { await work(); }
    catch (error) { status.textContent = `${error instanceof Error ? error.message : '调用失败。'}${pending ? ' 保留当前文件定位与 requestId，核对后重试；不要另发同一共享请求。' : ''}`; }
    finally { controls(false); }
  };
  function render(list: HTMLElement, rows: RecordRow[]) {
    list.replaceChildren(...rows.map(row => { const li = document.createElement('li'); li.textContent = `${row.title}：${row.body}`; return li; }));
  }
  async function refresh() {
    const previous = select.value;
    const [{ drafts }, { records }] = await Promise.all([
      action<{ drafts: RecordRow[] }>('listDrafts'), action<{ records: RecordRow[] }>('listRecords'),
    ]);
    ownedRecords = new Set(records.filter(row => row.ownerId === user.membershipId).map(row => row.id));
    render(el('drafts'), drafts); render(el('records'), records);
    select.replaceChildren(...records.map(row => {
      const option = document.createElement('option'); option.value = row.id;
      option.textContent = row.title + (row.ownerId === user.membershipId ? '（我创建的）' : '（只读附件）'); return option;
    }));
    if (records.some(row => row.id === previous)) select.value = previous;
  }
  el('draft').addEventListener('click', () => void run(async () => {
    await action('createDraft', { title: title.value.trim(), body: body.value }); await refresh(); status.textContent = '私人草稿已保存，其他用户不可见。';
  }));
  el('record').addEventListener('click', () => void run(async () => {
    await action('createRecord', { title: title.value.trim(), body: body.value }); await refresh(); status.textContent = '共享记录已创建，本应用的其他已安装用户可见。';
  }));
  el('refresh').addEventListener('click', () => void run(refresh));
  select.addEventListener('change', () => { el('attachment-list').replaceChildren(); controls(false); });
  async function attachments() {
    const recordId = select.value;
    if (!recordId) throw new Error('请先选择共享记录。');
    const { attachments } = await action<{ attachments: AttachmentRow[] }>('listAttachments', { recordId });
    el('attachment-list').replaceChildren(...attachments.map(attachment => {
      const li = document.createElement('li'), button = document.createElement('button');
      button.type = 'button'; button.textContent = `下载 ${attachment.name}`;
      button.addEventListener('click', () => void run(async () => {
        const file = await api.call<{ bytes: ArrayBuffer; mediaType: string }>('attachments.download', { id: attachment.id });
        const url = URL.createObjectURL(new Blob([file.bytes], { type: file.mediaType })); urls.add(url);
        const link = document.createElement('a'); link.href = url; link.download = attachment.name; link.textContent = `保存 ${attachment.name}`; li.append(link);
      }));
      li.append(button); return li;
    }));
  }
  el('attachments').addEventListener('click', () => void run(attachments));
  el('share').addEventListener('click', () => void run(async () => {
    const recordId = select.value;
    if (!recordId || !ownedRecords.has(recordId)) throw new Error('请先创建或选择自己的共享记录。');
    if (pending && pending.recordId !== recordId) throw new Error('上一共享请求尚未确认，请先切回原记录核对。');
    if (!pending) {
      const file = input.files?.[0];
      if (!file || !/\.(txt|md)$/i.test(file.name) || file.size > 1024 * 1024) throw new Error('请选择 1 MiB 以内的 UTF-8 TXT/Markdown 文件。');
      const text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
      const uploaded = await api.call<{ threadId: string; id: string }>('files.upload', { name: file.name, text });
      pending = { recordId, requestId: crypto.randomUUID(), file: { threadId: uploaded.threadId, id: uploaded.id } };
    }
    await action('shareAttachment', pending); pending = undefined;
    await attachments(); status.textContent = '已创建受控共享副本，原私人文件仍保留原权限。';
  }));
  document.querySelectorAll('fieldset').forEach(fieldset => { fieldset.disabled = false; });
  await refresh(); controls(false); status.textContent = '数据库示例已连接。可先保存私人草稿，再创建共享记录。';
} catch (error) { status.textContent = error instanceof Error ? error.message : '连接失败。'; }
window.addEventListener('pagehide', () => urls.forEach(url => URL.revokeObjectURL(url)));
