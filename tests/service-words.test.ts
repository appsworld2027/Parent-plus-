// QA-DEF-13359, V6-R-41: messages the earlier services show on V6 screens, or send to parents, come from the library. A screen passes its own `t`,
// so wording the founders published is used; left out, the wording shipped with the app is.
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
vi.mock('../src/today/pushNotify', () => ({ notifyFamilies: () => undefined }));
import { createLibrary, exact, parseRelease, shipped } from '../src/library';
import { changeNotice, holidayNotices } from '../src/classes/scheduleNotice';
import { cancelNote } from '../src/classes/cancel';
import { unwellPlan } from '../src/classes/unwell';
import { cancelWords, moveWords, restoreWords } from '../src/v6/classes/service';
import { approvalProblem, approveVoiceDraft, discardVoiceNote } from '../src/voice/service';
import { sendApproved } from '../src/v6/students/send';
import { sendAll } from '../src/v6/today/actions';
import { validateAuth } from '../src/auth/rules';
import { unsentSummary } from '../src/auth/flows';
import { heldLine, heldNote, inviteMessage, parentPreview, summarizeFamilies } from '../src/roster/families';
import { pauseDetail, pauseMessage } from '../src/roster/pauses';

const published = (copy: Record<string, string>) => createLibrary({ subject: 'drawing', subjectName: 'Drawing', release: parseRelease({ version: 7, copy: Object.fromEntries(Object.entries(copy).map(([k, v]) => [`app|${k}`, v])) }) }).text;
const TZ = 'Asia/Kolkata', NOW = new Date('2026-12-01T00:00:00Z'), AT = '2026-12-07T10:30:00.000Z', LATER = '2026-12-08T11:00:00.000Z';
const session = (over = {}) => ({ id: 's1', batch_id: 'b1', starts_at: AT, ends_at: '2026-12-07T11:30:00.000Z', status: 'scheduled', attendance_revision: 0, location: '', meeting_link: '', cancel_reason: null, ...over }) as never;
const to = (status: string) => ({ status }) as never;

describe('what families read about a class', () => {
  it('stays letter for letter what it was', () => {
    expect(changeNotice(session(), to('cancelled'), 'Art A', AT, TZ, NOW, 'Reason: hall closed')).toEqual({ batchId: 'b1', message: 'Class update: Art A on Mon 7 Dec at 4 PM is cancelled. Reason: hall closed' });
    expect(changeNotice(session({ status: 'cancelled' }), to('scheduled'), 'Art A', AT, TZ, NOW)?.message).toBe('Class update: Art A on Mon 7 Dec at 4 PM is on again.');
    expect(changeNotice(session(), to('scheduled'), 'Art A', LATER, TZ, NOW, 'See you there')?.message).toBe('Class update: Art A moved from Mon 7 Dec at 4 PM to Tue 8 Dec at 4:30 PM. See you there');
    expect(holidayNotices([session()], { b1: 'Art A' }, TZ, NOW, 'Enjoy')[0].message).toBe('Holiday: no Art A class on Mon 7 Dec. Enjoy');
    expect(holidayNotices([session()], {}, TZ, NOW)[0].message).toBe('Holiday: no class on Mon 7 Dec.');
    const unwell = (note?: string) => unwellPlan([session()], '2026-12-07', { b1: 'Art A' }, TZ, NOW, note).notices[0].message;
    expect(unwell()).toBe('Class update: your coach is unavailable, so Art A on Mon 7 Dec at 16:00 is cancelled. We will share a make-up date soon. Reply to this message if you need anything.');
    expect(unwell('Practise at home.')).toContain('is cancelled. Practise at home. We will share');
  });
  it('keeps a name and a note exactly as they were typed', () => {
    expect(changeNotice(session(), to('cancelled'), 'Art  {when}', AT, TZ, NOW, 'Two  spaces {name}')?.message).toBe('Class update: Art  {when} on Mon 7 Dec at 4 PM is cancelled. Two  spaces {name}');
    expect(cancelNote('Two  spaces $& {reason}')).toBe('Reason: Two  spaces $& {reason}');
    expect(cancelNote('x'.repeat(300))).toHaveLength(200);
  });
  it('uses the wording the founders published on a V6 screen', () => {
    const t = published({ 'classes.notice-cancelled': 'No {name} on {when}.', 'classes.notice-reason': 'Why: {reason}', 'classes.notice-moved': '{name}: {to}, not {from}.', 'classes.notice-back-on': '{name} is on, {when}.' });
    const c = { session: session(), toFamilies: 'Art A' } as never;
    expect(cancelWords(c, 'hall closed', TZ, NOW, t)).toBe('No Art A on Mon 7 Dec at 4 PM. Why: hall closed');
    expect(moveWords(c, LATER, TZ, NOW, t)).toBe('Art A: Tue 8 Dec at 4:30 PM, not Mon 7 Dec at 4 PM.');
    expect(restoreWords(c, TZ, NOW, t)).toBe('Art A is on, Mon 7 Dec at 4 PM.');
    expect(cancelWords(c, 'hall closed', TZ, NOW)).toBe('Class update: Art A on Mon 7 Dec at 4 PM is cancelled. Reason: hall closed');
  });
});

describe('why a message may not go', () => {
  const kids = [{ id: 'k1', name: 'Aarav Rao' }, { id: 'k2', name: 'Meera Iyer' }], item = (over = {}) => ({ id: 'i1', studentId: 'k1', text: 'Good work today.', decision: 'approve' as const, ...over });
  const t = published({ 'review.group-names-a-child': 'Group words.', 'review.names-another-child': 'Other words.', 'review.not-discarded': 'Still here.', 'review.notes-not-saved': 'Not kept.' });
  const refuses = { rpc: async () => ({ data: null, error: { code: 'x' } }), pending: async () => [] };
  it('is said in the words given, or the shipped ones', async () => {
    const group = [item({ scope: 'batch', studentId: null, text: 'Meera did well.' })];
    expect(approvalProblem(group, kids)).toBe('A group note goes to every family, so it cannot name a child. Remove any name (even a nickname) or skip it.');
    expect(approvalProblem(group, kids, { t })).toBe('Group words.');
    expect(approvalProblem([item({ text: 'Meera helped.' })], kids, { t })).toBe('Other words.');
    await expect(discardVoiceNote('n1', refuses, t)).rejects.toThrow('Still here.');
    await expect(discardVoiceNote('n1', refuses)).rejects.toThrow('Could not discard the recording. Try again.');
    await expect(approveVoiceDraft({ academy: 'a', batch: 'b', draftId: null, items: [item()], batchStudents: kids, t }, refuses)).rejects.toThrow('Not kept.');
  });
  it('reaches the V6 screens in their own words', async () => {
    await expect(sendApproved({ id: 'i1', academy: 'a', batch: 'b', child: 'k1', text: 'Meera helped.', starts: [], inClass: kids, everyone: kids, skills: [], milestone: '' }, refuses, t)).rejects.toThrow('Other words.');
    const drafts = [{ draftId: 'd', batchId: 'b', items: [{ id: 'i1', studentId: 'k1', text: 'Meera helped.', scope: 'student', sendable: true }] }] as never;
    expect(await sendAll({ academyId: 'a', drafts, kids: { b: kids }, everyone: kids, owner: true, client: refuses, t })).toEqual({ ok: false, message: 'Other words.' });
  });
});

describe('account, families and one student', () => {
  it('takes the words given', () => {
    const t = published({ 'auth.password-short': '{count} or more.', 'access.unsent-voice': '{count} notes', 'families.held-until-last-day': '{count} wait.' });
    expect(validateAuth('updatePassword', '', 'abc', 'abc', 8, t)).toBe('8 or more.');
    expect(unsentSummary({ attendance: 1, observation: 0, voice: 2 }, t).lines).toEqual(['1 unsent attendance draft', '2 notes']);
    expect(heldNote(2, '2026-12-01T10:00:00Z', NOW, t)).toBe('2 wait.');
  });
  it('counts and dates read as before', () => {
    expect(validateAuth('signup', 'a@b.co', 'abc', 'abc')).toBe('Choose a password with at least 6 characters.');
    const row = (over = {}) => ({ student_id: 'k', student_name: 'K', status: 'invited', link_id: null, request_id: null, held_count: 1, oldest_held_expires_at: null, ...over }) as never;
    expect([[row()], [row({ held_count: 3 })], [row(), row()], []].map(r => heldLine(summarizeFamilies(r)))).toEqual(['1 update held for 1 family.', '3 updates held for 1 family.', '2 updates held for 2 families.', '0 updates held for 0 families.']);
    expect(heldNote(1, '2026-12-03T00:00:00Z', NOW)).toMatch(/^1 update is held until this family connects \(up to \d+ days; the oldest expires in 2 days\)\.$/);
    expect((parentPreview({ status: 'invited', childName: 'K', className: 'A', held: 1, delivered: [] }) as { message: string }).message).toBe('This family is not connected, so they see nothing. 1 update is held.');
    expect(inviteMessage('Ria  {code}', '', 'c1')).toBe('Hi! Ria  {code} invites you to join their class on Parent Plus. Open the Parent workspace and use Connect a coach with this code: c1');
    const p = (from: string, until: string | null) => pauseDetail({ id: 'p', enrolment_id: 'e', paused_from: from, paused_until: until, cancelled_at: null } as never);
    expect([p('2026-12-01', '2026-12-01'), p('2026-12-01', '2026-12-05'), p('2026-12-01', null)]).toEqual(['Paused on 2026-12-01.', 'Paused from 2026-12-01 to 2026-12-05.', 'Paused from 2026-12-01 until resumed.']);
    expect(pauseMessage('K', 'Art', '2026-12-09', '2026-12-10', '2026-12-01')).toBe('K will be paused from 2026-12-09 in Art until 2026-12-10. Enrolment, fees history and past attendance are kept.');
    expect(pauseMessage('K', 'Art', '2026-12-01', '', '2026-12-01')).toBe('K is paused in Art until you resume. Enrolment, fees history and past attendance are kept.');
  });
});

describe('one source', () => {
  it('exact() puts values in as they are, once', () => expect(exact(shipped, 'classes.notice-reason', { reason: '  a  {reason} ' })).toBe('Reason:   a  {reason} '));
  // A sentence of a moved module is in the library or nowhere: never written again in the code.
  it.each(['src/classes/scheduleNotice.ts', 'src/classes/cancel.ts', 'src/voice/service.ts', 'src/auth/flows.ts', 'src/auth/rules.ts', 'src/auth/signinCopy.ts', 'src/auth/googleAuth.ts', 'src/auth/AccountSettings.tsx', 'src/auth/AuthProvider.tsx', 'src/auth/AuthGate.tsx', 'src/onboarding/SetupWizard.tsx',
    'src/roster/families.ts', 'src/roster/familiesService.ts', 'src/roster/useFamilies.ts', 'src/roster/useEnrolment.ts', 'src/roster/pauses.ts', 'src/roster/lifecycle.ts', 'src/safety/cardRules.ts', 'src/safety/useSafetyCard.ts', 'src/parent/identity.ts'])('%s repeats no line of the library', f => {
    const lines = new Set(Object.values(JSON.parse(readFileSync('src/library/data/copy/lanes/more-a.en.json', 'utf8')) as Record<string, string>).filter(v => v.split(' ').length > 3 && !v.includes('{'))), twice: string[] = [];
    const look = (n: ts.Node) => { if ((ts.isStringLiteralLike(n) || ts.isJsxText(n)) && lines.has(n.text.trim())) twice.push(n.text); ts.forEachChild(n, look); };
    look(ts.createSourceFile(f, readFileSync(f, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)); expect(twice).toEqual([]);
  });
});
