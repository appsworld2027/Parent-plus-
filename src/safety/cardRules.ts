// Pure rules for the structured safety card (prototype: emergency contact, pick-up, parent agreement). Mirrors the database checks.
export const CONTACT_MAX = 200, PICKUP_MAX = 300;
export type CardInput = { contact: string; pickup: string; consent: boolean };
export type CardCheck = { ok: true; contact: string; pickup: string } | { ok: false; message: string };
export function checkSafetyCard(i: CardInput): CardCheck {
  const contact = i.contact.trim(), pickup = i.pickup.trim();
  if (!contact) return { ok: false, message: 'Add an emergency contact.' };
  if (contact.length > CONTACT_MAX) return { ok: false, message: `Keep the emergency contact to ${CONTACT_MAX} characters or fewer.` };
  if (pickup.length > PICKUP_MAX) return { ok: false, message: `Keep the pick-up note to ${PICKUP_MAX} characters or fewer.` };
  if (!i.consent) return { ok: false, message: 'Record the parent’s agreement first.' };
  return { ok: true, contact, pickup };
}
