// Lane RTP, round 11: shared helpers of the rtp10-* probes. Real local stack only.
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import type { Browser, Page } from '@playwright/test';
import { b, PASS, sql, watch } from './real';
const R = '/tmp/claude-0/s/088294314898/scratchpad/', F = R + 'rtp10/state.json';
export const S = R + 'shots/rtp10/';
export const st = (): Record<string, string> => existsSync(F) ? JSON.parse(readFileSync(F, 'utf8')) : {};
export const keep = (x: Record<string, string>) => writeFileSync(F, JSON.stringify({ ...st(), ...x }, null, 1));
export const say = (...a: unknown[]) => { const t = a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' '); console.log(t.slice(0, 1400)); appendFileSync(`${R}rtp10/log.txt`, t + '\n'); };
export const phone = async (br: Browser, more = {}) => { const p = await (await br.newContext({ viewport: { width: 390, height: 812 }, ignoreHTTPSErrors: true, timezoneId: 'Asia/Kolkata', ...more })).newPage(); p.setDefaultTimeout(9000); return p; };
export const text = async (p: Page) => (await p.locator('body').innerText()).replace(/\s*\n\s*/g, ' | ').replace(/ \| 🏠.*/, '');
export const steps = (p: Page, pre: string, len = 700) => { const log = watch(p); return async (x: string, f: () => Promise<unknown> = async () => {}, wait = 1100, full = false) => {
  try { await f(); } catch (e) { say('!!', x, String(e).split('\n')[0].slice(0, 160), String(e).match(/waiting for .*/)?.[0].slice(0, 130) ?? ''); }
  await p.waitForTimeout(wait); await p.screenshot({ path: `${S}${pre}-${x}.png`, fullPage: full }); say(`## ${pre}-${x}: ${(await text(p)).slice(0, len)}`); if (log.length) say('   E:', [...new Set(log.splice(0))].join(' || ').slice(0, 300)); }; };
export const home = async (p: Page) => { await p.goto('/'); await p.getByTestId('v6-today').waitFor({ timeout: 25000 }); await p.waitForTimeout(1300); };
export const menu = async (p: Page, x: string | RegExp) => { await home(p); await b(p, 'Menu').first().click(); await p.waitForTimeout(400); await b(p, x).last().click(); };
export const door = async (p: Page, x: RegExp) => { await menu(p, /Growth/); await p.waitForTimeout(1300); await b(p, x).first().click(); };
export const buttons = async (p: Page) => (await p.locator('button,[role=button],[role=radio],[role=checkbox],a,input,textarea').evaluateAll(e => e.map(x => x.getAttribute('aria-label') || x.textContent))).join(' · ');
export const ac = (mail: string) => sql(`select a.id from academies a join auth.users u on u.id=a.owner_id where u.email='${mail}'`)[0];
/** Welcome to Today with any subject; the four drawn ones stand on the profile, the others behind + Other. */
export async function join(p: Page, mail: string, name: string, subject: string, gender: string, week: string | null, each: (n: string) => Promise<unknown> = async () => {}) {
  await p.goto('/'); await b(p, /Get started/).click(); await p.getByLabel('Email', { exact: true }).fill(mail); await p.getByLabel('Password', { exact: true }).fill(PASS); await p.getByLabel('Confirm password', { exact: true }).fill(PASS); await b(p, 'Create account').click(); await p.getByTestId('v6-profile').waitFor({ timeout: 25000 });
  await p.getByLabel('Name', { exact: true }).fill(name); const own = p.getByRole('checkbox', { name: subject, exact: true });
  if (await own.count()) await own.click(); else { await b(p, /Other/).first().click(); await p.waitForTimeout(500); await p.locator('input:visible').last().fill(subject); await p.waitForTimeout(500); await p.getByText(subject, { exact: true }).last().click(); await p.waitForTimeout(400); if (await b(p, /^(Done|Add|Use)/).count()) await b(p, /^(Done|Add|Use)/).first().click(); }
  await p.getByRole('radio', { name: gender, exact: true }).or(b(p, gender)).first().click(); await each('profile'); await b(p, 'Continue').click(); await p.getByTestId('v6-academy').waitFor(); await each('academy'); await b(p, 'Continue').click(); await p.getByTestId('v6-b_schedule').waitFor();
  if (week === null) { await b(p, 'I’ll add this later').click(); await p.getByTestId('v6-today').waitFor(); return; }
  await b(p, '⌨ Text').click(); await p.getByLabel('Your schedule', { exact: true }).fill(week); await b(p, 'Read my schedule').click(); await p.getByTestId('v6-b_review').waitFor(); await each('week'); await b(p, 'Confirm my week').click(); await b(p, /profile is ready/).click({ timeout: 25000 }); await p.waitForTimeout(700); await each('profprev');
  await b(p, /Looks good/).click(); await b(p, 'Continue to Today').click(); await p.getByTestId('v6-today').waitFor({ timeout: 25000 }); await p.waitForTimeout(1200);
}
