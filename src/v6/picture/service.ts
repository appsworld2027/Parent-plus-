// The three steps of a shared picture (DATABASE_CHANGES.md, 28 Dec 2026, section 6), the coach's list of them, and taking one back. Only the picture and the caption leave the phone here.
import { CLASS_PICTURE_BUCKET, type ClassReviewFunctions, type ClassReviewHint, type MediaAgreementRow, type MomentShareRow } from '../../contracts/classReview';
import { supabase } from '../../auth/client';
import type { AppTextKey } from '../../library';
import { asksForAnswer, sayOrdinary } from '../../shared/nameAnswers';
import { noAnswer } from '../../shared/noAnswer';
import type { MomentForShare } from './model';

type Answer = { data: unknown; error: unknown };
type Query = PromiseLike<Answer> & { select: (columns: string) => Query; eq: (column: string, value: string) => Query; is: (column: string, value: null) => Query; order: (column: string, how: { ascending: boolean }) => Query; limit: (n: number) => Query };
export type Client = { rpc: (name: string, args: Record<string, unknown>) => PromiseLike<Answer>; from: (table: string) => Query; storage: { from: (bucket: string) => { upload: (path: string, bytes: Uint8Array, how: { contentType: string; upsert: boolean }) => Promise<{ error: unknown }> } } };
const usual = (): Client => { if (!supabase) throw new Error('Client unavailable'); return supabase as unknown as Client; };
const codeOf = (e: unknown) => String((e as { code?: unknown } | null)?.code ?? ''), hintOf = (e: unknown) => ((e as { hint?: unknown } | null)?.hint ?? '') as ClassReviewHint | '';
/** A database without V6.6. */
const unknown = (e: unknown) => ['PGRST202', 'PGRST205', '42883', '42P01'].includes(codeOf(e));
async function call<K extends keyof ClassReviewFunctions>(client: Client, name: K, args: ClassReviewFunctions[K]['in']): Promise<ClassReviewFunctions[K]['out']> { const r = await client.rpc(name, args); if (r.error) throw r.error; return r.data as ClassReviewFunctions[K]['out']; }

/** Yes or no of each child's parent. null: this server cannot say, and then nothing is offered. */
export async function loadAgreements(academy: string, session: string, client = usual()): Promise<MediaAgreementRow[] | null> { try { return await call(client, 'class_media_agreements', { p_academy: academy, p_session: session }) ?? []; } catch (e) { if (unknown(e)) return null; throw e; } }

/** `ordinary`: words of the caption the coach said are no names. `ids`: made once for a recording, so the same try again changes nothing. */
export type Sending = { moment: MomentForShare; bytes: Uint8Array; caption: string; ordinary: readonly string[]; ids: { media: string; share: string }; /** false: the coach has signed out, so no further step is asked. */ still?: () => boolean };
/** unknown: the last answer was lost. The parent may have the picture, so neither is said. */
export type ShareResult = { state: 'shared'; id: string; parents: number } | { state: 'unknown' } | { state: 'failed'; /** The sentence for the coach. */ why: AppTextKey; /** The same may go well another time. */ again: boolean; /** The caption was refused for a name. The words the server asks about; none: it names a child for certain; null: they could not be read. */ ask?: string[] | null };
const REASONS: Partial<Record<ClassReviewHint, AppTextKey>> = { agreement: 'picture.not-shared-agreement', not_connected: 'picture.not-shared-connected', owner: 'picture.not-shared-owner', child: 'picture.not-shared-child', one_child: 'picture.not-shared-child', cancelled: 'picture.not-shared-cancelled' };
class SignedOut extends Error {}
function whyNot(e: unknown): ShareResult {
  const reason = REASONS[hintOf(e) as ClassReviewHint]; if (reason) return { state: 'failed', why: reason, again: false };
  if (['deleted', 'different'].includes(hintOf(e))) return { state: 'failed', why: 'picture.not-shared', again: false };
  if (e instanceof SignedOut) return { state: 'failed', why: 'picture.not-shared', again: false };
  // For an owner: the recording itself has not arrived yet, it waits on this phone. The same may go well later.
  if (hintOf(e) === 'access') return { state: 'failed', why: 'picture.not-shared-waiting', again: true };
  if (noAnswer(e)) return { state: 'failed', why: 'picture.not-shared-connection', again: true };
  return { state: 'failed', why: 'picture.not-shared', again: true };
}
/** The older rule about names answers without a hint (contract, CLASS_REVIEW_HINTS). `asks`: an answer of the coach can help. A plain 40001 is a database that was only busy. */
const aboutNames = (e: unknown): 'asks' | 'named' | null => (hintOf(e) ? null : codeOf(e) === 'P0409' || asksForAnswer(e) ? 'asks' : codeOf(e) === '22023' ? 'named' : null);
/** Which words of this caption the server asks about. null: not known, which is never "none". */
export async function askAbout(m: MomentForShare, caption: string, client = usual()): Promise<string[] | null> {
  if (!m.batch) return null;
  try { const r = await client.rpc('v6_words_to_ask', { target_batch: m.batch, target_student: m.who[0]?.id ?? null, said: caption.trim() }); return !r.error && Array.isArray(r.data) ? r.data as string[] : null; } catch { return null; }
}
export async function sharePicture({ moment: m, bytes, caption, ordinary, ids, still = () => true }: Sending, client = usual()): Promise<ShareResult> {
  const child = m.who[0]?.id ?? null, said = caption.trim(), go = () => { if (!still()) throw new SignedOut(); }; let names = false, last = false;
  try {
    if (m.who.length > 1 || (!child && !m.nobody)) return { state: 'failed', why: 'picture.not-shared-child', again: false };
    // "different" here: this recording has its picture already, as after a lost answer. Step 2 then gives the answer of the first time, or refuses.
    const path = await call(client, 'prepare_moment_picture', { p_capture: m.id, p_media: ids.media, p_student: child, p_bytes: bytes.length }).catch(e => { if (hintOf(e) === 'different') return null; throw e; });
    go();
    if (path !== null) {
      if (!path.startsWith(`${m.academy}/${m.session}/${ids.media}.`)) throw new Error('Picture path not confirmed');
      const put = await client.storage.from(CLASS_PICTURE_BUCKET).upload(path, bytes, { contentType: 'image/jpeg', upsert: false });
      // After a lost answer the file is there already. The database looks at it itself.
      if (put.error && !['409', 'Duplicate'].includes(String((put.error as { statusCode?: unknown }).statusCode))) throw put.error;
    }
    go(); names = true; await sayOrdinary(client, child ?? m.academy, said, ordinary); go(); last = true;
    const r = await call(client, 'share_moment_picture', { p_request: ids.share, p_capture: m.id, p_media: ids.media, p_student: child, p_caption: said });
    return { state: 'shared', id: r.id, parents: r.parents };
  } catch (e) {
    if (last && noAnswer(e)) return { state: 'unknown' };
    const why = names ? aboutNames(e) : null; if (!why) return whyNot(e);
    return { state: 'failed', why: 'picture.not-shared-name', again: false, ask: why === 'named' ? [] : still() ? await askAbout(m, said, client) : null };
  }
}

const COLUMNS = 'id,academy_id,batch_id,session_id,coach_id,capture_id,student_id,media_id,observation_id,activity_name,caption,from_video,shared_at,withdrawn_at,file_deleted_at';
/** The pictures that are with parents now, newest first. Row security gives them to the owner only. */
export async function loadShares(academy: string, client = usual()): Promise<MomentShareRow[]> {
  const r = await client.from('moment_shares').select(COLUMNS).eq('academy_id', academy).is('withdrawn_at', null).order('shared_at', { ascending: false }).limit(200);
  if (r.error) { if (unknown(r.error)) return []; throw r.error; } return (r.data ?? []) as MomentShareRow[];
}
export const takeBack = async (share: string, client = usual()): Promise<void> => { await call(client, 'withdraw_moment_picture', { p_share: share }); };
