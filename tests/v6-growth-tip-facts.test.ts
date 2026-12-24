// Whom a tip on At a glance is for: the same stage and coach type as Today. Fictional data only.
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
vi.mock('../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {} } }));
import { tipFactsOf } from '../src/v6/growth/tipFacts';
import type { TodayRows } from '../src/v6/today/model';

const NOW = new Date('2026-12-21T04:11:00Z'), at = (day: number, hour: number) => new Date(Date.UTC(2026, 11, day, hour - 5, -30)).toISOString();
const rows = (classes: number, over: Partial<TodayRows> = {}): TodayRows => ({ timezone: 'Asia/Kolkata', batches: Array.from({ length: classes }, (_, i) => ({ id: `b${i}`, name: `Class ${i}` })), sessions: Array.from({ length: classes }, (_, i) => ({ id: `s${i}`, batch_id: `b${i}`, starts_at: at(21 + (i % 5), 12), ends_at: at(21 + (i % 5), 13), status: 'scheduled' })),
  studentCount: 5, studentNames: [], batchStudents: {}, courseSince: '2026-12-01T00:00:00Z', runs: [], drafts: [], draftKids: {}, everyone: [], lastFeedbackAt: null, lastSeenAt: NOW.toISOString(), marks: {}, present: {}, about: {}, teach: { timezone: 'Asia/Kolkata', batches: [], students: [], enrolments: [], sessions: [] }, ...over } as unknown as TodayRows);
describe('tipFactsOf', () => {
  it('a steady coach of a few classes, one of many, and one who has nobody to teach yet', () => {
    expect(tipFactsOf(rows(3), 'Owner', NOW)).toEqual({ stage: 7, coachType: 'independent' }); expect(tipFactsOf(rows(5), 'Owner', NOW)).toEqual({ stage: 7, coachType: 'multi_batch' });
    expect(tipFactsOf(rows(2, { studentCount: 0, courseSince: null }), 'Owner', NOW)).toEqual({ stage: 3, coachType: 'new_no_students' });
  });
  it('the owner’s own record could not be read: nothing is said', () => expect(tipFactsOf(rows(3, { about: undefined }), 'Owner', NOW)).toBeNull());
});
