import type { PowerXIPlugin } from '@powerxi/plugin-sdk';
const plugin: PowerXIPlugin = ctx => { ctx.ui.register('web/index.html'); };
export default plugin;
