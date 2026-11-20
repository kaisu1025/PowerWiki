'use client';
import type { ReactNode } from 'react';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport, type InferUITool, type Tool, type UIMessage } from 'ai';
import { type AIChatClientData, AIChatProvider, AIChatSearch } from '@fumadocs/ai-chat';

export { AIChatPanel, AIChatTrigger, useAIChat } from '@fumadocs/ai-chat';

export type SearchTool = Tool<
  { query: string; limit: number },
  { doc: { url: string; title: string; content: string } }[]
>;

export type ChatUIMessage = UIMessage<
  never,
  { client: AIChatClientData },
  { search: InferUITool<SearchTool> }
>;

export function AIChat({ children }: { children: ReactNode }) {
  const chat = useChat<ChatUIMessage>({
    id: 'search',
    throttle: 40,
    transport: new DefaultChatTransport({
      api: '/api/chat',
    }),
  });

  return (
    <AIChatProvider chat={chat} renderPart={renderPart} description="根据帮助文档回答问题，并提供来源链接。" suggestions={['总结本页内容', '如何开始使用 PowerXI？', '如何开发代码插件？']}>
      {children}
    </AIChatProvider>
  );
}

function renderPart(part: ChatUIMessage['parts'][number], live: boolean) {
  if (part.type === 'tool-search') return <AIChatSearch part={part} live={live} />;
}

