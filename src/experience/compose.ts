// Composer (ARCHITECTURE.md section 12): { theme, hero, stage, urgent, sections }. Same context → same feed.
import { decide } from './decide';
import { CARD_REGISTRY } from './registry';
import type { ApprovedAction, CardDefinition, CoachContext, ExperienceCard, Feed, OperationalKind, StageHero, UrgentCard } from './types';

// 3.14: urgent class items sit above the hero, always above discovery.
const URGENT: Record<OperationalKind, { order: number; title: (n: number) => string }> = {
  attendance_unmarked: { order: 0, title: n => `Mark attendance for ${n} ${n === 1 ? 'class' : 'classes'}` },
  update_held: { order: 1, title: n => `${n} ${n === 1 ? 'update is' : 'updates are'} waiting for you` },
  fee_overdue: { order: 2, title: n => `${n} ${n === 1 ? 'fee is' : 'fees are'} overdue` },
};
const URGENT_BASE = 10_000;
// W2.14 / D-V4P-L1-03: a part-time coach sees the next class plus at most four cards.
const PART_TIME_CARDS = 5;

const starter = (ctx: CoachContext, key: string, title: string, description: string, action: ApprovedAction, i: number): ExperienceCard =>
  ({ id: `starter:${ctx.coachId}:${ctx.today}:${key}`, type: 'starter', version: 1, priority: 100 - i, title, description, action, contextRef: key });

// Before the first batch the registry is not used (MODULE-CONTRACTS section 6, rows 1, 2 and 4): fixed starter cards.
function starterCards(ctx: CoachContext): ExperienceCard[] {
  const n = ctx.teaching.studentCount;
  const list: [string, string, string, ApprovedAction][] = n > 0
    ? [['students', 'Meet your students', `${n} ${n === 1 ? 'profile' : 'profiles'} ready`, { type: 'open:students' }],
      ['feedback', 'Try a little feedback', 'Capture a real observation', { type: 'open:feedback' }],
      ['batch', 'Ready to plan classes?', 'Create a batch whenever you like', { type: 'open:studio' }]]
    : [['batch', 'Create your first batch', 'Your schedule, ready in seconds', { type: 'open:studio' }],
      ['students', 'Bring your students', 'Import a list or add a name', { type: 'open:students' }],
      ...(ctx.coachVariant === 'academy_coach' ? [] : [['page', 'Your own coaching page', 'Take a peek', { type: 'open:page' }] as [string, string, string, ApprovedAction]])];
  return list.map(([key, title, description, action], i) => starter(ctx, key, title, description, action, i));
}

// W2.12 stage heroes (prototype src/ui.js today()): welcome back > class time > class complete > pack default.
export function stageHero(ctx: CoachContext, urgent: UrgentCard[]): StageHero {
  const name = ctx.persona.displayName.trim().split(/\s+/)[0] ?? '';
  const withName = (lead: string) => (name ? `${lead}, ${name}.` : `${lead}.`);
  if (ctx.teaching.batches === 0) {
    const n = ctx.teaching.studentCount;
    return n > 0
      ? { kind: 'studentsOnly', eyebrow: 'YOUR PEOPLE', title: [`${n} little ${n === 1 ? 'journey' : 'journeys'}.`], sub: 'Your students, in one place.' }
      : { kind: 'welcome', eyebrow: 'WELCOME', title: [withName('Welcome')], sub: 'A little space for everything you teach.' };
  }
  if (ctx.lifecycle === 'returning') return { kind: 'welcomeBack', eyebrow: 'GOOD TO SEE YOU', title: [withName('Welcome back')], sub: 'Pick up where you left off.' };
  if (ctx.classNow) return { kind: 'classTime', eyebrow: 'TODAY', title: ["It's class time."], sub: 'Your teaching space is ready.',
    actions: [{ label: 'Continue class', action: { type: 'open:plan', sessionId: ctx.classNow.sessionId } }, { label: 'Quick observations', action: { type: 'open:feedback' } }] };
  if (ctx.endedToday && urgent.some(u => u.kind === 'attendance_unmarked' || u.kind === 'update_held'))
    return { kind: 'classComplete', eyebrow: 'CLASS COMPLETE', title: ['A little progress today.'], sub: 'Capture what made this class special.' };
  const status = ctx.hero.status.replace(/\.?$/, '.');
  // QA-E2E D4: with no class days yet (and the schedule not merely unavailable) the hero asks for class days, never "ready".
  const noClassDays = !ctx.nextSession && !ctx.degraded.includes('nextSession');
  return { kind: 'default', eyebrow: noClassDays ? 'ADD YOUR CLASS DAYS' : ctx.lifecycle === 'new' ? 'YOUR CLASSES ARE READY' : 'YOUR STUDIO', title: [], // FB19 C13: the pack tagline headline ("Little strokes. Big imagination.") is not shown on home; only small status text
    sub: `${ctx.hero.greeting}. ${status}${ctx.coachVariant === 'part_time' ? ' Fits around your week.' : ''}` };
}

// QA M2: sources that returned nothing (not failed) for a coach with classes; each shows its card's empty state.
function emptyTypes(ctx: CoachContext): ExperienceCard['type'][] {
  const ok = (name: string) => !ctx.degraded.includes(name);
  const out: ExperienceCard['type'][] = [];
  if (ctx.tryThis === null && ok('tryThis')) out.push('tryThis');
  if (ctx.glance === null && ok('glance')) out.push('glance');
  if (ctx.observations.length === 0 && ok('observations')) out.push('insight');
  return out;
}

// FB18 B: the ribbon names the batch and, when known, the next class label. It replaces the next-class card (TodayFeed hides that one).
export const ribbonOf = (ctx: CoachContext): Feed['ribbon'] => ctx.teaching.batches > 0 && ctx.teaching.firstBatch
  ? { batchId: ctx.teaching.firstBatch.id, name: ctx.teaching.firstBatch.name, ...(ctx.nextSession ? { nextLabel: `${ctx.nextSession.label} · ${ctx.nextSession.batchName}`, planSessionId: ctx.nextSession.sessionId } : {}) } : undefined;

export function composeFeed(ctx: CoachContext, registry: CardDefinition[] = CARD_REGISTRY): Feed {
  const urgent: UrgentCard[] = ctx.operational
    .filter(o => o.count > 0 && URGENT[o.kind])
    .sort((a, b) => URGENT[a.kind].order - URGENT[b.kind].order)
    .map(o => ({ kind: o.kind, title: URGENT[o.kind].title(o.count), priority: URGENT_BASE - URGENT[o.kind].order }));
  const stage = stageHero(ctx, urgent);
  if (ctx.teaching.batches === 0) return { ribbon: ribbonOf(ctx), theme: ctx.theme, primary: ctx.primary, hero: ctx.hero, stage, urgent, sections: starterCards(ctx), skipped: [], empty: [], degraded: [...ctx.degraded] };
  const { cards, skipped } = decide(ctx, registry);
  let sections = cards;
  if (ctx.coachVariant === 'part_time') {
    let kept = 0;
    sections = cards.filter(c => c.type === 'celebration' || kept++ < PART_TIME_CARDS);
  }
  return { ribbon: ribbonOf(ctx), theme: ctx.theme, primary: ctx.primary, hero: ctx.hero, stage, urgent, sections, skipped, empty: emptyTypes(ctx), degraded: [...ctx.degraded] };
}
