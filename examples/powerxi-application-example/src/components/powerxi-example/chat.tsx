'use client';

import { useEffect, useRef, useState } from 'react';
import type { ChatHistoryPage } from '@powerxi/sdk';
import type { WorkspaceSession } from '@powerxi/contracts/session';
import type { AgentChatRun } from '@powerxi/contracts/schemas/chat';
import type { SavedChat } from '@powerxi/contracts/schemas/conversations';
import { platform } from '../../lib/powerxi/platform';
import { message } from '../../lib/powerxi/ui';
import { consumeEvents } from '../../lib/powerxi/chat/sse';
import { assertCurrentApproval, pendingApprovals } from '../../lib/powerxi/interactions/approvals';

export default function Chat({ me }: { me: WorkspaceSession }) {
  const cacheKey = `powerxi-example:${me.productId}:${me.organizationId}:${me.membershipId}:thread`;
  const [threadId, setThreadId] = useState('');
  const [chats, setChats] = useState<SavedChat[]>([]);
  const [history, setHistory] = useState<ChatHistoryPage | null>(null);
  const [prompt, setPrompt] = useState('');
  const [preview, setPreview] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [currentRunId, setCurrentRunId] = useState<string>();
  const observer = useRef<AbortController | null>(null);
  const locked = useRef(false);
  const current = history?.activeAgentRun ?? history?.agentRuns[0];

  useEffect(() => {
    const saved = localStorage.getItem(cacheKey);
    setThreadId(saved && /^[0-9a-f-]{36}$/i.test(saved) ? saved : crypto.randomUUID());
    return () => { observer.current?.abort(); };
  }, [cacheKey]);

  useEffect(() => {
    if (!threadId) return;
    const controller = new AbortController();
    const { signal } = controller;
    setLoading(true); setHistory(null); setPreview('');
    Promise.all([platform.getMemoryThread({ threadId }).page(undefined, { signal }), platform.conversations.list({ signal })])
      .then(([record, list]) => { if (!signal.aborted) { setHistory(record); setChats(list.chats); } })
      .catch(error => { if (!signal.aborted) setStatus(message(error)); })
      .finally(() => { if (!signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [threadId]);

  async function refresh() {
    const [record, list] = await Promise.all([platform.getMemoryThread({ threadId }).page(), platform.conversations.list()]);
    setHistory(record); setChats(list.chats);
  }

  async function stream(open: (signal: AbortSignal) => Promise<Response>) {
    if (locked.current || loading) return;
    locked.current = true; setBusy(true); setPreview(''); setCurrentRunId(undefined);
    const controller = new AbortController(); observer.current = controller;
    const texts = new Map<string, string>();
    try {
      const result = await consumeEvents(await open(controller.signal), event => {
        if (event.type === 'message-metadata') {
          const metadata = event.messageMetadata as { run?: { runId?: string } } | undefined;
          if (metadata?.run?.runId) setCurrentRunId(metadata.run.runId);
        }
        if (event.type === 'text-delta' && typeof event.delta === 'string') {
          const id = String(event.id); texts.set(id, (texts.get(id) ?? '') + event.delta);
          setPreview([...texts.values()].join('\n'));
        }
      }, controller.signal);
      setStatus(result.finished ? '本次观察结束。' : '连接已结束，请核对原运行状态。');
    } catch (error) {
      setStatus(controller.signal.aborted ? '已停止观察，后台未自动取消。' : `${message(error)} 请刷新原对话核对状态。`);
    } finally {
      observer.current = null; setCurrentRunId(undefined);
      await refresh().catch(error => setStatus(message(error)));
      locked.current = false; setBusy(false);
    }
  }

  async function act(work: () => Promise<unknown>) {
    if (locked.current) return;
    locked.current = true; setBusy(true);
    try { await work(); await refresh(); }
    catch (error) { setStatus(`${message(error)} 请刷新核对，未自动重试。`); }
    finally { locked.current = false; setBusy(false); }
  }

  function send() {
    const text = prompt.trim(); if (!text) return;
    if (current && ['running', 'suspended', 'orphaned'].includes(current.status)) {
      setStatus('原运行尚未结束，请先观察或处理原运行。'); return;
    }
    void stream(async signal => {
      const response = await platform.getAgent().stream(text, { memory: { thread: threadId } }, { signal });
      setPrompt(''); localStorage.setItem(cacheKey, threadId);
      const previous = chats.find(chat => chat.id === threadId), now = new Date().toISOString();
      try { await platform.conversations.save({ id: threadId, title: previous?.title ?? text.slice(0, 40), createdAt: previous?.createdAt ?? now, updatedAt: now }); }
      catch { setStatus(`消息已发送，对话列表保存未确认，请保留 ID ${threadId}，不要重发。`); }
      return response;
    });
  }

  async function loadEarlier() {
    if (!history?.nextPage || locked.current || loading) return;
    const cursor = history.nextPage;
    locked.current = true;
    setBusy(true);
    try {
      const earlier = await platform.getMemoryThread({ threadId }).page(cursor);
      setHistory(current => {
        if (current?.nextPage !== cursor) return current;
        const shown = new Set(current.messages.map(item => item.id));
        const messages = earlier.messages.filter(item => !shown.has(item.id));
        return { ...current, messages: [...messages, ...current.messages], nextPage: earlier.nextPage };
      });
    } catch (error) {
      setStatus(message(error));
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  async function latestRun(original: AgentChatRun) {
    const record = await platform.getMemoryThread({ threadId }).page();
    const latest = record.activeAgentRun ?? record.agentRuns[0];
    if (!latest || latest.runId !== original.runId) throw new Error('原运行已变化，请刷新。');
    return latest;
  }

  return <section><h2>对话</h2>
    <label>历史对话<select value={threadId} disabled={busy || loading} onChange={event => { localStorage.setItem(cacheKey, event.target.value); setThreadId(event.target.value); }}>
      {!chats.some(chat => chat.id === threadId) ? <option value={threadId}>新对话</option> : null}
      {chats.map(chat => <option key={chat.id} value={chat.id}>{chat.title}</option>)}
    </select></label>
    <button disabled={busy || loading} onClick={() => { const id = crypto.randomUUID(); localStorage.setItem(cacheKey, id); setThreadId(id); }}>新建对话</button>
    <button disabled={busy || loading} onClick={() => void act(async () => {})}>刷新平台记录</button>
    {history?.nextPage ? <button disabled={busy || loading} onClick={() => void loadEarlier()}>加载较早消息</button> : null}
    <div>{history?.messages.map(item => <article key={item.id}><h3>{item.role === 'user' ? '你' : '助手'}</h3>
      {item.parts.map((part, i) => part.type === 'text' ? <p key={i}>{part.text}</p> : <details key={i}><summary>{part.type}</summary><pre>{JSON.stringify(part, null, 2)}</pre></details>)}
    </article>)}</div>
    {preview ? <div><h3>本次流式预览</h3><pre>{preview}</pre></div> : null}
    {current ? <div><p>运行 {current.runId} · {current.status}</p>
      <button disabled={busy || loading} onClick={() => void stream(signal => platform.runs.observe({ threadId, runId: current.runId }, { signal }))}>观察原运行</button>
      <button disabled={busy || loading} onClick={() => void act(() => platform.runs.cancel({ threadId, runId: current.runId }))}>取消后台运行</button>
      {current.recoverable ? <button disabled={busy || loading} onClick={() => void stream(async signal => {
        if (!(await latestRun(current)).recoverable) throw new Error('当前不允许恢复。');
        return platform.runs.recover({ threadId, runId: current.runId }, { signal });
      })}>明确恢复原运行</button> : null}
      {current.recoveryBlockedReason ? <p>{current.recoveryBlockedReason}</p> : null}
      {pendingApprovals(current).map(approval => <fieldset key={approval.toolCallId} disabled={busy || loading}><legend>工具审批：{approval.toolName}</legend>
        <pre>{JSON.stringify(approval.args, null, 2)}</pre>{[true, false].map(approved => <button key={String(approved)} onClick={() => void stream(async signal => {
          assertCurrentApproval(await latestRun(current), approval);
          return platform.chat.stream({ action: 'approve-tool', threadId, runId: current.runId, toolCallId: approval.toolCallId, approved }, { signal });
        })}>{approved ? '批准本次调用' : '拒绝本次调用'}</button>)}
      </fieldset>)}
    </div> : null}
    <form onSubmit={event => { event.preventDefault(); send(); }}><label>消息<textarea value={prompt} onChange={event => setPrompt(event.target.value)} maxLength={20000} required /></label>
      <button type="submit" disabled={busy || loading || !threadId}>发送</button>
      <button type="button" disabled={!busy} onClick={() => observer.current?.abort()}>停止观察</button>
      <button type="button" disabled={!currentRunId} onClick={async () => {
        if (!currentRunId) return;
        try { await platform.runs.cancel({ threadId, runId: currentRunId }); setStatus('已请求取消，请核对平台记录。'); }
        catch (error) { setStatus(message(error)); }
      }}>取消当前后台运行</button>
    </form><p role="status">{status}</p>
  </section>;
}
