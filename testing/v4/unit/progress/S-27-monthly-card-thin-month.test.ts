// S-27 Monthly card on a thin month; approval withdrawn when records change. Expectations come from
// docs/product/coach-plus-pm-pack/05-scenarios.md S-27, 08-rules-states-data.md (child card states, rule 13), 09 (guardrails 3 and 4)
// and prototype v4 V.card / A.okcard. Fictional data only. Owner of the open parts: P44 (progress lane).
import { describe, expect, it, vi } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { blocked, ROOT } from '../../helpers';

vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-fixed' }));
vi.mock('../../../../src/auth/client', () => ({ supabase: null }));
import { flagged, monthlyReport } from '../../../../src/reports/monthlyReport';

const tz = 'Asia/Kolkata';
const ACADEMY = 'Fictional Clay Studio';
const walk = (dir: string, exts: string[]): string[] => readdirSync(join(ROOT, dir)).flatMap(n => {
  const rel = `${dir}/${n}`; return statSync(join(ROOT, rel)).isDirectory() ? walk(rel, exts) : exts.some(e => n.endsWith(e)) ? [rel] : [];
});
const sourceText = () => walk('src', ['.ts', '.tsx']).map(f => readFileSync(join(ROOT, f), 'utf8')).join('\n');
const sqlText = () => [...walk('supabase/candidates', ['.sql']), ...walk('supabase/migrations', ['.sql'])].map(f => readFileSync(join(ROOT, f), 'utf8')).join('\n');

// Fixture "Aarav Test": one saved attendance mark and one coach observation in November 2026 (a thin month).
const oneMark = [{ status: 'present', starts_at: '2026-11-03T12:00:00Z' }];
const oneNote = [{ recorded_at: '2026-11-04T08:00:00Z', note: 'Rolled a coil pot with help.' }];

describe('S-27 monthly card, thin and empty months', () => {
  it('S-27 T1 zero observations and no attendance: the card is empty, says nothing was recorded and offers no class line or next line', () => {
    const r = monthlyReport(ACADEMY, 'Aarav Test', '2026-11', tz, [], [], 'Wheel next');
    expect(r.empty).toBe(true);
    expect(r.text).toContain('Nothing was recorded this month.');
    expect(r.text).not.toContain('Classes:');
    expect(r.text).not.toContain('Next in class');
    expect(r.text).not.toContain('From the coach');
  });
  it('S-27 T2 two facts (one class and one note) is not thin; one fact alone is thin and says little was noted', () => {
    const thin = monthlyReport(ACADEMY, 'Aarav Test', '2026-11', tz, oneMark, oneNote);
    expect([thin.held, thin.notes.length, thin.thin, thin.empty]).toEqual([1, 1, false, false]);
    // Boundary from the recorded rule (CC-06): fewer than 2 facts is thin; exactly 2 is not.
    const single = monthlyReport(ACADEMY, 'Aarav Test', '2026-11', tz, [], oneNote);
    expect(single.thin).toBe(true);
    expect(single.text).toMatch(/not much was recorded|only a little was noted/i);
  });
  it('S-27 T3 a thin month implies nothing: no judgement, rank, comparison, prediction or diagnosis words', () => {
    const single = monthlyReport(ACADEMY, 'Aarav Test', '2026-11', tz, [{ status: 'absent', starts_at: '2026-11-03T12:00:00Z' }], []);
    expect(single.thin).toBe(true);
    expect(flagged(single.text)).toBe(false);
    expect(single.text).not.toMatch(/\d\s?%|behind|ahead|struggl|concern|worr|improv|decline/i);
  });
  it('S-27 T4 promise language in the "next" line is left out and the coach is told why', () => {
    const r = monthlyReport(ACADEMY, 'Aarav Test', '2026-11', tz, oneMark, oneNote, 'Will be fluent in 6 weeks');
    expect(r.nextBlocked).toContain('sounds like a deadline, rank or comparison');
    expect(r.text).not.toContain('fluent');
    expect(r.text).not.toContain('Next in class');
  });
  it('S-27 T5 no diagnosis or labels: a coach note with a label word is flagged for review before sharing', () => {
    const r = monthlyReport(ACADEMY, 'Aarav Test', '2026-11', tz, oneMark, [{ recorded_at: '2026-11-05T08:00:00Z', note: 'Seems slow, maybe ADHD' }]);
    expect(r.noteWarning).toBe(true);
  });
  it('S-27 T6 another child named in the coach note is kept out of this child card', () => {
    const r = monthlyReport(ACADEMY, 'Aarav Test', '2026-11', tz, oneMark, [{ recorded_at: '2026-11-05T08:00:00Z', note: 'Better than Meera Test today' }], undefined, ['Meera Test']);
    expect(r.text).not.toContain('Meera');
    expect(r.namedNotes).toBe(1);
  });
});

describe('S-27 child card approval and withdrawal (prototype v4 V.card, state model "Child card")', () => {
  blocked('P44', 'S-27 T7 the card page shows the exact thin-month sentence from the prototype', () => {
    const src = sourceText();
    expect(src.includes('Only a little was noted this month. This says nothing about how the child is doing.'), 'copy "Only a little was noted this month. This says nothing about how the child is doing." is not in src/').toBe(true);
  }, 'V7');
  blocked('P44', 'S-27 T8 changed records after approval show the exact withdrawal sentence and remove the approval', () => {
    const src = sourceText();
    expect(src.includes('The records changed after you approved this card. Check it again.'), 'copy "The records changed after you approved this card. Check it again." is not in src/').toBe(true);
  }, 'V7');
  blocked('P44', 'S-27 T9 child_card is stored with student, month, status (approved or withdrawn), signature of the records and idea; parents read only approved cards', () => {
    const sql = sqlText();
    const table = /create table (?:if not exists )?public\.child_cards?\b[\s\S]*?\);/i.exec(sql)?.[0] ?? '';
    expect(table !== '', 'no table public.child_card(s) in supabase/').toBe(true);
    for (const col of ['student_id', 'month', 'status', 'signature', 'idea']) expect(new RegExp(`\\b${col}\\b`).test(table), `column ${col} missing`).toBe(true);
    expect(/approved/.test(table) && /withdrawn/.test(table), 'status must allow approved and withdrawn').toBe(true);
    expect(/child_cards?[\s\S]{0,1500}status\s*=\s*'approved'/i.test(sql), 'parent read must be limited to status approved').toBe(true);
  }, 'V7');
  blocked('P44', 'S-27 T10 approving a card with nothing recorded is refused with "There is nothing recorded to share yet."', () => {
    expect(sourceText().includes('There is nothing recorded to share yet.'), 'refusal copy "There is nothing recorded to share yet." is not in src/').toBe(true);
  }, 'V7');
});
