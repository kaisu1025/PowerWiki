import type { PowerXIPlugin } from '@powerxi/plugin-sdk';
import { capabilities, recognize, get, cancel } from './actions/ocr';

const plugin: PowerXIPlugin = ctx => {
  ctx.ui.register('web/index.html');
  ctx.actions.register('ocrCapabilities', capabilities);
  ctx.actions.register('recognize', recognize);
  ctx.actions.register('getRecognition', get);
  ctx.actions.register('cancelRecognition', cancel);
};

export default plugin;
