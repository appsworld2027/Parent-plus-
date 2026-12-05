// S-33 / S-34 (v4 prototype `class` and `unwell`): cancelling sends nothing. The class page says families have not been told until the coach
// taps "Send notice to N families"; the notice then goes once, in the app only, and the stored state flips to "sent" (mark_class_notice_sent).
import type { ClassSession } from './model';

export const NOT_TOLD = 'Families have not been told about this change.';
export const QUEUED_ONCE = 'In-app notice queued once for connected guardians. Families who are not connected still need to be told by you. Read status is not shown.';
export const sendNoticeLabel = (families: number) => `Send notice to ${families} ${families === 1 ? 'family' : 'families'}`;
export const UNWELL_DONE = (classes: number) => `${classes} ${classes === 1 ? 'class' : 'classes'} cancelled. No message went out: send each notice yourself below.`;
// Held = cancelled and families not told yet: the database says not_sent, or this screen cancelled it and has not sent it. Sent here or stored sent is never held.
export function noticeHeld(s: ClassSession, cancelledHere: ReadonlySet<string>, sentHere: ReadonlySet<string>): boolean {
  if (s.status !== 'cancelled' || sentHere.has(s.id) || s.notice_state === 'sent') return false;
  return s.notice_state === 'not_sent' || cancelledHere.has(s.id);
}
