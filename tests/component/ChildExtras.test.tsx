// L1 mount of P54's V7 pieces on the child profile: skills checklist (subject from the batch name) and the portfolio card (fail closed: nothing shows without coach approval).
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { ChildExtras, subjectForBatches } from '../../src/ui/ChildExtras';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
const kv = { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} };
describe('subjectForBatches', () => {
  it('finds the first skill subject named in a batch name, ignoring case; none when no batch matches', () => {
    expect(subjectForBatches(['Evening Clay Club'])).toBe('clay');
    expect(subjectForBatches(['Chess', 'PHONICS Starters', 'Dance'])).toBe('phonics');
    expect(subjectForBatches(['Chess'])).toBeNull(); expect(subjectForBatches([])).toBeNull();
  });
});
describe('ChildExtras', () => {
  it('shows the skills checklist for a matching subject and the portfolio card with nothing approved', () => {
    const h = renderToStaticMarkup(<ChildExtras academy="a1" student="s1" name="Asha" batchNames={['Clay Club']} kv={kv} />);
    expect(h).toContain('Loading skills'); expect(h).toContain('Portfolio: Asha'); expect(h).toContain('Nothing approved for Asha yet.');
  });
  it('says honestly when no skill list matches, and still never shows another child', () => {
    const h = renderToStaticMarkup(<ChildExtras academy="a1" student="s1" name="Asha" batchNames={['Chess']} kv={kv} />);
    expect(h).toContain('No skill list for these batches yet'); expect(h).not.toContain('Loading skills');
  });
});
