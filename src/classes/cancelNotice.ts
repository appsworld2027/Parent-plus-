// S-33 / S-34 (v4 prototype `class` and `unwell`): cancelling sends nothing. The class page says families have not been told until the coach
// taps "Send notice to N families"; the notice then goes once, in the app only, and the stored state flips to "sent" (mark_class_notice_sent).
import { withStatus } from './holiday';
import type { ClassSession } from './model';
import { changeNotice, upcoming, type Children, type Notice } from './scheduleNotice';

export const NOT_TOLD = 'Families have not been told about this change.';
export const QUEUED_ONCE = 'In-app notice queued once for connected guardians. Families who are not connected still need to be told by you. Read status is not shown.';
export const sendNoticeLabel = (families: number) => `Send notice to ${families} ${families === 1 ? 'family' : 'families'}`;
// Held = cancelled and families not told yet: the database says not_sent, or this screen cancelled it and has not sent it. Sent here or stored sent is never held.
export function noticeHeld(s: ClassSession, cancelledHere: ReadonlySet<string>, sentHere: ReadonlySet<string>): boolean {
  if (s.status !== 'cancelled' || sentHere.has(s.id) || s.notice_state === 'sent') return false;
  return s.notice_state === 'not_sent' || cancelledHere.has(s.id);
}
// QA-DEF-2602 (S-34): restoring sends nothing by itself; when families were told about the cancel, the coach may tell them it is on again.
export const RESTORED = 'Restored. No duplicate class was created.';
export const RESTORE_ASK = 'Families were told this class was cancelled. They have not been told it is on again.';
export const RESTORE_SEND = 'Tell families the class is on again';
export const RESTORE_NOT_TOLD = 'The notice could not be sent, so families have not been told the class is on again. Tap the button again.';
/** The class is on, and families have read only that it is cancelled: the database remembers it, also after the page was loaded again (QA-DEF-13752). null: nothing to tell. */
export const backOnNotice = (s: ClassSession, name: string, tz: string, now: Date, children?: Children): Notice | null =>
  s.status === 'scheduled' && s.cancel_told && s.notice_state === 'not_sent' && upcoming(s.starts_at, now) ? changeNotice({ ...s, status: 'cancelled' }, withStatus(s, 'scheduled', tz), name, s.starts_at, tz, now, '', undefined, children) : null;
