// Every fixed coach-facing string in the L6 engines passes the shared honest-copy guard (P147 #460 LOW follow-up).
// SIM_FOOTER is a disclaimer that names what the figure is NOT ("Not actual enrolments, income or profit"), so it is the one
// string kept out of the claim list on purpose. Fictional data only.
import { describe, expect, it } from 'vitest';
import { getPack, LAUNCH_PACKS, PACKS } from '../../src/curriculum';
import { ESTIMATE_LABEL, dataInsights, timeSavedEstimate } from '../../src/insights';
import { copyClaimError, FREE_WINDOW_LABEL, NO_SAFE_TRIAL, onlineNotSuggested, SAFETY_NOTE } from '../../src/possibilities';
import { previewChange } from '../../src/classes/previewChange';
import { REPLACEMENT_LABEL } from '../../src/classes/replacementSlots';
import { ananya, NOW, TZ } from './fixtures';

const fixed = (): string[] => {
  const input = { batches: ananya.batches, sessions: ananya.sessions, now: NOW, timezone: TZ, holidays: [] };
  const p = previewChange(input, { kind: 'move_batch', batchId: 'a2', toTime: '16:00' });
  const errors = [previewChange(input, { kind: 'move_batch', batchId: 'zz', toTime: '10:00' }), previewChange(input, { kind: 'move_batch', batchId: 'a1' }),
    previewChange(input, { kind: 'add_day', batchId: 'a1', weekday: 3 }), previewChange(input, { kind: 'add_day', batchId: 'a1', weekday: 2, minutes: 5 })];
  const d = dataInsights({ now: NOW, attendance: [{ date: '2026-12-10', present: 9, marked: 8 }], enrolments: [], fees: [] });
  return [FREE_WINDOW_LABEL, NO_SAFE_TRIAL, SAFETY_NOTE, REPLACEMENT_LABEL, ESTIMATE_LABEL, p.ok ? p.note : '',
    ...errors.map(e => (e.ok ? '' : e.error)), ...d.waiting.map(w => w.note), ...d.issues,
    timeSavedEstimate({ minutesPerClass: 0, weeklyClasses: 9 }).text, timeSavedEstimate({ minutesPerClass: 10, weeklyClasses: 0 }).text,
    ...[...LAUNCH_PACKS, 'general' as const].map(c => onlineNotSuggested(PACKS[c]) ?? '')].filter(Boolean);
};

describe('fixed L6 copy passes copyClaimError', () => {
  it('every fixed string (labels, notes, errors, waiting notes) is honest', () => {
    for (const t of fixed()) expect(copyClaimError(t, ['10']), t).toBeNull(); // '10' = the planner's minimum class length in the length error
    expect(fixed().length).toBeGreaterThan(12);
  });
  it('generated text passes with the values it was computed from as facts', () => {
    const e = timeSavedEstimate({ minutesPerClass: 10, weeklyClasses: 9 });
    expect(copyClaimError(e.text, ['1.5 hours', '10 minutes', '9 classes'])).toBeNull();
    expect(copyClaimError(onlineNotSuggested(getPack('gymnastics'))!, [])).toBeNull();
  });
});
