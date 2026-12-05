// S-26 A photo of a child without recorded consent cannot be published to that child's family (with a reason); children with consent are unaffected.
// Oracle: 05-scenarios.md S-26 (CP-F6, CP-K3); prototype: "Media blocked. No recorded ... consent for Kiara." and "Media removed after consent was withdrawn."
// Fixture: Ria consent = yes (photos + parent sharing), Kiara consent = no. The existing builder test is tests/reviewed-feedback-database.test.ts; this is the P-1 persona version.
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ACADEMY, BATCH, KIDS, OTHER, OWNER, asUser, count, id, openVoiceDb, rejected, seed } from './voiceDb';

let db: PGlite;
const SESSION = id(41), OBS = id(51), PHOTO_RIA = id(61), PHOTO_KIARA = id(62), PHOTO_GROUP = id(63);
beforeAll(async () => { db = await openVoiceDb(); }, 120_000);
beforeEach(async () => {
  await db.exec('begin'); await seed(db);
  await db.query("insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at) values($1,$2,$3,now() - interval '1 hour',now())", [SESSION, ACADEMY, BATCH]);
  await db.query("insert into public.observations(id,academy_id,author_id,batch_id,session_id,note,status,revision,recorded_at) values($1,$2,$3,$4,$5,'Fictional reviewed feedback','recorded',1,now())", [OBS, ACADEMY, OWNER, BATCH, SESSION]);
  await db.query('insert into public.observation_recipients(academy_id,observation_id,student_id,batch_id) values($1,$2,$3,$5),($1,$2,$4,$5)', [ACADEMY, OBS, KIDS.Ria, KIDS.Kiara, BATCH]);
  await asUser(db, OWNER);
});
afterEach(async () => { await db.exec('rollback; reset role;'); });
afterAll(async () => { await db?.close(); });

const consent = (kid: string, photos: boolean, sharing: boolean, videos = photos) => db.query('select public.record_coach_media_consent($1,$2,$3,$4,$5,$6,$7)', [ACADEMY, kid, 'Fictional guardian', 'Written permission obtained for class media', photos, videos, sharing]);
const prepare = (media: string, subjects: string[], kind = 'photo', mime = 'image/jpeg', size = 1024) => db.query<{ path: string }>('select public.prepare_class_media($1,$2,$3,$4::uuid[],$5,$6,$7) as path', [ACADEMY, SESSION, media, subjects, kind, mime, size]);
async function ready(media: string, subjects: string[]) {
  const path = (await prepare(media, subjects)).rows[0].path;
  await db.exec('reset role'); await db.query("insert into storage.objects(bucket_id,name,metadata) values('parentplus-class-media',$1,$2)", [path, { size: 1024, mimetype: 'image/jpeg' }]); await asUser(db, OWNER);
  await db.query('select public.finish_class_media($1,$2)', [ACADEMY, media]); return path;
}
const queue = (recipients: string[], media: string[], request = id(71)) => db.query('select public.queue_parent_feedback($1,$2,1,$3,$4::uuid[],$5::uuid[])', [ACADEMY, OBS, request, recipients, media]);
const handoffs = async () => (await db.query<{ student_id: string; state: string; media_ids: string[] }>('select student_id,state,media_ids from public.parent_feedback_handoffs order by student_id')).rows;

describe('S-26 photo consent (database)', () => {
  it('S-26 D1 a photo of Kiara (no consent recorded at all) cannot even be stored: "Record guardian permission for everyone in this media first"', async () => {
    await consent(KIDS.Ria, true, true);
    await rejected(db, "select public.prepare_class_media($1,$2,$3,$4::uuid[],'photo','image/jpeg',1024)", [ACADEMY, SESSION, PHOTO_KIARA, [KIDS.Kiara]], /Record guardian permission for everyone in this media first/);
    await rejected(db, "select public.prepare_class_media($1,$2,$3,$4::uuid[],'photo','image/jpeg',1024)", [ACADEMY, SESSION, PHOTO_GROUP, [KIDS.Ria, KIDS.Kiara]], /Record guardian permission/);
    expect(await count(db, 'select count(*) c from public.class_media')).toBe(0);
  });

  it('S-26 D2 Kiara’s capture consent is on but parent sharing is off: publishing her photo is blocked with a sharing-consent reason, Ria’s photo to Ria goes through unaffected', async () => {
    await consent(KIDS.Ria, true, true); await consent(KIDS.Kiara, true, false);
    await ready(PHOTO_RIA, [KIDS.Ria]); await ready(PHOTO_KIARA, [KIDS.Kiara]);
    await rejected(db, 'select public.queue_parent_feedback($1,$2,1,$3,$4::uuid[],$5::uuid[])', [ACADEMY, OBS, id(72), [KIDS.Kiara], [PHOTO_KIARA]], /sharing consent from everyone pictured/);
    await queue([KIDS.Ria], [PHOTO_RIA], id(73));
    const h = await handoffs();
    expect(h).toHaveLength(1); expect(h[0]).toMatchObject({ student_id: KIDS.Ria, state: 'awaiting_parent_link', media_ids: [PHOTO_RIA] });
  });

  it('S-26 D3 N2 a group photo of Ria and Kiara cannot go to either family while Kiara’s sharing consent is off; it goes to both once she consents', async () => {
    await consent(KIDS.Ria, true, true); await consent(KIDS.Kiara, true, false); await ready(PHOTO_GROUP, [KIDS.Ria, KIDS.Kiara]);
    await rejected(db, 'select public.queue_parent_feedback($1,$2,1,$3,$4::uuid[],$5::uuid[])', [ACADEMY, OBS, id(74), [KIDS.Ria, KIDS.Kiara], [PHOTO_GROUP]], /sharing consent/);
    await rejected(db, 'select public.queue_parent_feedback($1,$2,1,$3,$4::uuid[],$5::uuid[])', [ACADEMY, OBS, id(75), [KIDS.Ria], [PHOTO_GROUP]], /include each recipient|sharing consent/);
    expect(await handoffs()).toEqual([]);
    await consent(KIDS.Kiara, true, true); await queue([KIDS.Ria, KIDS.Kiara], [PHOTO_GROUP], id(76));
    expect((await handoffs()).map(h => h.student_id).sort()).toEqual([KIDS.Ria, KIDS.Kiara].sort());
  });

  it('S-26 D4 the block is about the photo only: Kiara’s text-only update (no media) is still queued', async () => {
    await consent(KIDS.Ria, true, true);
    await queue([KIDS.Kiara], [], id(77));
    const h = await handoffs(); expect(h).toHaveLength(1); expect(h[0]).toMatchObject({ student_id: KIDS.Kiara, media_ids: [] });
  });

  it('S-26 D5 N1 consent withdrawn after publish cancels the handoff and removes the photo (the family loses access); the consent history is kept', async () => {
    await consent(KIDS.Ria, true, true); const path = await ready(PHOTO_RIA, [KIDS.Ria]); await queue([KIDS.Ria], [PHOTO_RIA], id(78));
    expect((await handoffs())[0].state).toBe('awaiting_parent_link');
    await consent(KIDS.Ria, false, false);
    expect((await handoffs())[0].state).toBe('cancelled');
    expect(await count(db, "select count(*) c from storage.objects where bucket_id='parentplus-class-media' and name=$1", [path])).toBe(0);
    expect(await count(db, 'select count(*) c from public.coach_media_consent_events where student_id=$1', [KIDS.Ria])).toBe(2);
  });

  it('S-26 D6 N3 N4 a photo over 5 MB, a PDF, and a video sent as a photo are refused; exactly 5 MB is accepted', async () => {
    await consent(KIDS.Ria, true, true);
    await rejected(db, "select public.prepare_class_media($1,$2,$3,$4::uuid[],'photo','image/jpeg',5242881)", [ACADEMY, SESSION, id(81), [KIDS.Ria]]);
    await rejected(db, "select public.prepare_class_media($1,$2,$3,$4::uuid[],'photo','application/pdf',1024)", [ACADEMY, SESSION, id(82), [KIDS.Ria]]);
    await rejected(db, "select public.prepare_class_media($1,$2,$3,$4::uuid[],'photo','video/mp4',1024)", [ACADEMY, SESSION, id(83), [KIDS.Ria]]);
    expect((await prepare(id(84), [KIDS.Ria], 'photo', 'image/jpeg', 5242880)).rows[0].path).toMatch(/\.jpg$/);
  });

  it('S-26 D7 X5 another academy’s coach sees none of the consents, media or handoffs and cannot record consent for these children', async () => {
    await consent(KIDS.Ria, true, true); await ready(PHOTO_RIA, [KIDS.Ria]); await queue([KIDS.Ria], [PHOTO_RIA], id(79));
    await asUser(db, OTHER);
    for (const t of ['coach_media_consents', 'coach_media_consent_events', 'class_media', 'parent_feedback_handoffs']) expect(await count(db, `select count(*) c from public.${t}`), t).toBe(0);
    await rejected(db, 'select public.record_coach_media_consent($1,$2,$3,$4,$5,$6,$7)', [ACADEMY, KIDS.Kiara, 'G', 'Written permission', true, true, true]);
  });
});
