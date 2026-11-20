import { connectPlugin } from '@powerxi/plugin-sdk/browser';
import '../styles.css';
const button = document.querySelector<HTMLButtonElement>('button')!;
const text = document.querySelector<HTMLTextAreaElement>('textarea')!;
const status = document.querySelector<HTMLElement>('[role="status"]')!;
try {
  const api = await connectPlugin();
  button.disabled = api.readOnly;
  status.textContent = api.readOnly ? '归档页面只读。' : '点击按钮，在父容器选择 WAV 并确认转写文字。';
  button.addEventListener('click', async () => {
    button.disabled = true;
    try {
      const result = await api.call<{ text: string }>('audio.open');
      text.value = result.text; status.textContent = result.text ? '已填入确认后的文字，可继续编辑。' : '已取消，未提交文字。';
    } catch (error) { status.textContent = error instanceof Error ? error.message : '语音调用失败。'; }
    finally { button.disabled = api.readOnly; }
  });
} catch (error) { status.textContent = error instanceof Error ? error.message : '连接失败。'; }
