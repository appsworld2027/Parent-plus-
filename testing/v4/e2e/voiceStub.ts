// Shared browser helpers for the S-21 / S-24 / S-25 voice journeys (P45 independent author). No product code; fictional data; the transcriber and voice tables are stubbed
// on top of the shared fictional backend (e2e/support/backend.ts), exactly like e2e/voice-feedback.spec.ts. The stub writes down what the app asked for in window.__v4voice.
import { expect, type Page } from '@playwright/test';
import { backend, login } from '../../../e2e/support/backend';

export type V4Voice = { calls: string[]; noteIds: string[]; createSeconds: number[]; draftNotes: string[]; queued: { observation: string; students: string[] }[]; finished: { approved: string[]; skipped: string[] }[]; assigned: { item: string; student: string }[]; failDraftTimes: number; drafts: any[] };
declare global { interface Window { __v4voice: V4Voice } }
const ACADEMY = '00000000-0000-0000-0000-0000000000a1';

export async function voiceStub(page: Page, opts: { failDraftTimes?: number; scenario?: 'one-note' | 'needs-assigning' | 'p1' | 'cross-child' } = {}) {
  await page.addInitScript(({ ACADEMY, fail, scenario }: { ACADEMY: string; fail: number; scenario: string }) => {
    const v: V4Voice = window.__v4voice = { calls: [], noteIds: [], createSeconds: [], draftNotes: [], queued: [], finished: [], assigned: [], failDraftTimes: fail, drafts: [] };
    const KID = (n: number) => `00000000-0000-0000-0000-0000000000d${n}`;
    if (scenario !== 'one-note') {   // extra children on the roster; the P-1 and cross-child journeys use plain first names (Ria, Aarav, Kiara, Vihaan)
      const fx = (window as any).__coachFixture; const b = fx.roster.batches[0].id;
      const add = (id: string, name: string) => { fx.roster.students.push({ id, name, age_years: 6, archived_at: null }); fx.roster.enrolments.push({ id: crypto.randomUUID(), student_id: id, batch_id: b, starts_on: '2020-01-01', ends_on: null }); };
      if (scenario === 'needs-assigning') add(KID(2), 'Fictional Ria Das');
      else { fx.roster.students[0].name = 'Ria'; add(KID(2), 'Aarav'); if (scenario === 'p1') { add(KID(3), 'Kiara'); add(KID(4), 'Vihaan'); } }
    }
    const original = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (raw.startsWith('blob:') || raw.startsWith('data:')) return original(input, init);
      const url = new URL(raw, location.origin); const end = url.pathname.split('/').at(-1) ?? '';
      const reply = (body: unknown, status = 200) => new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
      const body = () => { try { return JSON.parse(String(init?.body ?? '{}')); } catch { return {}; } };
      const fx = () => (window as any).__coachFixture;
      if (end === 'batches' && url.searchParams.get('select') === 'academy_id') { const obj = new Headers(init?.headers).get('Accept')?.includes('vnd.pgrst.object'); return reply(obj ? { academy_id: ACADEMY } : [{ academy_id: ACADEMY }]); }
      if (end === 'create_voice_note') { v.calls.push(end); const id = `00000000-0000-0000-0000-00000000b0${v.noteIds.length + 1}`; v.noteIds.push(id); v.createSeconds.push(body().seconds); return reply(id); }
      if (url.pathname.includes('/storage/v1/object/voice-notes/')) { v.calls.push('upload'); return reply({ Key: url.pathname, Id: 'x' }); }
      if (end === 'voice-draft') {
        v.calls.push(end); v.draftNotes.push(body().note);
        if (v.failDraftTimes > 0) { v.failDraftTimes -= 1; return reply({ code: 'PROVIDER' }, 502); }
        const kid = fx().roster.students[0].id; const KID = (n: number) => `00000000-0000-0000-0000-0000000000d${n}`;
        const E = (n: number) => `00000000-0000-0000-0000-00000000e00${n}`;
        const row = (n: number, student: string | null, text: string, scope = 'student') => ({ id: E(n), student_id: student, name_unclear: student === null && scope !== 'batch', text, status: 'pending', scope, flag_category: null });
        const items = scenario === 'p1' ? [row(1, kid, 'Ria rolled her coil all by herself.'), row(2, KID(2), 'Aarav needed a little help but kept trying.'), row(3, KID(3), 'Kiara finally touched the clay without hesitation.'), row(4, KID(4), 'Vihaan shaped a tiny bowl.'), row(5, null, 'Everyone worked hard on pinch pots today.', 'batch')]
          : scenario === 'cross-child' ? [row(1, null, 'Ria made a bowl, unlike Aarav who found it hard.')]
          : [row(1, kid, 'Fictional Ria sculpted a clay bowl.'), ...(scenario === 'needs-assigning' ? [row(2, null, 'Ria made a lovely flower.')] : [])];
        v.drafts = [{ id: '00000000-0000-0000-0000-00000000d001', note: body().note, items }];
        return reply({ draftId: v.drafts[0].id, noteId: body().note, transcript: 'Fictional transcript', language: 'en', items: [], unassigned: '' });
      }
      if (end === 'voice_drafts') return reply(v.drafts.map(d => ({ id: d.id, created_at: new Date().toISOString(), academy_id: ACADEMY, voice_note_id: d.note, voice_notes: { batch_id: fx().roster.batches[0].id }, voice_draft_items: d.items })));
      if (end === 'queue_parent_feedback') { const p = body(); v.calls.push(end); v.queued.push({ observation: p.target_observation, students: p.selected_students }); return reply((p.selected_students as string[]).map(sid => `h-${p.target_observation}-${sid}`)); }
      if (end === 'assign_voice_draft_item') { const p = body(); v.calls.push(end); v.assigned.push({ item: p.target_item, student: p.target_student }); for (const d of v.drafts) for (const it of d.items) if (it.id === p.target_item) it.student_id = p.target_student; return reply(null, 204); }
      if (end === 'finish_voice_draft') { const p = body(); v.calls.push(end); v.finished.push({ approved: p.approved_items, skipped: p.skipped_items }); v.drafts = []; return reply(null, 204); }
      if (end === 'discard_voice_note') { v.calls.push(end); v.drafts = []; return reply(null, 204); }
      return original(input, init);
    };
  }, { ACADEMY, fail: opts.failDraftTimes ?? 0, scenario: opts.scenario ?? 'one-note' });
}

/** A microphone and MediaRecorder that need no hardware: stop() hands back a tiny audio blob. The app's own recorder code runs unchanged. */
export async function fakeMicrophone(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: async () => ({ getTracks: () => [{ stop() {} }] }) } });
    class FakeRecorder { mimeType = 'audio/webm'; state = 'inactive'; ondataavailable: ((e: { data: Blob }) => void) | null = null; onstop: (() => void) | null = null; onerror: (() => void) | null = null;
      start() { this.state = 'recording'; } stop() { this.state = 'inactive'; this.ondataavailable?.({ data: new Blob(['fictional-audio'], { type: 'audio/webm' }) }); this.onstop?.(); } }
    (window as any).MediaRecorder = FakeRecorder;
  });
}

/** Sign in, open Post, pick the first batch and open the recorder ("Speak feedback"). */
export async function openSpeak(page: Page, stub: Parameters<typeof voiceStub>[1] = {}, mic = false) {
  await backend(page, { academy: true, readyClass: true });
  await voiceStub(page, stub); if (mic) await fakeMicrophone(page);
  await login(page);
  await page.getByRole('tab', { name: 'Collect Feedback', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Feedback batch', exact: true })).toBeEnabled();
  await page.getByRole('combobox', { name: 'Feedback batch', exact: true }).selectOption(await page.evaluate(() => (window as any).__coachFixture.roster.batches[0].id));
  await page.getByRole('button', { name: 'Speak feedback', exact: true }).click();
}
