import { expect, test, type Page } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { backend, login } from '../../../../e2e/support/backend';
import { fakeMicrophone, voiceStub as v4VoiceStub } from '../../e2e/voiceStub';
// V2 Speak states: app (fictional fixtures, stubbed transcriber) and prototype v4, 412x915 @2x, into ./screens.
const shots = path.join(__dirname, 'screens');
const FILE = path.resolve(__dirname, '../../../../e2e/fixtures/voice-sample.wav');
const ACADEMY = '00000000-0000-0000-0000-0000000000a1';

async function voiceStub(page: Page, failDraft = false) {
  await page.addInitScript(({ fail, ACADEMY }: { fail: boolean; ACADEMY: string }) => {
    const w = window as any; const v = w.__v = { drafts: [] as any[], fail };
    const original = window.fetch.bind(window);
    window.fetch = async (input: any, init?: any) => {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (raw.startsWith('blob:') || raw.startsWith('data:')) return original(input, init);
      const url = new URL(raw, location.origin); const end = url.pathname.split('/').at(-1) ?? '';
      const reply = (b: unknown, s = 200) => new Response(s === 204 ? null : JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json' } });
      const body = () => { try { return JSON.parse(String(init?.body ?? '{}')); } catch { return {}; } };
      const fx = () => w.__coachFixture;
      if (end === 'batches' && url.searchParams.get('select') === 'academy_id') { const o = new Headers(init?.headers).get('Accept')?.includes('vnd.pgrst.object'); return reply(o ? { academy_id: ACADEMY } : [{ academy_id: ACADEMY }]); }
      if (end === 'create_voice_note') return reply('00000000-0000-0000-0000-00000000b001');
      if (url.pathname.includes('/storage/v1/object/voice-notes/')) return reply({ Key: url.pathname, Id: 'x' });
      if (end === 'voice-draft') {
        if (v.fail) return reply({ code: 'PROVIDER' }, 502);
        const note = body().note; const kid = fx().roster.students[0].id;
        const d = { id: '00000000-0000-0000-0000-00000000d001', note, items: [
          { id: '00000000-0000-0000-0000-00000000e001', student_id: kid, name_unclear: false, text: 'Fictional child shaped a clay bowl.', status: 'pending', scope: 'student', flag_category: null },
          { id: '00000000-0000-0000-0000-00000000e002', student_id: null, name_unclear: true, text: 'Someone was late today. Chhotu was patient.', status: 'pending', scope: 'student', flag_category: null }] };
        v.drafts.push(d); return reply({ draftId: d.id, noteId: note, transcript: 'Fictional transcript', language: 'en', items: [], unassigned: d.items[1].text });
      }
      if (end === 'voice_drafts') return reply(v.drafts.map((d: any) => ({ id: d.id, created_at: new Date().toISOString(), academy_id: ACADEMY, voice_note_id: d.note, voice_notes: { batch_id: fx().roster.batches[0].id }, voice_draft_items: d.items })));
      return original(input, init);
    };
  }, { fail: failDraft, ACADEMY });
}
async function toSpeak(page: Page, failDraft = false, upload = true, offline = false) {
  await backend(page, { academy: true, readyClass: true });
  await voiceStub(page, failDraft); await login(page);
  await page.getByRole('tab', { name: 'Collect Feedback', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Feedback batch', exact: true })).toBeEnabled();
  await page.getByRole('combobox', { name: 'Feedback batch', exact: true }).selectOption(await page.evaluate(() => (window as any).__coachFixture.roster.batches[0].id));
  if (offline) await page.evaluate(() => Object.defineProperty(navigator, 'onLine', { value: false, configurable: true }));
  await page.getByRole('button', { name: 'Speak feedback', exact: true }).click();
  if (upload) await page.getByLabel('Upload a recording').setInputFiles(FILE);
}
const snap = async (page: Page, name: string) => {
  await page.getByRole('button', { name: 'Dismiss', exact: true }).click({ timeout: 2500 }).catch(() => undefined);   // sign-in toast
  await page.setViewportSize({ width: 412, height: 2600 });   // the app scrolls inside its shell, so use a tall viewport to show the whole Speak area
  await page.waitForTimeout(300); await page.screenshot({ path: path.join(shots, name) });
};

test('app Speak start', async ({ page }) => { await toSpeak(page, false, false); await page.waitForTimeout(500); await snap(page, 'app-speak-start.png'); });
test('app Speak offline wait', async ({ page }) => { await toSpeak(page, false, false, true); await expect(page.getByText('You are offline.', { exact: false })).toBeVisible(); await snap(page, 'app-speak-wait-offline.png'); });
test('app Speak failed draft', async ({ page }) => { await toSpeak(page, true); await expect(page.getByText('We could not turn this into text.', { exact: false })).toBeVisible({ timeout: 15_000 }); await snap(page, 'app-speak-fail.png'); });
test('app Speak review, needs assigning', async ({ page }) => {
  await toSpeak(page); await expect(page.getByText('Needs assigning', { exact: false }).first()).toBeVisible({ timeout: 15_000 }); await snap(page, 'app-speak-review-needs-assigning.png');
});
test('app Speak review, another child named is refused', async ({ page }) => {
  await page.addInitScript(() => { const b = '00000000-0000-0000-0000-000000000031'; sessionStorage.setItem('__fictional_roster', JSON.stringify({ students: [
    { id: '00000000-0000-0000-0000-000000000021', name: 'Ria', age_years: 6, archived_at: null }, { id: '00000000-0000-0000-0000-000000000022', name: 'Aarav', age_years: 6, archived_at: null }], contacts: [],
    batches: [{ id: b, name: 'Fictional Clay Class', room: 'Room 1', monthly_fee_paise: 250000, archived_at: null }],
    enrolments: ['21', '22'].map(n => ({ id: `00000000-0000-0000-0000-0000000000${n}`, student_id: `00000000-0000-0000-0000-0000000000${n}`, batch_id: b, starts_on: '2020-01-01', ends_on: null })) })); });
  await toSpeak(page); await expect(page.getByText('Needs assigning', { exact: false }).first()).toBeVisible({ timeout: 15_000 });
  const other = await page.evaluate(() => (window as any).__coachFixture.roster.students[1]?.name as string | undefined);
  await page.getByRole('button', { name: /^Assign note 2 to / }).first().click();
  if (other) await page.getByRole('textbox', { name: /^Note for / }).nth(1).fill(`Shaped a bowl, unlike ${other.split(' ').pop()}.`);
  await expect(page.getByText('Nicknames are not detected', { exact: false })).toBeVisible(); await snap(page, 'app-speak-review-refusal.png');
});
test('app Speak review, all skipped', async ({ page }) => {
  await toSpeak(page); await expect(page.getByText('Needs assigning', { exact: false }).first()).toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: /^Skip / }).first().click(); await page.getByRole('button', { name: /^Skip / }).first().click();
  await expect(page.getByText('There is nothing to send.', { exact: true })).toBeVisible(); await snap(page, 'app-speak-nothing-to-send.png');
});

// G2d states: the dedicated Speak screen with a four-child roster, a Parent Plus family link for the first child only (so one pill is "In their inbox", the rest "Held").
async function linkOne(page: Page) {
  await page.addInitScript(() => {
    const original = window.fetch.bind(window);
    window.fetch = async (input: any, init?: any) => {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (raw.startsWith('blob:') || raw.startsWith('data:') || !raw.endsWith('/rpc/get_coach_families')) return original(input, init);
      const kids = (window as any).__coachFixture.roster.students as { id: string; name: string }[];
      return new Response(JSON.stringify(kids.map((k, n) => ({ student_id: k.id, student_name: k.name, status: n === 0 ? 'connected' : 'invited', link_id: n === 0 ? 'l1' : null, request_id: null, held_count: 0, oldest_held_expires_at: null }))), { status: 200, headers: { 'Content-Type': 'application/json' } });
    };
  });
}
// Same steps as the shared openSpeak helper, with the family-link stub added AFTER the backend fixture so it wraps it.
async function openSpeakLinked(page: Page, scenario: 'p1', mic = false) {
  await backend(page, { academy: true, readyClass: true }); await v4VoiceStub(page, { scenario }); if (mic) await fakeMicrophone(page); await linkOne(page); await login(page);
  await page.getByRole('tab', { name: 'Collect Feedback', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Feedback batch', exact: true })).toBeEnabled();
  await page.getByRole('combobox', { name: 'Feedback batch', exact: true }).selectOption(await page.evaluate(() => (window as any).__coachFixture.roster.batches[0].id));
  await page.getByRole('button', { name: 'Speak feedback', exact: true }).click();
}
test('app Speak review, happy path', async ({ page }) => {
  await openSpeakLinked(page, 'p1'); await page.getByLabel('Upload a recording').setInputFiles(FILE);
  await expect(page.getByText('Notes by child', { exact: true })).toBeVisible({ timeout: 15_000 }); await expect(page.getByText('In their Parent Plus inbox').first()).toBeVisible(); await snap(page, 'app-speak-review-happy.png');
  await page.getByRole('button', { name: 'Send to parents', exact: true }).click(); await expect(page.getByText('Approved. The audio was deleted. Nothing went to WhatsApp.')).toBeVisible(); await snap(page, 'app-speak-done.png');
});
test('app Speak review, 180 s cap', async ({ page }) => {
  await openSpeakLinked(page, 'p1', true); await page.clock.install();
  await page.getByRole('button', { name: 'Start recording', exact: true }).click(); await page.clock.runFor(180_000);
  await expect(page.getByText('Reached 180 seconds. We used what was said.').first()).toBeVisible({ timeout: 15_000 }); await snap(page, 'app-speak-cap-180.png');
});
test('app Speak discarded', async ({ page }) => {
  await openSpeakLinked(page, 'p1'); await page.getByLabel('Upload a recording').setInputFiles(FILE);
  await expect(page.getByText('Notes by child', { exact: true })).toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: 'Discard recording and draft', exact: true }).click(); await expect(page.getByText('Discarded. The audio was deleted.')).toBeVisible(); await snap(page, 'app-speak-discarded.png');
});

test('prototype v4 Speak states', async ({ page }) => {
  // The prototype keeps its actions private, so a throw-away COPY (not committed, source untouched) exposes them for driving.
  const src = readFileSync(path.resolve(__dirname, '../../../../docs/product/coach-plus-pm-pack/prototype/coach-plus-prototype-v4.html'), 'utf8');
  const hook = 'const A={},V={},T={};';
  expect(src).toContain(hook);
  const copy = path.join(mkdtempSync(path.join(tmpdir(), 'v4proto-')), 'v4.html');
  writeFileSync(copy, src.replace(hook, hook + 'window.__X={A,draw:()=>draw(),vsSet:(...a)=>vsSet(...a),nav:(...a)=>nav(...a)};'));
  await page.goto(pathToFileURL(copy).href);
  await page.waitForSelector('#phone'); await page.evaluate(() => { (window as any).__X.A.freego(); (window as any).__X.draw(); }); await page.waitForTimeout(400);
  const shot = async (name: string) => { await page.waitForTimeout(300); await page.locator('#phone').screenshot({ path: path.join(shots, name) }); };
  const run = (js: (x: any) => void) => page.evaluate(`(${js.toString()})(window.__X)`);
  await run(x => { x.A.vsnew('b1'); x.draw(); }); await shot('v4-speak-start.png');
  for (const [n, name, secs] of [[1, 'review-happy', 40], [2, 'review-needs-assigning', 40], [3, 'review-unknown-name', 40], [4, 'review-comparison', 40], [5, 'fail', 40], [1, 'cap-180', 180]] as const) {
    await page.evaluate(([n, secs]) => { const x = (window as any).__X; x.A.vsnew('b1'); x.vsSet(n, 'b1', secs); x.A.vsstop(); x.draw(); }, [n, secs]); await shot(`v4-speak-${name}.png`);
  }
  await page.evaluate(() => { const x = (window as any).__X; x.A.vsnew('b1'); x.A.vsdiscard(); x.draw(); }); await shot('v4-speak-discarded.png');
});
