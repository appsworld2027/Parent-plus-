import { exact, shipped, type AppTextKey, type Words } from '../library';
import { inviteLink } from '../parent/inviteLink';
// Families (lane L3, v4 views families, invite, pview). Pure rules; the words are the library's (`t`: the V6 screen's own) and the database does the enforcing.
// Rule (PM pack R-G2): an invitation never carries child content. Updates stay inside Parent Plus.
import { HELD_UPDATE_DAYS } from '../contracts/heldUpdate';

export type FamilyStatus = 'not_invited' | 'invited' | 'requested' | 'connected' | 'left';
export type FamilyRow = { student_id: string; student_name: string; status: FamilyStatus; link_id: string | null; request_id: string | null; held_count: number; oldest_held_expires_at: string | null };

const STATUS: Record<FamilyStatus, AppTextKey> = {
  not_invited: 'families.status-not-invited', invited: 'families.status-invited', requested: 'families.status-requested', connected: 'families.connected', left: 'families.status-left',
};
export const familyStatusLabel = (s: FamilyStatus, t: Words = shipped): string => t(STATUS[s] ?? STATUS.not_invited);

export type FamiliesSummary = { connected: number; total: number; heldUpdates: number; heldFamilies: number; percent: number };
export function summarizeFamilies(rows: readonly FamilyRow[]): FamiliesSummary {
  const active = rows.filter(r => r.status !== 'left');
  const connected = active.filter(r => r.status === 'connected').length;
  const held = active.filter(r => r.status !== 'connected' && r.held_count > 0);
  return { connected, total: active.length, heldUpdates: held.reduce((n, r) => n + r.held_count, 0), heldFamilies: held.length, percent: active.length ? Math.round(connected / active.length * 100) : 0 };
}
export const summaryLine = (s: FamiliesSummary, t: Words = shipped) => t('families.summary', { connected: s.connected, total: s.total });
export const heldLine = (s: FamiliesSummary, t: Words = shipped) => t(s.heldFamilies !== 1 ? 'families.held-for-many' : s.heldUpdates === 1 ? 'families.held-one-for-one' : 'families.held-for-one', { count: s.heldUpdates, families: s.heldFamilies });

// Families still to connect, in the order the coach should act on them: most held updates first, then name.
export const notConnected = (rows: readonly FamilyRow[]): FamilyRow[] =>
  rows.filter(r => r.status !== 'connected' && r.status !== 'left').sort((a, b) => b.held_count - a.held_count || a.student_name.localeCompare(b.student_name));

export function heldNote(count: number, oldestExpiresAt: string | null, now: Date, t: Words = shipped): string {
  if (count <= 0) return '';
  const days = oldestExpiresAt ? Math.max(0, Math.ceil((Date.parse(oldestExpiresAt) - now.getTime()) / 86_400_000)) : HELD_UPDATE_DAYS;
  return t(count === 1 ? (days === 1 ? 'families.held-one-until-last-day' : 'families.held-one-until') : days === 1 ? 'families.held-until-last-day' : 'families.held-until', { count, limit: HELD_UPDATE_DAYS, days });
}

// The only text a coach sends. No child name, no feedback, no progress: only who invites, which class, a link and the code.
// v4 wording when the Parent workspace link is known (web); the code stays single use and bound to the verified email (P43).
export function inviteMessage(coach: string, academy: string, code: string, link?: string, t: Words = shipped): string {
  const who = coach.trim() || t('families.your-coach'), where = academy.trim() || t('families.their-class'), url = link?.trim();
  // QA-PC-011 (PROVISIONAL): with a web link the code rides in the link's fragment, so the parent taps once instead of pasting 64 characters.
  return url ? exact(t, 'families.invite-link', { coach: who, academy: where, link: inviteLink(url, code) })
    : exact(t, 'families.invite-code', { coach: who, academy: where, code });
}

export type PreviewUpdate = { id: string; kind: string; date: string; text: string };
export type ParentPreview =
  | { connected: false; message: string; held: number }
  | { connected: true; banner: string; heading: string; updates: PreviewUpdate[]; empty: string | null; footer: string };
// "What this parent sees": nothing unless connected; then only this child's delivered updates.
export function parentPreview(input: { status: FamilyStatus; childName: string; className: string; held: number; delivered: readonly PreviewUpdate[] }, t: Words = shipped): ParentPreview {
  if (input.status !== 'connected') {
    return { connected: false, held: input.held, message: t(input.held === 1 ? 'families.preview-not-connected-one' : 'families.preview-not-connected', { count: input.held }) };
  }
  return {
    connected: true, banner: t('families.preview-banner'), heading: `${input.childName} · ${input.className}`, updates: [...input.delivered],
    empty: input.delivered.length ? null : t('families.preview-empty'), footer: t('families.preview-only-this-child', { child: input.childName }),
  };
}

export const DISCONNECT_CONFIRM = shipped('families.disconnect-means');

type HandoffRow = { id: string; state: string; reviewed_at: string; snapshot: { note?: string } };
// Only updates already delivered to the parent (never held, expired or cancelled), newest first.
export const updatesFromHandoffs = (rows: readonly HandoffRow[]): PreviewUpdate[] =>
  rows.filter(r => r.state === 'available_to_parent').sort((a, b) => b.reviewed_at.localeCompare(a.reviewed_at))
    .map(r => ({ id: r.id, kind: 'feedback', date: r.reviewed_at.slice(0, 10), text: r.snapshot?.note ?? '' }));

// Parent inbox minimum. Schedule and receipts arrive with waves 4 and 5; until then they say so honestly.
export const inboxTabs = () => [
  { key: 'updates', label: 'Updates', empty: 'No updates yet. Reviewed updates from your coach appear here.' },
  { key: 'schedule', label: 'Schedule', empty: 'No classes scheduled yet. Class times from your coach appear here.' },
  { key: 'receipts', label: 'Receipts', empty: 'No receipts yet. Payments you make appear here.' },
] as const;

// v4 view "families": one row per batch, "c of t connected" with a percent. Counts each enrolled child once per batch;
// left children and children not on the families list are not counted. Batches with nobody enrolled show 0 of 0.
export type BatchMembership = { batches: readonly { id: string; name: string }[]; enrolments: readonly { student_id: string; batch_id: string }[] };
export type BatchConnection = { batch_id: string; name: string; connected: number; total: number; percent: number };
export function batchConnections(rows: readonly FamilyRow[], m: BatchMembership): BatchConnection[] {
  const status = new Map(rows.filter(r => r.status !== 'left').map(r => [r.student_id, r.status]));
  return m.batches.map(b => {
    const kids = [...new Set(m.enrolments.filter(e => e.batch_id === b.id && status.has(e.student_id)).map(e => e.student_id))];
    const connected = kids.filter(k => status.get(k) === 'connected').length;
    return { batch_id: b.id, name: b.name, connected, total: kids.length, percent: kids.length ? Math.round(connected / kids.length * 100) : 0 };
  });
}
// "What this parent sees" heading: the child's first batch (v4 "<Name> · <batch>").
export function batchNameFor(student: string, m: BatchMembership | undefined): string | null {
  const e = m?.enrolments.find(x => x.student_id === student);
  return (e && m?.batches.find(b => b.id === e.batch_id)?.name) || null;
}
