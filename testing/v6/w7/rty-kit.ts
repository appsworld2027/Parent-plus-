// Lane RTY round 16: shared steps. Own accounts, starting with rty-.
import type { Browser, Page } from '@playwright/test';
import { b, onboard, sql } from './real';
import { academyOf, home, phone as open, words } from './rto-kit';
export { b, signIn, sql } from './real';
export { academyOf, home, userOf, words } from './rto-kit';
export const D = '/tmp/claude-0/s/088294314898/scratchpad/rty/';
export const say = (...x: unknown[]) => console.log('>>', ...x.map(v => typeof v === 'string' ? v : JSON.stringify(v)));
export const phone = async (br: Browser) => { const p = await open(br); p.setDefaultTimeout(6000); return p; };
export const shot = (p: Page, n: string) => p.screenshot({ path: `${D}${n}.png` });
export const each = async (n: string, f: () => Promise<unknown>) => { try { await f(); } catch (e) { say('!!', n, String(e).slice(0, 200).replace(/\n/g, ' ')); } };
export async function coach(p: Page, key: string, week: string, subject = 'Drawing & Art') { const email = `rty-${key}-${Date.now().toString(36)}@example.test`; await onboard(p, { email, name: 'Ananya Rao', gender: 'Female', subjects: [], week }, async n => { if (n === 'profile') { if (!await p.getByRole('checkbox', { name: subject, exact: true }).count()) await p.getByText('+ Other').click(); await p.getByRole('checkbox', { name: new RegExp('^' + subject) }).first().click(); } }); return { email, ac: academyOf(email) }; }
export const approve = async (p: Page) => { await home(p); await b(p, /Pick a course|Match a course|^Explore →$|awaits?|Week \d of/).first().click(); await p.waitForTimeout(1300); await b(p, /Use this course/).first().click(); await b(p, /Approve and use it/).click(); await p.waitForTimeout(1500); };
export const classes = async (p: Page, day?: string) => { await home(p); await b(p, /Classes$/).last().click(); await p.waitForTimeout(1200); if (day) { await b(p, new RegExp('^' + day)).first().click(); await p.waitForTimeout(500); } };
export const openClass = async (p: Page, day?: string) => { await classes(p, day); await b(p, /^Open /).first().click(); await p.waitForTimeout(1300); };
export const plans = (ac: string) => sql(`select to_char(s.starts_at at time zone 'Asia/Kolkata','DD HH24:MI'), sp.version, sp.plan->>'title', coalesce(sp.plan->>'own','-') from session_plans sp join class_sessions s on s.id=sp.session_id where s.academy_id='${ac}' order by s.starts_at`).map(x => x.replace(/\t/g, ' ; '));
export const when = (ac: string) => sql(`select to_char(starts_at at time zone 'Asia/Kolkata','Dy DD HH24:MI') from class_sessions where academy_id='${ac}' order by starts_at limit 9`).join(', ');
void words;
