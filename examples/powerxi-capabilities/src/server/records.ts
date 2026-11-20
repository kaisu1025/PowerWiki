import type { PowerXIPlugin } from '@powerxi/plugin-sdk';
import * as actions from './actions/records';
const plugin: PowerXIPlugin = ctx => {
  ctx.ui.register('web/index.html');
  ctx.actions.register('context', actions.context);
  ctx.actions.register('listDrafts', actions.listDrafts);
  ctx.actions.register('createDraft', actions.createDraft);
  ctx.actions.register('listRecords', actions.listRecords);
  ctx.actions.register('createRecord', actions.createRecord);
  ctx.actions.register('listAttachments', actions.listAttachments);
  ctx.actions.register('authorizeAttachment', actions.authorizeAttachment);
  ctx.actions.register('shareAttachment', actions.shareAttachment);
};
export default plugin;
