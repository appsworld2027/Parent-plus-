// Lane RTO (round 11): shared helpers. Own accounts, starting with rto-.
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import type { Browser, Page } from '@playwright/test';
import { b, onboard, sql } from './real';
export const R = '/tmp/claude-0/s/088294314898/scratchpad/', F = R + 'rto/state.json';
export const st = (): Record<string, string> => existsSync(F) ? JSON.parse(readFileSync(F, 'utf8')) : {};
export const keep = (x: Record<string, string>) => writeFileSync(F, JSON.stringify({ ...st(), ...x }, null, 1));
export const say = (f: string, ...a: unknown[]) => { const t = a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' '); console.log(t.slice(0, 420)); appendFileSync(`${R}rto/${f}.txt`, t + '\n'); };
export const phone = async (br: Browser) => { const p = await (await br.newContext({ viewport: { width: 390, height: 812 } })).newPage(); p.setDefaultTimeout(9000); return p; };
export const shot = (p: Page, n: string, full = false) => p.screenshot({ path: `${R}shots/rto/${n}.png`, fullPage: full });
export const words = async (p: Page) => (await p.locator('body').innerText()).replace(/\s*\n\s*/g, ' | ').replace(/ \| 🏠.*/, '');
export const home = async (p: Page) => { await p.goto('/'); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(900); };
export const academyOf = (mail: string) => sql(`select a.id from academies a join auth.users u on u.id=a.owner_id where u.email='${mail}'`)[0];
export const userOf = (mail: string) => sql(`select id from auth.users where email='${mail}'`)[0];
export const saved = (mail: string) => sql(`select item_id,state from coach_saved_items where user_id='${userOf(mail)}' order by 1`).join(' ; ').replace(/\t/g, '=');
const WIDE = ['Drawing & Art', 'Football', 'Gymnastics'];
export async function make(p: Page, key: string, subjects: string[], week = 'Mon 4pm Beginners') {
  const email = `rto-${key}-${Date.now().toString(36)}@example.test`;
  await onboard(p, { email, name: 'Ananya Rao', gender: 'Female', subjects: [], week }, async n => { if (n === 'profile') for (const s of subjects) { if (!WIDE.includes(s) && !await p.getByRole('checkbox', { name: s, exact: true }).count()) await p.getByText('+ Other').click(); await p.getByRole('checkbox', { name: new RegExp('^' + s) }).first().click(); } });
  keep({ [key]: email }); return email;
}
export const ideas = async (p: Page) => { await b(p, /Explore Class Activities/).first().click(); await p.waitForTimeout(1300); };
export const enter = async (p: Page, email: string) => { const { signIn } = await import('./real'); await signIn(p, email); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(900); };
