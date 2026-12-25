// W7 round 2, lane STA, fixtures: the short messages of Plan, Try, Ideas, Roadmap, Classes and Attendance, the empty states, and the invited coach's states.
import { appendFileSync, mkdirSync } from 'node:fs';
import { test, type Page } from '@playwright/test';
import { KIDS, open, press, toClass, toClasses, week } from '../classesFixture';
import { button, invited } from '../invitedBackend';
import { prototype } from '../compare';
const OUT = `${process.env.W7_SHOTS ?? 'test-results/sta/'}`; mkdirSync(OUT, { recursive: true });
const say = (o: object) => { appendFileSync(`${OUT}toasts.jsonl`, JSON.stringify(o) + '\n'); };
const seen = (p: Page) => p.evaluate(() => document.body.innerText.replace(/\s*\n\s*/g, ' | ').slice(0, 330)), pic = (p: Page, n: string) => p.screenshot({ path: `${OUT}${n}.png` });
const toast = async (p: Page, name: string, sel = '[data-testid=v6-toast]') => { const at = Date.now(), t = p.locator(sel); await t.waitFor({ timeout: 3000 }).catch(() => undefined); await p.waitForTimeout(300);
  const o = await p.evaluate(q => { const e = document.querySelector(q) as HTMLElement | null; if (!e) return null; const box = (e.closest('#p1') as HTMLElement | null)?.getBoundingClientRect() ?? { left: 0, right: innerWidth, bottom: innerHeight }, r = e.getBoundingClientRect(), c = getComputedStyle(e), w = getComputedStyle(e.querySelector('[role=status] *,[role=alert] *') ?? e); return { text: e.innerText, left: r.left - box.left, right: box.right - r.right, bottom: box.bottom - r.bottom, h: r.height, bg: c.backgroundColor, radius: c.borderRadius, color: w.color, size: w.fontSize, weight: w.fontWeight }; }, sel);
  await pic(p, `toast-${name}`); await t.waitFor({ state: 'detached', timeout: 5000 }).catch(() => undefined); say({ toast: name, ...o, gone: Date.now() - at }); };
const refuse = (p: Page, r: object) => p.evaluate(x => { (window as any).__refuse = x; }, r);
test('teaching', async ({ page }) => {
  await open(page); await press(page, 'Try this today', 'try'); await press(page, 'Add to my next class'); await toast(page, 'try'); await press(page, 'Back');
  await press(page, 'Explore Class Activities', 'ideas'); await page.getByText('A calm closing ritual', { exact: true }).click(); await toast(page, 'ideas'); await refuse(page, { coach_saved_item_mark: 'P0001' }); await page.getByText('Rainy-day backup', { exact: true }).click(); await toast(page, 'ideas-fail'); await press(page, 'Back');
  await toClass(page); await page.getByText('Make it your own', { exact: true }).click(); await page.getByTestId('v6-prep').waitFor(); await page.getByRole('textbox').first().fill('Sponges'); await press(page, 'Save my plan'); await toast(page, 'prep');
});
test('roadmap', async ({ page }) => { await open(page, { data: { ...week(), batch_teaching_paths: [] } }); await press(page, /Open →|Explore →/, 'roadmap'); await press(page, 'Use this course'); await press(page, 'Approve and use it'); await toast(page, 'course'); });
test('attendance and classes', async ({ page }) => {
  await open(page); await toClass(page); await page.getByText('Attendance', { exact: true }).click(); const mark = (k: string) => page.getByRole('group', { name: k, exact: true }).getByRole('button', { name: 'Present' }).click();
  await mark('Aarav'); await press(page, 'Done'); await toast(page, 'left'); await page.getByText('Attendance', { exact: true }).click(); for (const k of KIDS.drawing) await mark(k); await press(page, 'Done'); await toast(page, 'attendance');
  await press(page, 'Back', 'classes'); await press(page, /, Beginners,/); await press(page, /^Send broadcast message/); await page.getByLabel('Your message', { exact: true }).fill('Please bring crayons'); await press(page, 'Approve and send'); await toast(page, 'sent');
  await refuse(page, { send_batch_announcement: 'P0001' }); await press(page, /^Send broadcast message/); await page.getByLabel('Your message', { exact: true }).fill('Bring paper'); await press(page, 'Approve and send'); await page.waitForTimeout(700); await pic(page, 'sheet-error'); say({ step: 'refused in sheet', w: (await page.getByTestId('v6-sheet').innerText()).replace(/\n/g, ' | ') }); await press(page, 'Not now');
  await press(page, /^Thu 24/); await pic(page, 'day-empty'); await press(page, '+ Add a class'); await page.waitForTimeout(600); await pic(page, 'add-class'); await press(page, '+ Add this class'); await toast(page, 'class-added');
});
test('empty screens', async ({ page }) => {
  await open(page, { data: { ...week(), students: [], enrolments: [] } }); await toClass(page); await pic(page, 'empty-class'); say({ step: 'class, no children', w: await seen(page) }); await page.getByText('Attendance', { exact: true }).click(); await page.waitForTimeout(700); await pic(page, 'empty-attendance'); say({ step: 'attendance, no children', w: await seen(page) });
});
test('no classes: try and ideas', async ({ page }) => {
  await open(page, { data: { ...week(), batches: [], class_sessions: [], enrolments: [] } }); await press(page, 'Try this today', 'try'); await press(page, 'Add to my next class'); await toast(page, 'try-none');
});
test('ideas, course file missing', async ({ page }) => { await page.route(/drawing.*\.(js|json)$|curriculum/i, r => r.abort()); await open(page); await press(page, 'Explore Class Activities', 'ideas'); await page.waitForTimeout(1500); await pic(page, 'ideas-error'); say({ step: 'ideas error', w: await seen(page) }); });
test('invited coach', async ({ page, context }) => {
  const f: any = await invited(page, { saved: [], step: 'role' }); await page.getByTestId('v6-role').waitFor(); await button(page, 'Ask the owner to change it').click(); await toast(page, 'role'); void f;
  await context.setOffline(true); await page.waitForTimeout(400); await pic(page, 'role-offline'); await context.setOffline(false);
});
for (const status of ['expired', 'used', 'offline']) test(`invitation ${status}`, async ({ page }) => { await invited(page, { saved: [], status }); await page.getByTestId('v6-invite-bad').waitFor(); await pic(page, `invite-${status}`); say({ step: `invite ${status}`, w: await seen(page) }); });
test('assigned, none yet', async ({ page }) => { await invited(page, { saved: [], step: 'classes', classes: [] }); await page.getByTestId('v6-assigned').waitFor(); await page.waitForTimeout(600); await pic(page, 'assigned-none'); say({ step: 'assigned none', w: await seen(page) }); });
test('prototype', async ({ browser }) => {
  const p = await prototype(browser, 'ideas', { state: "S.exp='drawing';setStage(7)" }); await p.getByText('A calm closing ritual').first().click(); await toast(p, 'proto', '#p1 .toast');
  await p.evaluate("S.sessions=[];S.kids=[];S.f.s=false;S.sim='ok';L[1]={route:'today',stack:[]};render()"); await p.locator('#p1').screenshot({ path: `${OUT}proto-new-today.png` }); for (const r of ['classes', 'attendance', 'class', 'b_review']) { await p.evaluate(`L[1]={route:'${r}',stack:[]};render()`); await p.locator('#p1').screenshot({ path: `${OUT}proto-new-${r}.png` }); }
  await p.close();
});
