export function node<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string) {
  const result = document.createElement(tag); if (text !== undefined) result.textContent = text; return result;
}
export const message = (error: unknown) => error instanceof Error ? error.message : '操作失败。';
export function button(text: string, work: () => Promise<unknown>, status: HTMLElement) {
  const result = node('button', text); result.type = 'button';
  result.addEventListener('click', async () => {
    result.disabled = true;
    try { await work(); } catch (error) { status.textContent = `${message(error)} 请刷新核对当前状态；未自动重试。`; }
    finally { if (result.isConnected) result.disabled = false; }
  }); return result;
}
export function details(title: string, value: unknown) {
  const result = node('details'); result.append(node('summary', title), node('pre', JSON.stringify(value, null, 2))); return result;
}
