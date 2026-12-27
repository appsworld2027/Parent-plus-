// Card registry (ARCHITECTURE.md section 12). Adding a card = one definition + tests + one line here; Today never changes.
import { fnv1a } from '../curriculum/lessons';
import { sharingTeaser } from '../sharing';
import { SCHEDULE_UNAVAILABLE } from './context';
import type { CardDefinition, CardType, CoachContext, ExperienceCard } from './types';

const card = (ctx: CoachContext, c: Omit<ExperienceCard, 'id' | 'version'> & { version?: number }): ExperienceCard =>
  ({ id: `${c.type}:${ctx.coachId}:${ctx.today}${c.contextRef ? `:${c.contextRef}` : ''}`, version: 1, ...c });
// Small daily rotation (0–9) among discovery cards: deterministic per coach, date and card (3.11).
const rotate = (ctx: CoachContext, type: CardType) => fnv1a(`${ctx.coachId}|${ctx.today}|${type}`) % 10;
const hasClasses = (ctx: CoachContext) => ctx.teaching.batches > 0;
const notAcademyCoach = (ctx: CoachContext) => ctx.coachVariant !== 'academy_coach';

// W2.12 scores (priority + relevance; relevance includes a 0–9 daily rotation) are spaced so the order matches the lifecycle
// × card matrix (MODULE-CONTRACTS section 6) whatever the rotation: welcomeBack 1050 > celebration 1000 > nextClass 850–900 >
// travel 780 > progress 740 > tryThis 720–749 > roadmap 610–649 > addStudents 560 > page draft 530–539 > students 515 >
// page shared 500–509 > team 480 > glance 470 > insight ≤ 460. tests/v4plus/lifecycle-matrix.test.ts proves the order.

// VIS-01 #12: the teaser shows the real numbers (5.01-5.03); the full view stays on the insights screen.
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const glanceLine = (g: { batches: number; weeklySessions: number; monthlyAverageSessions: number } | null) => g
  ? `${plural(g.batches, 'batch', 'batches')} · ${plural(Math.round(g.weeklySessions), 'weekly class', 'weekly classes')} · about ${g.monthlyAverageSessions} a month` : 'Your week, month and year';
export const CARD_REGISTRY: CardDefinition[] = [
  // Return with something useful, never guilt or broken streaks.
  { type: 'welcomeBack', version: 1, priority: 950, dismissible: false, frequency: { cooldownDays: 0, maxPerDay: 99 },
    eligible: ctx => ctx.lifecycle === 'returning', relevance: () => 100,
    build: ctx => card(ctx, { type: 'welcomeBack', priority: 950, title: 'Pick up where you left off', description: 'Your saved ideas and next classes are here', action: ctx.nextSession ? { type: 'open:plan', sessionId: ctx.nextSession.sessionId } : { type: 'open:studio' }, artworkKey: `${ctx.primary}/hero` }) },
  { type: 'celebration', version: 1, priority: 900, dismissible: false, frequency: { cooldownDays: 0, maxPerDay: 1 },
    // VIS-04 #4 / MODULE-CONTRACTS section 6: the first-batch card is the "first batch created" moment (stage 3) only. It is retired as
    // soon as the first class is under way or taught (lifecycle active, established or returning), whatever celebratedAt says.
    eligible: ctx => hasClasses(ctx) && !ctx.behaviour.celebratedAt && ctx.lifecycle === 'new' && !ctx.classNow && !ctx.endedToday, relevance: () => 100,
    build: ctx => card(ctx, { type: 'celebration', priority: 900, title: 'Look what you\'ve set up.', artworkKey: `${ctx.primary}/hero`,
      // QA-E2E D4: no class days yet → no "0 classes a week" and no "plan waiting".
      description: ctx.degraded.includes('nextSession') ? 'Your batch is saved. Your schedule will appear here shortly.' : !ctx.nextSession ? 'Add your class days and your first plan appears here.' : `${ctx.glance && ctx.glance.weeklySessions > 0 ? `${ctx.glance.weeklySessions} ${ctx.glance.weeklySessions === 1 ? 'class' : 'classes'} a week. ` : ''}${ctx.coachVariant === 'academy_coach' ? 'Your next-class plan and a new idea are waiting.' : 'Your next-class plan, a new idea and a private page draft are waiting.'}` }) },
  { type: 'nextClass', version: 1, priority: 800, dismissible: false, frequency: { cooldownDays: 0, maxPerDay: 99 },
    eligible: hasClasses, relevance: ctx => (ctx.nextSession && ctx.nextSession.date === ctx.today ? 100 : 50),
    build: ctx => ctx.nextSession
      ? card(ctx, { type: 'nextClass', priority: 800, title: `${ctx.nextSession.label} · ${ctx.nextSession.batchName}`,
        description: 'Peek at your plan', // FB18 B: no plan-title line ("Find your balance") inside the box
        action: { type: 'open:plan', sessionId: ctx.nextSession.sessionId }, contextRef: ctx.nextSession.sessionId, artworkKey: `${ctx.primary}/plan` })
      : ctx.degraded.includes('nextSession')
        ? card(ctx, { type: 'nextClass', priority: 800, title: SCHEDULE_UNAVAILABLE })
        : card(ctx, { type: 'nextClass', priority: 800, title: 'Add your class days to see your next plan', action: { type: 'open:studio' } }) },
  // Home tutors travel between learners' homes (W2.14).
  { type: 'travel', version: 1, priority: 760, dismissible: true, frequency: { cooldownDays: 7, maxPerDay: 3 },
    eligible: ctx => ctx.coachVariant === 'home_tutor' && hasClasses(ctx), relevance: () => 20,
    build: ctx => card(ctx, { type: 'travel', priority: 760, title: 'Travel time between homes', description: 'A look at the gaps between your home visits', action: { type: 'open:insights' }, artworkKey: `${ctx.primary}/insight` }) },
  // Only real shared progress, never invented: the card opens what was already shared privately in Parent Plus.
  { type: 'progress', version: 1, priority: 720, dismissible: true, frequency: { cooldownDays: 0, maxPerDay: 3 },
    eligible: ctx => ctx.lifecycle === 'established' && hasClasses(ctx), relevance: () => 20,
    build: ctx => card(ctx, { type: 'progress', priority: 720, title: 'A little progress to share', description: 'Feedback shared privately in Parent Plus', action: { type: 'open:feedback' }, artworkKey: `${ctx.primary}/insight` }) },
  { type: 'addStudents', version: 1, priority: 510, dismissible: true, frequency: { cooldownDays: 0, maxPerDay: 99 },
    eligible: ctx => hasClasses(ctx) && ctx.teaching.studentCount === 0, relevance: () => 50,
    build: ctx => card(ctx, { type: 'addStudents', priority: 510, title: 'Add your students', description: 'Attendance and updates start once your students are in.', action: { type: 'open:students' } }) },
  { type: 'students', version: 1, priority: 495, dismissible: true, frequency: { cooldownDays: 3, maxPerDay: 3 },
    eligible: ctx => hasClasses(ctx) && ctx.teaching.studentCount > 0, relevance: () => 20,
    build: ctx => ctx.nextSession
      // FB18 B: students added -> nudge feedback for a specific class (names only).
      ? card(ctx, { type: 'students', priority: 495, title: 'Give feedback for a class', description: `${ctx.nextSession.batchName} · ${plural(ctx.teaching.studentCount, 'student', 'students')}`, action: { type: 'open:feedback' } })
      : card(ctx, { type: 'students', priority: 495, title: 'Your class is coming together', description: `${ctx.teaching.studentCount} ${ctx.teaching.studentCount === 1 ? 'student' : 'students'}`, action: { type: 'open:students' } }) },
  { type: 'tryThis', version: 1, priority: 700, dismissible: true, frequency: { cooldownDays: 1, maxPerDay: 3 },
    eligible: ctx => ctx.tryThis !== null, relevance: ctx => (ctx.lifecycle === 'new' ? 40 : 20) + rotate(ctx, 'tryThis'),
    build: ctx => card(ctx, { type: 'tryThis', priority: 700, title: ctx.tryThis!.title, description: `${ctx.tryThis!.minutes} min`, action: { type: 'open:tryThis', activityId: ctx.tryThis!.id }, contextRef: ctx.tryThis!.id, pack: ctx.primary, artworkKey: `${ctx.primary}/activity` }) },
  // FB19 C15: the teaser carries no theme sentence, only "Explore your next 4 weeks".
  { type: 'roadmap', version: 1, priority: 600, dismissible: true, frequency: { cooldownDays: 3, maxPerDay: 3 },
    eligible: ctx => hasClasses(ctx) && ctx.roadmapBatchId !== null, relevance: ctx => (ctx.lifecycle === 'new' ? 40 : 10) + rotate(ctx, 'roadmap'),
    build: ctx => card(ctx, { type: 'roadmap', priority: 600, title: 'Explore your next 4 weeks', action: { type: 'open:roadmap', batchId: ctx.roadmapBatchId! }, pack: ctx.persona.batchExpertise[ctx.roadmapBatchId!] ?? ctx.primary, artworkKey: `${ctx.primary}/roadmap` }) },
  { type: 'page', version: 1, priority: 500, dismissible: true, frequency: { cooldownDays: 7, maxPerDay: 3 },
    eligible: ctx => hasClasses(ctx) && notAcademyCoach(ctx), relevance: ctx => (ctx.page === 'shared' ? 0 : 30) + rotate(ctx, 'page'),
    build: ctx => card(ctx, { type: 'page', priority: 500, title: 'Your own page', description: ctx.page === 'shared' ? 'See your shared page' : 'A draft is ready to look at', action: { type: 'open:page' }, artworkKey: `${ctx.primary}/page` }) },
  // Academy owners manage staff and identity (16.10).
  { type: 'team', version: 1, priority: 455, dismissible: true, frequency: { cooldownDays: 7, maxPerDay: 3 },
    eligible: ctx => ctx.coachVariant === 'academy_owner' && hasClasses(ctx), relevance: () => 25,
    build: ctx => card(ctx, { type: 'team', priority: 455, title: 'Your academy team', description: 'Coaches see their own batches; only you publish the academy page', action: { type: 'open:studio' } }) },
  // Facts from the real schedule only (M5).
  { type: 'glance', version: 1, priority: 450, dismissible: true, frequency: { cooldownDays: 0, maxPerDay: 3 },
    eligible: ctx => hasClasses(ctx) && ctx.glance !== null, relevance: () => 20,
    build: ctx => card(ctx, { type: 'glance', priority: 450, title: 'A little look at your coaching world', description: glanceLine(ctx.glance), action: { type: 'open:insights' }, artworkKey: `${ctx.primary}/insight` }) },
  { type: 'insight', version: 1, priority: 400, limit: 2, dismissible: true, frequency: { cooldownDays: 3, maxPerDay: 3 },
    eligible: ctx => ctx.observations.length > 0, relevance: ctx => (ctx.observations.some(o => o.kind === 'conflict' || o.kind === 'holiday_conflict') ? 60 : 20),
    build: ctx => ctx.observations.slice(0, 2).map((o, i) => card(ctx, { type: 'insight', priority: 400 - i, title: o.title, description: o.body, action: { type: 'open:insights' }, contextRef: `${o.kind}-${i}`, artworkKey: `${ctx.primary}/insight` })) },
  // 3.08: opens the asset and sharing studio (L13 mount 4). Only for a coach who owns their own identity: an academy-employed coach
  // never sees it (the academy owns the public identity; src/sharing/entitlements.ts). Sits below every other card except possibilities (priority 300, relevance 0).
  { type: 'identity', version: 1, priority: 300, built: true, dismissible: true, frequency: { cooldownDays: 7, maxPerDay: 1 },
    eligible: ctx => hasClasses(ctx) && notAcademyCoach(ctx), relevance: () => 0,
    build: ctx => { const t = sharingTeaser({ identityAssets: true, teachingStudio: true }, ctx.page === 'shared');
      return t ? card(ctx, { type: 'identity', priority: 300, title: t.title, description: t.description, action: { type: 'open:sharing' } }) : []; } },
  // 3.10: only after 3 days of use or 3+ opened cards; always below class work. Built since L13 mounted the Growth studio
  // (#492). Never for an academy-employed coach: growth scenarios are owner-only and the academy owns growth (QA P145).
  { type: 'possibilities', version: 1, priority: 100, built: true, dismissible: true, frequency: { cooldownDays: 7, maxPerDay: 1 },
    eligible: ctx => notAcademyCoach(ctx) && ((ctx.behaviour.daysUsed ?? 0) >= 3 || new Set(ctx.behaviour.opened.map(o => o.card)).size >= 3), relevance: () => 0,
    build: ctx => card(ctx, { type: 'possibilities', priority: 100, title: 'Something to consider', action: { type: 'open:possibilities' } }) },
];
