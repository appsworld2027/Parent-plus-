// 10.14 (P163): guest page events. One RPC, record_page_event_by_ref (candidate 202612151911_page_event_by_ref). The V4+ page
// holds a slug or token ref, never more. Fire and forget: a failure never blocks or shows anything to the guest. No identity is sent.
export type PageEventClient = { rpc(name: string, args?: Record<string, unknown>): PromiseLike<unknown> };
const KEY = /^[a-z][a-z_]{0,31}$/;
export async function recordPageEvent(client: PageEventClient | null | undefined, ref: string, kind: 'view' | 'question', question?: string | null): Promise<boolean> {
  if (!client || !ref) return false;
  try {
    const res = await client.rpc('record_page_event_by_ref', { p_ref: ref, p_kind: kind, p_question: kind === 'question' ? (question && KEY.test(question) ? question : 'other') : null });
    return !(res as { error?: unknown } | null | undefined)?.error;
  } catch { return false; }
}
