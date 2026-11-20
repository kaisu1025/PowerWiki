// 本工程的开发和构建配置；PowerXI 读取的插件清单是 plugin.json。
export default {
  serverEntry: 'src/server/index.ts',
  web: {
    entry: 'src/web/main.ts',
    template: 'src/web/index.html',
  },
  outDir: 'dist',
  dev: { port: 4311 },
  // 额外的包内文件或目录，例如 { from: 'assets', to: 'assets' }。
  // database.migrations 指定的目录会自动打包，无需在这里重复配置。
  files: [] as Array<{ from: string; to: string }>,
};
