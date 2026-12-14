// W2.11 contract test for module 1 Coach Profile / 17 persona part (MODULE-CONTRACTS.md section 2). Imports ONLY src/persona/index.ts.
import { describe, expect, it } from 'vitest';
import { derivePersona } from '../../../src/persona';

describe('persona contract', () => {
  it('derives from batch names with every field marked inferred, and is deterministic', () => {
    const input = { profileName: 'Ananya Rao', batches: [{ id: 'a1', name: 'Little Strokes 4 PM', archived_at: null }] };
    const p = derivePersona(input);
    expect(derivePersona(input)).toEqual(p);
    expect(p.primary).toBe('drawing');
    expect(p.batchExpertise).toEqual({ a1: 'drawing' });
    expect(p.provenance.expertise).toBe('inferred');
  });
  it('no gender inference: with no declared avatar the style is neutral', () => {
    for (const name of ['Ananya Rao', 'Arjun Mehta', 'Neha Iyer']) expect(derivePersona({ profileName: name, batches: [] }).avatar.style).toBe('neutral');
  });
  it('a declared override wins and is marked declared', () => {
    const p = derivePersona({ profileName: 'Ananya Rao', batches: [], overrides: { themeKey: 'mint', coachType: 'academy_owner' } });
    expect(p.themeKey).toBe('mint');
    expect(p.provenance.themeKey).toBe('declared');
    expect(p.provenance.coachType).toBe('declared');
  });
  it('no batches and no profile text → the general pack (never empty)', () => {
    expect(derivePersona({ batches: [] }).primary).toBe('general');
  });
});
