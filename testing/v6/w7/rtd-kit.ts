// Lane RTD: opening, the browser's Back, loading and could-not-load, on the real local services.
import type { Page } from '@playwright/test';
import { b, onboard, sql } from './real';
import { academyOf, at, kids, words } from './rta-kit';
export { academyOf, at, cutter, kids, tab, words } from './rta-kit';
export const OUT = '/tmp/claude-0/s/088294314898/scratchpad/rtd/';
export const API = /:54322\/(rest|auth|functions|storage)\/v1\//;
export const shot = async (p: Page, n: string) => { await p.screenshot({ path: `${OUT}${n}.png` }); };
export const say = (...x: unknown[]) => console.log('>>', ...x.map(v => typeof v === 'string' ? v : JSON.stringify(v)));
export const mail = (k: string) => `rtd-${k}${Date.now().toString(36)}@example.test`;
/** What is on screen: the V6 route, the depth of the app's own history entries, the first words. */
export const now = async (p: Page, n = 90) => { if (!p.url().startsWith('http')) return p.url(); return `[${await p.evaluate(() => [...document.querySelectorAll('[data-testid^=v6-]')].map(e => e.getAttribute('data-testid')).filter(x => !/toast|bottombar|offline/.test(x!)).slice(0, 1).concat(document.querySelector('[data-testid=v6-sheet]') ? ['SHEET'] : []).join(' '))} d${await p.evaluate(() => (history.state as any)?.v6 ?? 0)}] ${await words(p, n)}`; };
/** The browser's own buttons. */
export const back = async (p: Page, ms = 450) => { await p.evaluate(() => { setTimeout(() => history.back()); }); await p.waitForTimeout(ms); };
export const forward = async (p: Page, ms = 450) => { await p.evaluate(() => { setTimeout(() => history.forward()); }); await p.waitForTimeout(ms); };
export const route = (p: Page) => p.evaluate(() => [...document.querySelectorAll('[data-testid^=v6-]')].map(e => e.getAttribute('data-testid')!).filter(x => !/toast|bottombar|offline/.test(x))[0] ?? '-');
/** A coach with one class running now, two children in it. */
export async function coach(p: Page, k: string, name = 'Ananya Rao') {
  const email = mail(k); await onboard(p, { email, name, gender: 'Female', week: 'Mon Tue Wed Thu Fri Sat Sun 4pm Beginners' });
  const a = academyOf(email); kids(a, 'Beginners', ['Aarav', 'Mira S']); const one = at(a, 'Beginners', 10); await p.goto('/'); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(900); return { email, a, one };
}
export const step = async (name: string, f: () => Promise<unknown>) => { try { await f(); } catch (e) { console.log('!!', name, String(e).replace(/\x1b\[\d+m/g, '').split('\n').slice(0, 1).join('').slice(0, 170), String(e).match(/waiting for .*/)?.[0].slice(0, 130) ?? ''); } };
void b; void sql;
