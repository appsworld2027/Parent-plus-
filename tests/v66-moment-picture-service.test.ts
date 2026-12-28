// V6.6-CHG-42: the app's own way of sharing and taking back a picture, on a DISPOSABLE database with every live SQL file and the real files of V6.6 (tests/v66-database.ts). Fictional data; storage is its table here.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import { academy, coach, id, kabir, kabirLink, mira, miraLink, owner, parent, parent2, s2, v66World, type World } from './v66-database';
import { loadAgreements, loadShares, sharePicture, takeBack, type Client, type Sending } from '../src/v6/picture/service';
import type { MomentForShare } from '../src/v6/picture/model';

let w: World; const calls: string[] = [], BYTES = new Uint8Array(1234).fill(7); let lose = '';
/** What supabase-js does, on the disposable database: functions, the two reads and an upload under the storage rules. */
const answer = (r: unknown) => { const m = typeof r === 'string' ? /^([0-9A-Z]{5}):(.*)$/.exec(r) : null; return m ? { data: null, error: { code: m[1], hint: m[2] || null, message: '' } } : { data: r === '' ? null : r, error: null }; };
const client = {
  rpc: async (name: string, args: Record<string, unknown>) => { calls.push(name); const r = name === 'v6_ordinary_words' ? await w.call('select public.v6_ordinary_words($1, $2, $3::text[])', Object.values(args)) : name === 'class_media_agreements' ? await w.call(`select coalesce(jsonb_agg(x), '[]') from public.class_media_agreements($1, $2) x`, Object.values(args)) : await w.fn(name, args); if (lose === name) { lose = ''; throw new TypeError('Failed to fetch'); } return answer(r); },
  from: (table: string) => { const where: string[] = [], q: any = { select: () => q, eq: (c: string, v: string) => { where.push(`${c} = '${v}'`); return q; }, is: (c: string) => { where.push(`${c} is null`); return q; }, order: () => q, limit: () => q, then: (f: any) => w.call(`select coalesce(jsonb_agg(x order by x.shared_at desc), '[]') from public.${table} x where ${where.join(' and ')}`).then(answer).then(f) }; return q; },
  storage: { from: (bucket: string) => ({ upload: async (path: string, bytes: Uint8Array, o: { contentType: string }) => { calls.push('upload'); const r = await w.call<string | undefined>('insert into storage.objects(bucket_id, name, metadata) values ($1, $2, $3::jsonb)', [bucket, path, JSON.stringify({ mimetype: o.contentType, size: bytes.length })]); return r ? { error: { statusCode: r.startsWith('23505') ? '409' : '403' } } : { error: null }; } }) },
} as unknown as Client;
beforeAll(async () => { w = await v66World(); }, 120_000); afterAll(async () => { await w?.db.close(); });
beforeEach(async () => { calls.length = 0; lose = ''; await w.db.exec('begin'); await agree(); }); afterEach(async () => { await w.db.exec('rollback; reset role'); });
const agree = async (sharing = true, who = parent, link = miraLink) => { await w.as(who); await w.fn('parent_media_choices', { p_link: link, p_photos: true, p_videos: true, p_sharing: sharing, p_ai_notes: false }); await w.as(owner); };
const moment = (more: Partial<MomentForShare> = {}): MomentForShare => ({ id: id(1), mode: 'photo', academy, session: s2, className: 'Little Artists', activity: 'Colour table', who: [{ id: mira, name: 'Mira Shah' }], nobody: false, words: '', points: [], ...more });
const kept = async (m = moment()) => { expect(await w.fn('save_capture', { p_capture: { id: m.id, academy, session: m.session, students: m.who.map(k => k.id), mode: m.mode, purpose: 'class', title: 'Green', words: 'Mixed green', activity_key: 'own:colour table', activity_name: 'Colour table' }, p_lines: [], p_skills: [], p_reflections: [] })).toMatchObject({ id: m.id }); return m; };
const sending = (m: MomentForShare, more: Partial<Sending> = {}): Sending => ({ moment: m, bytes: BYTES, caption: ' Mixed green all alone ', ordinary: [], ids: { media: id(2), share: id(3) }, ...more });
const feed = async (who: string) => { await w.as(who); const r = await w.call<{ snapshot: { note: string } }[]>(`select coalesce(jsonb_agg(to_jsonb(f)), '[]') from public.parent_feedback_feed f`); await w.as(owner); return r.map(f => f.snapshot.note); };

describe('sharing', () => {
  it('prepares, uploads and shares; that parent has it, another has not; the list shows it', async () => {
    expect(await sharePicture(sending(await kept()), client)).toEqual({ state: 'shared', id: id(3), parents: 1 }); expect(calls).toEqual(['prepare_moment_picture', 'upload', 'share_moment_picture']); expect(await feed(parent)).toEqual(['Mixed green all alone']); expect(await feed(parent2)).toEqual([]);
    expect(await loadShares(academy, client)).toMatchObject([{ id: id(3), student_id: mira, capture_id: id(1), caption: 'Mixed green all alone', activity_name: 'Colour table' }]);
  });
  it('with no child in it: every connected parent of the class', async () => { expect(await sharePicture(sending(await kept(moment({ who: [], nobody: true })), { caption: 'The colour table' }), client)).toMatchObject({ state: 'shared', parents: 2 }); expect(await feed(parent2)).toEqual(['The colour table']); });
  for (const lost of ['prepare_moment_picture', 'share_moment_picture']) it(`a lost answer of ${lost}: told as not known, and the same once more gives one picture`, async () => { const s = sending(await kept()); lose = lost; expect(await sharePicture(s, client)).toEqual({ state: 'failed', why: 'picture.not-shared-connection', again: true }); expect(await sharePicture(s, client)).toMatchObject({ state: 'shared' }); expect(await feed(parent)).toHaveLength(1); });
  it('the agreement ended meanwhile: not sent, and there is nothing to try again', async () => { const s = sending(await kept()); await agree(false); expect(await sharePicture(s, client)).toEqual({ state: 'failed', why: 'picture.not-shared-agreement', again: false }); expect(calls).not.toContain('upload'); expect(await feed(parent)).toEqual([]); });
  it('no parent connected: refused before anything is uploaded', async () => { await w.root(); await w.db.exec(`update public.parent_coach_links set active = false where id = '${kabirLink}'`); await w.as(owner); await w.fn('record_coach_media_consent', { target_academy: academy, target_student: kabir, guardian_name: 'P', evidence_note: 'On paper', allow_photos: true, allow_videos: true, allow_parent_sharing: true }); const m = await kept(moment({ who: [{ id: kabir, name: 'Kabir Sen' }] })); expect(await sharePicture(sending(m), client)).toEqual({ state: 'failed', why: 'picture.not-shared-connected', again: false }); expect(calls).not.toContain('upload'); });
  it('a caption with another child’s name is stopped by the server too', async () => { expect(await sharePicture(sending(await kept(), { caption: 'Better than Kabir' }), client)).toEqual({ state: 'failed', why: 'picture.not-shared-name', again: false }); expect(await feed(parent)).toEqual([]); });
  it('a word the coach said is no name goes', async () => { const m = await kept(), s = sending(m, { caption: 'Kabira song at the table' }); expect(await sharePicture(s, client)).toEqual({ state: 'failed', why: 'picture.not-shared-name', again: false }); expect(await sharePicture({ ...s, ordinary: ['Kabira'] }, client)).toMatchObject({ state: 'shared' }); });
  it('an invited coach cannot', async () => { await w.as(coach); await kept(); expect(await sharePicture(sending(moment()), client)).toMatchObject({ state: 'failed', again: false }); });
});
describe('taking back', () => {
  it('gone for the parent at once and off the list; twice is once', async () => { await sharePicture(sending(await kept()), client); await takeBack(id(3), client); expect(await feed(parent)).toEqual([]); expect(await loadShares(academy, client)).toEqual([]); await takeBack(id(3), client); });
  it('a refusal is a failure', async () => { await sharePicture(sending(await kept()), client); await w.as(coach); await expect(takeBack(id(3), client)).rejects.toBeTruthy(); });
  it('the parent ends the agreement: it leaves the coach’s list by itself', async () => { await sharePicture(sending(await kept()), client); await agree(false); expect(await loadShares(academy, client)).toEqual([]); });
});
describe('a server before V6.6', () => {
  const old = { rpc: async () => ({ data: null, error: { code: 'PGRST202' } }), from: () => { const q: any = { select: () => q, eq: () => q, is: () => q, order: () => q, limit: () => q, then: (f: any) => Promise.resolve({ data: null, error: { code: 'PGRST205' } }).then(f) }; return q; } } as unknown as Client;
  it('no list, no agreements: the switch is not offered', async () => { expect(await loadShares(academy, old)).toEqual([]); expect(await loadAgreements(academy, s2, old)).toBeNull(); });
  it('the new one answers for each child of the class', async () => { const all = await loadAgreements(academy, s2, client); expect(all!.find(a => a.student_id === mira)).toMatchObject({ photos: true, sharing: true, ai_notes: false }); expect(all!.find(a => a.student_id === kabir)).toMatchObject({ sharing: false }); });
});
