// Browserless render of the P4 cards: coach page, public page, My Week, fee plan helper, unwell entry (CP-01/06/07/13, MW-02/03/04/06, FP-01..05).
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
import { CoachPageCard } from '../../src/coachpage/CoachPageCard';
import { PublicView, tokenFromPath } from '../../src/coachpage/PublicCoachPage';
import { WeekView } from '../../src/today/MyWeekCard';
import { FeePlanCard } from '../../src/fees/FeePlanCard';
import { UnwellCard } from '../../src/classes/UnwellCard';
import { buildWeek } from '../../src/today/myWeek';
const text = (h: string) => h.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');
const values = { activity: 'Clay modelling', about: 'Weekend clay classes for young children.', age_group: '4 to 7', area: 'Fictional Area', price_note: '' };
const noop = () => {};
describe('coach page card', () => {
  it('CP-01 starts Off, with no link and a Share button; the label is Activity, never Sport', () => {
    const t = text(renderToStaticMarkup(<CoachPageCard onOpenProfile={noop} initial={{ eligible: true, status: 'off', token: null, values }} />));
    expect(t).toContain('Off'); expect(t).toContain('Activity'); expect(t).not.toMatch(/Sport/); expect(t).not.toContain('Stop sharing'); expect(t).toContain('Share page by link');
    expect(t).toContain('Never add children'); expect(t).toContain('not a street address');
  });
  it('FB16-S2-05 (was CP-02) a coach who is not verified is not told to get verified and sees no Profile prompt', () => {
    const t = text(renderToStaticMarkup(<CoachPageCard onOpenProfile={noop} initial={{ eligible: false, status: 'off', token: null, values }} />)); expect(t).not.toContain('Get verified first'); expect(t).not.toContain('Go to Profile');
  });
  it('CP-09 a shared page shows its link and a Stop sharing button', () => {
    const t = text(renderToStaticMarkup(<CoachPageCard onOpenProfile={noop} initial={{ eligible: true, status: 'shared', token: 'a'.repeat(64), values }} />));
    expect(t).toContain('Shared by link'); expect(t).toContain('/c/' + 'a'.repeat(64)); expect(t).toContain('Stop sharing');
  });
  it('CP-12 while loading it says so and offers nothing to tap', () => { const t = text(renderToStaticMarkup(<CoachPageCard onOpenProfile={noop} />)); expect(t).toContain('Loading your coach page'); expect(t).not.toContain('Share page by link'); });
});
describe('public coach page', () => {
  it('CP-07 shows only the whitelisted content', () => {
    const t = text(renderToStaticMarkup(<PublicView state={{ page: { coach_name: 'Fictional Coach', ...values } }} />));
    for (const x of ['Fictional Coach', 'Clay modelling', 'Age group: 4 to 7', 'Area: Fictional Area']) expect(t).toContain(x);
  });
  it('CP-08 an unavailable page gives one plain message with no detail', () => { const t = text(renderToStaticMarkup(<PublicView state={{ page: null }} />)); expect(t).toContain('This page is not available'); expect(t).not.toMatch(/off|unpublished|verified/i); });
  it('CP-08 a failed load is a retryable message, not "not available"', () => expect(text(renderToStaticMarkup(<PublicView state="error" />))).toContain('could not load'));
  it('the link path accepts exactly a 64-character token', () => {
    expect(tokenFromPath('/c/' + 'a'.repeat(64))).toBe('a'.repeat(64)); for (const p of ['/c/short', '/c/' + 'a'.repeat(63), '/c/' + 'a'.repeat(65), '/c/../x', '/parent', '/']) expect(tokenFromPath(p)).toBeNull();
  });
});
const tz = 'Asia/Kolkata';
const sess = (id: string, b: string, at: string, end: string, status: 'scheduled' | 'cancelled' = 'scheduled') => ({ id, batch_id: b, starts_at: at, ends_at: end, room: '', status, attendance_revision: 0 });
describe('My Week view', () => {
  const a1 = { id: 'a1', name: 'Fictional Arts', timezone: tz, batches: { b: 'Clay Club' }, sessions: [sess('1', 'b', '2026-12-02T11:30:00Z', '2026-12-02T12:30:00Z')], error: false };
  const a2 = { id: 'a2', name: 'Fictional Sports', timezone: tz, batches: { c: 'Cricket' }, sessions: [sess('2', 'c', '2026-12-02T12:00:00Z', '2026-12-02T13:00:00Z'), sess('3', 'c', '2026-12-03T05:00:00Z', '2026-12-03T06:00:00Z', 'cancelled')], error: false };
  it('MW-02/03 both academies are shown by name, a clash is flagged, a cancelled class is marked', () => {
    const t = text(renderToStaticMarkup(<WeekView week={buildWeek([a1, a2], '2026-12-02')} onRetry={noop} />));
    expect(t).toContain('Fictional Arts'); expect(t).toContain('Fictional Sports'); expect(t).toContain('clashes with another academy'); expect(t).toContain('cancelled');
  });
  it('MW-04 a failed academy is named with Retry, and the rest still shows', () => {
    const t = text(renderToStaticMarkup(<WeekView week={buildWeek([a1, { ...a2, sessions: [], error: true }], '2026-12-02')} onRetry={noop} />));
    expect(t).toContain('Could not load: Fictional Sports'); expect(t).toContain('Retry'); expect(t).toContain('Clay Club'); expect(t).not.toContain('No classes this week');
  });
  it('MW-06 an empty week says so; loading says loading', () => {
    expect(text(renderToStaticMarkup(<WeekView week={buildWeek([a1], '2027-01-10')} onRetry={noop} />))).toContain('No classes this week.');
    expect(text(renderToStaticMarkup(<WeekView week={null} onRetry={noop} />))).toContain('Loading your week');
  });
});
describe('fee plan helper', () => {
  it('FP-01 shows the proposal and says nothing is saved', () => {
    const t = text(renderToStaticMarkup(<FeePlanCard defaultOpen defaultAmount="1500" />)); expect(t).toContain('First child: ₹1,500'); expect(t).toContain('proposal only'); expect(t).toContain('Nothing is saved or invoiced');
  });
  it('FP-05 an invalid amount shows a plain message and no proposal', () => {
    const t = text(renderToStaticMarkup(<FeePlanCard defaultOpen defaultAmount="-5" />)); expect(t).toContain('Enter an amount above 0'); expect(t).not.toContain('First child');
  });
  it('FP-05 no amount yet gives guidance, not an error', () => expect(text(renderToStaticMarkup(<FeePlanCard defaultOpen />))).toContain('Enter an amount to see the proposal.'));
});
describe('unwell entry', () => { it('is a single closed button until the coach opens it (no accidental cancellations)', () => {
  const t = text(renderToStaticMarkup(<UnwellCard academy={{ id: 'a', timezone: tz }} today="2026-12-02" />)); expect(t).toContain('I cannot teach today'); expect(t).not.toContain('Cancel today’s classes'); // P70: v4 wording (S-33 T1)
}); });
