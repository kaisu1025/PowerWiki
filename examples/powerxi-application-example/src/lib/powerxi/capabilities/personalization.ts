import type { Platform } from './types';

export const preferenceNamespace = 'capability-demo';

export function readMemory(platform: Platform) {
  return platform.getMemory().read();
}

// Call only after the user confirms the entire new memory value.
export function saveMemory(platform: Platform, responsePreferences: string[], stableWorkContext: string[]) {
  return platform.getMemory().save({ version: 1, responsePreferences, stableWorkContext });
}

export function clearMemory(platform: Platform) {
  return platform.getMemory().clear();
}

export function readPreferences(platform: Platform) {
  return platform.preferences.read(preferenceNamespace);
}

// Pass the revision displayed with the form. On 409, reload and let the user reconcile edits.
export function savePreferences(platform: Platform, revision: number, compact: boolean, currentValue: Record<string, unknown> = {}) {
  return platform.preferences.write({ namespace: preferenceNamespace, revision, value: { ...currentValue, compact } });
}
