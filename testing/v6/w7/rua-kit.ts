// Lane RUA (round 17, eighth batch): shared steps. Own accounts, starting with rua-.
import type { Browser, Page } from '@playwright/test';
import { PASS, b, onboard, sql } from './real';
export { b, sql, signIn, PASS } from './real';
export { back } from './rtd-kit';
export const D = '/tmp/claude-0/s/088294314898/scratchpad/rua/';
export const mail = (k: string) => `rua-${k}${Date.now().toString(36)}@example.test`;
export const say = (...x: unknown[]) => console.log('>>', ...x.map(v => typeof v === 'string' ? v : JSON.stringify(v)));
export const phone = async (br: Browser) => { const p = await (await br.newContext({ viewport: { width: 390, height: 812 }, timezoneId: 'Asia/Kolkata' })).newPage(); p.setDefaultTimeout(9000); return p; };
export const shot = (p: Page, n: string) => p.screenshot({ path: `${D}${n}.png` });
export const words = async (p: Page, n = 400) => (await p.locator('body').innerText()).replace(/\s*\n\s*/g, ' | ').slice(0, n);
export const each = async (n: string, f: () => Promise<unknown>) => { try { await f(); } catch (e) { say('!!', n, String(e).replace(/\x1b\[\d+m/g, '').slice(0, 330).replace(/\n/g, ' ')); } };
export const academyOf = (m: string) => sql(`select a.id from academies a join auth.users u on u.id=a.owner_id where u.email='${m}'`)[0];
export const home = async (p: Page) => { await p.goto('/'); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(900); };
export const account = async (p: Page, e: string) => { await p.goto('/'); await b(p, /Get started/).click(); await p.getByLabel('Email', { exact: true }).fill(e); await p.getByLabel('Password', { exact: true }).fill(PASS); await p.getByLabel('Confirm password', { exact: true }).fill(PASS); await b(p, 'Create account').click(); await p.getByTestId('v6-profile').waitFor(); };
export const toSchedule = async (p: Page, e: string, name = 'Bela Sen') => { await account(p, e); await p.getByLabel('Name', { exact: true }).fill(name); await p.getByRole('checkbox', { name: 'Drawing & Art', exact: true }).click(); await b(p, 'Continue').click(); await p.getByTestId('v6-academy').waitFor(); await b(p, 'Continue').click(); await p.getByTestId('v6-b_schedule').waitFor(); await p.waitForTimeout(700); };
void onboard;
