import { PluginActionError, type PluginCall } from '@powerxi/plugin-sdk';
import type { RecordRow } from '../../shared/record-contracts';

const database = (call: PluginCall) => {
  if (!call.database) throw new PluginActionError('请先完成应用数据库准备。', 409);
  return call.database;
};
const columns = 'id,title,body,owner_id AS "ownerId"';
async function record(call: PluginCall, id: string): Promise<RecordRow> {
  const row = (await database(call).query(`SELECT ${columns} FROM records WHERE id=$1`, [id])).rows[0];
  if (!row) throw new PluginActionError('共享记录不存在。', 404);
  return row as RecordRow;
}
function requireOwner(row: RecordRow, call: PluginCall) {
  if (row.ownerId !== call.principal.membershipId) throw new PluginActionError('只有记录创建者可以添加共享附件。', 404);
}
export const context = (_: unknown, call: PluginCall) => ({ membershipId: call.principal.membershipId, displayName: call.principal.displayName });
export const listDrafts = async (_: unknown, call: PluginCall) => ({
  drafts: (await database(call).query(`SELECT ${columns} FROM drafts WHERE owner_id=$1 ORDER BY created_at DESC,id LIMIT 100`, [call.principal.membershipId])).rows,
});
export const createDraft = async (input: unknown, call: PluginCall) => {
  const { title, body } = input as { title: string; body: string };
  return { draft: (await database(call).query(`INSERT INTO drafts(id,title,body,owner_id) VALUES($1,$2,$3,$4) RETURNING ${columns}`, [crypto.randomUUID(), title, body, call.principal.membershipId])).rows[0] };
};
export const listRecords = async (_: unknown, call: PluginCall) => ({
  records: (await database(call).query(`SELECT ${columns} FROM records ORDER BY created_at DESC,id LIMIT 100`)).rows,
});
export const createRecord = async (input: unknown, call: PluginCall) => {
  const { title, body } = input as { title: string; body: string };
  return { record: (await database(call).query(`INSERT INTO records(id,title,body,owner_id) VALUES($1,$2,$3,$4) RETURNING ${columns}`, [crypto.randomUUID(), title, body, call.principal.membershipId])).rows[0] };
};
export const listAttachments = async (input: unknown, call: PluginCall) => {
  const { recordId } = input as { recordId: string };
  await record(call, recordId);
  return { attachments: (await database(call).query('SELECT attachment_id AS id,name FROM record_attachments WHERE record_id=$1 ORDER BY created_at,attachment_id', [recordId])).rows };
};
export const authorizeAttachment = async (input: unknown, call: PluginCall) => {
  const { resourceId, attachmentId, operation } = input as { resourceId: string; attachmentId: string; operation: 'share' | 'read' };
  let row: RecordRow;
  try { row = await record(call, resourceId); }
  catch (error) { if (error instanceof PluginActionError && error.status === 404) return { allowed: false }; throw error; }
  if (operation === 'share') return { allowed: row.ownerId === call.principal.membershipId };
  const linked = await database(call).query('SELECT 1 FROM record_attachments WHERE record_id=$1 AND attachment_id=$2', [resourceId, attachmentId]);
  return { allowed: linked.rowCount > 0 };
};
export const shareAttachment = async (input: unknown, call: PluginCall) => {
  const { recordId, requestId, file } = input as { recordId: string; requestId: string; file: { threadId: string; id: string } };
  requireOwner(await record(call, recordId), call);
  if (!call.platform.attachments) throw new PluginActionError('当前宿主未提供共享附件能力。', 409);
  const attachment = await call.platform.attachments.promote({ requestId, resourceId: recordId, file });
  await database(call).transaction(async tx => {
    await tx.query('INSERT INTO record_attachments(attachment_id,record_id,name,owner_id) VALUES($1,$2,$3,$4) ON CONFLICT(attachment_id) DO NOTHING', [attachment.id, recordId, attachment.name, call.principal.membershipId]);
    if (!(await tx.query('SELECT 1 FROM record_attachments WHERE attachment_id=$1 AND record_id=$2', [attachment.id, recordId])).rowCount) {
      throw new PluginActionError('附件关联未确认，请保留原 requestId 和文件定位核对后重试。', 409);
    }
  });
  return { attachment: { id: attachment.id, name: attachment.name } };
};
