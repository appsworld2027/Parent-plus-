// Lane RUD: the few helpers the admin page probe needs.
import type { Page } from '@playwright/test';
export { PASS, sql } from './real';
export const say = (...x: unknown[]) => console.log('>>', ...x.map(v => typeof v === 'string' ? v : JSON.stringify(v)));
export const pic0 = (p: Page, n: string) => p.screenshot({ path: `/tmp/claude-0/s/088294314898/scratchpad/rud/shots/${n}.png` });
