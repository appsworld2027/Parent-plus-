// Lane RUC (ninth batch before its merge): shared steps. Own accounts, starting with ruc-. Local only.
import type { Page } from '@playwright/test';
export { academyOf, account, b, each, home, phone, say, sql, signIn, PASS, words } from './rua-kit';
export const D = '/tmp/claude-0/s/088294314898/scratchpad/ruc/';
export const mail = (k: string) => `ruc-${k}${Date.now().toString(36)}@example.test`;
export const shot2 = (p: Page, n: string) => p.screenshot({ path: `${D}shots/${n}.png` });
export const said = async (p: Page) => (await p.getByTestId('v6-toast').allInnerTexts()).join('/');
