// W2.12 lifecycle × card matrix and W2.14 coach types (MODULE-CONTRACTS.md section 6; requirements 3.03–3.07, 3.09, 3.14,
// 1.05 Today side). One case per matrix row, then the coach-type differences, then the lifecycle rule boundaries.
// Persona: Ananya (independent, drawing). The matrix ORDER is the acceptance reference; deliberate differences are listed
// in the PR and in docs/product/coach-v4plus/05-DECISIONS.md (D-V4P-L1-*).
import { describe, expect, it } from 'vitest';
import type { ClassSession } from '../../src/classes/model';
import { buildContext, composeFeed, lifecycleOf, type ContextInput, type Feed } from '../../src/experience';
import { coachVariantOf } from '../../src/experience/context';
import { getPack } from '../../src/curriculum';
import { derivePersona, type PersonaInput } from '../../src/persona';
import { addDays, ananya, arjun, neha, NOW, session, TZ } from './fixtures';

const DAY = 86_400_000;
const taughtDaysAgo = (batchId: string, days: number): ClassSession => session(batchId, addDays('2026-12-14', -days), '16:00', 60, 'completed');
const persona = (over: Partial<PersonaInput> = {}) => derivePersona({ profileName: ananya.name, batches: ananya.batches, ...over });
const input = (over: Partial<ContextInput> = {}): ContextInput => ({
  coachId: 'coach-ananya', persona: persona(), now: NOW, timezone: TZ, batches: ananya.batches, sessions: ananya.sessions, holidays: [],
  studentCount: 0, behaviour: { opened: [], dismissed: [], ideas: [] }, operational: [], page: 'draft', ...over,
});
const feed = (over: Partial<ContextInput> = {}) => composeFeed(buildContext(input(over)));
// The celebration is the one-time "Look what you've set up" card (stage 3 only); the matrix lists it outside the scored cards.
const order = (f: Feed) => f.sections.map(c => c.type).filter(t => t !== 'celebration');
const titles = (f: Feed) => f.sections.map(c => c.title);
const celebrated = { opened: [], dismissed: [], ideas: [], celebratedAt: '2026-12-10T10:00:00Z' };
// Active coach: first class taught a week ago. Established: first class taught 70 days ago.
const active = { sessions: [taughtDaysAgo('a1', 7), ...ananya.sessions], behaviour: celebrated, studentCount: 4 };
const established = { sessions: [taughtDaysAgo('a1', 70), taughtDaysAgo('a1', 7), ...ananya.sessions], behaviour: { ...celebrated, lastSeenAt: '2026-12-13T10:00:00Z' }, studentCount: 4 };

describe('lifecycle × card matrix (MODULE-CONTRACTS section 6), Ananya', () => {
  it('row 1 New · discovery: welcome hero and fixed starter cards; the registry is not used before a batch', () => {
    const f = feed({ batches: [], sessions: [], persona: persona({ batches: [] }) });
    expect(f.stage).toMatchObject({ kind: 'welcome', eyebrow: 'WELCOME', title: ['Welcome, Ananya.'], sub: 'A little space for everything you teach.' });
    expect(f.sections.every(c => c.type === 'starter')).toBe(true);
    expect(titles(f)).toEqual(['Create your first batch', 'Bring your students', 'Your own coaching page']);
    expect(f.urgent).toEqual([]);
  });
  it('row 2 Profile & style: same as row 1 (a declared look changes the theme, not the cards)', () => {
    const f = feed({ batches: [], sessions: [], persona: persona({ batches: [], overrides: { themeKey: 'mint', avatar: { style: 'female', prop: 'brush' } } }) });
    expect(titles(f)).toEqual(['Create your first batch', 'Bring your students', 'Your own coaching page']);
    expect(f.theme.accent).toBe('#AEDFC8');
  });
  it('row 3 First batch created: pack hero, one-time celebration, then nextClass · tryThis · roadmap · students · page · glance · schedule', () => {
    const f = feed();
    expect(f.stage).toMatchObject({ kind: 'default', eyebrow: 'YOUR CLASSES ARE READY', sub: 'Hi Ananya. Your classes are ready.' });
    expect(f.stage.title).toEqual([]); // FB19 C13: the pack headline is not shown on home (it is still in the context, rotated daily 2.07)
    expect(f.sections[0]).toMatchObject({ type: 'celebration', title: "Look what you've set up.", description: '9 classes a week. Your next-class plan, a new idea and a private page draft are waiting.' });
    expect(order(f)).toEqual(['nextClass', 'tryThis', 'roadmap', 'addStudents', 'page', 'glance', 'insight', 'insight', 'identity']);
  });
  it('QA-E2E D4: a batch with no class days yet shows the empty-schedule copy, never "ready" or "0 classes a week… plan waiting"', () => {
    const f = feed({ sessions: [] });
    expect(f.stage.eyebrow).not.toBe('YOUR CLASSES ARE READY');
    expect(f.stage).toMatchObject({ kind: 'default', eyebrow: 'ADD YOUR CLASS DAYS', sub: 'Hi Ananya. Add your class days to see your next plan.' });
    const c = f.sections.find(x => x.type === 'celebration');
    if (c) { expect(c.description).not.toMatch(/0 classes a week|plan[^.]*waiting/); expect(c.description).toBe('Add your class days and your first plan appears here.'); }
    expect(JSON.stringify(f)).not.toMatch(/Your classes are ready|0 classes a week/);
  });
  it('row 4 Students only: "4 little journeys." and student starter cards', () => {
    const f = feed({ batches: [], sessions: [], persona: persona({ batches: [] }), studentCount: 4 });
    expect(f.stage).toMatchObject({ kind: 'studentsOnly', eyebrow: 'YOUR PEOPLE', title: ['4 little journeys.'], sub: 'Your students, in one place.' });
    expect(titles(f)).toEqual(['Meet your students', 'Try a little feedback', 'Ready to plan classes?']);
    expect(f.sections.map(c => c.action?.type)).toEqual(['open:students', 'open:feedback', 'open:studio']);
  });
  it('row 5 Students + batches: page moves above students once students exist', () => {
    expect(order(feed({ studentCount: 4 }))).toEqual(['nextClass', 'tryThis', 'roadmap', 'page', 'students', 'glance', 'insight', 'insight', 'identity']);
    expect(feed({ studentCount: 4 }).sections.find(c => c.type === 'students')).toMatchObject({ title: 'Give feedback for a class', description: 'Little Strokes 4 PM · 4 students', action: { type: 'open:feedback' } }); // FB18 B: students added -> nudge feedback for a specific class
  });
  it('rows 6 and 7 (course only / confirmed): same order as rows 3 and 5; the roadmap card leads to the roadmap', () => {
    expect(order(feed())).toEqual(order(feed({ studentCount: 0 })));
    expect(feed({ studentCount: 4 }).sections.find(c => c.type === 'roadmap')).toMatchObject({ title: 'Explore your next 4 weeks', action: { type: 'open:roadmap' } });
  });
  it('row 8 Class in progress (active): "It\'s class time." hero with Continue class and Quick observations', () => {
    const f = feed({ ...active, now: new Date('2026-12-14T10:45:00Z') }); // Monday 16:15 IST, Little Strokes runs 16:00–17:00
    expect(buildContext(input({ ...active, now: new Date('2026-12-14T10:45:00Z') })).lifecycle).toBe('active');
    expect(f.stage).toMatchObject({ kind: 'classTime', eyebrow: 'TODAY', title: ["It's class time."], sub: 'Your teaching space is ready.' });
    expect(f.stage.actions?.map(a => a.label)).toEqual(['Continue class', 'Quick observations']);
    expect(f.stage.actions?.[0].action).toMatchObject({ type: 'open:plan' });
    expect(order(f)).toEqual(['nextClass', 'tryThis', 'roadmap', 'page', 'students', 'glance', 'insight', 'insight', 'identity']);
  });
  it('row 9 Class completed: urgent "Mark attendance" above the hero; "A little progress today."', () => {
    const f = feed({ ...active, now: new Date('2026-12-14T14:00:00Z'), operational: [{ kind: 'attendance_unmarked', count: 1 }] });
    expect(f.urgent.map(u => u.title)).toEqual(['Mark attendance for 1 class']);
    expect(f.stage).toMatchObject({ kind: 'classComplete', eyebrow: 'CLASS COMPLETE', title: ['A little progress today.'], sub: 'Capture what made this class special.' });
  });
  it('row 10 Feedback review: urgent held update above the hero; same class-complete hero', () => {
    const f = feed({ ...active, now: new Date('2026-12-14T14:00:00Z'), operational: [{ kind: 'update_held', count: 2 }] });
    expect(f.urgent.map(u => u.title)).toEqual(['2 updates are waiting for you']);
    expect(f.stage.kind).toBe('classComplete');
  });
  it('class-complete hero needs a class that ended today; urgent work with no class today keeps the pack hero', () => {
    const f = feed({ ...active, now: new Date('2026-12-15T05:00:00Z'), operational: [{ kind: 'fee_overdue', count: 1 }] }); // Tuesday, no class
    expect(f.stage.kind).toBe('default');
  });
  it('row 11 Page published: students above the page; the page card says "See your shared page"', () => {
    const f = feed({ ...active, page: 'shared' });
    expect(order(f)).toEqual(['nextClass', 'tryThis', 'roadmap', 'students', 'page', 'glance', 'insight', 'insight', 'identity']);
    expect(f.sections.find(c => c.type === 'page')!.description).toBe('See your shared page');
  });
  it('row 12 Returning · active (established): progress after next class; hero eyebrow "YOUR STUDIO"', () => {
    const f = feed({ ...established, page: 'shared' });
    expect(buildContext(input({ ...established })).lifecycle).toBe('established');
    expect(order(f)).toEqual(['nextClass', 'progress', 'tryThis', 'roadmap', 'students', 'page', 'glance', 'insight', 'insight', 'identity']);
    expect(f.sections.find(c => c.type === 'progress')).toMatchObject({ title: 'A little progress to share', description: 'Feedback shared privately in Parent Plus' });
    expect(f.stage).toMatchObject({ kind: 'default', eyebrow: 'YOUR STUDIO' });
  });
  it('row 13 Returning · inactive: welcome back first, no guilt', () => {
    const f = feed({ ...established, behaviour: { ...celebrated, lastSeenAt: '2026-11-20T10:00:00Z' } });
    expect(f.stage).toMatchObject({ kind: 'welcomeBack', eyebrow: 'GOOD TO SEE YOU', title: ['Welcome back, Ananya.'], sub: 'Pick up where you left off.' });
    expect(order(f)).toEqual(['welcomeBack', 'nextClass', 'tryThis', 'roadmap', 'page', 'students', 'glance', 'insight', 'insight', 'identity']);
    expect(f.sections[0]).toMatchObject({ title: 'Pick up where you left off', description: 'Your saved ideas and next classes are here' });
    expect(JSON.stringify(f)).not.toMatch(/streak|missed|lost/i);
  });
});

describe('coach-type differences (W2.14)', () => {
  const employed = () => derivePersona({ profileName: arjun.name, batches: arjun.batches, role: 'coach' });
  it('the five coach types: declared variants under independent; academy roles from the membership', () => {
    expect(coachVariantOf(persona(), undefined)).toBe('independent');
    expect(coachVariantOf(persona(), 'home_tutor')).toBe('home_tutor');
    expect(coachVariantOf(persona(), 'part_time')).toBe('part_time');
    expect(coachVariantOf(persona({ role: 'owner', hasStaff: true }), 'home_tutor')).toBe('academy_owner');
    expect(coachVariantOf(employed(), 'part_time')).toBe('academy_coach');
    expect(coachVariantOf(persona(), 'robot')).toBe('independent'); // unknown → the derived type, never a guess
    expect(buildContext(input({ declaredCoachType: 'home_tutor' })).coachVariant).toBe('home_tutor');
  });
  it('academy coach (Arjun): no page card in any stage, no page starter; the academy owner publishes', () => {
    const base = { coachId: 'coach-arjun', persona: employed(), batches: arjun.batches, sessions: arjun.sessions };
    expect(order(feed(base))).not.toContain('page');
    expect(order(feed({ ...base, page: 'shared', studentCount: 4 }))).not.toContain('page');
    const none = feed({ ...base, batches: [], sessions: [], persona: derivePersona({ profileName: arjun.name, batches: [], role: 'coach' }) });
    expect(titles(none)).toEqual(['Create your first batch', 'Bring your students']);
  });
  it('academy owner: adds "Your academy team" after the page from stage 3', () => {
    const f = feed({ persona: persona({ role: 'owner', hasStaff: true }) });
    expect(order(f)).toEqual(['nextClass', 'tryThis', 'roadmap', 'addStudents', 'page', 'team', 'glance', 'insight', 'insight', 'identity']);
    expect(f.sections.find(c => c.type === 'team')).toMatchObject({ title: 'Your academy team', description: 'Coaches see their own batches; only you publish the academy page' });
    expect(order(feed({ persona: persona({ role: 'owner', hasStaff: true }), batches: [], sessions: [] }))).not.toContain('team');
  });
  it('home tutor: "Travel time between homes" directly after the next class', () => {
    const f = feed({ declaredCoachType: 'home_tutor' });
    expect(order(f).slice(0, 3)).toEqual(['nextClass', 'travel', 'tryThis']);
    expect(f.sections.find(c => c.type === 'travel')).toMatchObject({ title: 'Travel time between homes', action: { type: 'open:insights' } });
    expect(order(feed())).not.toContain('travel');
  });
  it('part-time coach: a shorter Today (next class plus at most four cards) and "Fits around your week."', () => {
    const f = feed({ declaredCoachType: 'part_time', studentCount: 4 });
    expect(order(f)).toEqual(['nextClass', 'tryThis', 'roadmap', 'page', 'students']);
    expect(f.stage.sub).toBe('Hi Ananya. Your classes are ready. Fits around your week.');
  });
  it('a phonetics coach (Neha) gets her own pack hero and the same card rules', () => {
    const f = feed({ coachId: 'coach-neha', persona: derivePersona({ profileName: neha.name, batches: neha.batches }), batches: neha.batches, sessions: neha.sessions });
    expect(f.stage.title).toEqual([]); // FB19 C13: no pack headline on home
    expect(getPack('phonetics').copy.headlines).toContainEqual(buildContext(input({ coachId: 'coach-neha', persona: derivePersona({ profileName: neha.name, batches: neha.batches }), batches: neha.batches, sessions: neha.sessions })).hero.headline);
    expect(order(f)[0]).toBe('nextClass');
  });
});

describe('lifecycle rule (ARCHITECTURE section 12; W2.14): active < 56 days, established ≥ 56, returning ≥ 14 days unused', () => {
  const at = (days: number) => [taughtDaysAgo('a1', days)].map(s => ({ ...s, ends_at: new Date(NOW.getTime() - days * DAY).toISOString() }));
  it('55 days since the first class taught → active; 56 → established', () => {
    expect(lifecycleOf({ sessions: at(55), now: NOW })).toBe('active');
    expect(lifecycleOf({ sessions: at(56), now: NOW })).toBe('established');
  });
  it('13 days unused → not returning; 14 → returning', () => {
    expect(lifecycleOf({ sessions: at(20), now: NOW, lastSeenAt: new Date(NOW.getTime() - 13 * DAY).toISOString() })).toBe('active');
    expect(lifecycleOf({ sessions: at(20), now: NOW, lastSeenAt: new Date(NOW.getTime() - 14 * DAY).toISOString() })).toBe('returning');
  });
  it('the context uses the same rule (no second copy)', () => {
    expect(buildContext(input({ sessions: at(56), behaviour: celebrated })).lifecycle).toBe('established');
    expect(buildContext(input({ sessions: at(55), behaviour: celebrated })).lifecycle).toBe('active');
  });
});
