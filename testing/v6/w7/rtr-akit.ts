// Lane RTR (from rta): retest of offline work, weeks and Today on the real local services.
import type { Page } from '@playwright/test';
import { b, onboard, sql } from './real';
export const OUT = '/tmp/claude-0/s/088294314898/scratchpad/rtr/';
export const words = (p: Page, n = 400) => p.evaluate(n => document.body.innerText.replace(/\s*\n\s*/g, ' | ').slice(0, n), n);
export const tab = (p: Page, n: string) => b(p, new RegExp(`${n}$`)).last().click();
export const shot = async (p: Page, n: string) => { await p.screenshot({ path: `${OUT}${n}.png` }); };
export const say = (...x: unknown[]) => console.log('>>', ...x.map(v => typeof v === 'string' ? v : JSON.stringify(v)));
export const mail = (k: string) => `rtr-${k}${Date.now().toString(36)}@example.test`;
export const academyOf = (email: string) => sql(`select a.id from academies a join auth.users u on u.id=a.owner_id where u.email='${email}'`)[0];
/** Children put straight into a batch. */
export const kids = (a: string, batch: string, names: string[]) => sql(`with s as (insert into students(academy_id,name) select '${a}',x from unnest(array[${names.map(n => `'${n}'`)}]) x returning id) insert into enrolments(academy_id,student_id,batch_id,starts_on) select '${a}',s.id,b.id,current_date-20 from s, batches b where b.academy_id='${a}' and b.name='${batch}'`);
/** Moves the next class of a batch so that it started `ago` minutes ago. */
export const at = (a: string, batch: string, ago: number) => sql(`update class_sessions set starts_at=date_trunc('minute',now())-interval '${ago} min', ends_at=date_trunc('minute',now())-interval '${ago} min'+interval '60 min' where id=(select s.id from class_sessions s join batches b on b.id=s.batch_id where s.academy_id='${a}' and b.name='${batch}' and s.ends_at>now() order by s.starts_at limit 1) returning id`)[0];
export const marks = (a: string) => sql(`select b.name, s.name, t.status from attendance t join students s on s.id=t.student_id join class_sessions c on c.id=t.session_id join batches b on b.id=c.batch_id where t.academy_id='${a}' order by 1,2`).map(x => x.replace(/\t/g, ' ')).join(', ');
export const kept = (p: Page) => p.evaluate(() => Object.entries({ ...sessionStorage, ...localStorage }).filter(([k]) => /outbox|draft|feedback-forms|week/.test(k)).map(([k, v]) => `${k}=${String(v).slice(0, 160)}`));
export const openAtt = async (p: Page, name: string) => { await tab(p, 'Classes'); await b(p, new RegExp(`^Open ${name}`)).first().click(); await p.getByText('Attendance', { exact: true }).click(); await p.getByTestId('v6-attendance').waitFor(); await b(p, 'Done').waitFor(); };
/** A new coach with two classes that both started today, two children each. */
export async function twoClasses(p: Page, k: string) {
  const email = mail(k); await onboard(p, { email, name: 'Ananya Rao', gender: 'Female', week: 'Mon Tue Wed Thu Fri Sat Sun 4pm Beginners, Mon Tue Wed Thu Fri Sat Sun 6pm Advanced' });
  const a = academyOf(email); kids(a, 'Beginners', ['Aarav', 'Mira S']); kids(a, 'Advanced', ['Kabir', 'Zoya']);
  const one = at(a, 'Beginners', 80), two = at(a, 'Advanced', 5); await p.goto('/'); await p.getByTestId('v6-today').waitFor(); await p.waitForTimeout(900); return { email, a, one, two };
}
/** The same build with the sign-in kept over tabs, as the preview has it (EXPO_PUBLIC_WEB_PERSIST_SESSION=on). Only this one switch differs. */
export async function shared(p: Page) { await p.context().route(/_expo\/static\/js\/web\/index-.*\.js/, async r => { const x = await r.fetch(), t = await x.text(); await r.fulfill({ response: x, body: t.replace(/appConfig\.environment,void 0\)/g, "appConfig.environment,'on')") }); }); }
/** "No connection" for the services only, so that the page file itself can still open; the browser says offline as well. State lives in the address-independent flag below. */
export async function cutter(p: Page) {
  let cut = false; const c = p.context();
  await c.route(/\/(rest|auth|functions|storage)\/v1\//, r => (cut ? r.abort('internetdisconnected') : r.fallback()));
  await c.exposeFunction('__isCut', () => cut);
  await c.addInitScript(() => { const w = window as any; w.__off = false; Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => !w.__off }); w.__set = (v: boolean) => { if (w.__off !== v) { w.__off = v; window.dispatchEvent(new Event(v ? 'offline' : 'online')); } }; void w.__isCut().then(w.__set); });
  return async (v: boolean) => { cut = v; for (const q of c.pages()) await q.evaluate(v => (window as any).__set(v), v).catch(() => undefined); };
}
export const signOut = async (p: Page) => { await b(p, 'Menu').first().click(); await b(p, /Settings/).first().click(); await b(p, 'Sign out').click(); await p.waitForTimeout(700); };
