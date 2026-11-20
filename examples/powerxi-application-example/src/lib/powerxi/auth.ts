import type { AuthenticationResult } from '@powerxi/sdk';

export function ssoStartPath(code: string) {
  if (!/^[a-z][a-z0-9-]{1,63}$/.test(code)) throw new Error('请输入后台提供的企业编码。');
  return `/auth/start?${new URLSearchParams({ organization: code })}`;
}

export function authenticationDestination(result: AuthenticationResult, origin: string) {
  const url = new URL(result.redirectTo, origin);
  if (url.origin !== origin || !result.redirectTo.startsWith('/') || result.redirectTo.startsWith('//')) {
    throw new Error('登录返回地址无效。');
  }
  return url.pathname + url.search + url.hash;
}
