// 8.06 (P166): the page editor offers "Add from my roadmap" only for classes with an approved roadmap on this device. Fictional data only.
import { describe, expect, it } from 'vitest';
import { loadApprovedRoadmaps } from '../../src/coachpage/roadmapSource';
import { pathKey } from '../../src/teachingpath/store';
const stage = (name: string) => ({ name, when: 'Week 1', acts: ['Draw a line'], signs: [] });
const stored = (batch: string, versions: unknown[], draft: unknown = null) => JSON.stringify({ batchId: batch, draft, versions });
const v1 = { version: 1, approvedAt: '2026-12-01T00:00:00.000Z', stages: [stage('Lines'), stage('Shapes')] };
function kv(map: Record<string, string>) { return { getItem: async (k: string) => map[k] ?? null, setItem: async () => undefined, removeItem: async () => undefined }; }
const client = (rows: unknown[] | null, error: unknown = null) => ({ from: () => ({ select: () => ({ is: async () => ({ data: rows as never, error }) }) }) }) as never;
describe('loadApprovedRoadmaps', () => {
  it('returns the approved stage names for a class, and skips classes with no approved version', async () => {
    const r = await loadApprovedRoadmaps(client([{ id: 'b1', name: 'Little Strokes', academy_id: 'a1' }, { id: 'b2', name: 'No path', academy_id: 'a1' }]), kv({ [pathKey('a1', 'b1')]: stored('b1', [v1]) }));
    expect(r).toEqual([{ name: 'Little Strokes', themes: ['Lines', 'Shapes'] }]);
  });
  it('a draft alone is never offered', async () => {
    const r = await loadApprovedRoadmaps(client([{ id: 'b1', name: 'Draft only', academy_id: 'a1' }]), kv({ [pathKey('a1', 'b1')]: stored('b1', [], { stages: [stage('Secret')], source: 'x' }) }));
    expect(r).toEqual([]);
  });
  it('a database error or an unreadable device store gives nothing, never a throw', async () => {
    expect(await loadApprovedRoadmaps(client(null, new Error('x')), kv({}))).toEqual([]);
    const bad = { getItem: async () => { throw new Error('boom'); }, setItem: async () => undefined, removeItem: async () => undefined };
    expect(await loadApprovedRoadmaps(client([{ id: 'b1', name: 'A', academy_id: 'a1' }]), bad)).toEqual([]);
  });
});
import { readFileSync } from 'node:fs';
describe('PageEditorHost wiring (source guard: the host effect needs a browser, so only the hand-off is asserted)', () => {
  it('loads the approved roadmaps and passes them to the editor', () => {
    const src = readFileSync('src/coachpage/PageEditorHost.tsx', 'utf8');
    expect(src).toContain('loadApprovedRoadmaps('); expect(src).toContain('roadmap={data.roadmap}');
  });
});
