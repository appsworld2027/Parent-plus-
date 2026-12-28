// Coach Plus V6.6, 10-V6.6-CHANGES.md 6.7: the old ways for sound and video, closed only after V6.6 is in main. The file is NOT APPLIED; this shows what it does and that its way back works.
// Disposable in-memory database with every live file, fictional data.
import { readFileSync } from 'node:fs';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { academy, art, coach, id, mira, owner, s2, sqlOf, v66World, type World } from './v66-database';

const FILE = '202612281900_v66_close_old_ways'; let w: World;
const down = () => readFileSync(`supabase/candidates/${FILE}.down.txt`, 'utf8').replace(/^(begin|commit);$/gm, '');
beforeAll(async () => { w = await v66World(); }, 120_000);
beforeEach(async () => { await w.db.exec('begin'); }); afterEach(async () => { await w.db.exec('rollback; reset role'); }); afterAll(async () => { await w?.db.close(); });
const close = async () => { await w.root(); await w.db.exec(sqlOf(FILE)); await w.as(owner); };
const voice = () => w.call<string>('select public.create_voice_note($1,$2,$3,10)', [academy, art, s2]);
const media = (n: number, kind: string, mime: string) => w.call<string>('select public.prepare_class_media($1,$2,$3,$4,$5,$6,100)', [academy, s2, id(n), [mira], kind, mime]);
const agree = async () => { await w.as(owner); await w.fn('record_coach_media_consent', { target_academy: academy, target_student: mira, guardian_name: 'P', evidence_note: 'On paper', allow_photos: true, allow_videos: true, allow_parent_sharing: true }); };
const file = async (bucket: string, name: string) => (await w.call<string | undefined>('insert into storage.objects(bucket_id, name) values ($1, $2)', [bucket, name])) ?? 'in';

describe('closing the old ways', () => {
  it('no sound can be sent to the cloud any more, by an owner or a coach, by the function or by the bucket', async () => {
    await w.as(owner); const before = await voice(); expect(before).toMatch(/^[0-9a-f-]{36}$/); await close(); for (const u of [owner, coach]) { await w.as(u); expect(await voice()).toBe('42501:'); expect(await file('voice-notes', `${academy}/${before}.audio`)).toBe('42501:'); }
  });
  it('no video either; photos go on, and the bucket takes pictures only', async () => {
    await agree(); expect(await media(1, 'video', 'video/mp4')).toMatch(/\.mp4$/); await close(); expect(await media(2, 'video', 'video/mp4')).toBe('22023:'); expect(await media(3, 'photo', 'image/jpeg')).toMatch(/\.jpg$/); expect(await w.rows(`select allowed_mime_types m from storage.buckets where id='parentplus-class-media'`)).toEqual([{ m: ['image/jpeg', 'image/png', 'image/webp'] }]);
  });
  it('the videos that are there stay as they are, and the sweep of old sound goes on', async () => {
    await agree(); await media(1, 'video', 'video/mp4'); await voice(); await close(); expect(await w.rows('select kind, state from public.class_media')).toEqual([{ kind: 'video', state: 'prepared' }]); await w.root(); await w.db.exec(`update public.voice_notes set created_at = now() - interval '2 hours'`); await w.server(); expect(await w.call('select public.purge_expired_voice_data()')).toBeGreaterThan(0); expect(await w.call('select * from public.voice_pending_deletions(10)')).toMatch(/\.audio$/);
  });
  it('can be applied twice, and the way back opens both again', async () => { await close(); await close(); await w.root(); await w.db.exec(down()); await agree(); expect(await media(1, 'video', 'video/mp4')).toMatch(/\.mp4$/); const n = await voice(); expect(n).toMatch(/^[0-9a-f-]{36}$/); expect(await file('voice-notes', `${academy}/${n}.audio`)).toBe('in'); });
  it('it is not among the files of the first round', () => { expect(sqlOf(FILE).slice(0, 200)).toMatch(/NOT APPLIED UNTIL V6\.6 IS IN main/); });
});
