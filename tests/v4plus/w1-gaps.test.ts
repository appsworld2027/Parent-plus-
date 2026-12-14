// W2.16 W1 review gaps (BUILD-PLAN W2.16): 4.08 national holidays, 11.08 group size, 16.03 pack and freshness in the score.
import { describe, expect, it } from 'vitest';
import { getPack } from '../../src/curriculum';
import { buildContext, composeFeed, decide, type CardDefinition, type CoachContext } from '../../src/experience';
import { scheduleObservations } from '../../src/insights';
import { derivePersona } from '../../src/persona';
import { buildPlan, chooseTemplates } from '../../src/teaching';
import { ananya, arjun, batch, NOW, session, TZ } from './fixtures';

const holidays = (input: Partial<Parameters<typeof scheduleObservations>[0]> = {}) =>
  scheduleObservations({ batches: ananya.batches, sessions: ananya.sessions, holidays: [], now: NOW, timezone: TZ, ...input }).filter(o => o.kind === 'holiday_conflict');

describe('4.08 holiday conflicts include the national holidays list', () => {
  it('a class on a fixed national holiday (Christmas Day, Fri 25 Dec) is flagged with no academy holiday marked', () => {
    const h = holidays();
    expect(h).toHaveLength(1);
    expect(h[0].body).toBe('3 classes fall on Christmas Day (Friday, 25 Dec), a national holiday. Decide whether to keep or move them.');
    expect(h[0].batchIds).toEqual(['a1', 'a2', 'a3']);
  });
  it('an academy holiday on the same date is flagged once, under the academy name (no double card)', () => {
    const h = holidays({ holidays: [{ on_date: '2026-12-25', name: 'Christmas' }] });
    expect(h).toHaveLength(1);
    expect(h[0].body).toBe('3 classes fall on Christmas (Friday, 25 Dec). Decide whether to keep or move them.');
  });
  it('academy holidays come first, then national holidays by date; a national holiday with no class is not flagged', () => {
    const sessions = [session('a1', '2027-01-26', '16:00'), session('a1', '2027-01-20', '16:00'), session('a1', '2026-12-25', '16:00')];
    const h = holidays({ sessions, holidays: [{ on_date: '2027-01-20', name: 'Annual Day' }] });
    expect(h.map(o => o.body.split(' (')[0])).toEqual(['1 class falls on Annual Day', '1 class falls on Christmas Day', '1 class falls on Republic Day']);
    expect(holidays({ sessions: [session('a1', '2026-12-24', '16:00')] })).toEqual([]);
  });
  it('a cancelled class on a national holiday is not flagged', () => {
    expect(holidays({ sessions: [session('a1', '2026-12-25', '16:00', 60, 'cancelled')] })).toEqual([]);
  });
});

describe('11.08 group size refines the template choice', () => {
  const pairWork = (pack: ReturnType<typeof getPack>) => pack.sessionTemplates.filter(t => /\b(pairs?|partners?|teams?|each other|small groups?)\b/i.test(t.stages.flatMap(s => [s.title, ...s.steps]).join(' ')));
  it('one-to-one (group size 1) skips templates that need a partner or a group', () => {
    const pack = getPack('gymnastics');
    expect(pairWork(pack).length).toBeGreaterThan(0);
    const solo = chooseTemplates({ pack, groupSize: 1 }).map(t => t.id);
    for (const t of pairWork(pack)) expect(solo).not.toContain(t.id);
    expect(chooseTemplates({ pack }).map(t => t.id)).toEqual(expect.arrayContaining(pairWork(pack).map(t => t.id)));
  });
  it('the chosen plan changes for group size 1 when the default would need pair work', () => {
    const pack = getPack('gymnastics');
    const group = buildPlan({ pack, minutes: 60, another: 1 });
    expect(pairWork(pack).map(t => t.id)).toContain(group.templateId);
    const solo = buildPlan({ pack, minutes: 60, another: 1, groupSize: 1 });
    expect(pairWork(pack).map(t => t.id)).not.toContain(solo.templateId);
    expect(solo.templateId).not.toBe(group.templateId);
  });
  it('a refinement never empties the list: if every template needs a partner, they all stay', () => {
    const pack = getPack('general');
    const allPairs = { ...pack, sessionTemplates: pairWork(pack) };
    expect(chooseTemplates({ pack: allPairs, groupSize: 1 }).length).toBe(allPairs.sessionTemplates.length);
  });
  it('group sizes of 2 or more, zero, negative or fractional values do not change the choice', () => {
    const pack = getPack('gymnastics');
    const base = chooseTemplates({ pack }).map(t => t.id);
    for (const groupSize of [2, 12, 0, -1, 1.5]) expect(chooseTemplates({ pack, groupSize }).map(t => t.id)).toEqual(base);
  });
});

// QA P126 (review #3): today every registry card uses `${ctx.primary}/…` artwork, so the pack bonus lifts all cards equally and
// changes no order on the live feed; per-card pack needs L1's registry. 16.03 stays Partial (D-V4P-L4-03). Freshness does reorder.
describe('16.03 pack and freshness in the recommendation score (pack: score only; freshness: score and live order)', () => {
  const ctxFor = (who: typeof ananya, name: string, over: Partial<CoachContext['behaviour']> = {}) => buildContext({
    coachId: `coach-${name}`, persona: derivePersona({ profileName: who.name, batches: who.batches }), now: NOW, timezone: TZ,
    batches: who.batches, sessions: who.sessions, holidays: [], studentCount: 5,
    behaviour: { opened: [], dismissed: [], ideas: [], celebratedAt: NOW.toISOString(), ...over }, operational: [], page: 'draft' });
  // One fixed card so only the decide() signals differ between runs.
  const probe = (artworkKey: (c: CoachContext) => string | undefined, cooldownDays = 3): CardDefinition => ({
    type: 'tryThis', version: 1, priority: 500, frequency: { cooldownDays, maxPerDay: 99 },
    eligible: () => true, relevance: () => 20,
    build: c => ({ id: 'p', type: 'tryThis', version: 1, priority: 500, title: 'probe', artworkKey: artworkKey(c) }) });
  const score = (c: CoachContext, def: CardDefinition) => decide(c, [def]).cards[0].priority;

  it('pack: content tailored to the coach\'s discipline scores higher than generic content (same card, same context)', () => {
    const ctx = ctxFor(ananya, 'ananya');
    expect(ctx.primary).toBe('drawing');
    expect(score(ctx, probe(c => `${c.primary}/activity`))).toBeGreaterThan(score(ctx, probe(() => 'general/activity')));
    expect(score(ctx, probe(() => undefined))).toBe(score(ctx, probe(() => 'general/activity')));
  });
  it('pack: a coach on the general pack gets no tailoring bonus', () => {
    const generic = { ...ctxFor(arjun, 'arjun'), primary: 'general' as const };
    expect(score(generic, probe(c => `${c.primary}/activity`))).toBe(score(generic, probe(() => undefined)));
  });
  it('freshness: a card opened inside its cooldown scores lower; outside the cooldown it recovers', () => {
    const fresh = ctxFor(ananya, 'ananya');
    const recent = ctxFor(ananya, 'ananya', { opened: [{ card: 'tryThis', at: new Date(NOW.getTime() - 86_400_000).toISOString() }] });
    const old = ctxFor(ananya, 'ananya', { opened: [{ card: 'tryThis', at: new Date(NOW.getTime() - 10 * 86_400_000).toISOString() }] });
    const def = probe(c => `${c.primary}/activity`);
    expect(score(recent, def)).toBeLessThan(score(fresh, def));
    expect(score(old, def)).toBe(score(fresh, def));
  });
  it('freshness changes the ORDER of the live Today feed: Try This opened yesterday evening drops below the roadmap card', () => {
    const order = (c: CoachContext) => composeFeed(c).sections.map(x => x.type);
    const fresh = order(ctxFor(ananya, 'ananya'));
    // 12 h before 09:00 IST = 21:00 IST yesterday: inside Try This's one-day cooldown, not counted against today's limit.
    const opened = order(ctxFor(ananya, 'ananya', { opened: [{ card: 'tryThis', at: new Date(NOW.getTime() - 12 * 3_600_000).toISOString() }] }));
    expect(fresh.indexOf('tryThis')).toBeLessThan(fresh.indexOf('roadmap'));
    expect(opened.indexOf('tryThis')).toBeGreaterThan(opened.indexOf('roadmap'));
  });
  it('known limit (Partial): with the current registry the pack bonus is uniform, so the live order is the same as without it', () => {
    const ctx = ctxFor(ananya, 'ananya');
    const feed = composeFeed(ctx).sections;
    expect(feed.filter(c => c.artworkKey).every(c => c.artworkKey!.startsWith(`${ctx.primary}/`))).toBe(true);
  });
  it('the score is deterministic and stays within a class-work-safe range (discovery never outranks nextClass)', () => {
    const ctx = ctxFor(ananya, 'ananya');
    const def = probe(c => `${c.primary}/activity`);
    expect(score(ctx, def)).toBe(score(ctx, def));
    expect(score(ctx, def)).toBe(500 + 20 + 10);
  });
});
