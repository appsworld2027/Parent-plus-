// W2.11 contract test for modules 16 Context, 18 Recommendation, 19 Experience Composer and the event catalogue
// (MODULE-CONTRACTS.md section 3.2). Imports ONLY src/experience/index.ts.
import { describe, expect, it } from 'vitest';
import { buildContext, CARD_REGISTRY, composeFeed, createEventBus, decide, EVENT_TYPES } from '../../../src/experience';
import type { CardDefinition, ContextInput, ExperienceEvent } from '../../../src/experience';
import { derivePersona } from '../../../src/persona';
import { ananya, NOW, TZ } from '../fixtures';

const input = (over: Partial<ContextInput> = {}): ContextInput => ({
  coachId: 'coach-ananya', persona: derivePersona({ profileName: ananya.name, batches: ananya.batches }), now: NOW, timezone: TZ,
  batches: ananya.batches, sessions: ananya.sessions, holidays: [], studentCount: 12,
  behaviour: { opened: [], dismissed: [], ideas: [] }, operational: [], page: 'draft', ...over,
});

describe('experience contract: Context (16)', () => {
  it('same input → deep-equal context', () => {
    expect(buildContext(input())).toEqual(buildContext(input()));
  });
  it('a failing source adds to `degraded` and never throws', () => {
    const ctx = buildContext(input({ timezone: 'Not/AZone' }));
    expect(ctx.degraded.length).toBeGreaterThan(0);
  });
});

describe('experience contract: Recommendation (18) and Composer (19)', () => {
  it('a card whose eligible() throws is skipped with its error; the others still render', () => {
    const next = CARD_REGISTRY.find(d => d.type === 'nextClass')!;
    const broken: CardDefinition = { ...next, type: 'roadmap', eligible: () => { throw new Error('boom'); } };
    const d = decide(buildContext(input()), [next, broken]);
    expect(d.skipped).toEqual([{ type: 'roadmap', error: 'boom' }]);
    expect(d.cards.map(c => c.type)).toEqual(['nextClass']);
  });
  it('same context → same feed; urgent items always sit above every section', () => {
    const ctx = buildContext(input({ operational: [{ kind: 'fee_overdue', count: 2 }] }));
    const f = composeFeed(ctx);
    expect(composeFeed(ctx)).toEqual(f);
    expect(f.urgent.length).toBe(1);
    expect(f.urgent.every(u => u.priority > Math.max(...f.sections.map(s => s.priority)))).toBe(true);
  });
});

describe('experience contract: events (section 3.2)', () => {
  it('knows the four W1 events and the five W2.11 events, in catalogue order', () => {
    expect(EVENT_TYPES).toEqual(['BatchCreated', 'SessionTaught', 'PagePublished', 'PersonaChanged',
      'RosterChanged', 'RoadmapApproved', 'PlanApproved', 'FeedbackApproved', 'CurriculumUpdateAccepted']);
  });
  it('delivers each W2.11 event with an ids-only payload', () => {
    const bus = createEventBus();
    const got: ExperienceEvent[] = [];
    for (const t of EVENT_TYPES) bus.on(t, e => { got.push(e); });
    const sent: ExperienceEvent[] = [
      { type: 'RosterChanged', batchId: 'b1' }, { type: 'RosterChanged' },
      { type: 'RoadmapApproved', batchId: 'b1', curriculumVersion: 1, pathVersion: 3 },
      { type: 'PlanApproved', sessionId: 's1', version: 2 },
      { type: 'FeedbackApproved', observationId: 'o1', studentId: 'st1' },
      { type: 'CurriculumUpdateAccepted', batchId: 'b1', from: 1, to: 2 },
    ];
    for (const e of sent) expect(bus.emit(e)).toEqual({ delivered: 1, failed: 0 });
    expect(got).toEqual(sent);
    // ids only: every payload value is an id string or a version number, never free text
    for (const e of got) for (const [k, v] of Object.entries(e)) if (k !== 'type') expect(/Id$|Version$|^version$|^from$|^to$/.test(k) && (typeof v === 'string' || Number.isInteger(v))).toBe(true);
  });
  it('a failing listener never stops the sender or other listeners for the new events', () => {
    const bus = createEventBus();
    let ran = 0;
    bus.on('RoadmapApproved', () => { throw new Error('brochure down'); });
    bus.on('RoadmapApproved', () => { ran++; });
    expect(bus.emit({ type: 'RoadmapApproved', batchId: 'b1', curriculumVersion: 1, pathVersion: 1 })).toEqual({ delivered: 1, failed: 1 });
    expect(ran).toBe(1);
  });
});
