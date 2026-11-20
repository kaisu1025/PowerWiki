// 本工程的开发和构建配置；PowerXI 读取的插件清单是 plugin.json。
export default {
  serverEntry: 'src/server/audio.ts',
  web: {
    entry: 'src/web/audio/main.ts',
    template: 'src/web/audio/index.html',
  },
  outDir: 'dist',
  dev: { port: 4311 },
  // database.migrations 指定的目录会自动打包。
  files: [] as Array<{ from: string; to: string }>,
};
