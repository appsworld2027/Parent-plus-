// S-19: saving attendance with no connection never reports success; marks stay as an unsent draft and reconnecting asks the coach to review.
export type SaveDecision = { send: boolean; keepDraft: boolean; success: null; message: string; onReconnect: 'review' | 'none' };
export function decideSave(i: { online: boolean; revision: number }): SaveDecision {
  if (i.online) return { send: true, keepDraft: true, success: null, message: '', onReconnect: 'none' };
  return { send: false, keepDraft: true, success: null, message: 'Not saved: you are offline. Your marks are kept on this device as an unsent draft.', onReconnect: 'review' };
}
export const reconnectPrompt = (i: { hasDraft: boolean }) => i.hasDraft
  ? { ask: true, autoSend: false as const, text: 'You are back online. Review your unsent attendance, then save.' }
  : { ask: false, autoSend: false as const, text: '' };
export const isStaleOnReconnect = (i: { draftRevision: number; serverRevision: number }) => i.serverRevision > i.draftRevision;
