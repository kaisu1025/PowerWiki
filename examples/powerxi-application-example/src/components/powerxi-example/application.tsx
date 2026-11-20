'use client';

import { useEffect, useState } from 'react';
import { PlatformError } from '@powerxi/sdk';
import type { WorkspaceSession } from '@powerxi/contracts/session';
import { platform } from '../../lib/powerxi/platform';
import { authenticationDestination, ssoStartPath } from '../../lib/powerxi/auth';
import { message } from '../../lib/powerxi/ui';
import Chat from './chat';
import PluginCatalog from './plugins';
import styles from './example.module.css';

export default function PowerxiExample() {
  const [me, setMe] = useState<WorkspaceSession | null>(null);
  const [status, setStatus] = useState('正在检查应用会话…');
  const [needsLogin, setNeedsLogin] = useState(false);
  useEffect(() => {
    let active = true;
    platform.me().then(value => { if (active) { setMe(value); setStatus(''); } })
      .catch(error => { if (active) { setNeedsLogin(error instanceof PlatformError && error.status === 401); setStatus(message(error)); } });
    return () => { active = false; };
  }, []);
  return <main className={styles.example}>
    <header><p>PowerXI · 接入应用示例</p><h1>我的智能应用</h1>
      {me ? <p>{me.displayName} · {me.authSource === 'external' ? '企业登录' : '应用用户'} <button onClick={async () => {
        try { location.assign(authenticationDestination(await platform.auth.logout(), location.origin)); }
        catch (error) { setStatus(message(error)); }
      }}>退出登录</button></p> : null}
      <p role="status">{status}</p>
    </header>
    {needsLogin ? <section><h2>登录应用</h2><p><a href="/login">使用平台登录页</a></p>
      <form onSubmit={event => { event.preventDefault(); const data = new FormData(event.currentTarget);
        try { location.assign(ssoStartPath(String(data.get('organization')).trim())); } catch (error) { setStatus(message(error)); }
      }}><label>企业编码<input name="organization" required /></label><button type="submit">企业 SSO 登录</button></form>
    </section> : null}
    {me ? <><Chat key={`${me.productId}:${me.organizationId}:${me.membershipId}`} me={me} /><PluginCatalog /></> : null}
  </main>;
}
