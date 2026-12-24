// DEF-B5 independent-review fixes: other scripts, short names, promise precision, fail-closed reads (CC-21..27).
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-fixed' }));
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { flagged, mentionsOtherChild, monthlyReport } from '../../src/reports/monthlyReport';
import { loadFacts, pagedAll } from '../../src/reports/MonthlyReportCard';
import { fakeSupabase } from '../support/fakeSupabase';
const tz = 'Asia/Kolkata';
const att = [3, 10].map(d => ({ status: 'present', starts_at: `2026-11-${String(d).padStart(2, '0')}T12:00:00Z` }));
const self = 'Fictional Ria Shah';
describe('names in other scripts, short names, promise precision', () => {
  it('CC-21 Devanagari names match as whole words or as the start of one, never inside an ordinary word', () => {
    expect(mentionsOtherChild('आरव के साथ मिट्टी बनाई', ['आरव'], self)).toBe(true);
    // Until 24 Dec 2026 this was false. Now a word that starts with the name counts as the name (P125, provisional, V6-R-26); a child's own longer name stays theirs.
    expect(mentionsOtherChild('आरवी के साथ', ['आरव'], self)).toBe(true); expect(mentionsOtherChild('आरवी नाची', ['आरव'], 'आरवी')).toBe(false); expect(mentionsOtherChild('परीक्षा कल है', ['परी'], self)).toBe(false);
  });
  it('CC-22 NFC and NFD forms of the same name match both ways', () => {
    expect(mentionsOtherChild('Played with José today', ['José'], self)).toBe(true);
    expect(mentionsOtherChild('Played with José today', ['José'], self)).toBe(true);
  });
  it('CC-23 short names (Om, Jo, Ai) match only as the whole word, also as a part of a longer name (V6-R-26, 23 Dec 2026)', () => {
    for (const nm of ['Om', 'Jo', 'Ai']) expect(mentionsOtherChild(`Sat next to ${nm} today`, [nm], self)).toBe(true);
    expect(mentionsOtherChild('Whole class did a homework', ['Om'], self)).toBe(false);
    // With a capital it may be "Jobhai": this card cannot ask, so it counts (P125 on QA-DEF-13580, 05-DECISIONS.md section 18). In small letters it is a word.
    expect(mentionsOtherChild('Joined the group', ['Jo'], self)).toBe(true); expect(mentionsOtherChild('She joined the group', ['Jo'], self)).toBe(false);
    expect(mentionsOtherChild('Sat with om today', ['Om Sharma'], self)).toBe(true);
    expect(mentionsOtherChild('Sat with Sharma today', ['Om Sharma'], self)).toBe(true);
  });
  it('CC-24 a curly apostrophe is treated like a straight one', () => {
    expect(mentionsOtherChild('Helped D’Souza with clay', ["D'Souza"], self)).toBe(true);
    expect(mentionsOtherChild("Helped Jo's friend", ['Jo'], self)).toBe(true);
  });
  it('CC-25 "we will learn fractions" is allowed; "will master fractions" stays flagged; a Next line saying will learn is not blocked', () => {
    expect(flagged('we will learn fractions')).toBe(false); expect(flagged('will master fractions')).toBe(true);
    expect(monthlyReport('A', 'Ria', '2026-11', tz, att, [], 'we will learn pinch pots').nextBlocked).toBeNull();
  });
});
describe('fail-closed reads', () => {
  it('CC-26 pagedAll rethrows a query error instead of returning partial rows', async () => {
    await expect(pagedAll(async () => ({ data: null, error: new Error('boom') }))).rejects.toThrow('boom');
  });
  it('CC-27 loadFacts rejects when the students (names) query fails', async () => {
    const { client } = fakeSupabase(c => c.table === 'students' ? { error: new Error('students down') } : { data: [] });
    await expect(loadFacts(client as any, 'a', 's', '2026-11', tz)).rejects.toBeTruthy();
  });
  it('CC-27b loadFacts returns other names, excluding the child', async () => {
    const { client, calls } = fakeSupabase(c => c.table === 'students' ? { data: [{ id: 't', name: 'Fictional Tara' }] } : { data: [] });
    const r = await loadFacts(client as any, 'a', 's', '2026-11', tz);
    expect(r.others).toEqual(['Fictional Tara']); expect(calls.find(c => c.table === 'students')!.filters.some(f => f[0] === 'neq' && f[2] === 's')).toBe(true);
  });
});
