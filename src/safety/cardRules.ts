// Pure rules for the structured safety card (prototype: emergency contact, pick-up; the parent-agreement tick was dropped, founder decision K5, 1 Dec 2026). Mirrors the database checks.
import { shipped, type Words } from '../library';
export const CONTACT_MAX = 200, PICKUP_MAX = 300;
export type CardInput = { contact: string; pickup: string };
export type CardField = keyof CardInput;
export const CARD_FIELDS = ['contact', 'pickup'] as const satisfies readonly CardField[];
export const sameCard = (a: CardInput | null, b: CardInput | null) => a === b || (!!a && !!b && CARD_FIELDS.every(f => a[f] === b[f]));
/** Refused because the kept card is not the one that was read. The app hears P0409 as 40001 (src/auth/requestBudget.ts). */
export const CARD_CHANGED = 'P0409', cardChanged = (e: unknown) => [CARD_CHANGED, '40001'].includes((e as { code?: string } | null)?.code ?? '');
export type CardCheck = { ok: true; contact: string; pickup: string } | { ok: false; message: string };
export function checkSafetyCard(i: CardInput, t: Words = shipped): CardCheck {
  const contact = i.contact.trim(), pickup = i.pickup.trim();
  if (!contact) return { ok: false, message: t('safety_card.add-contact') };
  if (contact.length > CONTACT_MAX) return { ok: false, message: t('safety_card.contact-too-long', { limit: CONTACT_MAX }) };
  if (pickup.length > PICKUP_MAX) return { ok: false, message: t('safety_card.pickup-too-long', { limit: PICKUP_MAX }) };
  return { ok: true, contact, pickup };
}
