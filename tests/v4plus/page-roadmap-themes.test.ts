// 8.06 (host): the page editor lists the coach's classes with their APPROVED roadmap themes. Fictional data only.
import { describe, expect, it } from 'vitest';
import { roadmapForPage } from '../../src/coachpage/roadmapThemes';
import type { TeachingPath } from '../../src/teachingpath/path';

const stage = (name: string) => ({ name, when: 'Week 1', acts: ['a'], signs: ['s'] });
const approved = (batchId: string, names: string[]): TeachingPath => ({ batchId, draft: null, versions: [{ version: 1, stages: names.map(stage), approvedAt: '2026-12-10T00:00:00Z' }] });
const draftOnly = (batchId: string): TeachingPath => ({ batchId, draft: { stages: [stage('Secret draft')], source: 'ai' }, versions: [] });
const batches = [{ id: 'b1', name: 'Little Strokes', archived_at: null }, { id: 'b2', name: 'Clay Club', archived_at: null }, { id: 'b3', name: 'Old Class', archived_at: '2026-01-01' }];

describe('roadmapForPage', () => {
  it('returns approved themes per class; a class with only a draft gets null (never offered)', async () => {
    const paths: Record<string, TeachingPath> = { b1: approved('b1', ['Lines and shapes', 'Colour mixing']), b2: draftOnly('b2') };
    const r = await roadmapForPage(batches, async id => paths[id]);
    expect(r).toEqual([{ name: 'Little Strokes', themes: ['Lines and shapes', 'Colour mixing'] }, { name: 'Clay Club', themes: null }]);
  });
  it('skips archived classes', async () => { expect((await roadmapForPage(batches, async id => approved(id, ['X']))).map(x => x.name)).toEqual(['Little Strokes', 'Clay Club']); });
  it('a failed read for one class gives null for that class only; the others still load', async () => {
    const r = await roadmapForPage(batches, async id => { if (id === 'b1') throw new Error('unreadable'); return approved(id, ['Pinch pots']); });
    expect(r).toEqual([{ name: 'Little Strokes', themes: null }, { name: 'Clay Club', themes: ['Pinch pots'] }]);
  });
  it('no classes gives an empty list', async () => { expect(await roadmapForPage([], async () => { throw new Error('x'); })).toEqual([]); });
});
