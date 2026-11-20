import type { MemberSopResume } from '@powerxi/sdk';
import type { Platform } from '../platform';
import { assertCurrentApproval, type Approval } from './approvals';
export async function approvePluginTask(platform: Platform, appId: string, taskId: string, runId: string, approval: Approval, approved: boolean) {
  const current = await platform.plugins.tasks.get(appId,taskId);
  const run = current.runs.find(item => item.runId === runId);
  if (run?.runId !== runId) throw new Error('原运行已变化，请刷新任务。');
  assertCurrentApproval(run,approval);
  return platform.plugins.tasks.approve(appId,taskId,{runId,toolCallId:approval.toolCallId,approved});
}
export async function resumePluginSop(platform: Platform, appId: string, taskId: string, presented: { runId: string; interactionId: string }, resumeData: MemberSopResume['resumeData']) {
  const current = await platform.plugins.tasks.get(appId,taskId), workflow=current.sopRuns.find(item => item.runId === presented.runId);
  if (!workflow?.canResume || workflow.runId!==presented.runId || workflow.interaction?.id!==presented.interactionId) throw new Error(workflow?.blockedReason ?? '原交互已过期，请刷新并重新核对。');
  if (workflow.interaction.payload.kind!==resumeData.kind) throw new Error('交互类型已变化，请刷新。');
  return platform.plugins.tasks.resume(appId,taskId,{...presented,resumeData});
}
