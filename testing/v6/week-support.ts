// Shared by the four screen specs of V6 steps 3 to the page snapshot: a signed-in coach at step 3, on the fictional transport.
import { expect, type Browser, type Page } from '@playwright/test';
import { backend } from '../../e2e/support/backend';
import { differences, measure, prototype, type Item } from './compare';

export const PHONE_OWN = ['9:41', '▂▄▆ ᯤ ▮'];
/** Sample people from the prototype itself, so both sides show the same words. */
export const SUBJECTS = [
  { id: 'drawing', proto: 'drawing', coach: 'Ananya', gender: 'F', area: 'Indiranagar', age: '5 – 12 years' },
  { id: 'phonetics', proto: 'phonetics', coach: 'Neha', gender: 'F', area: 'Neha’s home studio', age: '4 – 8 years' },
  { id: 'gymnastics', proto: 'gym', coach: 'Arjun', gender: 'M', area: 'Sports hall', age: '4 – 10 years' },
  { id: 'football', proto: 'football', coach: 'Rahul', gender: 'M', area: 'Navi Mumbai', age: '5 – 12 years' },
] as const;
export type Subject = (typeof SUBJECTS)[number];
export const SAMPLE = 'Mon Wed Fri 4pm Beginners, Mon Wed Fri 5pm Intermediate, Mon Wed Fri 6pm Advanced';
export const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true });

export type Fake = { transcript?: string; photoLines?: string[]; /** What AI answers in week-read; without it AI is off and the app's own rules read the words. */ classes?: object[]; /** week-voice, scan-roster and week-read fail with this status and code. */ failing?: [number, string]; failClasses?: boolean; /** No profile until the coach saves one. */ fresh?: boolean };
export async function fixtures(page: Page, who: Subject, fake: Fake = {}) {
  await page.addInitScript(({ who, fake }) => {
    const w = window as any, inner = w.fetch.bind(w);
    const read = (k: string, or: unknown) => JSON.parse(sessionStorage.getItem(k) ?? JSON.stringify(or));
    const keep = (k: string, v: unknown) => sessionStorage.setItem(k, JSON.stringify(v));
    w.__v6 = { saves: [] as any[] };
    const reply = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
    w.fetch = async (input: any, init: any) => {
      const url = new URL(typeof input === 'string' ? input : input.url ?? String(input), location.origin);
      if (!url.hostname.endsWith('.supabase.co')) return inner(input, init);
      const path = url.pathname, body = typeof init?.body === 'string' ? JSON.parse(init.body) : {};
      const page = read('__v6_page', { activity: '', about: '', age_group: who.age, area: who.area, price_note: '' });
      const mine = () => reply({ eligible: true, status: 'off', token: null, values: page });
      if (path.endsWith('/rpc/save_coach_profile')) sessionStorage.setItem('__v6_saved', '1');
      if (path.endsWith('/coach_profile')) return reply(fake.fresh && !sessionStorage.getItem('__v6_saved') ? [] : [{ gender: who.gender, expertise: [who.id], call_name: who.coach.split(' ')[0] /* as setup saves it when the coach leaves it empty */ }]);
      if (path.endsWith('/rest/v1/profiles')) return reply([{ display_name: who.coach }]);
      if (path.endsWith('/academy_holidays')) return reply([]);
      if (path.endsWith('/rpc/coach_home_ready')) return reply((w.__coachFixture.classes.length) > 0);
      if (path.endsWith('/rpc/get_my_coach_page')) return mine();
      if (path.endsWith('/rpc/ensure_coach_page_draft')) { keep('__v6_page', { ...page, activity: body.p_activity, about: body.p_about }); return reply({ created: true }); }
      if (path.endsWith('/rpc/save_class_session')) {
        if (fake.failClasses) return reply({ message: 'Fictional failure' }, 500);
        const c = { id: body.target_session, batch_id: body.target_batch, starts_at: body.begins_at, ends_at: body.finishes_at, room: '', status: body.class_status, attendance_revision: 0 };
        const i = w.__coachFixture.classes.findIndex((x: any) => x.id === c.id); if (i < 0) w.__coachFixture.classes.push(c); else w.__coachFixture.classes[i] = c;
        w.__v6.saves.push(c); keep('__fictional_classes', { classes: w.__coachFixture.classes, attendance: w.__coachFixture.attendance });
        return reply(c.id);
      }
      if (/\/functions\/v1\/(week-voice|scan-roster|week-read)$/.test(path)) { w.__v6.asked = [...w.__v6.asked ?? [], path.split('/').at(-1)]; const failing = w.__failing === undefined ? fake.failing : w.__failing; if (failing) return reply({ code: failing[1] }, failing[0]); }
      if (path.endsWith('/functions/v1/week-read')) return fake.classes ? reply({ classes: fake.classes }) : reply({ code: 'OFF' }, 503);
      if (path.endsWith('/rpc/record_class_setup')) { w.__v6.setups = [...w.__v6.setups ?? [], body]; return reply('11111111-1111-4111-8111-111111111111'); }
      if (path.endsWith('/functions/v1/week-voice')) return fake.transcript === undefined ? reply({ code: 'SETUP' }, 503) : reply({ transcript: fake.transcript });
      if (path.endsWith('/functions/v1/scan-roster')) return reply({ students: [], warnings: [], rawLines: fake.photoLines ?? ['Holiday homework'] });
      return inner(input, init);
    };
  }, { who, fake });
}
/** Signs in a coach whose academy exists and who has no class yet: Tell us when you teach. */
export async function atStepThree(page: Page, who: Subject = SUBJECTS[0], fake: Fake = {}) {
  await backend(page, { academy: true, onboardingStep: 'launchpad' });
  await fixtures(page, who, fake);
  await page.goto('/'); await button(page, 'I already have an account').click();
  await page.getByLabel('Email', { exact: true }).fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password');
  await button(page, 'Sign in').click(); await expect(page.getByTestId('v6-b_schedule')).toBeVisible();
  await button(page, 'Dismiss notification').click({ timeout: 3000 }).catch(() => undefined); // the sign-in message lies over the screen
}
/** The box for the time: it opens the row with the hour, the minutes and AM or PM (V6.4). */
export const timeBox = (page: Page) => page.getByLabel('Time, opens the time picker', { exact: true });
export async function pickTime(page: Page, time: string) {
  const [, h, m = '00', half] = /^(\d+)(?::(\d\d))?\s*([ap]m)$/i.exec(time)!, box = timeBox(page), row = page.getByRole('group', { name: 'Pick a time', exact: true });
  if (!await row.isVisible()) await box.click(); await row.getByLabel('Hour', { exact: true }).selectOption(h); await row.getByLabel('Minutes', { exact: true }).selectOption(m); await row.getByRole('button', { name: half.toUpperCase(), exact: true }).click(); await box.click(); await expect(row).toHaveCount(0);
}
export async function byHand(page: Page, days: readonly string[], time: string, name = '') {
  for (const d of days) await button(page, d).click(); await pickTime(page, time); if (name) await page.getByLabel('Class name', { exact: true }).fill(name); await page.getByRole('button', { name: /^(\+ Add this class|Add anyway)$/ }).click();
}
export const sheet = (page: Page) => page.getByTestId('v6-class-sheet');
/** Text, Tap to write, the words, Set up my classes: ends on Check your classes. */
export async function write(page: Page, words: string) {
  await button(page, '⌨ Text').click(); await button(page, 'Tap to write').click(); await page.getByLabel('Your classes in your own words', { exact: true }).fill(words); await button(page, 'Set up my classes').click();
  await expect(sheet(page).getByRole('heading', { name: 'Check your classes', exact: true })).toBeVisible({ timeout: 8000 });
}
/** The same classes put in by hand, ending on Your week (a first week from the sheet goes straight on to Building). */
export async function toReview(page: Page, who: Subject = SUBJECTS[0], words = SAMPLE, fake: Fake = {}) {
  await atStepThree(page, who, fake); await fillWeek(page, words);
}
export async function fillWeek(page: Page, words = SAMPLE, /** Just before Your week opens. */ last = async () => {}) {
  await button(page, '✋ Manual').click();
  for (const one of words.split(', ')) { const [, days, time, name] = /^((?:[A-Z][a-z]{2} )+)(\S+) (.+)$/.exec(one)!; await byHand(page, days.trim().split(' '), time, name); await expect(page.getByLabel('Class name', { exact: true })).toHaveValue(''); await page.waitForTimeout(500); /* the form takes no second tap so soon (QA-DEF-13332), and the test is quicker than a person */ }
  await last(); await button(page, 'Preview my week').click(); await expect(page.getByTestId('v6-b_review')).toBeVisible();
}
export async function protoScreen(browser: Browser, who: Subject, route: string, state = '') {
  return prototype(browser, route, { state: `S.exp='${who.proto}';S.sessions=parseWeek(E().sample);${state}`, ms: 3600 });
}
/** `edit` changes only review-only parts of the prototype (demo labels, sample values). `extra` are app lines V6 does not have, by name. */
export async function compare(page: Page, v6: Page, testId: string, out: (name: string) => string, extra: RegExp[] = []) {
  await page.mouse.move(0, 0); await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); return document.fonts.ready; });
  await v6.locator('#p1').screenshot({ path: out('v6.png') }); await page.screenshot({ path: out('app.png') });
  const got: Item[] = (await measure(page, `[data-testid=${testId}]`)).filter(i => !extra.some(r => r.test(i.text)));
  return differences(await measure(v6, '#p1'), got, PHONE_OWN);
}
