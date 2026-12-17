// Decision engine (ARCHITECTURE.md section 12): eligibility, relevance, priority, frequency. A failing card is skipped and
// logged; the rest render.
import { localDate } from './context';
import type { CardDefinition, CardType, CoachContext, DismissMode, Behaviour, ExperienceCard } from './types';

const DAY = 86_400_000;
export const PACK_BONUS = 8;       // 16.03: a card about the pack of the NEXT class; only for a coach with more than one pack (else uniform)
const COOLDOWN_PENALTY = 150;   // freshness: a card opened inside its cooldown sinks below unopened discovery cards
const HIDE_DAYS: Record<DismissMode, number> = { not_now: 7, fewer: 30 };

export type Decision = { cards: ExperienceCard[]; skipped: { type: CardType; error: string }[] };

export function decide(ctx: CoachContext, registry: CardDefinition[]): Decision {
  const now = ctx.now.getTime();
  const packs = new Set<string>([ctx.primary, ...Object.values(ctx.persona.batchExpertise)]);
  const focus = packs.size > 1 && ctx.nextSession ? ctx.persona.batchExpertise[ctx.nextSession.batchId] ?? ctx.primary : null;
  const scored: { card: ExperienceCard; score: number; order: number }[] = [];
  const skipped: Decision['skipped'] = [];
  registry.forEach((def, order) => {
    if (def.built === false) return;
    try {
      if (ctx.behaviour.dismissed.some(d => d.card === def.type && Date.parse(d.until) > now)) return;
      const opens = ctx.behaviour.opened.filter(o => o.card === def.type);
      if (opens.filter(o => localDate(o.at, ctx.timezone) === ctx.today).length >= def.frequency.maxPerDay) return;
      if (!def.eligible(ctx)) return;
      const cooling = def.frequency.cooldownDays > 0 && opens.some(o => now - Date.parse(o.at) < def.frequency.cooldownDays * DAY);
      const relevance = Math.max(0, Math.min(100, def.relevance(ctx)));
      const built = def.build(ctx);
      const list = (Array.isArray(built) ? built : built ? [built] : []).slice(0, def.limit ?? Infinity);
      for (const card of list) {
        // 16.03 score = card priority + relevance (next class, lifecycle, daily rotation) + pack signal - freshness penalty. The pack
        // signal applies only to a multi-pack coach and only to a card that carries the next class's pack; for a single-pack coach
        // it would be uniform and break the lifecycle matrix order (D-V4P-L4-03, QA #3).
        const score = card.priority + relevance + (focus && card.pack === focus ? PACK_BONUS : 0) - (cooling ? COOLDOWN_PENALTY : 0);
        scored.push({ card: { ...card, priority: score }, score, order });
      }
    } catch (e) {
      skipped.push({ type: def.type, error: e instanceof Error ? e.message : String(e) });
    }
  });
  scored.sort((a, b) => b.score - a.score || a.order - b.order);
  return { cards: scored.map(s => s.card), skipped };
}

// 3.13: "Not now" hides a discovery card for 7 days, "Show fewer like this" for 30. Class work cannot be hidden.
const FIXED: CardType[] = ['nextClass', 'celebration'];
export function dismissCard(behaviour: Behaviour, card: CardType, mode: DismissMode, now: Date): Behaviour {
  if (FIXED.includes(card)) throw new Error('Class work cannot be hidden.');
  const until = new Date(now.getTime() + HIDE_DAYS[mode] * DAY).toISOString();
  return { ...behaviour, dismissed: [...behaviour.dismissed.filter(d => d.card !== card), { card, until }] };
}
