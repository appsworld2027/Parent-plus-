// S-37 Kind check-in after two missed classes: a fact only, sent in the app, dismiss hides it.
// Oracle: 05-scenarios.md S-37 and prototype v4 `checkins` ("Worth a kind check-in", "Only a fact: missed the last 2 recorded classes. ...", Send in Parent Plus, Dismiss, "Nothing to check."). Fictional data.
import { describe, expect, it } from 'vitest';
import { blocked, readText } from '../../helpers';
import { addDismissed, checkinCandidates, checkinMessage, dismissKey, parseDismissed, visibleCheckins } from '../../../../src/checkins/streakRules';
import { checkCheckIn, sendCheckIn } from '../../../../src/checkins/rules';
import { attendanceAlerts } from '../../../../src/today/attendancePatterns';

const NOW = new Date('2026-12-05T12:00:00.000Z'), TODAY = '2026-12-05';
const st = (id: string, name: string) => ({ id, name, age_years: 6, archived_at: null });
const students = [st('s1', 'Fictional Aarav'), st('s2', 'Fictional Kiara'), st('s3', 'Fictional Dev')] as never;
const enrol = (sid: string) => ({ id: `e${sid}`, student_id: sid, batch_id: 'b1', starts_on: '2026-09-01', ends_on: null });
const enrolments = ['s1', 's2', 's3'].map(enrol) as never;
const sess = (n: number, day: string, status = 'completed') => ({ id: `c${n}`, batch_id: 'b1', starts_at: `${day}T11:30:00.000Z`, status });
const four = [sess(1, '2026-11-14'), sess(2, '2026-11-21'), sess(3, '2026-11-28'), sess(4, '2026-12-05')]; // oldest to newest; c4 is the most recent (earlier today)
const m = (c: string, s: string, status: string) => ({ session_id: c, student_id: s, status });
// Aarav absent in the last 2 recorded classes (c3, c4); Kiara absent only in c4; Dev present in both.
const marks = [m('c1', 's1', 'present'), m('c2', 's1', 'present'), m('c3', 's1', 'absent'), m('c4', 's1', 'absent'),
  m('c1', 's2', 'present'), m('c2', 's2', 'present'), m('c3', 's2', 'present'), m('c4', 's2', 'absent'),
  m('c1', 's3', 'present'), m('c2', 's3', 'present'), m('c3', 's3', 'present'), m('c4', 's3', 'present')];
const run = (ss = four, mm = marks) => checkinCandidates(ss as never, mm as never, students, enrolments, TODAY, NOW);

describe('S-37 who gets a check-in', () => {
  it('S-37 T1 Aarav (absent in the last 2 recorded classes) gets one; Kiara (absent once) and Dev (present) do not', () => {
    expect(run().map(c => [c.name, c.streak])).toEqual([['Fictional Aarav', 2]]);
  });
  it('S-37 T2 two absences that are not the last two (absent, present, absent) give no check-in', () => {
    const mm = marks.map(x => x.student_id === 's1' && x.session_id === 'c3' ? { ...x, status: 'present' } : x);
    expect(run(four, mm)).toEqual([]);
  });
  it('S-37 T3 excused is not absent: absent then excused gives no check-in', () => {
    const mm = marks.map(x => x.student_id === 's1' && x.session_id === 'c4' ? { ...x, status: 'excused' } : x);
    expect(run(four, mm)).toEqual([]);
  });
  it('S-37 T4 a cancelled class is not a recorded class: a cancelled newest class is ignored, the two before it decide', () => {
    const ss = [...four, sess(5, '2026-12-05', 'cancelled')]; ss[4].starts_at = '2026-12-05T11:45:00.000Z';
    expect(run(ss).map(c => c.name)).toEqual(['Fictional Aarav']);
  });
  it('S-37 T5 a child with only one recorded class so far (new joiner) gets no check-in', () => {
    expect(run([sess(4, '2026-12-05')], [m('c4', 's1', 'absent')])).toEqual([]);
  });
  it('S-37 T6 an archived child or an ended enrolment gets no check-in', () => {
    const arch = [{ ...st('s1', 'Fictional Aarav'), archived_at: '2026-12-01T00:00:00Z' }, st('s2', 'Fictional Kiara'), st('s3', 'Fictional Dev')] as never;
    expect(checkinCandidates(four as never, marks as never, arch, enrolments, TODAY, NOW)).toEqual([]);
    const ended = ['s1', 's2', 's3'].map(s => ({ ...enrol(s), ends_on: s === 's1' ? '2026-12-01' : null })) as never;
    expect(checkinCandidates(four as never, marks as never, students, ended, TODAY, NOW)).toEqual([]);
  });
});
describe('S-37 dismiss', () => {
  it('S-37 T7 dismiss hides the card and it stays hidden for the same pair of classes', () => {
    const c = run(); const key = dismissKey(c[0]); const dismissed = addDismissed([], key);
    expect(visibleCheckins(c, dismissed)).toEqual([]); expect(visibleCheckins(run(), parseDismissed(JSON.stringify(dismissed)))).toEqual([]);
    expect(addDismissed(dismissed, key)).toEqual(dismissed);
  });
  it('S-37 T8 a dismissal does not hide a different pair: Aarav is present on 12 Dec, then absent on 19 and 26 Dec, so a new check-in appears for the new pair', () => {
    const dismissed = addDismissed([], dismissKey(run()[0]));
    const later = [...four, sess(5, '2026-12-12'), sess(6, '2026-12-19'), sess(7, '2026-12-26')]; const lateNow = new Date('2026-12-27T12:00:00Z');
    const mm = [...marks, ...['s1', 's2', 's3'].flatMap(s => [m('c5', s, 'present'), m('c6', s, s === 's1' ? 'absent' : 'present'), m('c7', s, s === 's1' ? 'absent' : 'present')])];
    const again = checkinCandidates(later as never, mm as never, students, enrolments, '2026-12-27', lateNow);
    expect(again.map(c => [c.name, c.streak])).toEqual([['Fictional Aarav', 2]]);
    expect(visibleCheckins(again, dismissed).map(c => c.name)).toEqual(['Fictional Aarav']);
  });
  it('S-37 T8b a child absent in 3 straight recorded classes is never silently dropped: a kind check-in or an attendance alert covers them', () => {
    const three = [sess(1, '2026-11-14'), sess(2, '2026-11-21'), sess(3, '2026-11-28')]; const mm = three.map(x => m(x.id, 's1', 'absent'));
    const check = checkinCandidates(three as never, mm as never, students, enrolments, TODAY, NOW).some(c => c.studentId === 's1');
    const alert = attendanceAlerts(three as never, mm as never, students, enrolments, TODAY, NOW).some(a => a.studentId === 's1');
    expect(check || alert).toBe(true);
  });
  it('S-37 T9 corrupt or oversized stored dismissals fall back to "none dismissed" and keep the newest 200', () => {
    expect(parseDismissed('not json')).toEqual([]); expect(parseDismissed(null)).toEqual([]); expect(parseDismissed('{"a":1}')).toEqual([]);
    expect(parseDismissed(JSON.stringify(Array.from({ length: 250 }, (_, i) => `k${i}`)))).toHaveLength(200);
  });
});
describe('S-37 wording and sending', () => {
  it('S-37 T10 the message states the fact and asks for nothing: no prediction, no deadline, no comparison, no reason guessed', () => {
    const text = checkinMessage('Fictional Studio', 'Fictional Aarav', 'Clay Saturday');
    expect(text).toContain('we missed Fictional Aarav in the last two Clay Saturday classes'); expect(text).toContain('No reply needed if you are busy.');
    expect(text).not.toMatch(/\b(will|likely|probably|drop|quit|leave|soon|other children|everyone else|deadline)\b/i);
    expect(checkCheckIn(text, 'Fictional Aarav')).toBeNull();
  });
  it('S-37 T11 a check-in that predicts or compares is refused before sending', () => {
    for (const t of ['Aarav will probably drop out soon', 'Aarav is behind the other children', 'You must reply by Friday or he will lose his place']) expect(checkCheckIn(t), t).not.toBeNull();
    expect(checkCheckIn('   ')).not.toBeNull();
  });
  it('S-37 T12 sending is in the app: one send_family_message call to the child link, nothing else, and a failure says nothing was sent', async () => {
    const calls: { fn: string; args: unknown }[] = [];
    const ok = { rpc: async (fn: string, args?: Record<string, unknown>) => { calls.push({ fn, args }); return { data: null, error: null }; } };
    expect(await sendCheckIn(ok, 'link-1', 'Hello, we missed Aarav in the last two classes. Hope all is well.')).toEqual({ ok: true });
    expect(calls).toHaveLength(1); expect(calls[0].fn).toBe('send_family_message'); expect(calls[0].args).toMatchObject({ target_link: 'link-1' });
    const bad = { rpc: async () => ({ data: null, error: { message: 'x' } }) };
    expect(await sendCheckIn(bad, 'link-1', 'Hello, we missed Aarav.')).toEqual({ ok: false, reason: 'Could not send the check-in. Nothing was sent.' });
    expect(await sendCheckIn(null, 'link-1', 'Hello')).toMatchObject({ ok: false });
  });
  it('S-37 T13 there is no WhatsApp button: the card renders no wa.me or WhatsApp link and says the check-in stays in the app', () => {
    const card = readText('src/checkins/CheckinsCard.tsx');
    expect(card).not.toMatch(/wa\.me|api\.whatsapp|Linking\.openURL|whatsappUrl/); expect(card).toContain('stays inside the app');
  });
  blocked('P42', 'S-37 T14 the check-in loader reads no phone numbers: a check-in is sent in the app, so no contact phone is fetched or carried', () => {
    const svc = readText('src/checkins/service.ts');
    expect(svc, 'service.ts still imports whatsappNumber and loads student_contacts phones for a WhatsApp button that no longer exists').not.toMatch(/whatsapp|student_contacts|phone/i);
  }, 'V4');
  blocked('P42', 'S-37 T15 the check-in is sent in the app from the card ("Send in Parent Plus"), not only "from Messages"', () => {
    expect(readText('src/checkins/CheckinsCard.tsx'), 'the card has Dismiss only; the in-app send button from the prototype is missing').toContain('Send in Parent Plus');
  }, 'V4');
});
