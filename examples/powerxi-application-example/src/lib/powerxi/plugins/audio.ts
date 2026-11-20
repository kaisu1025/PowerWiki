// Copy to the trusted parent application. Never run inside the plugin iframe.
// Structural types avoid adding the application SDK to the plugin's dependencies.
type AudioClient = { plugins: { audio: {
  capabilities(appId: string, releaseId: string, options?: { signal?: AbortSignal }): Promise<{ enabled: boolean; streaming: boolean }>;
  transcribe(appId: string, releaseId: string, wav: Blob, options?: { signal?: AbortSignal }): Promise<{ text: string }>;
} } };
type Launch = { appId: string; releaseId: string; readOnly: boolean; signal?: AbortSignal };

export function createAudioOpen(platform: AudioClient, launch: Launch) {
  let active = false;
  return async (): Promise<{ text: string }> => {
    if (launch.readOnly) throw new Error('只读页面不能发起语音转写。');
    if (active) throw new Error('请先完成当前语音输入。');
    active = true;
    const controller = new AbortController(), dialog = document.createElement('dialog');
    const label = document.createElement('label'), file = document.createElement('input');
    label.textContent = '16 kHz 单声道 PCM WAV（最长 180 秒）';
    file.type = 'file'; file.accept = '.wav,audio/wav'; label.append(file);
    const transcribe = document.createElement('button'), confirm = document.createElement('button'), cancel = document.createElement('button');
    transcribe.textContent = '转写'; confirm.textContent = '确认使用文字'; cancel.textContent = '取消'; confirm.disabled = true;
    const resultLabel = document.createElement('label'), result = document.createElement('textarea'), status = document.createElement('p');
    resultLabel.textContent = '核对或修改转写文字'; resultLabel.append(result); status.setAttribute('role', 'status');
    dialog.append(label, transcribe, resultLabel, confirm, cancel, status);
    let settle!: (value: { text: string }) => void, fail!: (error: unknown) => void;
    const answer = new Promise<{ text: string }>((resolve, reject) => { settle = resolve; fail = reject; });
    const timeout = setTimeout(() => fail(new Error('语音输入超时，请重新打开。')), 240_000);
    const abort = () => fail(launch.signal?.reason ?? new Error('页面已关闭。'));
    try {
      if (launch.signal?.aborted) throw launch.signal.reason;
      launch.signal?.addEventListener('abort', abort, { once: true });
      document.body.append(dialog); dialog.showModal();
      file.addEventListener('change', () => { result.value = ''; confirm.disabled = true; });
      transcribe.addEventListener('click', async () => {
        const wav = file.files?.[0];
        if (!wav || !wav.size || wav.size > 44 + 16_000 * 2 * 180) { status.textContent = '请选择有效的 WAV 文件。'; return; }
        file.disabled = true; transcribe.disabled = true; confirm.disabled = true; status.textContent = '正在转写…';
        try {
          const caps = await platform.plugins.audio.capabilities(launch.appId, launch.releaseId, { signal: controller.signal });
          if (!caps.enabled) throw new Error('平台尚未配置可用的语音模型。');
          const response = await platform.plugins.audio.transcribe(launch.appId, launch.releaseId, wav, { signal: controller.signal });
          result.value = response.text; confirm.disabled = false; status.textContent = '请核对文字后确认。';
        } catch (error) { status.textContent = error instanceof Error ? error.message : '转写失败。'; }
        finally { file.disabled = false; transcribe.disabled = false; }
      });
      confirm.addEventListener('click', () => settle({ text: result.value }));
      cancel.addEventListener('click', () => settle({ text: '' }));
      dialog.addEventListener('cancel', event => { event.preventDefault(); settle({ text: '' }); });
      return await answer;
    } finally {
      clearTimeout(timeout); controller.abort(); launch.signal?.removeEventListener('abort', abort);
      dialog.close(); dialog.remove(); active = false;
    }
  };
}
