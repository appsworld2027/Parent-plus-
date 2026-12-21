// V4P-W1-26..38: module M3 Dynamic Experience Engine (requirements 3.01–3.07, 3.09–3.14; ARCHITECTURE.md section 12).
import { describe, expect, it } from 'vitest';
import {
  APPROVED_ACTIONS, buildContext, CARD_REGISTRY, composeFeed, decide, dismissCard, lifecycleOf, type CardDefinition, type ContextInput,
} from '../../src/experience';
import { derivePersona } from '../../src/persona';
import { ananya, arjun, batch, neha, NOW, session, TZ } from './fixtures';

const input = (over: Partial<ContextInput> = {}): ContextInput => ({
  coachId: 'coach-ananya', persona: derivePersona({ profileName: ananya.name, batches: ananya.batches }),
  now: NOW, timezone: TZ, batches: ananya.batches, sessions: ananya.sessions, holidays: [], studentCount: 12,
  behaviour: { opened: [], dismissed: [], ideas: [] }, operational: [], page: 'draft', ...over,
});
const types = (feed: ReturnType<typeof composeFeed>) => feed.sections.map(c => c.type);

describe('CoachContext', () => {
  it('carries profession, coach model, lifecycle and provenance per field', () => {
    const ctx = buildContext(input());
    expect(ctx.profession).toEqual(['drawing']);
    expect(ctx.coachModel).toBe('independent');
    expect(ctx.lifecycle).toBe('new');
    expect(ctx.provenance).toMatchObject({ profession: 'inferred', coachModel: 'inferred', lifecycle: 'observed', nextSession: 'observed', operational: 'observed' });
  });
  it('a declared override is marked declared, never shown as inferred', () => {
    const persona = derivePersona({ profileName: ananya.name, batches: ananya.batches, overrides: { coachType: 'academy_owner', themeKey: 'mint' } });
    const ctx = buildContext(input({ persona }));
    expect(ctx.provenance.coachModel).toBe('declared');
    expect(ctx.provenance.preferences).toBe('declared');
  });
  it('lifecycle: new, active, established, returning', () => {
    const past = (days: number) => session('a1', new Date(NOW.getTime() - days * 86_400_000).toISOString().slice(0, 10), '16:00', 60, 'completed');
    expect(lifecycleOf({ sessions: [], now: NOW })).toBe('new');
    expect(lifecycleOf({ sessions: [past(3)], now: NOW })).toBe('active');
    expect(lifecycleOf({ sessions: [past(70), past(3)], now: NOW })).toBe('established');
    expect(lifecycleOf({ sessions: [past(3)], now: NOW, lastSeenAt: new Date(NOW.getTime() - 15 * 86_400_000).toISOString() })).toBe('returning');
    expect(lifecycleOf({ sessions: [{ ...past(3), status: 'cancelled' }], now: NOW })).toBe('new');
  });
  it('next class, plan title, Try This, glance and observations exist with no further input (3.02)', () => {
    const ctx = buildContext(input());
    expect(ctx.nextSession).toMatchObject({ batchName: 'Little Strokes 4 PM', label: 'Monday, 14 Dec · 16:00' });
    expect(ctx.nextSession!.planTitle).toBeTruthy();
    expect(ctx.tryThis).not.toBeNull();
    expect(ctx.glance!.weeklySessions).toBe(9);
    expect(ctx.observations.length).toBeGreaterThan(0);
    expect(ctx.degraded).toEqual([]);
  });
});

describe('composeFeed', () => {
  it('first batch saved → one-time celebration "Your classes are ready" (3.01)', () => {
    expect(types(composeFeed(buildContext(input())))[0]).toBe('celebration');
    const after = composeFeed(buildContext(input({ behaviour: { opened: [], dismissed: [], ideas: [], celebratedAt: '2026-12-13T10:00:00Z' } })));
    expect(types(after)).not.toContain('celebration');
  });
  it('hero uses coach name and pack headline; theme from the pack (3.03)', () => {
    const f = composeFeed(buildContext(input()));
    expect(f.hero.greeting).toBe('Hi Ananya');
    expect(f.hero.status).toBe('Your classes are ready');
    expect(f.theme.accent).toBe('#F5C6A2');
  });
  it('next class card shows day, time, batch and "Peek at your plan"; opens the plan (3.04)', () => {
    const c = composeFeed(buildContext(input())).sections.find(x => x.type === 'nextClass')!;
    expect(c.title).toBe('Monday, 14 Dec · 16:00 · Little Strokes 4 PM');
    expect(c.description).toBe('Peek at your plan'); // FB18 B: no plan-title line
    expect(c.action).toMatchObject({ type: 'open:plan' });
  });
  it('no class scheduled → "Add your class days to see your next plan" (3.04)', () => {
    const c = composeFeed(buildContext(input({ sessions: [] }))).sections.find(x => x.type === 'nextClass')!;
    expect(c.title).toBe('Add your class days to see your next plan');
    expect(c.action).toEqual({ type: 'open:studio' });
  });
  it('Try This card shows the idea with duration (3.05); roadmap teaser (3.06); page teaser (3.07)', () => {
    const s = composeFeed(buildContext(input())).sections;
    expect(s.find(x => x.type === 'tryThis')!.description).toMatch(/^\d+ min$/);
    expect(s.find(x => x.type === 'roadmap')!.title).toBe('Explore your next 4 weeks');
    expect(s.find(x => x.type === 'page')).toMatchObject({ title: 'Your own page', action: { type: 'open:page' } });
  });
  it('at most two insight cards on Today, opening the insights screen (3.09)', () => {
    const ins = composeFeed(buildContext(input())).sections.filter(x => x.type === 'insight');
    expect(ins.length).toBeGreaterThan(0);
    expect(ins.length).toBeLessThanOrEqual(2);
    expect(ins.every(i => i.action?.type === 'open:insights')).toBe(true);
  });
  it('the identity teaser (3.08) is built and sits above possibilities; possibilities shows once its Growth studio is mounted, below class work (3.10, L13 #492)', () => {
    const t = types(composeFeed(buildContext(input({ behaviour: { opened: [], dismissed: [], ideas: [], daysUsed: 10 } }))));
    expect(t.indexOf('identity')).toBeGreaterThan(t.indexOf('insight'));
    expect(t.indexOf('identity')).toBeLessThan(t.indexOf('possibilities'));
    expect(t).toContain('possibilities');
    expect(t.indexOf('possibilities')).toBeGreaterThan(t.indexOf('nextClass'));
  });
  it('possibilities eligibility: 3 days of use or 3 opened cards; label "Something to consider"; ranked below class work (3.10)', () => {
    const def = CARD_REGISTRY.find(d => d.type === 'possibilities')!;
    expect(def.eligible(buildContext(input()))).toBe(false);
    const ctx = buildContext(input({ behaviour: { opened: [], dismissed: [], ideas: [], daysUsed: 3 } }));
    expect(def.eligible(ctx)).toBe(true);
    expect(def.eligible(buildContext(input({ behaviour: { dismissed: [], ideas: [], opened: ['tryThis', 'roadmap', 'page'].map(c => ({ card: c as 'page', at: '2026-12-13T10:00:00Z' })) } })))).toBe(true);
    expect((def.build(ctx) as { title: string }).title).toBe('Something to consider');
    expect(def.priority).toBeLessThan(CARD_REGISTRY.find(d => d.type === 'nextClass')!.priority);
  });
  it('deterministic: same context → same feed (3.11; 16.04 card eligibility is a pure function)', () => {
    expect(composeFeed(buildContext(input()))).toEqual(composeFeed(buildContext(input())));
  });
  it('rotates by expertise: a phonetics coach gets phonetics content', () => {
    const persona = derivePersona({ profileName: neha.name, batches: neha.batches });
    const f = composeFeed(buildContext(input({ coachId: 'coach-neha', persona, batches: neha.batches, sessions: neha.sessions })));
    expect(f.theme.accent).toBe('#CDBBEB');
    expect(f.sections.find(x => x.type === 'roadmap')!.title).toBe('Explore your next 4 weeks'); // FB19 C15: no theme sentence; the pack still shows in the artwork key
    expect(f.sections.find(x => x.type === 'roadmap')!.artworkKey).toBe(`${f.primary}/roadmap`);
  });
  it('state-driven: adding students, teaching a class and using a card change the feed (3.12)', () => {
    const none = types(composeFeed(buildContext(input({ studentCount: 0 }))));
    expect(none).toContain('addStudents');
    expect(types(composeFeed(buildContext(input({ studentCount: 5 }))))).not.toContain('addStudents');
    const before = composeFeed(buildContext(input()));
    const taught = composeFeed(buildContext(input({ sessions: ananya.sessions.map((s, i) => i === 0 ? { ...s, status: 'completed' as const } : s), now: new Date('2026-12-14T11:40:00Z') })));
    expect(taught.sections.find(x => x.type === 'nextClass')!.title).not.toBe(before.sections.find(x => x.type === 'nextClass')!.title);
    const used = composeFeed(buildContext(input({ behaviour: { dismissed: [], ideas: [], celebratedAt: '2026-12-13T00:00:00Z', opened: [{ card: 'tryThis', at: '2026-12-14T03:00:00Z' }] } })));
    const fresh = composeFeed(buildContext(input({ behaviour: { dismissed: [], ideas: [], celebratedAt: '2026-12-13T00:00:00Z', opened: [] } })));
    expect(types(used).indexOf('tryThis')).toBeGreaterThan(types(fresh).indexOf('tryThis'));
  });
  it('"Not now" hides a discovery card for 7 days; "Show fewer like this" for 30 (3.13)', () => {
    const b7 = dismissCard({ opened: [], dismissed: [], ideas: [] }, 'roadmap', 'not_now', NOW);
    expect(types(composeFeed(buildContext(input({ behaviour: b7 }))))).not.toContain('roadmap');
    expect(types(composeFeed(buildContext(input({ behaviour: b7, now: new Date(NOW.getTime() + 8 * 86_400_000) }))))).toContain('roadmap');
    const b30 = dismissCard({ opened: [], dismissed: [], ideas: [] }, 'roadmap', 'fewer', NOW);
    expect(types(composeFeed(buildContext(input({ behaviour: b30, now: new Date(NOW.getTime() + 20 * 86_400_000) }))))).not.toContain('roadmap');
  });
  it('class work cannot be dismissed', () => {
    expect(() => dismissCard({ opened: [], dismissed: [], ideas: [] }, 'nextClass', 'not_now', NOW)).toThrow(/cannot be hidden/);
  });
  it('urgent class items render above the hero, in a fixed order (3.14)', () => {
    const f = composeFeed(buildContext(input({ operational: [
      { kind: 'fee_overdue', count: 2 }, { kind: 'attendance_unmarked', count: 1 }, { kind: 'update_held', count: 3 }] })));
    expect(f.urgent.map(u => u.kind)).toEqual(['attendance_unmarked', 'update_held', 'fee_overdue']);
    expect(f.urgent[0].title).toBe('Mark attendance for 1 class');
    expect(f.urgent.every(u => u.priority > Math.max(...f.sections.map(s => s.priority)))).toBe(true);
    expect(composeFeed(buildContext(input({ operational: [{ kind: 'fee_overdue', count: 0 }] }))).urgent).toEqual([]);
  });
  it('every card action is an approved navigation; nothing executable (closed union)', () => {
    for (const c of composeFeed(buildContext(input())).sections) if (c.action) expect(APPROVED_ACTIONS).toContain(c.action.type);
  });
  it('a card that throws is skipped and logged; the rest render (independent failure)', () => {
    const broken: CardDefinition = { type: 'page', version: 1, priority: 999, frequency: { cooldownDays: 0, maxPerDay: 9 },
      eligible: () => true, relevance: () => 0, build: () => { throw new Error('artwork missing'); } };
    const f = composeFeed(buildContext(input()), [broken, ...CARD_REGISTRY.filter(d => d.type !== 'page')]);
    expect(f.skipped).toEqual([{ type: 'page', error: 'artwork missing' }]);
    expect(types(f)).toContain('nextClass');
  });
  it('decide() orders by priority + relevance − cooldown and caps per type', () => {
    const d = decide(buildContext(input()), CARD_REGISTRY);
    expect(d.cards.map(c => c.priority)).toEqual([...d.cards.map(c => c.priority)].sort((a, b) => b - a));
  });
  it('no batches → hero prompts to add class days; nothing crashes', () => {
    const f = composeFeed(buildContext(input({ batches: [], sessions: [], persona: derivePersona({ batches: [] }) })));
    expect(f.hero.status).toBe('Add your class days to see your next plan');
    expect(types(f)).not.toContain('celebration');
  });
  it('an engine that fails degrades alone (Pipeline A): bad session data still renders Today', () => {
    const bad = [{ ...ananya.sessions[0], starts_at: 'not a date', ends_at: 'nope' }];
    expect(composeFeed(buildContext(input({ sessions: bad }))).hero.greeting).toBe('Hi Ananya');
    const broken = buildContext(input({ timezone: 'Not/AZone' })); // every timezone-based engine throws
    expect(broken.degraded).toEqual(expect.arrayContaining(['today', 'glance', 'observations']));
    expect(composeFeed(broken).hero.greeting).toBe('Hi Ananya');
  });
  it('a class later today ranks the next-class card by the academy date, not the UTC date', () => {
    // 23:30 IST on Sunday 13 Dec = 18:00 UTC; next class Monday 14 Dec 16:00 IST is "tomorrow", not today.
    const ctx = buildContext(input({ now: new Date('2026-12-13T18:00:00Z') }));
    expect(ctx.today).toBe('2026-12-13');
    expect(ctx.nextSession!.date).toBe('2026-12-14');
  });
  it('gymnastics coach (Arjun) gets a full feed', () => {
    const persona = derivePersona({ profileName: arjun.name, batches: arjun.batches });
    const f = composeFeed(buildContext(input({ coachId: 'coach-arjun', persona, batches: arjun.batches, sessions: arjun.sessions })));
    expect(f.theme.accent).toBe('#AEDFC8');
    expect(types(f)).toEqual(expect.arrayContaining(['nextClass', 'tryThis', 'roadmap', 'page']));
  });
  it('archived batches do not drive the next class', () => {
    const ctx = buildContext(input({ batches: [batch('a1', 'Little Strokes 4 PM', '2026-12-01T00:00:00Z'), ...ananya.batches.slice(1)] }));
    expect(ctx.nextSession!.batchName).toBe('Sketching Juniors 5 PM');
  });
});

// G+1 VIS-01 #12 / VIS-08 #3 (P162): the Today glance teaser shows the real numbers (prototype: 3 batches · 9 weekly classes · 39 a month).
describe('glance teaser carries real numbers (5.01-5.03)', () => {
  const glanceCard = (over: Partial<ContextInput> = {}) => composeFeed(buildContext(input(over))).sections.find(c => c.type === 'glance')!;
  it("Ananya: '3 batches · 9 weekly classes · about 39 a month'", () => {
    expect(glanceCard().description).toBe('3 batches · 9 weekly classes · about 39 a month');
  });
  it('one batch, one class a week → singular wording; no number is invented', () => {
    const c = glanceCard({ batches: neha.batches, sessions: neha.sessions, persona: derivePersona({ profileName: neha.name, batches: neha.batches }) });
    expect(c.description).toMatch(/^1 batch · 1 weekly class · about \d+ a month$/);
  });
});

describe('FB18 B: batch ribbon, suggestion helper, stage order', () => {
  it('ribbon names the first batch and its next class; none before the first batch', () => {
    const f = composeFeed(buildContext(input()));
    expect(f.ribbon).toMatchObject({ batchId: expect.any(String), name: expect.any(String), nextLabel: expect.stringContaining('Monday') });
    expect(composeFeed(buildContext(input({ batches: [], sessions: [] }))).ribbon).toBeUndefined();
  });
  it('the suggestion helper finds the Try This card and withoutSuggestion removes only it', async () => {
    const { suggestedActivity, withoutSuggestion } = await import('../../src/experience');
    const f = composeFeed(buildContext(input()));
    expect(suggestedActivity(f)?.type).toBe('tryThis');
    expect(withoutSuggestion(f.sections).some(c => c.type === 'tryThis')).toBe(false);
    expect(withoutSuggestion(f.sections).length).toBe(f.sections.length - 1);
    expect(suggestedActivity({ sections: [] })).toBeNull();
  });
});
