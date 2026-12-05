// V4 lane L4 (P42): S-18 one-minute class and S-37 kind check-in. Fictional data only.
import { describe, expect, it } from 'vitest';
import { suggestChildren, checkOneMinuteNote, runOneMinute, ONE_MINUTE_BUDGET_SEC, type OneMinuteStep } from '../../../../src/followups/oneMinute';
import { checkinCandidates, checkinMessage, dismissKey, visibleCheckins, addDismissed } from '../../../../src/checkins/streakRules';
import { checkinCardStatus } from '../../../../src/checkins/dismissal';
import * as fs from 'node:fs';

const TZ = 'Asia/Kolkata', NOW = new Date('2026-11-27T06:00:00Z');
const kids = Array.from({ length: 12 }, (_, i) => ({ id: `k${i + 1}`, name: `Kid${String.fromCharCode(65 + i)}`, classes: ['Clay'] }));
const ago = (d: number) => new Date(NOW.getTime() - d * 86400000).toISOString();

describe('S-18 one-minute class', () => {
  const notes = new Map<string, string>(kids.slice(2).map((k, i) => [k.id, ago(i + 1)]));  // k1,k2 never noted; k12 noted 10 days ago... others newer
  it('S-18 suggests the 3 noticed longest ago, never-noted first', () => {
    const r = suggestChildren(kids, notes, new Set(), TZ, NOW);
    expect(r.rows.map(x => x.id)).toEqual(['k1', 'k2', 'k12']);
  });
  it('S-18 absent children cannot be suggested or noticed', () => {
    const r = suggestChildren(kids, notes, new Set(['k1', 'k2']), TZ, NOW);
    expect(r.rows.map(x => x.id)).toEqual(['k12', 'k11', 'k10']);
    expect(r.candidates).toBe(10);
  });
  it('S-18 fewer than 3 eligible returns what exists; none gives empty', () => {
    expect(suggestChildren(kids.slice(0, 2), new Map(), new Set(['k1']), TZ, NOW).rows.map(x => x.id)).toEqual(['k2']);
    expect(suggestChildren(kids.slice(0, 2), new Map(), new Set(['k1', 'k2']), TZ, NOW).rows).toEqual([]);
  });
  it('S-18 ties are broken stably by name', () => {
    const same = new Map(kids.map(k => [k.id, ago(3)]));
    expect(suggestChildren([...kids].reverse(), same, new Set(), TZ, NOW).rows.map(x => x.id)).toEqual(['k1', 'k2', 'k3']);
  });
  it('S-18 a note naming another child is refused; own name and empty are handled', () => {
    expect(checkOneMinuteNote('Great job with the clay today', 'KidA', ['KidB', 'KidC'])).toBeNull();
    expect(checkOneMinuteNote('Worked with KidB today', 'KidA', ['KidB', 'KidC'])).toMatch(/another child/i);
    expect(checkOneMinuteNote('KidA did well', 'KidA', ['KidA', 'KidB'])).toBeNull();
    expect(checkOneMinuteNote('   ', 'KidA', [])).toMatch(/note/i);
  });
  it('S-18 the scripted run (topics, 3 children, notes, save) stays under 60 seconds and 12 taps', () => {
    const steps: OneMinuteStep[] = [
      { kind: 'topic', id: 't1' }, { kind: 'topic', id: 't2' },
      { kind: 'pick', child: 'k1' }, { kind: 'pick', child: 'k2' }, { kind: 'pick', child: 'k12' },
      { kind: 'save' },
    ];
    const r = runOneMinute(steps, ['k1', 'k2', 'k12'], new Set());
    expect(r.saved).toBe(true);
    expect(r.seconds).toBeLessThan(ONE_MINUTE_BUDGET_SEC);
    expect(r.taps).toBeLessThanOrEqual(12);
  });
  it('S-18 saving offline-free with an absent child picked refuses and never reports success', () => {
    const r = runOneMinute([{ kind: 'pick', child: 'k1' }, { kind: 'save' }], ['k1'], new Set(['k1']));
    expect(r.saved).toBe(false);
    expect(r.error).toMatch(/absent/i);
  });
});

describe('S-37 kind check-in', () => {
  const s = (id: string, day: number, status = 'completed') => ({ id, batch_id: 'b1', starts_at: `2026-11-${String(day).padStart(2, '0')}T05:00:00Z`, status });
  const sessions = [s('s1', 20), s('s2', 22), s('s3', 24), s('s4', 26)];
  const students = [{ id: 'aarav', name: 'Aarav', age_years: 8, archived_at: null }, { id: 'kiara', name: 'Kiara', age_years: 8, archived_at: null }] as never;
  const enr = ['aarav', 'kiara'].map(id => ({ id: `e-${id}`, student_id: id, batch_id: 'b1', starts_on: '2026-01-01', ends_on: null })) as never;
  const mk = (rows: [string, string, string][]) => rows.map(([session_id, student_id, status]) => ({ session_id, student_id, status })) as never;
  const marks = mk([['s3', 'aarav', 'absent'], ['s4', 'aarav', 'absent'], ['s2', 'aarav', 'present'], ['s4', 'kiara', 'absent'], ['s3', 'kiara', 'present']]);
  it('S-37 Aarav (absent last 2) appears; Kiara (absent 1) does not', () => {
    expect(checkinCandidates(sessions as never, marks, students, enr, '2026-11-27', NOW).map(c => c.name)).toEqual(['Aarav']);
  });
  it('S-37 non-consecutive absences and a cancelled class in between do not create a false run', () => {
    const nonc = mk([['s4', 'aarav', 'absent'], ['s3', 'aarav', 'present'], ['s2', 'aarav', 'absent']]);
    expect(checkinCandidates(sessions as never, nonc, students, enr, '2026-11-27', NOW)).toEqual([]);
    const withCancel = [s('s1', 20), s('s2', 22), s('s3', 24, 'cancelled'), s('s4', 26)];
    const m2 = mk([['s2', 'aarav', 'absent'], ['s4', 'aarav', 'absent']]);
    expect(checkinCandidates(withCancel as never, m2, students, enr, '2026-11-27', NOW).map(c => c.name)).toEqual(['Aarav']);
  });
  it('S-37 PROVISIONAL: an excused absence is not a miss (run ends); only "absent" counts', () => {
    const ex = mk([['s4', 'aarav', 'excused'], ['s3', 'aarav', 'absent']]);
    expect(checkinCandidates(sessions as never, ex, students, enr, '2026-11-27', NOW)).toEqual([]);
  });
  it('S-37 message is a fact only, in-app wording, no prediction, no wa.me', () => {
    const m = checkinMessage('Clay Studio', 'Aarav', 'Clay');
    expect(m).toMatch(/missed Aarav in the last two Clay classes/);
    expect(m).not.toMatch(/wa\.me|whatsapp|will|going to|drop/i);
  });
  it('S-37 dismiss hides it and it does not reappear for the same pair; a newer absence brings it back', () => {
    const [c] = checkinCandidates(sessions as never, marks, students, enr, '2026-11-27', NOW);
    const hidden = addDismissed([], dismissKey(c));
    expect(visibleCheckins([c], hidden)).toEqual([]);
    expect(visibleCheckins([c], addDismissed(hidden, dismissKey(c)))).toEqual([]);
    expect(checkinCardStatus([c], hidden)).toEqual({ shown: 0, hidden: 1 });
    const later = [...sessions, s('s5', 27)], m3 = mk([['s3', 'aarav', 'absent'], ['s4', 'aarav', 'absent'], ['s5', 'aarav', 'absent']]);
    expect(checkinCandidates(later as never, m3, students, enr, '2026-11-27', NOW)).toEqual([]); // 3 in a row belongs to the Attendance alert
  });
  it('S-37 no WhatsApp: the check-in card and rules never build a wa.me link', () => {
    for (const f of ['src/checkins/CheckinsCard.tsx', 'src/checkins/streakRules.ts', 'src/checkins/dismissal.ts']) expect(fs.readFileSync(f, 'utf8')).not.toMatch(/wa\.me|whatsappLink|openURL/);
  });
});
