'use client';

import { useEffect, useRef, useState } from 'react';
import { platform } from '../../lib/powerxi/platform';
import { mountPlugin } from '../../lib/powerxi/plugins/host';
import { message } from '../../lib/powerxi/ui';

type Apps = Awaited<ReturnType<typeof platform.plugins.list>>['apps'];
type Launch = Awaited<ReturnType<typeof platform.plugins.open>>['launch'];

function PluginFrame({ launch }: { launch: Launch }) {
  const container = useRef<HTMLDivElement>(null), status = useRef<HTMLParagraphElement>(null);
  const [settings, setSettings] = useState(() => JSON.stringify(launch.settings, null, 2));
  const [revision, setRevision] = useState(launch.revision);
  const [saving, setSaving] = useState(false), [conflict, setConflict] = useState(false);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    try { return mountPlugin(platform, launch, container.current!, status.current!); }
    catch (error) { status.current!.textContent = message(error); }
  }, [launch]);
  return <div><h3>{launch.name}</h3><div ref={container} /><p ref={status} role="status" />
    <form onSubmit={async event => { event.preventDefault(); if (saving || conflict || launch.readOnly) return; setSaving(true);
      try {
        const value = JSON.parse(settings);
        if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('设置必须为 JSON 对象。');
        const result = await platform.plugins.settings(launch.appId, revision, value);
        setSettings(JSON.stringify(result.settings, null, 2));
        setRevision(result.revision); setNotice('已保存。重新打开插件读取新设置。');
      } catch (error) { setConflict(true); setNotice(`${message(error)} 重新打开并核对设置后再提交。`); }
      finally { setSaving(false); }
    }}><label>个人设置（JSON）<textarea value={settings} onChange={event => setSettings(event.target.value)} /></label>
      <details><summary>设置字段说明</summary><pre>{JSON.stringify(launch.settingsSchema, null, 2)}</pre></details>
      <button disabled={launch.readOnly || saving || conflict}>保存个人设置</button><p role="status">{notice}</p>
    </form></div>;
}

export default function PluginCatalog() {
  const [apps, setApps] = useState<Apps>([]), [launch, setLaunch] = useState<Launch | null>(null);
  const [status, setStatus] = useState(''), [busy, setBusy] = useState(false);
  const locked = useRef(false), generation = useRef(0);
  useEffect(() => {
    let active = true;
    platform.plugins.list().then(result => { if (active) setApps(result.apps); }).catch(error => { if (active) setStatus(message(error)); });
    return () => { active = false; generation.current++; };
  }, []);
  async function work(action: () => Promise<void>) {
    if (locked.current) return; locked.current = true; setBusy(true);
    try { await action(); } catch (error) { setStatus(message(error)); }
    finally { locked.current = false; setBusy(false); }
  }
  return <section><h2>智能应用</h2>
    <button disabled={busy} onClick={() => void work(async () => setApps((await platform.plugins.list()).apps))}>刷新应用目录</button>
    <button onClick={() => { generation.current++; setLaunch(null); setStatus('已关闭页面，后台任务未自动取消。'); }}>关闭插件</button>
    {apps.map(app => <article key={app.id}><h3>{app.name}</h3><p>{app.description}</p>
      <button disabled={busy} onClick={() => void work(async () => {
        const token = ++generation.current; setLaunch(null);
        const { launch: result } = await platform.plugins.open(app.id);
        if (token === generation.current) { setLaunch(result); setStatus(result.readOnly ? '以只读方式打开。' : '已打开插件。'); }
      })}>打开</button>
    </article>)}<p role="status">{status}</p>{launch ? <PluginFrame key={`${launch.appId}:${launch.releaseId}`} launch={launch} /> : null}
  </section>;
}
