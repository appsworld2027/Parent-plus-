// The page behind a coach's link, opened by someone without an account: fictional answers for the public functions, no sign-in.
import { expect, type Browser, type Page } from '@playwright/test';
import { differences, measure, prototype } from './compare';
import type { Data, Subject } from './w6-support';

export const TOKEN = 'a1'.repeat(32), SLUG = 'ananya-drawing';
export const FACTS: Record<string, { age: string; area: string; activity: string }> = {
  drawing: { age: '5 – 12 years', area: 'Indiranagar, Bengaluru', activity: 'Drawing & Art' }, phonetics: { age: '4 – 8 years', area: 'Neha’s home studio, Pune', activity: 'Phonetics & Reading' },
  gymnastics: { age: '4 – 10 years', area: 'Sports hall, Koramangala', activity: 'Gymnastics' }, football: { age: '5 – 12 years', area: 'Navi Mumbai · Indoor and outdoor', activity: 'Football' } };
const CLASSES = ['Beginners', 'Intermediate', 'Advanced'].flatMap((name, i) => [1, 3, 5].map(day => ({ name, day, time: `${16 + i}:00` })));
const TIMINGS = CLASSES.map(c => ({ label: c.name, day: { 1: 'Mon', 3: 'Wed', 5: 'Fri' }[c.day], time: c.time, minutes: 60, seats: null }));
export const values = (who: Subject) => ({ activity: FACTS[who.id].activity, about: 'Words the coach typed in the earlier editor.', age_group: FACTS[who.id].age, area: FACTS[who.id].area, price_note: '' });
export const extraFor = (who: Subject, size = 'M') => ({ name: who.coach, subject: who.id, gender: who.gender, look: { theme: null, palette: null, avatar: null, tone: null, font: null, size: `size:${size}` }, classes: [] as typeof CLASSES }); // a guest's timetable is the page's own `timings`
export const publicFor = (who: Subject) => ({ coach_name: who.coach, ...values(who), experience: '', qualifications: '', philosophy: '', teaching_modes: ['offline'] as string[], programmes: [], contact_channels: [], photo_path: null, theme_key: null, pack: who.id, slug: null, timings: TIMINGS });
export const guestAnswers = (who: Subject, size?: string): Record<string, any> => ({ public_coach_page_v2: publicFor(who), v6_page_extra: extraFor(who, size), get_shared_coach_faq_by_ref: {}, record_page_event_by_ref: true, submit_page_enquiry: true });
/** What a signed-in coach's preview reads. */
export const ownAnswers = (who: Subject, shared = false): Data['rpcs'] => ({ ...guestAnswers(who), v6_page_extra: { ...extraFor(who), classes: CLASSES }, get_my_coach_page: { eligible: true, status: shared ? 'shared' : 'off', token: shared ? TOKEN : null, values: values(who), v2: {} } });

/** An answer of `'offline'` fails as a lost connection; `{ fail: 500 }` is refused. Change window.__guest and act again. */
export async function openGuest(page: Page, answers: Record<string, any>, ref = TOKEN) {
  await page.addInitScript(a => {
    const w = window as any, inner = w.fetch.bind(w); w.__guest = a; w.__calls = [];
    w.fetch = async (input: any, init: any) => {
      const url = new URL(typeof input === 'string' ? input : input.url ?? String(input), location.origin);
      if (!url.hostname.endsWith('.supabase.co')) return inner(input, init);
      const name = url.pathname.split('/').pop()!, rpc = url.pathname.includes('/rpc/'), got = rpc ? w.__guest[name] ?? null : [];
      if (rpc) w.__calls.push([name, JSON.parse(init?.body ?? '{}')]);
      if (got === 'slow') await new Promise(r => setTimeout(r, 400));
      if (got === 'offline') throw new TypeError('Failed to fetch');
      return new Response(JSON.stringify(got?.fail ? { message: 'Fictional failure' } : got === 'slow' ? true : got), { status: got?.fail ?? 200, headers: { 'Content-Type': 'application/json' } });
    };
  }, answers);
  await page.goto(`/c/${ref}`);
}
export const guestCalls = (page: Page): Promise<[string, any][]> => page.evaluate(() => (window as any).__calls);
export const setAnswer = (page: Page, name: string, value: unknown) => page.evaluate(([n, v]) => { (window as any).__guest[n as string] = v; }, [name, value] as const);

/** Compares with the prototype's `route`; `edit` changes only what this data makes untrue and what 05-DECISIONS corrects. */
export async function sameAs(page: Page, browser: Browser, info: { outputPath: (n: string) => string }, route: string, who: Subject, edit: (arg: any) => void, arg: unknown = null, state = '') {
  await expect(page.getByTestId('v6-bottombar')).toHaveCount(0); await expect(page.getByTestId(`v6-${route}`)).not.toContainText('Parents don’t see this bar');
  const v6 = await prototype(browser, route, { state: `S.exp='${who.proto}';S.theme=0;S.pal=0;setStage(7);${state}` });
  // V6.5 draws the coach's menu under these screens for the coach's own look at them; a real parent never sees it (V6-R-70), so a guest's screen is compared without it.
  await v6.evaluate(() => document.querySelectorAll('#p1 .frb, #p1 .nav').forEach(e => e.remove()));
  await v6.evaluate(edit, arg); await page.mouse.move(0, 0); await page.waitForTimeout(300); // pictures
  await v6.locator('#p1').screenshot({ path: info.outputPath(`v6-${who.id}.png`) }); await page.screenshot({ path: info.outputPath(`app-${who.id}.png`) });
  expect(differences(await measure(v6, '#p1'), await measure(page, `[data-testid=v6-${route}]`), ['9:41', '▂▄▆ ᯤ ▮'])).toEqual([]);
  await v6.close();
}
export async function nothingCut(page: Page, route: string) {
  const width = page.viewportSize()!.width, words = (await measure(page, `[data-testid=v6-${route}]`)).filter(i => i.kind !== 'button');
  expect(words.length).toBeGreaterThan(3); for (const w of words) { expect(w.x, w.text).toBeGreaterThanOrEqual(-1); expect(w.x + w.w, w.text).toBeLessThanOrEqual(width + 1); }
}
