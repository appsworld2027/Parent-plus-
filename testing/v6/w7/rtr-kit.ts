// Lane RTR (from rtn): retest round 10: reading offline, repaired defects, dates, on the real local services.
import type { Page } from '@playwright/test';
import { b, onboard, sql } from './real';
import { academyOf, at, kids, words } from './rta-kit';
export { academyOf, at, cutter, kept, kids, marks, openAtt, tab, words } from './rta-kit';
export { API, back, now, route, step } from './rtd-kit';
export const OUT = '/tmp/claude-0/s/088294314898/scratchpad/rtr/';
export const shot = async (p: Page, n: string) => { await p.screenshot({ path: `${OUT}${n}.png` }); };
export const say = (...x: unknown[]) => console.log('>>', ...x.map(v => typeof v === 'string' ? v : JSON.stringify(v)));
export const mail = (k: string) => `rtr-${k}${Date.now().toString(36)}@example.test`;
/** A coach with one class running now, children in it, one that is later today and a paid and an open fee where asked. */
export async function coach(p: Page, k: string, week = 'Mon Tue Wed Thu Fri Sat Sun 4pm Beginners', name = 'Ananya Rao') {
  const email = mail(k); await onboard(p, { email, name, gender: 'Female', week }); const a = academyOf(email); kids(a, 'Beginners', ['Aarav', 'Mira S']); const one = at(a, 'Beginners', 10);
  await p.goto('/'); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(900); return { email, a, one };
}
const M = 'Menu';
export const PATHS: Record<string, (string | RegExp)[]> = {
  today: [/Today$/], classes: [/Classes$/], class: [/Classes$/, /^Open /], plan: [/Classes$/, /^Open /, /^Plan/], prep: [/Classes$/, /^Open /, /^Prepare/], attendance: [/Classes$/, /^Open /, /^Attendance/],
  students: [/Students$/], student: [/Students$/, /Aarav/], families: [/Students$/, /Aarav/, /Families connected/], feedback: [/Feedback$/], fees: [M, /Fees/], records: [M, /Fees/, /Open fee records/], growth: [M, /Growth/], glance: [M, /Growth/, /at a glance/], observe: [M, /Growth/, /Smart schedule/], opps: [M, /Growth/, /expansion/],
  notif: ['Notifications'], academy: [M, /Academy/], settings: [M, /Settings/], reminders: [M, /Settings/, /Notifications: /], page: [M, /Your page/], enquiries: [M, /Enquiries/], kit: [M, /Marketing kit/], card: [M, /Marketing kit/, /[Cc]ard/], brochure: [M, /Marketing kit/, /[Bb]rochure/],
};
export const tap = (p: Page, x: string | RegExp) => (typeof x === 'string' ? b(p, x).first() : String(x).includes('$/') ? b(p, x).last() : b(p, x).first()).click({ timeout: 2500 });
/** Until no grey blocks are left; says how long that took. */
export const settled = async (p: Page, max = 15000) => { const t = Date.now(); await p.waitForTimeout(250); while (Date.now() - t < max && await p.getByTestId('v6-loading').count()) await p.waitForTimeout(200); return Date.now() - t; };
export const walk = async (p: Page, name: string, ms = 350) => { if (name !== 'today') { await tap(p, /Today$/); await settled(p); } let t = 0; for (const x of PATHS[name]) { await tap(p, x); await p.waitForTimeout(ms); t = await settled(p); } return t; };
export const all = (p: Page) => words(p, 6000);
void sql;
