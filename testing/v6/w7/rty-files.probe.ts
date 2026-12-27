// Lane RTY round 16 (2ca63775c): 13576 and the files beside it. Fixtures with other published classes, names, places and fees.
// EXPECTED: the PDF holds the gains, the glance line, every class time and the fee words of the brochure screen; a child's name or a block number stops no file; a file that cannot be made names the detail.
import { test, type Page } from '@playwright/test';
import { SUBJECTS, button, go, open, type Fake, type ScreenName } from '../identityFixture';
const O = '/tmp/claude-0/s/088294314898/scratchpad/rty/';
const D7 = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
type T = { label: string; day: string; time: string; minutes: number; seats: null };
const t = (label: string, day: string, time: string): T => ({ label, day, time, minutes: 60, seats: null });
type Case = { k: string; coach?: string; i: 0 | 1 | 2 | 3; fake?: Fake; page?: Record<string, unknown>; screens?: ScreenName[] };
const fifteen = D7.slice(0, 5).flatMap((d, i) => [t('Beginners', d, '16:00'), t('Intermediate', d, `${17 + (i % 2)}:30`), t(`Group ${i + 1}`, d, '19:15')]);
const long = 'Advanced watercolour and mixed media studio for returning artists';
const CASES: Case[] = [
  { k: 'nine', i: 2, screens: ['brochure', 'card', 'creative'] }, { k: 'one', i: 0, page: { timings: [t('Beginners', 'Mon', '16:00')] } }, { k: 'fifteen', i: 0, page: { timings: fifteen }, screens: ['brochure', 'card', 'creative'] },
  { k: 'apart', i: 1, page: { timings: D7.flatMap((d, n) => [t('Group ' + (n * 2 + 1), d, `${8 + n}:00`), t('Group ' + (n * 2 + 2), d, `${15 + n}:30`)]) } },
  { k: 'long', i: 0, page: { timings: ['Mon', 'Wed', 'Fri'].map(d => t(long, d, '16:00')).concat(t('Beginners', 'Sat', '10:00')), coach_name: 'Venkatanarasimharajuvaripeta Lakshmi Satyanarayana', area: 'Second floor hall behind the municipal library, Rajarajeshwari Nagar, Bengaluru' }, screens: ['brochure', 'card', 'creative'] },
  { k: 'fee', i: 3, page: { price_note: 'Rs 1,500 a month' } }, { k: 'notimes', i: 0, page: { timings: [] } },
  { k: 'block', i: 0, page: { area: 'Koramangala 5th Block' }, screens: ['brochure', 'card', 'creative'] },
  ...['Confidence', 'Rhythm', 'Drawing', 'Indira'].map((n, x): Case => ({ k: 'child' + n, i: ([0, 2, 0, 0] as const)[x], fake: { childName: n + ' Sen' }, screens: ['brochure', 'card', 'creative'] })),
  { k: 'childBlock', i: 0, fake: { childName: 'Koram Block' }, page: { area: 'Koramangala 5th Block' }, screens: ['brochure', 'card'] },
  { k: 'namesake', i: 0, fake: { childName: 'Ananya Sen', addressDropped: true }, screens: ['brochure', 'card', 'creative'] }, { k: 'subjectKid', i: 0, fake: { childName: 'Drawing Sen', addressDropped: true }, screens: ['brochure', 'card'] },
  { k: 'teaches', i: 2, fake: { childName: 'Rhythm Sen' }, page: { activity: 'Rhythm gymnastics' }, screens: ['brochure', 'card'] }, { k: 'longcoach', i: 0, coach: 'Venkatanarasimharajuvaripeta Lakshmi Satyanarayana', fake: { addressDropped: true }, screens: ['brochure', 'card', 'creative'] },
  { k: 'badarea', i: 0, page: { area: 'Call 98450 12345' }, screens: ['brochure', 'card', 'creative'] }, { k: 'badage', i: 0, page: { age_group: '25 students' }, screens: ['brochure', 'card'] },
];
const changed = async (page: Page, over: Record<string, unknown>) => { const add = page.addInitScript.bind(page); (page as any).addInitScript = async (...a: any[]) => { await (add as any)(...a); await add((o: Record<string, unknown>) => {
  const inner = window.fetch.bind(window); window.fetch = async (i: any, x?: any) => { const u = typeof i === 'string' ? i : i.url ?? String(i), r = await inner(i, x); if (!/public_coach_page_v2$|get_my_coach_page$/.test(u.split('?')[0]) || !r.ok) return r; const b = await r.json(); if (!b) return new Response('null', { status: 200, headers: { 'Content-Type': 'application/json' } });
    const y = b.values ? { ...b, values: { ...b.values, ...Object.fromEntries(Object.entries(o).filter(([k]) => k in b.values)) } } : { ...b, ...o }; return new Response(JSON.stringify(y), { status: 200, headers: { 'Content-Type': 'application/json' } }); }; }, over); }; };
for (const c of CASES) test('file ' + c.k + '.', async ({ page }) => { test.setTimeout(110_000); await changed(page, c.page ?? {}); await open(page, (c.coach ? { ...SUBJECTS[c.i], coach: c.coach } : SUBJECTS[c.i]) as (typeof SUBJECTS)[number], { live: true, ...c.fake });
  for (const s of c.screens ?? (['brochure'] as ScreenName[])) { try { if (s !== (c.screens ?? ['brochure'])[0]) { await page.reload(); await page.getByTestId('v6-today').waitFor(); } await go(page, s); await page.waitForTimeout(900); await page.screenshot({ path: `${O}${c.k}-${s}-screen.png`, fullPage: true });
    const d = page.waitForEvent('download', { timeout: 9000 }).catch(() => null); await button(page, 'Share').first().click(); await page.waitForTimeout(1800); const toast = (await page.getByTestId('v6-toast').allInnerTexts().catch(() => [])).join('/'); await page.screenshot({ path: `${O}${c.k}-${s}-after.png` }); const f = await d; if (f) await f.saveAs(`${O}${c.k}-${s}.${s === 'brochure' ? 'pdf' : 'png'}`); console.log('>>', c.k, s, f ? f.suggestedFilename() : 'NO FILE', '| toast:', toast); } catch (e) { console.log('!!', c.k, s, String(e).slice(0, 200)); } } });
