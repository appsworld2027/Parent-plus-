// Wave 1 (W1-T7): speak or upload a note, get a draft split by child, approve per child, parent copy stays in the app.
// The transcriber and the voice tables are stubbed on top of the shared fictional backend; no provider, no hosted database, fictional data only.
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { backend, login } from './support/backend';

type Voice = { calls: string[]; notes: number; failDraft: boolean; drafts: { id: string; note: string; items: { id: string; student_id: string | null; name_unclear: boolean; text: string; status: string }[] }[]; queued: { observation: string; students: string[] }[]; finished: { approved: string[]; skipped: string[] }[] };
declare global { interface Window { __voiceFixture: Voice } }
const FILE = path.join(__dirname, 'fixtures', 'voice-sample.wav');
const ACADEMY = '00000000-0000-0000-0000-0000000000a1';

async function voiceStub(page: Page, failDraft = false) {
  await page.addInitScript(({ fail, ACADEMY }: { fail: boolean; ACADEMY: string }) => {
    const v: Voice = window.__voiceFixture = { calls: [], notes: 0, failDraft: fail, drafts: [], queued: [], finished: [] };
    const original = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (raw.startsWith('blob:') || raw.startsWith('data:')) return original(input, init);
      const url = new URL(raw, location.origin); const end = url.pathname.split('/').at(-1) ?? '';
      const reply = (body: unknown, status = 200) => new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
      const body = () => { try { return JSON.parse(String(init?.body ?? '{}')); } catch { return {}; } };
      const fx = () => window.__coachFixture;
      if (end === 'batches' && url.searchParams.get('select') === 'academy_id') {
        const wantsObject = new Headers(init?.headers).get('Accept')?.includes('vnd.pgrst.object');
        return reply(wantsObject ? { academy_id: ACADEMY } : [{ academy_id: ACADEMY }]);
      }
      if (end === 'create_voice_note') { v.calls.push(end); v.notes += 1; return reply(`00000000-0000-0000-0000-00000000b0${v.notes}`); }
      if (url.pathname.includes('/storage/v1/object/voice-notes/')) { v.calls.push('upload'); return reply({ Key: url.pathname, Id: 'x' }); }
      if (end === 'voice-draft') {
        v.calls.push(end);
        if (v.failDraft) return reply({ code: 'PROVIDER' }, 502);
        const note = body().note as string; const kid = fx().roster.students[0].id;
        const d = { id: '00000000-0000-0000-0000-00000000d001', note, items: [
          { id: '00000000-0000-0000-0000-00000000e001', student_id: kid, name_unclear: false, text: 'Fictional child shaped a clay bowl.', status: 'pending' },
          { id: '00000000-0000-0000-0000-00000000e002', student_id: null, name_unclear: true, text: 'Someone was late today.', status: 'pending' }] };
        v.drafts.push(d);
        return reply({ draftId: d.id, noteId: note, transcript: 'Fictional transcript', language: 'en', items: [{ studentId: kid, text: d.items[0].text }], unassigned: d.items[1].text });
      }
      if (end === 'voice_drafts') {
        return reply(v.drafts.map(d => ({ id: d.id, created_at: new Date().toISOString(), academy_id: ACADEMY, voice_note_id: d.note, voice_notes: { batch_id: fx().roster.batches[0].id }, voice_draft_items: d.items })));
      }
      if (end === 'queue_parent_feedback') { const p = body(); v.calls.push(end); v.queued.push({ observation: p.target_observation, students: p.selected_students }); return reply([`h-${p.target_observation}`]); }
      if (end === 'assign_voice_draft_item') { const p = body(); v.calls.push(end); for (const d of v.drafts) for (const it of d.items) if (it.id === p.target_item) it.student_id = p.target_student; return reply(null, 204); }
      if (end === 'finish_voice_draft') {   // same rule as the database: an approved item must already have its child saved
        const p = body(); v.calls.push(end);
        if (v.drafts.some(d => d.items.some(it => (p.approved_items as string[]).includes(it.id) && !it.student_id))) return reply({ code: '22023', message: 'Choose a child before approving' }, 400);
        v.finished.push({ approved: p.approved_items, skipped: p.skipped_items }); v.drafts = []; return reply(null, 204);
      }
      if (end === 'discard_voice_note') { v.calls.push(end); v.drafts = []; return reply(null, 204); }
      return original(input, init);
    };
  }, { fail: failDraft, ACADEMY });
}
async function toSpeak(page: Page, failDraft = false) {
  await backend(page, { academy: true, readyClass: true });
  await voiceStub(page, failDraft);          // registered after the shared backend so it sees requests first
  await login(page);
  await page.getByRole('tab', { name: 'Collect Feedback', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Feedback batch', exact: true })).toBeEnabled();
  await page.getByRole('combobox', { name: 'Feedback batch', exact: true }).selectOption(await page.evaluate(() => window.__coachFixture.roster.batches[0].id));
  await page.getByRole('button', { name: 'Speak feedback', exact: true }).click();
  await page.getByLabel('Upload a recording').setInputFiles(FILE);
}

test('speak, review per child, skip the unassigned text, send: only the named child gets a note, in the app', async ({ page }, info) => {
  await toSpeak(page);
  await expect(page.getByText('Review your voice note', { exact: true })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Nothing is sent by WhatsApp', { exact: false })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Send to parents', exact: true })).toBeDisabled();       // unassigned text blocks sending
  await page.getByRole('button', { name: 'Skip Unassigned note 2', exact: true }).click();
  await page.getByRole('textbox', { name: /^Note for / }).first().fill('Fictional child shaped a clay bowl and smoothed the rim.');
  await page.screenshot({ path: info.outputPath('voice-review.png'), fullPage: true });
  await page.getByRole('button', { name: 'Send to parents', exact: true }).click();
  await expect(page.getByText("Sent to each child's parent in the app.", { exact: true })).toBeVisible();
  const state = await page.evaluate(() => ({ v: window.__voiceFixture, o: window.__coachFixture.observations, r: window.__coachFixture.observationRecipients, calls: window.__coachFixture.calls.map(String) }));
  expect(state.o).toHaveLength(1); expect(state.o[0].note).toBe('Fictional child shaped a clay bowl and smoothed the rim.');
  expect(Object.values(state.r)[0]).toHaveLength(1);                                                 // one child only
  expect(state.v.queued).toHaveLength(1); expect(state.v.finished).toEqual([{ approved: ['00000000-0000-0000-0000-00000000e001'], skipped: ['00000000-0000-0000-0000-00000000e002'] }]);
  expect(state.calls.join(' ')).not.toMatch(/whatsapp|wa\.me/i);
  await expect(page.locator('a[href*="wa.me"]')).toHaveCount(0);
});

test('discard removes the recording and the draft and sends nothing', async ({ page }) => {
  await toSpeak(page);
  await page.getByRole('button', { name: 'Discard recording and draft', exact: true }).click({ timeout: 15_000 });
  await expect(page.getByText('Recording and draft discarded.', { exact: true })).toBeVisible();
  const state = await page.evaluate(() => ({ v: window.__voiceFixture, o: window.__coachFixture.observations }));
  expect(state.v.calls).toContain('discard_voice_note'); expect(state.o).toHaveLength(0); expect(state.v.queued).toHaveLength(0);
});

test('when the draft cannot be made the tutor sees a plain message, the recording is kept and nothing is sent', async ({ page }) => {
  await toSpeak(page, true);
  await expect(page.getByText('The draft could not be made. Your recording is kept. Try again.', { exact: true })).toBeVisible({ timeout: 15_000 });
  const state = await page.evaluate(() => ({ v: window.__voiceFixture, o: window.__coachFixture.observations }));
  expect(state.o).toHaveLength(0); expect(state.v.queued).toHaveLength(0); expect(state.v.calls).not.toContain('discard_voice_note');
});

test('choosing a child for unassigned text saves the choice first, so both notes are sent and the draft closes', async ({ page }) => {
  await toSpeak(page);
  await expect(page.getByText('Review your voice note', { exact: true })).toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: /^Assign note 2 to / }).first().click();
  await page.getByRole('button', { name: 'Send to parents', exact: true }).click();
  await expect(page.getByText("Sent to each child's parent in the app.", { exact: true })).toBeVisible();
  const state = await page.evaluate(() => ({ v: window.__voiceFixture, o: window.__coachFixture.observations }));
  expect(state.o).toHaveLength(2); expect(state.v.finished).toHaveLength(1); expect(state.v.finished[0].skipped).toEqual([]);
  expect(state.v.calls.indexOf('assign_voice_draft_item')).toBeLessThan(state.v.calls.indexOf('queue_parent_feedback'));
});
