// 本工程的开发和构建配置；PowerXI 读取的插件清单是 plugin.json。
export default {
  serverEntry: 'src/server/ocr.ts',
  web: {
    entry: 'src/web/ocr/main.ts',
    template: 'src/web/ocr/index.html',
  },
  outDir: 'dist',
  dev: { port: 4311 },
  // database.migrations 指定的目录会自动打包。
  files: [] as Array<{ from: string; to: string }>,
};
