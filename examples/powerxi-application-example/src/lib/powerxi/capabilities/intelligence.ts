import type { Platform } from './types';

export async function generateText(platform: Platform, prompt: string, threadId = crypto.randomUUID()) {
  return platform.getAgent().generate(prompt, { memory: { thread: threadId } });
}
export async function searchKnowledge(platform: Platform, query: string) {
  const bases = await platform.knowledge.list();
  if (!bases.length) return null;
  return platform.knowledge.search({ knowledgeBaseIds: [bases[0].id], query });
}
export async function recognizeFile(platform: Platform, file: File) {
  const { file: uploaded } = await platform.getWorkspace().files.upload(crypto.randomUUID(), file);
  return platform.ocr.recognize({ requestId: crypto.randomUUID(), file: { threadId: uploaded.threadId, id: uploaded.id } });
}
