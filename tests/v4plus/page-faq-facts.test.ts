// W3.2 (10.04, 10.06, 10.07, 10.09): FAQ facts built from the PUBLISHED page record, and the by-ref FAQ read. Fictional data only.
import { beforeEach, describe, expect, it, vi } from 'vitest';
const calls: [string, unknown][] = []; let reply: { data: unknown; error: unknown } = { data: {}, error: null };
vi.mock('../../src/auth/client', () => ({ supabase: { rpc: async (n: string, a: unknown) => { calls.push([n, a]); if (reply.error === 'throw') throw new Error('net'); return reply; } } }));
import { faqFactsFromPage } from '../../src/coachpage/pageFacts';
import { loadFaqByRef } from '../../src/coachpage/service';
import { answer, ask } from '../../src/faq';
import type { PublicPageV2 } from '../../src/coachpage/pageV2';

const page: PublicPageV2 = { coach_name: 'Fictional Coach', activity: 'Clay modelling', about: 'Weekend clay classes for young children, taught my way.', age_group: '4 to 7', area: 'Fictional Area', price_note: '',
  experience: 'Teaching clay since 2019', qualifications: 'BFA in sculpture', philosophy: '', teaching_modes: ['offline', 'home'], programmes: [], contact_channels: [], photo_url: null, theme_key: null, pack: 'drawing', slug: 'fictional-clay',
  timings: [{ label: 'Fictional Pots', day: 'Sat', time: '10:00', minutes: 60, seats: 2 }, { label: 'Class group', day: 'Sun', time: '17:30', minutes: 60, seats: null }] };
beforeEach(() => { calls.length = 0; reply = { data: {}, error: null }; });

describe('faqFactsFromPage', () => {
  it('uses only published page fields: coach, activity, age, area, mode, experience, days, times, duration, seats', () => {
    const f = faqFactsFromPage(page, null);
    expect(f).toMatchObject({ published: true, coachName: 'Fictional Coach', subjects: ['Clay modelling'], ageGroup: '4 to 7', area: 'Fictional Area', experience: 'Teaching clay since 2019', qualifications: 'BFA in sculpture', durationMinutes: 60 });
    expect(f.days).toEqual(['Sat', 'Sun']); expect(f.times).toEqual(['10:00', '17:30']); expect(f.mode).toBe('Classes at my place, Home tutoring'); expect(f.seats).toBe('2 seats open in Fictional Pots');
  });
  it('mixed class lengths give no single duration (nothing invented)', () => expect(faqFactsFromPage({ ...page, timings: [{ ...page.timings[0] }, { ...page.timings[1], minutes: 45 }] }, null).durationMinutes).toBeNull());
  it('no timings: days, times and seats stay empty so the chip says "Ask the coach"', () => {
    const f = faqFactsFromPage({ ...page, timings: [] }, null); expect(f.days ?? []).toEqual([]); expect(f.seats).toBeUndefined(); expect(answer('time', f)).toMatchObject({ missing: true, route: 'askCoach' });
  });
  it('10.06 a chip answers from published facts; custom published answers win; a draft-only intent is not available', () => {
    expect(answer('age', faqFactsFromPage(page, null)).text).toContain('4 to 7');
    expect(answer('fees', faqFactsFromPage(page, { fees: 'Fees are shared after a short call.' })).text).toContain('Fees are shared after a short call.');
    expect(answer('fees', faqFactsFromPage(page, null)).missing).toBe(true);
  });
  it('answers that fail the public-text rules are dropped (a phone number never reaches a guest)', () => {
    expect(faqFactsFromPage(page, { fees: 'Call 9876543210 for fees' }).answers?.fees).toBeUndefined();
  });
  it('10.07 a free question with no matching published fact routes to Ask the coach', () => expect(ask('Do you teach astronomy at the moon base?', faqFactsFromPage(page, null)).route).toBe('askCoach'));
});

describe('loadFaqByRef', () => {
  it('calls the by-ref read with the slug and returns the published answers', async () => {
    reply = { data: { fees: 'Fees after a call.' }, error: null }; expect(await loadFaqByRef({ kind: 'slug', ref: 'fictional-clay' })).toEqual({ fees: 'Fees after a call.' });
    expect(calls).toEqual([['get_shared_coach_faq_by_ref', { p_ref: 'fictional-clay' }]]);
  });
  it('an error, a throw or a non-object gives null (chips still work from the page facts)', async () => {
    reply = { data: null, error: { message: 'x' } }; expect(await loadFaqByRef({ kind: 'slug', ref: 'a-b' })).toBeNull();
    reply = { data: 'nope', error: null }; expect(await loadFaqByRef({ kind: 'slug', ref: 'a-b' })).toBeNull();
    reply = { data: null, error: 'throw' }; expect(await loadFaqByRef({ kind: 'slug', ref: 'a-b' })).toBeNull();
  });
});
