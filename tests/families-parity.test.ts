// V3 parity with prototype v4 view `families` (P86 G3 review): per-batch "c of t connected" rows and the batch name in "What this parent sees".
import { describe, expect, it } from 'vitest';
import { batchConnections, batchNameFor, type FamilyRow } from '../src/roster/families';

const row = (id: string, status: FamilyRow['status']): FamilyRow => ({ student_id: id, student_name: id, status, link_id: null, request_id: null, held_count: 0, oldest_held_expires_at: null });
const m = { batches: [{ id: 'b1', name: 'Clay Juniors' }, { id: 'b2', name: 'Weekend Makers' }, { id: 'b3', name: 'Empty Batch' }],
  enrolments: [{ student_id: 'ria', batch_id: 'b1' }, { student_id: 'kabir', batch_id: 'b1' }, { student_id: 'ria', batch_id: 'b2' }, { student_id: 'zoya', batch_id: 'b2' }, { student_id: 'zoya', batch_id: 'b2' }, { student_id: 'ghost', batch_id: 'b1' }] };
const rows = [row('ria', 'connected'), row('kabir', 'invited'), row('zoya', 'left')];

describe('families per-batch connection rows', () => {
  it('counts each enrolled child once per batch; left children and children not on the families list are not counted', () => {
    expect(batchConnections(rows, m)).toEqual([
      { batch_id: 'b1', name: 'Clay Juniors', connected: 1, total: 2, percent: 50 },
      { batch_id: 'b2', name: 'Weekend Makers', connected: 1, total: 1, percent: 100 },
      { batch_id: 'b3', name: 'Empty Batch', connected: 0, total: 0, percent: 0 },
    ]);
  });
  it('no batches gives no rows', () => { expect(batchConnections(rows, { batches: [], enrolments: [] })).toEqual([]); });
  it('the parent preview heading uses the child\'s first batch, or nothing when the child has none', () => {
    expect(batchNameFor('ria', m)).toBe('Clay Juniors'); expect(batchNameFor('kabir', m)).toBe('Clay Juniors');
    expect(batchNameFor('nobody', m)).toBeNull(); expect(batchNameFor('ria', undefined)).toBeNull();
  });
});
