// 3.02 instant value: make sure the coach has a PRIVATE page draft (module 21 ensure-draft). Preferred path: ONE atomic server call,
// ensure_coach_page_draft (candidate 202612160800: INSERT ... ON CONFLICT DO NOTHING), so two devices cannot overwrite each other or a coach edit.
// Fallback when that RPC is not deployed yet (deploy order does not matter): the old path, read get_my_coach_page and write only into an empty,
// unpublished page through save_coach_page (an upsert, so the read is what protects coach edits; small residual race). Never publishes, never
// throws, fails closed: any doubt means no write. The draft holds pack and persona text only (draftFromPersona), never child content.
import { validatePage } from '../coachpage';
import type { ExpertisePack } from '../curriculum';
import type { Persona } from '../persona';
import { draftFromPersona, type PageDraftOptions, type PageDraftValues } from './pageDraft';

export type PageDraftClient = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }> };
export type EnsureDraftOutcome = 'created' | 'exists' | 'skipped' | 'failed';

const obj = (x: unknown): Record<string, unknown> | null => (x && typeof x === 'object' && !Array.isArray(x) ? x as Record<string, unknown> : null);
const filled = (x: unknown) => (typeof x === 'string' ? x.trim() !== '' : Array.isArray(x) ? x.length > 0 : x != null);
const KEYS: (keyof PageDraftValues)[] = ['activity', 'about', 'age_group', 'area', 'price_note'];

// True when the coach's page holds anything at all: shared, published, a link, any v1 field or any v2 field. An absent row reads as empty.
function hasContent(page: Record<string, unknown>): boolean {
  if (page.status === 'shared' || filled(page.token) || filled(page.published)) return true;
  const values = obj(page.values), v2 = obj(page.v2);
  if (!values) throw new Error('odd page'); // cannot tell what is there: treated as a failure by the caller
  return KEYS.some(k => filled(values[k])) || (!!v2 && Object.values(v2).some(filled));
}

// The RPC is "absent" only when the server says it does not know the function (PostgREST PGRST202, Postgres 42883). Any other error is a real refusal.
function rpcAbsent(error: unknown): boolean {
  const e = obj(error); if (!e) return false;
  return e.code === 'PGRST202' || e.code === '42883' || /could not find the function|function .* does not exist/i.test(String(e.message ?? ''));
}

export async function ensurePrivatePageDraft(client: PageDraftClient | null | undefined, persona: Pick<Persona, 'specialisations'>, pack: ExpertisePack, opts: PageDraftOptions = {}): Promise<EnsureDraftOutcome> {
  try {
    const draft = draftFromPersona(persona, pack, opts);
    // A field that would not pass the page rules is dropped, never saved.
    const errors = validatePage(draft.values, []);
    const values = { ...draft.values }; for (const k of KEYS) if (errors[k]) values[k] = '';
    if (!KEYS.some(k => values[k])) return 'skipped';
    if (!client) return 'failed';
    const args = { p_activity: values.activity, p_about: values.about, p_age_group: values.age_group, p_area: values.area, p_price_note: values.price_note };
    const atomic = await client.rpc('ensure_coach_page_draft', args);
    if (!atomic.error) { const r = obj(atomic.data); return r && typeof r.created === 'boolean' ? (r.created ? 'created' : 'exists') : 'failed'; }
    if (!rpcAbsent(atomic.error)) return 'failed';
    // Legacy path (RPC not deployed): read first, write only into an empty page.
    const read = await client.rpc('get_my_coach_page');
    const page = read.error ? null : obj(read.data);
    if (!page) return 'failed';
    if (hasContent(page)) return 'exists';
    const saved = await client.rpc('save_coach_page', args);
    return saved.error ? 'failed' : 'created';
  } catch { return 'failed'; }
}
