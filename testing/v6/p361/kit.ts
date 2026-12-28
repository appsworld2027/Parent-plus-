// P361: helpers of the database probes. Every check writes one line to the evidence file; a check that is not as expected writes BAD and the run goes on, so one fault does not hide the next.
import { appendFileSync, writeFileSync } from 'node:fs';
import { academy, art, id, kabirLink, mira, miraLink, owner, parent, parent2, s2, v66World, type World } from '../../../tests/v66-database';
export const OUT = 'testing/results/2026-12-28/Q361-v66-privacy/evidence';
export const BUCKET = 'parentplus-class-media';
export const short = (v: unknown) => { const s = v === undefined ? 'nothing' : typeof v === 'string' ? v : JSON.stringify(v); return s.length > 420 ? `${s.slice(0, 420)}...` : s; };
export async function world(file: string) {
  const w = await v66World(), at = `${OUT}/${file}`; let bad = 0; writeFileSync(at, `P361 ${file}, V6.6 files on a disposable database, fictional data\n`);
  const say = (row: string, ok: boolean, what: string, seen?: unknown) => { if (!ok) bad++; const l = `${ok ? 'ok ' : 'BAD'} ${row} ${what}${seen === undefined ? '' : ` -> ${short(seen)}`}`; appendFileSync(at, l + '\n'); if (!ok) console.log(l); };
  const eq = (row: string, what: string, got: unknown, want: unknown) => say(row, JSON.stringify(got) === JSON.stringify(want), what, JSON.stringify(got) === JSON.stringify(want) ? got : { got, want });
  const refused = (row: string, what: string, got: unknown) => say(row, typeof got === 'string' && /^(42501|P0409|22023|42883|23\d{3}|P0001):/.test(got), what, got);
  /** Each block on a clean copy of the academy; an error in a block is written down as BAD. */
  const block = async (row: string, name: string, go: () => Promise<void>) => { await w.db.exec('reset role; begin'); await w.as(owner); try { await go(); } catch (e) { say(row, false, `${name}: the probe stopped`, (e as Error).message); } await w.db.exec('rollback; reset role'); };
  return { w, say, eq, refused, block, end: async () => { appendFileSync(at, `${bad} BAD\n`); await w.db.close(); console.log(`${file}: ${bad} BAD`); } };
}
export const agree = async (w: World, a: [boolean, boolean, boolean, boolean] = [true, true, true, true], who = parent, link = miraLink) => { await w.as(who); const r = await w.fn('parent_media_choices', { p_link: link, p_photos: a[0], p_videos: a[1], p_sharing: a[2], p_ai_notes: a[3] }); await w.as(owner); return r; };
export const agreeKabir = (w: World, a?: [boolean, boolean, boolean, boolean]) => agree(w, a, parent2, kabirLink);
export const capture = (w: World, c: string, more: object = {}, lines: object[] = [], mine: object[] = []) => w.fn('save_capture', { p_capture: { id: c, academy, session: s2, mode: 'photo', purpose: 'class', title: 'Green', words: 'Mixed green', ...more }, p_lines: lines, p_skills: [], p_reflections: mine });
export const upload = async (w: World, path: string, size = 1234) => { const r = await w.call(`insert into storage.objects(bucket_id, name, metadata) values ($1, $2, $3::jsonb)`, [BUCKET, path, JSON.stringify({ mimetype: 'image/jpeg', size })]); return r ?? 'uploaded'; };
export const prepare = (w: World, c: string, m: string, student: string | null) => w.fn<string>('prepare_moment_picture', { p_capture: c, p_media: m, p_student: student, p_bytes: 1234 });
export const send = (w: World, s: string, c: string, m: string, student: string | null, caption = 'Mixed green all alone') => w.fn('share_moment_picture', { p_request: s, p_capture: c, p_media: m, p_student: student, p_caption: caption });
/** Shares picture n: ids 100n+1 recording, +2 media, +3 share. */
export async function shared(w: World, n: number, student: string | null = mira, more: object = {}, caption?: string) {
  const [c, m, s] = [1, 2, 3].map(x => id(n * 100 + x)); await capture(w, c, { students: student ? [student] : [], ...more }); const path = await prepare(w, c, m, student); await upload(w, path); const r = await send(w, s, c, m, student, caption); return { c, m, s, path, r };
}
export const feedOf = async (w: World, who: string | null) => { await w.as(who); return w.call<any[] | string>(`select coalesce(jsonb_agg(to_jsonb(f)), '[]') from public.parent_feedback_feed f`); };
/** feed rows with a picture, media rows, files */
export const sees = async (w: World, who: string | null) => { const f = await feedOf(w, who); return [Array.isArray(f) ? f.length : f, await w.call('select count(*)::int from public.class_media'), await w.call('select count(*)::int from storage.objects where bucket_id=$1', [BUCKET])]; };
export const due = async (w: World) => { await w.server(); return w.call<string[]>(`select coalesce(array_agg(x),'{}') from public.moment_pictures_to_delete(200) x`); };
export const note = (n: number, body: string, more: object = {}) => ({ id: id(n), section: 'class', body, source: 'said', ...more });
/** Every text of every table that holds the marker. */
export async function search(w: World, marker: string) {
  const t = await w.rows<{ s: string; t: string }>(`select n.nspname s, c.relname t from pg_class c join pg_namespace n on n.oid=c.relnamespace where c.relkind in ('r','p') and n.nspname not in ('pg_catalog','information_schema') order by 1,2`); const hit: string[] = [];
  for (const x of t) { const [r] = await w.rows<{ n: number }>(`select count(*)::int n from "${x.s}"."${x.t}" x where to_jsonb(x)::text ilike '%'||$1||'%'`, [marker]); if (r.n) hit.push(`${x.s}.${x.t}:${r.n}`); } return hit;
}
export { art };
