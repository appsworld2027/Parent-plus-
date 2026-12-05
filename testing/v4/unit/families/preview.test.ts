import { describe, expect, it } from 'vitest';
import { DISCONNECT_CONFIRM, updatesFromHandoffs, inboxTabs, parentPreview } from '../../../../src/roster/families';

const h = (id: string, state: string, at: string, note: string) => ({ id, state, reviewed_at: at, snapshot: { note } });
describe('S-14 pview data: only delivered updates, newest first', () => {
  it('keeps available_to_parent only; held, expired and cancelled never show', () => {
    const out = updatesFromHandoffs([h('1', 'awaiting_parent_link', '2026-12-01T00:00:00Z', 'a'), h('2', 'available_to_parent', '2026-12-02T00:00:00Z', 'b'), h('3', 'expired', '2026-12-03T00:00:00Z', 'c'), h('4', 'cancelled', '2026-12-04T00:00:00Z', 'd'), h('5', 'available_to_parent', '2026-12-05T00:00:00Z', 'e')]);
    expect(out.map(u => u.id)).toEqual(['5', '2']);
    expect(out[0]).toMatchObject({ kind: 'feedback', text: 'e', date: '2026-12-05' });
  });
  it('tolerates a missing note and empty input', () => {
    expect(updatesFromHandoffs([])).toEqual([]);
    expect(updatesFromHandoffs([{ id: '1', state: 'available_to_parent', reviewed_at: '2026-12-05T00:00:00Z', snapshot: {} }])[0].text).toBe('');
  });
  it('feeds parentPreview: not connected shows nothing even if rows exist', () => {
    const p = parentPreview({ status: 'invited', childName: 'Ria', className: 'Art', held: 2, delivered: updatesFromHandoffs([h('5', 'available_to_parent', '2026-12-05T00:00:00Z', 'e')]) });
    expect(p.connected).toBe(false);
  });
});
describe('S-14 disconnect wording', () => {
  it('uses the exact confirm text', () => expect(DISCONNECT_CONFIRM).toBe('Parent access ends at once. Held updates are not delivered.'));
});
describe('parent inbox minimum', () => {
  it('has updates, schedule and receipts in that order', () => expect(inboxTabs().map(t => t.key)).toEqual(['updates', 'schedule', 'receipts']));
  it('schedule and receipts say honestly when nothing exists yet', () => {
    const t = Object.fromEntries(inboxTabs().map(x => [x.key, x.empty]));
    expect(t.schedule).toMatch(/No classes scheduled/); expect(t.receipts).toMatch(/No receipts/);
  });
});
