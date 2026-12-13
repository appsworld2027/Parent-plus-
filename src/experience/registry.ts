// Card registry (ARCHITECTURE.md section 12). Adding a card = one definition + tests + one line here; Today never changes.
import { fnv1a, getPack } from '../curriculum';
import { SCHEDULE_UNAVAILABLE } from './context';
import type { CardDefinition, CardType, CoachContext, ExperienceCard } from './types';

const card = (ctx: CoachContext, c: Omit<ExperienceCard, 'id' | 'version'> & { version?: number }): ExperienceCard =>
  ({ id: `${c.type}:${ctx.coachId}:${ctx.today}${c.contextRef ? `:${c.contextRef}` : ''}`, version: 1, ...c });
// Small daily rotation (0–9) among discovery cards: deterministic per coach, date and card (3.11).
const rotate = (ctx: CoachContext, type: CardType) => fnv1a(`${ctx.coachId}|${ctx.today}|${type}`) % 10;
const hasClasses = (ctx: CoachContext) => ctx.teaching.batches > 0;
const BUILT_LATER = false; // identity studio (P2) and possibilities (P3) screens do not exist yet.

export const CARD_REGISTRY: CardDefinition[] = [
  { type: 'celebration', version: 1, priority: 900, dismissible: false, frequency: { cooldownDays: 0, maxPerDay: 1 },
    eligible: ctx => hasClasses(ctx) && !ctx.behaviour.celebratedAt, relevance: () => 100,
    build: ctx => card(ctx, { type: 'celebration', priority: 900, title: 'Your classes are ready', description: 'Your plan, ideas and page are waiting below.', artworkKey: `${ctx.primary}/hero` }) },
  { type: 'nextClass', version: 1, priority: 800, dismissible: false, frequency: { cooldownDays: 0, maxPerDay: 99 },
    eligible: hasClasses, relevance: ctx => (ctx.nextSession && ctx.nextSession.date === ctx.today ? 100 : 50),
    build: ctx => ctx.nextSession
      ? card(ctx, { type: 'nextClass', priority: 800, title: `${ctx.nextSession.label} · ${ctx.nextSession.batchName}`,
        description: ctx.nextSession.planTitle ? `Peek at your plan: ${ctx.nextSession.planTitle}` : 'Peek at your plan',
        action: { type: 'open:plan', sessionId: ctx.nextSession.sessionId }, contextRef: ctx.nextSession.sessionId, artworkKey: `${ctx.primary}/plan` })
      : ctx.degraded.includes('nextSession')
        ? card(ctx, { type: 'nextClass', priority: 800, title: SCHEDULE_UNAVAILABLE })
        : card(ctx, { type: 'nextClass', priority: 800, title: 'Add your class days to see your next plan', action: { type: 'open:studio' } }) },
  { type: 'addStudents', version: 1, priority: 750, dismissible: true, frequency: { cooldownDays: 0, maxPerDay: 99 },
    eligible: ctx => hasClasses(ctx) && ctx.teaching.studentCount === 0, relevance: () => 50,
    build: ctx => card(ctx, { type: 'addStudents', priority: 750, title: 'Add your students', description: 'Attendance and updates start once your students are in.', action: { type: 'open:studio' } }) },
  { type: 'tryThis', version: 1, priority: 700, dismissible: true, frequency: { cooldownDays: 1, maxPerDay: 3 },
    eligible: ctx => ctx.tryThis !== null, relevance: ctx => (ctx.lifecycle === 'new' ? 40 : 20) + rotate(ctx, 'tryThis'),
    build: ctx => card(ctx, { type: 'tryThis', priority: 700, title: ctx.tryThis!.title, description: `${ctx.tryThis!.minutes} min`, action: { type: 'open:tryThis', activityId: ctx.tryThis!.id }, contextRef: ctx.tryThis!.id, artworkKey: `${ctx.primary}/activity` }) },
  { type: 'roadmap', version: 1, priority: 600, dismissible: true, frequency: { cooldownDays: 3, maxPerDay: 3 },
    eligible: ctx => hasClasses(ctx) && ctx.roadmapBatchId !== null, relevance: ctx => (ctx.lifecycle === 'new' ? 40 : 10) + rotate(ctx, 'roadmap'),
    build: ctx => card(ctx, { type: 'roadmap', priority: 600, title: `A month of ${getPack(ctx.primary).copy.monthTheme} awaits`, action: { type: 'open:roadmap', batchId: ctx.roadmapBatchId! }, artworkKey: `${ctx.primary}/roadmap` }) },
  { type: 'page', version: 1, priority: 500, dismissible: true, frequency: { cooldownDays: 7, maxPerDay: 3 },
    eligible: hasClasses, relevance: ctx => (ctx.page === 'shared' ? 0 : 30) + rotate(ctx, 'page'),
    build: ctx => card(ctx, { type: 'page', priority: 500, title: 'Your own page', description: ctx.page === 'shared' ? 'See your shared page' : 'A draft is ready to look at', action: { type: 'open:page' }, artworkKey: `${ctx.primary}/page` }) },
  { type: 'insight', version: 1, priority: 400, limit: 2, dismissible: true, frequency: { cooldownDays: 3, maxPerDay: 3 },
    eligible: ctx => ctx.observations.length > 0, relevance: ctx => (ctx.observations.some(o => o.kind === 'conflict' || o.kind === 'holiday_conflict') ? 60 : 20),
    build: ctx => ctx.observations.slice(0, 2).map((o, i) => card(ctx, { type: 'insight', priority: 400 - i, title: o.title, description: o.body, action: { type: 'open:insights' }, contextRef: `${o.kind}-${i}`, artworkKey: `${ctx.primary}/insight` })) },
  { type: 'identity', version: 1, priority: 300, built: BUILT_LATER, dismissible: true, frequency: { cooldownDays: 7, maxPerDay: 1 },
    eligible: hasClasses, relevance: () => 0,
    build: ctx => card(ctx, { type: 'identity', priority: 300, title: 'Made for you to share', action: { type: 'open:studio' } }) },
  // 3.10: only after 3 days of use or 3+ opened cards; always below class work.
  { type: 'possibilities', version: 1, priority: 100, built: BUILT_LATER, dismissible: true, frequency: { cooldownDays: 7, maxPerDay: 1 },
    eligible: ctx => (ctx.behaviour.daysUsed ?? 0) >= 3 || new Set(ctx.behaviour.opened.map(o => o.card)).size >= 3, relevance: () => 0,
    build: ctx => card(ctx, { type: 'possibilities', priority: 100, title: 'Something to consider', action: { type: 'open:possibilities' } }) },
];
