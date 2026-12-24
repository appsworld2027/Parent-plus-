// Every screen of the app while it loads and when it cannot load, beside the locked prototype (V6-R-33, QA-DEF-13396, 13397): V6 draws one picture for each, the same on all of them.
import { expect, test, type Page } from '@playwright/test';
import { differences, measure, prototype, serverRefused } from './compare';
import * as IDN from './identityFixture';
import { NOW, PHONE_OWN, SUBJECTS, button, openToday } from './w6-support';

type Step = string | RegExp | ((page: Page) => Promise<unknown>);
const tab = (name: string) => (page: Page) => page.getByTestId('v6-bottombar').getByRole('button', { name, exact: true }).click();
const word = (text: string) => (page: Page) => page.getByText(text, { exact: true }).first().click();
const openClass = (page: Page) => button(page, /^Open Beginners/).first().click();
/** Route, and the taps that lead there from Today. The reads stop answering before the last one. Not here: a class (it shows what Classes has just read), Settings, the menu and
    Opportunities (they wait for nothing). ONLY: the list of ideas comes with the app, Attendance goes on with the class the phone has just read (src/v6/outbox), as Add students does, which is why that one is not in the list, and Growth keeps its other cards when the schedule cannot be read (growth.spec.ts). */
const ONLY: Record<string, string> = { ideas: 'loading', growth: 'loading', attendance: 'loading' };
const WAYS: [string, ...Step[]][] = [
  ['classes', tab('Classes')], ['attendance', tab('Classes'), openClass, word('Attendance')], ['plan', tab('Classes'), openClass, word('Plan')], ['prep', tab('Classes'), openClass, word('Make it your own')],
  ['try', 'Try this today'], ['ideas', 'Explore Class Activities'], ['roadmap', /Open →|Explore →/],
  ['students', tab('Students')], ['student', tab('Students'), word('Aarav')], ['feedback', tab('Feedback')],
  ['growth', /^Growth/], ['glance', /^Growth/, /at a glance/i], ['observe', /^Growth/, /schedule observations/], ['sim', /^Growth/, /growth simulator/], ['fees', 'Menu', /Fees/], ['academy', 'Menu', /🏫 Academy/], ['inbox', 'Menu', /Enquiries/], ['notif', 'Notifications'],
  ['page', 'Menu', /Your page/], ['kit', 'Menu', /Marketing kit/],
  ...(['card', 'qr', 'wa', 'brochure', 'creative', 'share'] as const).map((r): [string, ...Step[]] => [r, /Marketing kit/, IDN.FROM_KIT[r]]),
];
/** The saved plans cannot be read from the start: a plan the phone has read once opens at once, also without a connection (QA-DEF-13304), and then there is nothing to wait for. */
async function reach(page: Page, route: string, steps: Step[], answer: 'never' | 'fail') {
  if (route in IDN.FROM_KIT) await IDN.open(page, IDN.SUBJECTS[0], { live: true }); else await openToday(page, SUBJECTS[0], { tables: { session_plans: { fail: 500 } } }); const last = steps.at(-1)!, step = (s: Step) => (typeof s === 'function' ? s(page) : button(page, s).first().click());
  for (const s of steps.slice(0, -1)) { await step(s); await expect(page.getByTestId('v6-loading')).toHaveCount(0); }
  await page.waitForLoadState('networkidle');
  await page.evaluate(a => { const w = window as any, inner = w.fetch; w.fetch = (i: any, o: any) => (String(i?.url ?? i).includes('.supabase.co/') ? a === 'never' ? new Promise(() => undefined) : Promise.resolve(new Response('{"message":"Fictional failure"}', { status: 500, headers: { 'Content-Type': 'application/json' } })) : inner(i, o)); }, answer);
  await page.clock.setFixedTime(new Date(NOW)); // the prototype's own day, for the date on the bar
  await step(last);
}
for (const [route, ...steps] of WAYS) for (const [name, answer, sim, id] of [['loading', 'never', 'loading', 'v6-loading'], ['could not load', 'fail', 'error', 'v6-error']] as const) if (!ONLY[route] || ONLY[route] === sim) test(`${route}: ${name}`, async ({ page, browser }, info) => {
  await reach(page, route, steps, answer); await expect(page.getByTestId(`v6-${route}`)).toBeVisible(); await expect(page.getByTestId(id)).toBeVisible({ timeout: 12_000 });
  const v6 = await prototype(browser, route, { state: `S.exp='drawing';S.theme=0;S.pal=0;setStage(7);S.sim='${sim}'` }); if (sim === 'error') expect(await serverRefused(v6)).toBeGreaterThan(0);
  await v6.locator('#p1').screenshot({ path: info.outputPath('v6.png') }); await page.screenshot({ path: info.outputPath('app.png') });
  expect(differences(await measure(v6, '#p1'), await measure(page, `[data-testid=v6-${route}]`), PHONE_OWN)).toEqual([]); await expect(page.getByRole('progressbar')).toHaveCount(sim === 'loading' ? 1 : 0);
});
