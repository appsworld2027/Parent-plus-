// Review P267 on #733: accepting an invite must not take anything away from a coach who already has a profile. Runs the app's own store
// against the real profile functions on a DISPOSABLE in-memory database (PGlite). Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import { profileStore, type ProfileClient } from '../src/v6/invited/profileStore';
import { validateProfileStep } from '../src/onboarding/wizard';
import { supabaseDatabase } from './support/supabaseDatabase';

const coach = '00000000-0000-0000-0000-000000000002';
let db: PGlite;
const fail = (e: unknown) => ({ data: null, error: { code: (e as { code?: string }).code, message: (e as Error).message } });
const client = (broken: boolean | 'profiles' = false): ProfileClient => ({
  auth: { getSession: async () => ({ data: { session: { user: { id: coach } } } }) },
  rpc: async (name, args) => {
    const keys = Object.keys(args);
    try { await db.query(`select public.${name}(${keys.map((k, i) => `${k} => $${i + 1}`).join(',')})`, keys.map(k => args[k])); return { data: null, error: null }; } catch (e) { return fail(e); }
  },
  from: table => ({
    select: columns => ({ eq: (column, value) => ({ maybeSingle: async () => {
      if (broken === 'profiles' && table === 'profiles') return { data: null, error: { code: '57014', message: 'timeout' } };
      if (broken === true && table === 'coach_profile') return { data: null, error: { code: '57014', message: 'timeout' } };
      try { return { data: (await db.query(`select ${columns} from public.${table} where ${column} = $1`, [value])).rows[0] ?? null, error: null }; } catch (e) { return fail(e); }
    } }) }),
    update: values => ({ eq: async (column, value) => {
      const keys = Object.keys(values);
      try { await db.query(`update public.${table} set ${keys.map((k, i) => `${k} = $${i + 1}`).join(',')} where ${column} = $${keys.length + 1}`, [...keys.map(k => values[k]), value]); return { error: null }; } catch (e) { return fail(e); }
    } }),
  }),
});
const row = async () => (await db.query<Record<string, unknown>>(`select gender, expertise, phone, class_name, call_name, role_kind, phone_e164 from public.coach_profile where user_id = $1`, [coach])).rows[0];
/** What the screen does: load, let the coach press Continue without touching anything, save. */
async function acceptAndContinue(c = client()) {
  const known = await profileStore(c).load();
  const checked = validateProfileStep({ role: 'teacher', owner: '', callName: '', gender: '', expertise: [], otherSubject: '', iso: 'IN', phone: '', ...known });
  if (!checked.ok) throw new Error('the screen would not continue');
  return profileStore(c).save(checked.value);
}

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202612161100_fb16_s3_coach_profile', '202612171000_fb16_ux_profile_extras', '202612231300_v6_profile']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  await db.query(`insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,'c@example.test',now(),false)`, [coach]);
  await db.query(`insert into public.profiles(id,display_name) values ($1,'Fictional Asha')`, [coach]);
}, 60_000);
const as = () => db.exec(`set request.jwt.claim.sub='${coach}'; set role authenticated;`);
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });

describe('an invited coach who already has a profile keeps all of it', () => {
  it('class name, call name, both phone numbers and the role "both" survive Continue', async () => {
    await db.query(`insert into public.coach_profile(user_id,gender,expertise,phone,class_name,call_name,role_kind,phone_e164) values ($1,'F','{drawing,football}','9800000000','Fictional Clay Class','Asha Ma’am','both','+919800000000')`, [coach]);
    const before = await row(); await as();
    expect(await acceptAndContinue()).toBe(true);
    await db.exec('reset role'); expect(await row()).toEqual(before);
  });
  it('NEGATIVE: when the saved row cannot be read, nothing is written', async () => {
    await db.query(`insert into public.coach_profile(user_id,gender,expertise,phone,class_name) values ($1,'F','{drawing}','9800000000','Fictional Clay Class')`, [coach]);
    const before = await row(); await as();
    expect(await profileStore(client(true)).save({ name: 'Fictional Asha', gender: null, expertise: ['football'], otherSubject: '', role: 'teacher', callName: 'Asha', e164: null, national10: null })).toBe(false);
    await db.exec('reset role'); expect(await row()).toEqual(before);
  });
  it('an older "Other" subject is not offered here (there is no field for its text) and is still there after saving', async () => {
    await db.query(`insert into public.coach_profile(user_id,gender,expertise,class_name) values ($1,'F','{drawing,other}','Fictional Clay Class')`, [coach]);
    await as();
    expect((await profileStore(client()).load())?.expertise).toEqual(['drawing']);
    expect(await acceptAndContinue()).toBe(true);
    await db.exec('reset role'); expect((await row()).expertise).toEqual(['drawing', 'other']);
  });
  it('NEGATIVE: a saved row that cannot be read is an error, not an empty profile', async () => {
    await as();
    await expect(profileStore(client(true)).load()).rejects.toBeTruthy();
  });
  it('NEGATIVE: a name that cannot be read is an error too, never an empty name', async () => {
    await as();
    await expect(profileStore(client('profiles')).load()).rejects.toBeTruthy();
  });
  it('says when an earlier "Other" subject is held back', async () => {
    await db.query(`insert into public.coach_profile(user_id,gender,expertise) values ($1,'F','{drawing,other}')`, [coach]);
    await as();
    expect((await profileStore(client()).load())?.hiddenOther).toBe(true);
  });
  it('a new coach is saved with what they chose', async () => {
    await as();
    expect(await profileStore(client()).save({ name: 'Fictional Asha', gender: 'F', expertise: ['football'], otherSubject: '', role: 'teacher', callName: 'Asha', e164: null, national10: null })).toBe(true);
    await db.exec('reset role'); expect(await row()).toMatchObject({ gender: 'F', expertise: ['football'], call_name: 'Asha', role_kind: 'teacher', phone: null });
  });
});
