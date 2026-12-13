// Composer (ARCHITECTURE.md section 12): { theme, hero, urgent, sections }. Same context → same feed.
import { decide } from './decide';
import { CARD_REGISTRY } from './registry';
import type { CardDefinition, CoachContext, Feed, OperationalKind, UrgentCard } from './types';

// 3.14: urgent class items sit above the hero, always above discovery.
const URGENT: Record<OperationalKind, { order: number; title: (n: number) => string }> = {
  attendance_unmarked: { order: 0, title: n => `Mark attendance for ${n} ${n === 1 ? 'class' : 'classes'}` },
  update_held: { order: 1, title: n => `${n} ${n === 1 ? 'update is' : 'updates are'} waiting for you` },
  fee_overdue: { order: 2, title: n => `${n} ${n === 1 ? 'fee is' : 'fees are'} overdue` },
};
const URGENT_BASE = 10_000;

export function composeFeed(ctx: CoachContext, registry: CardDefinition[] = CARD_REGISTRY): Feed {
  const { cards, skipped } = decide(ctx, registry);
  const urgent: UrgentCard[] = ctx.operational
    .filter(o => o.count > 0 && URGENT[o.kind])
    .sort((a, b) => URGENT[a.kind].order - URGENT[b.kind].order)
    .map(o => ({ kind: o.kind, title: URGENT[o.kind].title(o.count), priority: URGENT_BASE - URGENT[o.kind].order }));
  return { theme: ctx.theme, hero: ctx.hero, urgent, sections: cards, skipped };
}
