// W2.11 Pipeline A "First meaningful value" (MODULE-CONTRACTS.md section 3.4; requirements 3.01, 3.02).
// The batch save (stage 1) is the caller's and is already committed; runFirstValue never throws and degrades stage by stage.
import { describe, expect, it } from 'vitest';
import { createEventBus, runFirstValue, type ContextInput } from '../../src/experience';
import { derivePersona } from '../../src/persona';
import { ananya, NOW, TZ } from './fixtures';

const first = ananya.batches.slice(0, 1);
const input = (over: Partial<ContextInput> = {}): ContextInput => ({
  coachId: 'coach-ananya', persona: derivePersona({ profileName: ananya.name, batches: first }),
  now: NOW, timezone: TZ, batches: first, sessions: ananya.sessions.filter(s => s.batch_id === 'a1'), holidays: [], studentCount: 0,
  behaviour: { opened: [], dismissed: [], ideas: [] }, operational: [], page: 'none', ...over,
});

describe('Pipeline A: first meaningful value (3.01, 3.02)', () => {
  it('3.01: the first saved batch gives the one-time celebration first, and returns the celebratedAt to store', async () => {
    const r = await runFirstValue({ batchId: 'a1', context: input(), stages: { ensurePageDraft: async () => 'created' } });
    expect(r.feed?.sections[0].type).toBe('celebration');   // copy is L1's (registry); the pipeline only orders and stores it
    expect(r.celebratedAt).toBe(NOW.toISOString());
  });
  it('3.01: once celebratedAt is stored, a later run shows no celebration (shown once per coach)', async () => {
    const r = await runFirstValue({ batchId: 'a1', context: input({ behaviour: { opened: [], dismissed: [], ideas: [], celebratedAt: NOW.toISOString() } }) });
    expect(r.feed?.sections.map(c => c.type)).not.toContain('celebration');
    expect(r.celebratedAt).toBeNull();
  });
  it('3.02: next-class plan, Try This, glance, observations and the page draft exist with no further input', async () => {
    const r = await runFirstValue({ batchId: 'a1', context: input(), stages: { ensurePageDraft: async () => 'created' } });
    expect(r.context?.nextSession?.planTitle).toBeTruthy();
    expect(r.context?.tryThis).toBeTruthy();
    expect(r.context?.glance?.weeklySessions).toBe(3);
    expect(Array.isArray(r.context?.observations)).toBe(true);
    expect(r.page).toBe('created');
    expect(r.context?.page).toBe('draft');
    expect(r.degraded).toEqual([]);
  });
  it('emits BatchCreated once with the batch id only', async () => {
    const bus = createEventBus(); const seen: unknown[] = [];
    bus.on('BatchCreated', e => { seen.push(e); });
    const r = await runFirstValue({ batchId: 'a1', context: input(), bus });
    expect(seen).toEqual([{ type: 'BatchCreated', batchId: 'a1' }]);
    expect(r.events).toEqual({ delivered: 1, failed: 0 });
  });
  it('a failing optional stage never fails the run: page draft error, throwing listener, broken enrichment', async () => {
    const bus = createEventBus();
    bus.on('BatchCreated', () => { throw new Error('listener down'); });
    const r = await runFirstValue({ batchId: 'a1', context: input({ timezone: 'Not/AZone' }), bus, stages: { ensurePageDraft: async () => { throw new Error('network'); } } });
    expect(r.page).toBe('failed');
    expect(r.events).toEqual({ delivered: 0, failed: 1 });
    expect(r.degraded).toContain('pageDraft');
    expect(r.feed).not.toBeNull();                       // Today still renders
  });
  it('a context failure returns feed null with "context" degraded, never throws (caller falls back to the V4 Today)', async () => {
    const r = await runFirstValue({ batchId: 'a1', context: input({ persona: null as never }) });
    expect(r.feed).toBeNull();
    expect(r.degraded).toContain('context');
  });
  it('no page stage given → page "skipped" and the context keeps its page state', async () => {
    const r = await runFirstValue({ batchId: 'a1', context: input({ page: 'shared' }) });
    expect(r.page).toBe('skipped');
    expect(r.context?.page).toBe('shared');
  });
  it('running Pipeline A twice with the same input gives the same result (idempotent; page draft reports exists)', async () => {
    let rows = 0;
    const ensurePageDraft = async () => (rows++ === 0 ? 'created' as const : 'exists' as const);
    const a = await runFirstValue({ batchId: 'a1', context: input(), stages: { ensurePageDraft } });
    const b = await runFirstValue({ batchId: 'a1', context: input(), stages: { ensurePageDraft } });
    expect({ ...b, page: 'created' }).toEqual(a);
    expect(b.page).toBe('exists');
    expect(rows).toBe(2);
  });
});
