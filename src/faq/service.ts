// FAQ service (W3.3 slice 2): RPCs of supabase/candidates/202612141840_coach_faq.sql. Mapping only; rules live on the server.
import type { EditableIntent } from './types';

export type FaqRpcClient = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message: string } | null }> };
export type FaqAnswers = Record<EditableIntent, string>;
export type MyFaq = { drafts: Partial<FaqAnswers>; published: Partial<FaqAnswers>; pagePublished: boolean; unpublishedChanges: boolean; removed: { intent: EditableIntent; reason: string }[] };
export type FaqSaveResult = { ok: true; mine: MyFaq; published: boolean } | { ok: false; fieldErrors: Partial<Record<EditableIntent, string>>; error?: string };

type Row = { drafts?: Record<string, string>; published?: Record<string, string>; page_published?: boolean; unpublished_changes?: boolean; removed?: { intent: EditableIntent; reason: string }[];
  field_errors?: Record<string, string>; published_ok?: boolean };
const map = (r: Row): MyFaq => ({ drafts: r.drafts ?? {}, published: r.published ?? {}, pagePublished: !!r.page_published, unpublishedChanges: !!r.unpublished_changes,
  removed: (r.removed ?? []).map(x => ({ intent: x.intent, reason: x.reason })) });
const errorsOf = (r: Row) => (r.field_errors ?? {}) as Partial<Record<EditableIntent, string>>;

export async function loadMyFaq(client: FaqRpcClient): Promise<{ mine: MyFaq | null; error?: string }> {
  const { data, error } = await client.rpc('get_my_coach_faq');
  return error || !data ? { mine: null, error: 'Could not load your answers.' } : { mine: map(data as Row) };
}

// Save drafts; publish too when the page is published. Server field errors stop the publish (nothing changes for parents).
export async function saveFaq(client: FaqRpcClient, answers: FaqAnswers, publish: boolean): Promise<FaqSaveResult> {
  const saved = await client.rpc('save_coach_faq', { p_answers: answers });
  if (saved.error || !saved.data) return { ok: false, fieldErrors: {}, error: 'Could not save your answers. Nothing was published.' };
  const e = errorsOf(saved.data as Row);
  if (Object.keys(e).length) return { ok: false, fieldErrors: e };
  if (!publish) return { ok: true, mine: map(saved.data as Row), published: false };
  const pub = await client.rpc('publish_coach_faq');
  if (pub.error || !pub.data) return { ok: false, fieldErrors: {}, error: 'Could not publish your answers. Nothing was published.' };
  const r = pub.data as Row & { published?: boolean };
  return r.published ? { ok: true, mine: map(r), published: true } : { ok: false, fieldErrors: errorsOf(r) };
}

// Guest read: published answers only (null when the page is not shared).
export async function loadSharedFaq(client: FaqRpcClient, token: string): Promise<Partial<FaqAnswers> | null> {
  const { data, error } = await client.rpc('get_shared_coach_faq', { p_token: token });
  return error || !data ? null : (data as Partial<FaqAnswers>);
}
