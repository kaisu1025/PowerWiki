import { button, details, node } from '../ui';
type Run = { runId: string; approval?: Approval; approvals?: Approval[]; answeredToolCallIds?: string[] };
export type Approval = { toolCallId: string; toolName: string; args: unknown };
export function pendingApprovals(run: Run) {
  return (run.approvals ?? (run.approval ? [run.approval] : [])).filter(item => !run.answeredToolCallIds?.includes(item.toolCallId));
}
export function assertCurrentApproval(run: Run | undefined, presented: Approval) {
  const current = run && pendingApprovals(run).find(item => item.toolCallId === presented.toolCallId);
  if (!current || current.toolName !== presented.toolName || JSON.stringify(current.args) !== JSON.stringify(presented.args)) throw new Error('审批已变化，请刷新后重新核对。');
}
export function renderApprovals(run: Run, submit: (approval: Approval, approved: boolean) => Promise<unknown>, status: HTMLElement) {
  const container = node('div');
  for (const approval of pendingApprovals(run)) {
    const card = node('fieldset'); const args=details('查看本次操作参数', approval.args);args.open=true;
    card.append(node('h4', `待审批：${approval.toolName}`), args);
    const decision = async (approved: boolean) => {
      card.disabled = true;
      try { await submit(approval, approved); } catch (error) { card.querySelectorAll('button').forEach(item => item.disabled = true); throw error; }
    };
    card.append(button('同意本次操作', () => decision(true), status), button('拒绝本次操作', () => decision(false), status)); container.append(card);
  } return container;
}
