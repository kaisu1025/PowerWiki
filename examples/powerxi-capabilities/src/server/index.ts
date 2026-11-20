import type { PowerXIPlugin } from '@powerxi/plugin-sdk';
import { context } from './actions/context';
import { start, get, cancel } from './actions/tasks';
import { read, save } from './actions/files';

const plugin: PowerXIPlugin = ctx => {
  ctx.ui.register('web/index.html');
  ctx.actions.register('context', context);
  ctx.actions.register('startTask', start);
  ctx.actions.register('getTask', get);
  ctx.actions.register('cancelTask', cancel);
  ctx.actions.register('readFile', read);
  ctx.actions.register('saveFile', save);
};

export default plugin;
