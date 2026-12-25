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
import { rosterFailure } from '../src/roster/service';
import { enrolmentDates } from '../src/roster/model';
import { sendMessage, stateLine } from '../src/messages/rules';
import { assistantSave, createInvite, statusLabel } from '../src/staff/rules';
import { setStaffRole } from '../src/staff/roleService';
import { describePatch, noticeFor } from '../src/spaces/changes';
import { inviteService } from '../src/spaces/links';
import { checkSummary, openCase } from '../src/support/rules';
import { requestAction } from '../src/settings/dataRequests';
import { validateAcademyStep, validateProfileStep } from '../src/onboarding/wizard';
import { classifyInput, inviteCardTitle } from '../src/onboarding/inviteLookup';
import { answerFor, assemble, draftPage } from '../src/v6/parent/page';
import { operationSummary, receiptProblem, reverseReasonProblem } from '../src/fees/model';
import { creditInput, feePlanInput, reconciliationLines, settingsInput } from '../src/fees/money';
import { planAmount } from '../src/fees/plans';
import { forFamily, receiptText } from '../src/fees/receipt';
import { reminder } from '../src/fees/reminder';
import { feeFailure } from '../src/fees/service';
import { feeOverview } from '../src/fees/summary';
import { chipLabel, feeFilters, methodLabel, rowSubtitle } from '../src/fees/v3';

const published = (copy: Record<string, string>) => createLibrary({ subject: 'drawing', subjectName: 'Drawing', release: parseRelease({ version: 7, copy: Object.fromEntries(Object.entries(copy).map(([k, v]) => [`app|${k}`, v])) }) }).text;
const TZ = 'Asia/Kolkata', NOW = new Date('2026-12-01T00:00:00Z'), AT = '2026-12-07T10:30:00.000Z', LATER = '2026-12-08T11:00:00.000Z';
const session = (over = {}) => ({ id: 's1', batch_id: 'b1', starts_at: AT, ends_at: '2026-12-07T11:30:00.000Z', status: 'scheduled', attendance_revision: 0, location: '', meeting_link: '', cancel_reason: null, ...over }) as never;
const to = (status: string) => ({ status }) as never;

describe('what families read about a class', () => {
  it('stays letter for letter what it was', () => {
    expect(changeNotice(session(), to('cancelled'), 'Art A', AT, TZ, NOW, 'Reason: hall closed')).toEqual({ batchId: 'b1', message: 'Class update: Art A on Mon 7 Dec at 4 PM India time is cancelled. Reason: hall closed' });
    expect(changeNotice(session({ status: 'cancelled' }), to('scheduled'), 'Art A', AT, TZ, NOW)?.message).toBe('Class update: Art A on Mon 7 Dec at 4 PM India time is on again.');
    expect(changeNotice(session(), to('scheduled'), 'Art A', LATER, TZ, NOW, 'See you there')?.message).toBe('Class update: Art A is now on Tue 8 Dec at 4:30 PM India time, not Mon 7 Dec at 4 PM. See you there');
    expect(holidayNotices([session()], { b1: 'Art A' }, TZ, NOW, 'Enjoy')[0].message).toBe('Holiday: no Art A class on Mon 7 Dec. Enjoy');
    expect(holidayNotices([session()], {}, TZ, NOW)[0].message).toBe('Holiday: no class on Mon 7 Dec.');
    const unwell = (note?: string) => unwellPlan([session()], '2026-12-07', { b1: 'Art A' }, TZ, NOW, note).notices[0].message;
    expect(unwell()).toBe('Class update: your coach is unavailable, so Art A on Mon 7 Dec at 16:00 India time is cancelled. We will share a make-up date soon. Reply to this message if you need anything.');
    expect(unwell('Practise at home.')).toContain('is cancelled. Practise at home. We will share');
  });
  it('keeps a name and a note exactly as they were typed', () => {
    expect(changeNotice(session(), to('cancelled'), 'Art  {when}', AT, TZ, NOW, 'Two  spaces {name}')?.message).toBe('Class update: Art  {when} on Mon 7 Dec at 4 PM India time is cancelled. Two  spaces {name}');
    expect(cancelNote('Two  spaces $& {reason}')).toBe('Reason: Two  spaces $& {reason}');
    expect(cancelNote('x'.repeat(300))).toHaveLength(200);
  });
  it('uses the wording the founders published on a V6 screen', () => {
    const t = published({ 'classes.notice-cancelled': 'No {name} on {when}.', 'classes.notice-reason': 'Why: {reason}', 'classes.notice-moved': '{name}: {to}, not {from}.', 'classes.notice-back-on': '{name} is on, {when}.' });
    const c = { session: session(), toFamilies: 'Art A' } as never;
    expect(cancelWords(c, 'hall closed', TZ, NOW, t)).toBe('No Art A on Mon 7 Dec at 4 PM India time. Why: hall closed');
    expect(moveWords(c, LATER, TZ, NOW, t)).toBe('Art A: Tue 8 Dec at 4:30 PM India time, not Mon 7 Dec at 4 PM.');
    expect(restoreWords(c, TZ, NOW, t)).toBe('Art A is on, Mon 7 Dec at 4 PM India time.');
    expect(cancelWords(c, 'hall closed', TZ, NOW)).toBe('Class update: Art A on Mon 7 Dec at 4 PM India time is cancelled. Reason: hall closed');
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
    expect(await sendAll({ academyId: 'a', drafts, kids: { b: kids }, everyone: kids, owner: true, spellings: { scripts: [], said: [] }, client: refuses, t })).toEqual({ ok: false, message: 'Other words.' });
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

describe('staff, support, messages, set-up and the parent page (second part)', () => {
  const refused = (code: string, message = 'x') => ({ rpc: async () => ({ data: null, error: { code, message } }) });
  const change = (over = {}) => ({ id: 'c', entity: 'batch', entityId: 'b', action: 'update', patch: {}, status: 'pending', createdAt: '2026-12-01T00:00:00Z', dueAt: '2026-12-02T09:30:00Z', exempt: false, mine: false, proposerName: 'Ria', ...over }) as never;
  it('a class that moved is told in V6’s words, with where it was, inside the message limit', () => {
    const long = changeNotice(session(), to('scheduled'), 'A'.repeat(100), LATER, TZ, NOW, 'b '.repeat(200))!.message;
    expect(long).toMatch(/^Class update: A+ is now on Tue 8 Dec at 4:30 PM India time, not Mon 7 Dec at 4 PM\. b/); expect(long.length).toBeLessThanOrEqual(500);
  });
  it('uses the words given', async () => {
    const t = published({ 'conversation.is-blocked': 'Shut.', 'conversation.not-blocked': 'x', 'conversation.not-sent': 'Not gone.', 'staff.status-active': 'In', 'assistant.class-changed': 'Look again.', 'staff.choose-days': 'Days?', 'staff.choose-admin-or-coach': 'Which?', 'changes.field-room': 'moved to {value}', 'changes.live': 'Done.', 'staff.invite-too-many': 'Too many.',
      'support.no-phone-in-summary': 'No numbers.', 'yourdata.confirm-e-mail-first': 'E-mail first.', 'b_profile.enter-your-name': 'Name?', 'b_academy.enter-academy-name': 'Academy?', 'b_academy.link-without-invite': 'No invite there.', 'b_academy.invited-to': 'Join {academy}', 'enrolment.with-reference': '{message} Say {reference}.', 'enrolment.from': 'Since {from}' });
    expect(stateLine('parent', 'coach', t)).toBe('Shut.'); expect(await sendMessage(refused('x'), 'l', 'hi', t)).toEqual({ ok: false, reason: 'Not gone.' });
    expect(statusLabel('active', t)).toBe('In');
    expect(await assistantSave(refused('40001'), { id: 's', status: 'scheduled', revision: 0, context: 'c', students: [{ id: 'k', name: 'K', mark: null }] }, { k: 'late' }, t)).toEqual({ ok: false, reason: 'Look again.' });
    expect(await createInvite(null, 'a', { batches: ['b'], days: 0 }, t)).toEqual({ ok: false, reason: 'Days?' });
    expect(await setStaffRole(refused('22023', 'Choose admin or coach'), 'i', { role: 'admin', batches: [] }, t)).toEqual({ ok: false, reason: 'Which?' });
    expect(describePatch('batch', { room: 'Two  {value}' }, t)).toBe('moved to Two  {value}'); expect(noticeFor(change({ status: 'approved' }), 'owner', NOW, t).text).toBe('Done.');
    expect(await inviteService.create(refused('x', 'Too many open invites'), { academy: 'a', classId: null, profile: null, email: '' }, t)).toMatchObject({ reason: 'Too many.', why: 'limit' });
    expect(checkSummary('Call 9876543210', t)).toBe('No numbers.'); expect(await requestAction(refused('x', 'Confirm your e-mail address first'), 'a', 'closure', t)).toEqual({ ok: false, reason: 'E-mail first.' });
    const blank = { role: 'teacher', owner: '', callName: '', gender: '', expertise: ['drawing'], otherSubject: '', iso: 'IN', phone: '', academy: '' } as never;
    expect(validateProfileStep(blank, t)).toEqual({ ok: false, errors: { name: 'Name?' } }); expect(validateAcademyStep(blank, false, t)).toEqual({ academy: 'Academy?' });
    expect(classifyInput('https://o.example/?x=1', 'https://o.example', t)).toEqual({ kind: 'note', message: 'No invite there.' }); expect(inviteCardTitle({ academyName: 'Sur', area: null }, t)).toBe('Join Sur');
    expect(rosterFailure({ code: '1' }, 'Oh.', t)).toMatch(/^Oh\. Say \S+\.$/); expect(enrolmentDates({ starts_on: '2026-12-01', ends_on: null }, '2026-12-02', t)).toBe('Since 2026-12-01');
  });
  it('the database’s own refusal is known by its own words, whatever the library says', async () => {
    const t = published({ 'support.no-phone-in-summary': 'No numbers.', 'conversation.names-another-child': 'Someone else’s child.' });
    expect(await openCase(refused('22023', "Remove phone numbers from the summary. Contact details stay in the child's profile."), 'a', { category: 'other', urgency: 'normal', summary: 'Gate' }, t)).toEqual({ ok: false, reason: 'No numbers.' });
    expect(await sendMessage(refused('22023', 'This message names another child. Take that name out.'), 'l', 'hi', t)).toEqual({ ok: false, reason: 'Someone else’s child.' });
  });
  it('what stays letter for letter', () => {
    expect([describePatch('batch', { name: 'Clay  B', capacity: 12 }), describePatch('student', { name: 'K', age_years: 5 }), describePatch('guardian_phone', { phone: '98' }), describePatch('batch', { odd: 1 })]).toEqual(['class name to “Clay  B”, seats to 12', 'child name to “K”, age to 5', 'guardian phone to 98', 'this item']);
    expect([null, '2026-12-06', '2026-12-31'].map(e => enrolmentDates({ starts_on: '2026-12-01', ends_on: e }, '2026-12-06'))).toEqual(['From 2026-12-01', 'From 2026-12-01 · Last class today', 'From 2026-12-01 · Leaves after 2026-12-31']);
    expect(noticeFor(change(), 'owner', NOW).text).toBe('Confirm or decline. If you do nothing it confirms by itself on 2 Dec, 3:00 pm.');
  });
  it('a parent’s question is answered in the page’s own words, with the coach’s facts as typed', () => {
    const page = assemble(draftPage({ activity: 'Art', about: 'x', age_group: '', area: '', price_note: '2,000  a month' }, { teaching_modes: ['online', 'home'] }, 'Ria'), null, { ref: null, address: '', answers: null });
    const say = (q: string, copy?: Record<string, string>) => answerFor(q, page, createLibrary({ subject: 'drawing', subjectName: 'Drawing', release: copy ? parseRelease({ version: 7, copy }) : null })).text;
    expect(say('What are the fees?')).toBe('Published fee: 2,000  a month.'); expect(say('Is it online?')).toBe('Teaching mode: Online classes, Home tutoring.');
    expect(say('Is it online?', { 'app|par_faq.mode-is': 'How: {mode}', 'app|par_faq.mode-online': 'On a screen' })).toBe('How: On a screen, Home tutoring');
  });
});

describe('fees (third part)', () => {
  const invoice = { id: 'i', enrolment_id: 'e', billing_month: '2026-11-01', due_on: '2026-11-10', amount_paise: 200000, paid_paise: 50000, balance_paise: 150000, excess_paise: 0, student_name: 'Ria  {month}', batch_name: 'Clay', voided_at: null } as never;
  const paid = { id: 'abcdef12-0000', amount_paise: 50000, source: 'manual', mode: 'live', paid_on: '2026-11-05', method: 'upi', reference: 'R  {day}', recorded_at: '2026-11-05T05:00:00Z', reversal: null } as never;
  it('a receipt and a reminder stay letter for letter what families read, with names as typed', () => {
    expect(receiptText('Sur  {name}', invoice, paid, TZ, 150000)).toBe('Sur  {name} — Fee receipt\nReceipt no: RCPT-ABCDEF12\nStudent: Ria  {month}\nBatch: Clay\nFee month: 2026-11\nAmount received: ₹500\nDate: 2026-11-05\nMethod: UPI\nReference: R  {day}\nBalance after this payment: ₹1,500');
    const said = (today: string) => reminder('Sur', invoice, today)!.text;
    expect(said('2026-11-12')).toBe("Sur\nHi! A gentle reminder that Ria  {month}'s 2026-11 fee (₹1,500) is pending. If you have already paid, please ignore this. Thank you!\n\n— Your coach");
    expect(said('2026-11-20')).toBe("Sur\nHello, this is a reminder that Ria  {month}'s 2026-11 fee of ₹1,500 is still pending (due 2026-11-10). Please let us know if there is anything we can help with.\n\n— Your coach");
    expect(said('2026-12-20')).toBe("Sur\nHello, Ria  {month}'s 2026-11 fee of ₹1,500 has been pending since 2026-11-10. Could you please clear it, or message us if you would like to talk about it? We value having Ria  {month} in class.\n\n— Your coach");
    expect(forFamily({ batch_name: 'Clay' }, null).batch_name).toBe('Your class');
  });
  const recon = (n: number) => reconciliationLines({ month: '2026-11', expected_paise: 0, credit_paise: 0, received_paise: 0, outstanding_paise: 0, excess_paise: 100, awaiting_confirmation: Array(n).fill({}), reversed: Array(n).fill({}), open_disputes: Array(n).fill('') } as never).map(l => l.label);
  it('the coach’s own lines read as before', () => {
    expect(recon(1)).toEqual(['Expected', 'Credit notes', 'Received', 'Still to collect', 'Received above the fee', '1 family says paid, waiting for your check', '1 receipt reversed', '1 open dispute']);
    expect(recon(2).slice(5)).toEqual(['2 families say paid, waiting for your check', '2 receipts reversed', '2 open disputes']);
    expect(operationSummary({ kind: 'invoice', month: '2026-12-01', due: '2026-12-10' } as never)).toBe('Create invoice for December 2026, due 2026-12-10');
    expect(operationSummary({ kind: 'collection', month: '2026-12-01', method: 'upi' } as never)).toBe('Record monthly fee for 2026-12 by upi');
    expect(rowSubtitle(invoice)).toBe('Clay · 2026-11 · ₹2,000 · balance ₹1,500'); expect(feeFilters().map(f => f.label)).toEqual(['All', 'Overdue · all months', 'Due', 'Paid', 'Voided']);
    expect(feeFailure({ code: 'P0409' }, 'x')).toMatch(/^The fee or balance changed\. Refresh and review before trying again\. Reference: \S+$/);
  });
  it('takes the words given', () => {
    const t = published({ 'feerecords.amount-above-zero': 'More than 0.', 'feerecords.reason-is-required': 'Why?', 'feerecords.upi-not-valid': 'Which UPI?', 'feerecords.start-date-past': 'Not back.', 'feerecords.plan-sibling': '0 to 50.', 'feerecords.receipt-head': 'Receipt, {academy}', 'feerecords.reminder-gentle': '{name} owes {amount}', 'feerecords.reminder-sign': 'Bye',
      'feerecords.your-class': 'The class', 'feerecords.failed-changed': 'It changed.', 'feerecords.with-reference': '{message} Say {reference}.', 'feerecords.former-student': 'Left', 'feerecords.overdue': 'Late', 'feerecords.by-cash': 'Notes', 'feerecords.balance-left': 'open {amount}', 'feerecords.op-void': 'Cancel it', 'feerecords.recon-expected': 'Hoped', 'feerecords.overdue-all-months': 'All late' });
    expect([receiptProblem('0', '2026-12-01', 5, '2026-12-02', t), reverseReasonProblem('', t), operationSummary({ kind: 'void' } as never, t)]).toEqual(['More than 0.', 'Why?', 'Cancel it']);
    expect([creditInput('0', 'x', 5, t), creditInput('1', '', 5, t), settingsInput('x', 'y', t), feePlanInput('10', '2026-12-01', '2026-12-02', t), planAmount({ kind: 'monthly', rupees: '10', siblingPercent: 60 }, {}, t)].map(r => !r.ok && r.message)).toEqual(['More than 0.', 'Why?', 'Which UPI?', 'Not back.', '0 to 50.']);
    expect(receiptText('Sur', invoice, paid, TZ, undefined, t)).toMatch(/^Receipt, Sur\n/); expect(reminder('Sur', invoice, '2026-11-12', t)!.text).toBe('Sur\nRia  {month} owes ₹1,500\n\nBye'); expect(forFamily({ batch_name: 'Clay' }, null, t).batch_name).toBe('The class');
    expect(feeFailure({ code: '40001' }, 'x', t)).toMatch(/^It changed\. Say \S+\.$/); expect([chipLabel('Overdue', t), methodLabel({ source: 'manual', mode: 'live', method: 'cash' }, t), feeFilters(t)[1].label]).toEqual(['Late', 'Notes', 'All late']); expect(rowSubtitle(invoice, t)).toContain('· open ₹1,500');
    expect(reconciliationLines({ awaiting_confirmation: [], reversed: [], open_disputes: [], expected_paise: 0, credit_paise: 0, received_paise: 0, outstanding_paise: 0, excess_paise: 0 } as never, t)[0].label).toBe('Hoped');
    const gone = { students: [], batches: [], enrolments: [{ id: 'e', student_id: 's', batch_id: 'b', starts_on: '2026-01-01', ends_on: null }] } as never;
    expect(feeOverview(gone, [{ ...(invoice as object), student_name: null } as never], '2026-11', undefined, t).rows[0].student).toBe('Left');
  });
  // The earlier Fees screen still draws its own words in these four files; what the V6 screens use of them, the rules and the hooks, holds none.
  it.each(['model.ts', 'money.ts', 'plans.ts', 'service.ts', 'v3.ts', 'receipt.ts', 'reminder.ts', 'summary.ts', 'FeesScreen.tsx', 'MoneyPanel.tsx', 'MoneyScreens.tsx', 'FeePlanCard.tsx', 'UpiPayCard.tsx'])('%s: no sentence in the code V6 uses', f => {
    const file = ts.createSourceFile(f, readFileSync(`src/fees/${f}`, 'utf8'), ts.ScriptTarget.Latest, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS), found: string[] = [];
    const say = (n: ts.Node) => { if (ts.isThrowStatement(n) || (ts.isFunctionDeclaration(n) && n.name?.text === 'invoiceStatus')) return; // shown nowhere: a screen says its own line for a thrown error, and only a test calls that function
     
      if (ts.isStringLiteralLike(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n)) { if (/^[^a-z]*[A-Z][a-z]+ .*[a-z]/.test(n.text) && !/^[A-Z][a-z]+\/[A-Z]/.test(n.text)) found.push(n.text); } ts.forEachChild(n, say); };
    for (const part of file.statements) if (!f.endsWith('x') || (ts.isFunctionDeclaration(part) ? part.name!.text.startsWith('use') : ts.isVariableStatement(part))) say(part);
    expect(found).toEqual([]);
  });
});

describe('one source', () => {
  it('exact() puts values in as they are, once', () => expect(exact(shipped, 'classes.notice-reason', { reason: '  a  {reason} ' })).toBe('Reason:   a  {reason} '));
  // A sentence of a moved module is in the library or nowhere: never written again in the code.
  it.each(['src/classes/scheduleNotice.ts', 'src/classes/cancel.ts', 'src/voice/service.ts', 'src/auth/flows.ts', 'src/auth/rules.ts', 'src/auth/signinCopy.ts', 'src/auth/googleAuth.ts', 'src/auth/AccountSettings.tsx', 'src/auth/AuthProvider.tsx', 'src/auth/AuthGate.tsx', 'src/onboarding/SetupWizard.tsx',
    'src/roster/families.ts', 'src/roster/familiesService.ts', 'src/roster/useFamilies.ts', 'src/roster/useEnrolment.ts', 'src/roster/pauses.ts', 'src/roster/lifecycle.ts', 'src/safety/cardRules.ts', 'src/safety/useSafetyCard.ts', 'src/parent/identity.ts',
    'src/messages/rules.ts', 'src/messages/MessageThread.tsx', 'src/staff/rules.ts', 'src/staff/roles.ts', 'src/staff/roleService.ts', 'src/staff/AssistantsCard.tsx', 'src/staff/StaffRolesCard.tsx', 'src/staff/AssistantGate.tsx', 'src/spaces/changes.ts', 'src/spaces/links.ts', 'src/spaces/ConfirmChangesCard.tsx', 'src/spaces/InviteCoachCard.tsx',
    'src/support/rules.ts', 'src/support/useSupportCases.ts', 'src/settings/dataRequests.ts', 'src/settings/useDataRequests.ts', 'src/account/AccountDataCard.tsx', 'src/onboarding/wizard.ts', 'src/onboarding/role.ts', 'src/onboarding/inviteLookup.ts', 'src/onboarding/LinkAcademy.tsx', 'src/roster/service.ts', 'src/roster/useRosterData.ts', 'src/roster/model.ts', 'src/safety/flags.ts', 'src/ui/saveGuard.ts', 'src/faq/compose.ts', 'src/coachpage/pageV2.ts', 'src/coachpage/pageFacts.ts'])('%s repeats no line of the library', f => {
    const lines = new Set(Object.values(JSON.parse(readFileSync('src/library/data/copy/lanes/more-a.en.json', 'utf8')) as Record<string, string>).filter(v => v.split(' ').length > 3 && !v.includes('{'))), twice: string[] = [];
    const look = (n: ts.Node) => { if ((ts.isStringLiteralLike(n) || ts.isJsxText(n)) && lines.has(n.text.trim())) twice.push(n.text); ts.forEachChild(n, look); };
    look(ts.createSourceFile(f, readFileSync(f, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)); expect(twice).toEqual([]);
  });
});
