// Lane TYP helpers (Q280 round 3): opens the screens a coach type meets and keeps their words, so that types can be compared.
import type { Page } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { b, sql } from './real';
export const DIR = '/tmp/claude-0/s/088294314898/scratchpad/typ/';
mkdirSync(`${DIR}shots`, { recursive: true });
export const kept = (): Record<string, string> => existsSync(`${DIR}state.json`) ? JSON.parse(readFileSync(`${DIR}state.json`, 'utf8')) as Record<string, string> : {};
export const keep = (x: Record<string, string>) => writeFileSync(`${DIR}state.json`, JSON.stringify({ ...kept(), ...x }, null, 1));
/** Words on screen, with what fields hold and hint, and the pictures by name. */
export const read = (page: Page) => page.evaluate(() => ({ route: [...document.querySelectorAll('[data-testid^=v6-]')].map(e => e.getAttribute('data-testid')!).filter(t => t !== 'v6-body' && !/toast/.test(t))[0] ?? 'EARLIER',
  words: document.body.innerText.replace(/\s*\n\s*/g, ' | '), fields: [...document.querySelectorAll('input,textarea')].map(e => { const f = e as HTMLInputElement; return `${f.getAttribute('aria-label') ?? ''}=${f.value}{${f.placeholder}}`; }),
  labels: [...document.querySelectorAll('[aria-label]')].map(e => e.getAttribute('aria-label')!), pictures: [...new Set([...document.querySelectorAll('img')].map(e => (e.getAttribute('src') ?? '').split('/').pop()!.slice(0, 60)))] }));
export type Seen = Awaited<ReturnType<typeof read>>;
export async function home(page: Page) { for (let n = 0; ; n++) { await page.goto('/'); try { await page.getByTestId('v6-today').waitFor({ timeout: 9000 }); await page.waitForTimeout(1100); return; } catch (e) { if (n > 2) throw e; } } }
const has = (page: Page, n: RegExp) => b(page, n).first();
const TILE = { plan: /open plan/, try: /Try this today$/, ideas: /Explore Class Activities$/, growth: /^Growth|Growth.*Expand your/, roadmap: /(Explore|Open) →$/ } as const;
/** Opens each screen from Today and keeps what it says. A screen this coach cannot reach is kept as "NO WAY". */
export async function tour(page: Page, who: string, only?: string[]) {
  const out: Record<string, Seen | string> = {}, note = async (n: string) => { await page.waitForTimeout(900); out[n] = await read(page); await page.screenshot({ path: `${DIR}shots/${who}-${n}.png` }); };
  const from = async (n: string, f: () => Promise<unknown>) => { if (only && !only.includes(n)) return; await home(page); try { await f(); await note(n); } catch (e) { out[n] = 'NO WAY ' + String(e).split('\n')[0].slice(0, 90); } };
  await home(page); await note('today'); await page.screenshot({ path: `${DIR}shots/${who}-today-full.png`, fullPage: true });
  await from('plan', async () => { await has(page, TILE.plan).click(); }); await from('prep', async () => { await has(page, TILE.plan).click(); await has(page, /Make it your own/).click(); });
  await from('try', () => has(page, TILE.try).click()); await from('ideas', () => has(page, TILE.ideas).click()); await from('roadmap', () => page.getByRole('button', { name: TILE.roadmap }).last().click());
  await from('growth', () => has(page, TILE.growth).click()); await from('observe', async () => { await has(page, TILE.growth).click(); await has(page, /Smart schedule/).click(); }); await from('opps', async () => { await has(page, TILE.growth).click(); await has(page, /Business expansion/).click(); });
  await from('glance', async () => { await has(page, TILE.growth).click(); await page.waitForTimeout(600); await has(page, /AT A GLANCE|At a glance/i).click(); });
  await from('menu', () => has(page, /^Menu$/).click()); await from('settings', async () => { await has(page, /^Menu$/).click(); await has(page, /Settings/).click(); }); await from('notif', () => has(page, /^Notifications$/).click());
  await from('classes', () => b(page, /Classes$/).last().click()); await from('students', () => b(page, /Students$/).last().click()); await from('feedback', () => b(page, /Feedback$/).last().click());
  writeFileSync(`${DIR}${who}.json`, JSON.stringify(out, null, 1));
  for (const n of ['today', 'try', 'plan', 'opps', 'menu']) { const s = out[n]; console.log(`${who} ${n}: ${typeof s === 'string' ? s : `[${s?.route}] ${s?.words.slice(0, n === 'today' ? 620 : 260)}`}`); } return out;
}
export const own = (email: string) => sql(`select a.id, u.id from academies a join auth.users u on u.id=a.owner_id where u.email='${email}'`)[0].split('\t');
/** Every child in the first class, as a coach would do one by one. */
export const enrol = (ac: string) => sql(`insert into enrolments(academy_id,student_id,batch_id,starts_on) select '${ac}',s.id,(select id from batches where academy_id='${ac}' order by created_at,name limit 1),current_date-1 from students s where s.academy_id='${ac}' on conflict do nothing returning 1`).length;
export const add = async (page: Page, names: string[]) => { await b(page, /^Add Students|Picture your students|Add your first students/).first().click(); await page.getByLabel('Student names').fill(names.join('\n')); await b(page, 'Add these students').click(); await page.waitForTimeout(1500); await home(page); };
export const course = async (page: Page) => { await page.getByRole('button', { name: /Explore →/ }).last().click(); await b(page, /Use this course/).click(); await b(page, 'Approve and use it').click(); await page.waitForTimeout(1300); await home(page); };
