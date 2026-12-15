// P161 (16.03): the pack signal of the recommendation score. A coach who teaches in more than one pack sees cards for the pack
// of their NEXT class ahead of equally ranked cards for another pack; a single-pack coach is unchanged (the lifecycle matrix
// order never moves), and an unknown pack or no next class gives no bonus. Pure; deterministic.
import { describe, expect, it } from 'vitest';
import { buildContext, CARD_REGISTRY, decide, PACK_BONUS, type CardDefinition, type ContextInput, type ExperienceCard } from '../../src/experience';
import { derivePersona } from '../../src/persona';
import { ananya, batch, NOW, TZ, weekly } from './fixtures';

const base = (batches: ContextInput['batches'], sessions: ContextInput['sessions']): ContextInput => ({
  coachId: 'coach-fictional', persona: derivePersona({ profileName: 'Test Coach', batches }), now: NOW, timezone: TZ, batches, sessions, holidays: [],
  studentCount: 4, behaviour: { opened: [], dismissed: [], ideas: [], celebratedAt: '2026-12-01T00:00:00.000Z' }, operational: [], page: 'draft',
});
const draw = batch('d1', 'Little Strokes Drawing'), phon = batch('p1', 'Jolly Phonics A');
// Monday 14 Dec 4 PM drawing is next; phonetics is later in the week.
const multi = (): ContextInput => base([draw, phon], [...weekly('d1', [1], '16:00'), ...weekly('p1', [3], '16:00')]);
const mk = (type: ExperienceCard['type'], pack: ExperienceCard['pack']): CardDefinition => ({
  type, version: 1, priority: 600, frequency: { cooldownDays: 0, maxPerDay: 99 }, eligible: () => true, relevance: () => 10,
  build: ctx => ({ id: `${type}:${ctx.coachId}`, type, version: 1, priority: 600, title: type, pack }),
});

describe('16.03 pack signal', () => {
  it('multi-pack coach: the next class pack outranks an equal card for another pack, whatever the registry order', () => {
    const ctx = buildContext(multi());
    expect(new Set(Object.values(ctx.persona.batchExpertise)).size).toBe(2);
    const drawing = mk('roadmap', ctx.persona.batchExpertise.d1), phonetics = mk('page', ctx.persona.batchExpertise.p1);
    expect(decide(ctx, [phonetics, drawing]).cards.map(c => c.type)).toEqual(['roadmap', 'page']);
    expect(decide(ctx, [drawing, phonetics]).cards.map(c => c.type)).toEqual(['roadmap', 'page']);
    expect(decide(ctx, [phonetics, drawing]).cards[0].priority).toBe(600 + 10 + PACK_BONUS);
  });
  it('single-pack coach: no card moves (the bonus would be uniform)', () => {
    const ctx = buildContext(base(ananya.batches, ananya.sessions));
    const before = decide(ctx, CARD_REGISTRY).cards.map(c => `${c.type}:${c.priority}`);
    expect(before.some(x => x.startsWith('tryThis'))).toBe(true);
    const p = ctx.primary;
    const a = decide(ctx, [mk('roadmap', p), mk('page', undefined)]).cards;
    expect(a.map(c => c.priority)).toEqual([610, 610]);
  });
  it('a card with no pack, or no next class, gets no bonus', () => {
    const ctx = buildContext(multi());
    expect(decide(ctx, [mk('page', undefined)]).cards[0].priority).toBe(610);
    const none = buildContext(base([draw, phon], []));
    expect(none.nextSession).toBeNull();
    expect(decide(none, [mk('roadmap', none.persona.batchExpertise.d1)]).cards[0].priority).toBe(610);
  });
  it('the real cards carry their pack: roadmap → its batch pack, Try This → the primary pack', () => {
    const ctx = buildContext(multi());
    const cards = decide(ctx, CARD_REGISTRY).cards;
    expect(cards.find(c => c.type === 'roadmap')!.pack).toBe(ctx.persona.batchExpertise[ctx.roadmapBatchId!]);
    expect(cards.find(c => c.type === 'tryThis')!.pack).toBe(ctx.primary);
    expect(cards.find(c => c.type === 'page')!.pack).toBeUndefined();
  });
});
