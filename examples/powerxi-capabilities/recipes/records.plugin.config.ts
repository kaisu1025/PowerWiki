export default {
  serverEntry: 'src/server/records.ts',
  web: { entry: 'src/web/records/main.ts', template: 'src/web/records/index.html' },
  outDir: 'dist', dev: { port: 4311 }, files: [] as Array<{ from: string; to: string }>,
};
