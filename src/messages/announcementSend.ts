// S-39 batch announcement send (pure): recipient count, unconnected children, text checks, send once per key, retry only failures.
// Group text never names a child; child content stays in the app.
import { announcementLimit } from '../today/announcementRules';
export type AnnChild = { id: string; name: string; connected: boolean };
export type Plan = { ok: true; text: string; recipients: AnnChild[]; unconnected: AnnChild[] } | { ok: false; reason: string };
export type Delivery = 'sent' | 'failed';
export type Store = Map<string, Delivery>; // key: `${announcementKey}|${childId}`
export type Outcome = { delivered: string[]; failed: string[]; store: Store };
const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function checkAnnouncementText(raw: string, names: string[] = []): string | null {
  const t = raw.trim();
  if (!t) return 'Write a message first.';
  if (t.length > announcementLimit) return `Keep it under ${announcementLimit} characters.`;
  if (/\{[^{}]*\}/.test(t)) return 'Fill in or remove the {placeholder} before sending.';
  for (const n of names) { const first = n.trim().split(/\s+/)[0]; if (first && new RegExp(`\\b${esc(first)}\\b`, 'i').test(t)) return 'A group message cannot name a child. Remove the child name.'; }
  return null;
}
export function planAnnouncement(text: string, children: AnnChild[]): Plan {
  const bad = checkAnnouncementText(text, children.map(c => c.name)); if (bad) return { ok: false, reason: bad };
  return { ok: true, text: text.trim(), recipients: children.filter(c => c.connected), unconnected: children.filter(c => !c.connected) };
}
const summary = (p: Extract<Plan, { ok: true }>, key: string, store: Store): Outcome => {
  const at = (id: string) => store.get(`${key}|${id}`);
  return { delivered: p.recipients.filter(c => at(c.id) === 'sent').map(c => c.id), failed: p.recipients.filter(c => at(c.id) === 'failed').map(c => c.id), store };
};
async function run(p: Extract<Plan, { ok: true }>, key: string, deliver: (childId: string) => Promise<boolean>, store: Store, only: (s: Delivery | undefined) => boolean): Promise<Outcome> {
  const next: Store = new Map(store);
  for (const c of p.recipients) {
    const k = `${key}|${c.id}`; if (!only(next.get(k))) continue;
    let ok = false; try { ok = await deliver(c.id); } catch { ok = false; }
    next.set(k, ok ? 'sent' : 'failed');
  }
  return summary(p, key, next);
}
// Send once: a child already recorded (sent or failed) under this key is not tried again here; use retryFailed.
export const sendAnnouncement = (p: Extract<Plan, { ok: true }>, key: string, deliver: (childId: string) => Promise<boolean>, store: Store) => run(p, key, deliver, store, s => s === undefined);
export const retryFailed = (p: Extract<Plan, { ok: true }>, key: string, deliver: (childId: string) => Promise<boolean>, store: Store) => run(p, key, deliver, store, s => s === 'failed');
