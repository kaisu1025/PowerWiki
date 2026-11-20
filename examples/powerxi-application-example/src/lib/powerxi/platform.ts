import { createPlatformClient } from '@powerxi/sdk';
export const platform = createPlatformClient(); // Same-origin workspace session; no API key in the browser.
export type Platform = ReturnType<typeof createPlatformClient>;
