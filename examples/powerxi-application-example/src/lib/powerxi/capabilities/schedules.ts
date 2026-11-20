import type { Platform } from './types';

export function createPausedSchedule(platform: Platform) {
  return platform.schedules.create({
    name: '平台能力验证', description: '只回复“定时任务调用成功”，不调用外部写入工具。',
    cron: '0 9 * * *', timezone: 'Asia/Shanghai', scheduleLabel: '每天 09:00',
    enabled: false, maxRuns: 1, metadata: { source: 'capability-demo' },
    executionScope: null, sopId: null, files: [],
  });
}

// Bind each operation to a separate user action; these functions do not run on import.
export const listSchedules = (platform: Platform) => platform.schedules.list();
export const enableSchedule = (platform: Platform, id: string) => platform.schedules.pause(id, false);
export const triggerSchedule = (platform: Platform, id: string) => platform.schedules.run(id);
export const readRuns = (platform: Platform, id: string) => platform.schedules.runs(id);
export const readResults = (platform: Platform, id: string, fileRunId?: string) => platform.schedules.results(id, fileRunId);
export const pauseSchedule = (platform: Platform, id: string) => platform.schedules.pause(id, true);
export const deleteSchedule = (platform: Platform, id: string) => platform.schedules.delete(id);
