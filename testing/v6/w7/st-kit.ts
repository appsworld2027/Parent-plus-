// Lane Q267 (session P267): V6-R-33, the four states of every screen. Shared helpers.
import { mkdirSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { onboard } from './real';
import { academyOf, at, kids } from './rta-kit';
export const OUT = process.env.ST_OUT ?? '/tmp/st/'; mkdirSync(OUT, { recursive: true });
export const API = /:54322\/(rest|auth|functions|storage)\/v1\//;
export const say = (...x: unknown[]) => console.log('>>', ...x.map(v => typeof v === 'string' ? v : JSON.stringify(v)));
export const shot = (p: Page, n: string) => p.screenshot({ path: `${OUT}${n}.png` }).catch(() => undefined);
export const mail = (k: string) => `st-${k}${Date.now().toString(36)}@example.test`;
/** What a person meets: the route, the four states, other progress marks, and the words without the bottom bar. */
export const seen = (p: Page) => p.evaluate(() => {
  const ids = [...document.querySelectorAll('[data-testid^=v6-]')].map(e => e.getAttribute('data-testid')!), n = (id: string) => ids.filter(x => x === id).length, vis = (e: Element) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  return { route: ids.filter(x => !/toast|bottombar|offline|loading|error|empty|body|sheet|refused|stage/.test(x))[0] ?? '-', load: n('v6-loading'), err: n('v6-error'), empty: n('v6-empty'), off: [...document.querySelectorAll('[data-testid=v6-offline]')].filter(vis).map(e => e.textContent), rings: [...document.querySelectorAll('[role=progressbar]')].filter(e => vis(e) && !e.closest('[data-testid=v6-loading]') && e.getAttribute('aria-valuenow') === null).length,
    words: document.body.innerText.replace(/\s*\n\s*/g, ' | ').replace(/🏠 \| Today.*$/, '').slice(0, 700) };
});
export async function coach(p: Page, k: string, week = 'Mon Tue Wed Thu Fri Sat Sun 4pm Beginners') { const email = mail(k); await onboard(p, { email, name: 'Ananya Rao', gender: 'Female', week }); const a = academyOf(email); kids(a, 'Beginners', ['Aarav', 'Mira S']); const one = at(a, 'Beginners', process.env.ST_LATER ? -180 : 10); await p.goto('/'); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(900); return { email, a, one }; }
const M = 'Menu', KIT = [M, /Marketing kit/], G = [M, /Growth/], C = [/Classes$/, /^Open /];
/** From Today, each screen inside the app; the last step opens it. */
export const WAYS: Record<string, (string | RegExp)[]> = {
  classes: [/Classes$/], class: C, plan: [...C, /^Plan/], prep: [...C, /^(Prepare|Make it your own)/], attendance: [...C, /^Attendance/], cancel: [/Classes$/, /, Beginners,/, /^Cancel the class/], try: [/^Try this today/], ideas: [/Explore Class Activities/], roadmap: [/Open →|Explore →/],
  students: [/Students$/], addstudents: [/Students$/, /Add students$/], student: [/Students$/, /Aarav/], feedback: [/Feedback$/],
  library: [/Personali[sz]e/], kit: KIT, card: [...KIT, /card/i], qr: [...KIT, /QR/], wa: [...KIT, /WhatsApp/], brochure: [...KIT, /brochure/i], creative: [...KIT, /creative|poster/i], share: [...KIT, /^(?!.*visiting).*[Ss]hare/], page: [M, /Your page/],
  growth: G, glance: [...G, /at a glance/i], observe: [...G, /schedule observations/i], sim: [...G, /simulator/i], opps: [...G, /expansion/i],
  inbox: [M, /Enquiries/], menu: [M], fees: [M, /Fees/], academy: [M, /Academy/], settings: [M, /Settings/], notif: ['Notifications'],
  // V6 draws none of these
  families: [/Students$/, /Aarav/, /Families connected/], records: [M, /Fees/, /Open fee records/], reminders: [M, /Settings/, /Notifications: /], support: [M, /Settings/, /^Support/], privacy: [M, /Settings/, /^Privacy/], coachtype: [M, /Settings/, /^Coach type/], feeplan: [M, /Fees/, /Open fee records/, /^Fee plan/], reconciliation: [M, /Fees/, /Open fee records/, /^Reconciliation/],
};
export const tap = async (p: Page, x: string | RegExp) => { const l = p.getByRole('button', { name: x, ...(typeof x === 'string' ? { exact: true } : {}) }); await (String(x).includes('$/') ? l.last() : l.first()).click({ timeout: 2500 }); };
export const settled = async (p: Page, max = 12000) => { const t = Date.now(); await p.waitForTimeout(250); while (Date.now() - t < max && await p.getByTestId('v6-loading').count()) await p.waitForTimeout(200); };
