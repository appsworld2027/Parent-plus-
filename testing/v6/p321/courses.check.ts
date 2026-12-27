// 13432 water, 13376 specialisation, 13358 ideas put aside. Expected: a drink or water in every movement lesson over 30 minutes; a class name that says a specialisation is read; an idea put aside twice stays away.
import { appendFileSync } from 'node:fs';
import { test, vi } from 'vitest';
vi.mock('../../../src/auth/client', () => ({ supabase: null })); vi.mock('expo-secure-store', () => ({})); vi.mock('expo-crypto', () => ({})); vi.mock('expo-audio', () => ({}));
import { buildPlan } from '../../../src/teaching';
import { specialisationFrom } from '../../../src/v6/look/specialisation';
import { COURSE_FILES } from '../../../tests/support/courses';
import { ideaOf } from '../picks';
const say = (...x: unknown[]) => appendFileSync(`${process.env.P321_OUT}/checks.log`, x.map(v => (typeof v === 'string' ? v : JSON.stringify(v) ?? 'none')).join(' ') + '\n');
test('13432', async () => { for (const code of Object.keys(COURSE_FILES)) { const pack = await (COURSE_FILES as any)[code](); if (!pack.physical) continue; const dry: string[] = []; let n = 0, stretched = 0;
  for (const t of pack.sessionTemplates) for (const minutes of [45, 60, 90, 120, 240]) { const p = buildPlan({ pack: { ...pack, sessionTemplates: [t] }, minutes, ageBand: t.ageBands[0], equipment: t.equipment } as never) as any; n++; const words = JSON.stringify(p.stages); if (!/water|drink/i.test(words)) dry.push(`${t.id}@${minutes}`); if (minutes === 240 && !/every 20 minutes|every 30 minutes|break/i.test(words)) stretched++; }
  say(`13432 ${code}: ${n} plans, without water ${dry.length} ${dry.slice(0, 4)}; at 240 minutes without repeated breaks ${stretched} of ${pack.sessionTemplates.length}`); } });
test('13376', () => { for (const [s, names] of [['drawing', ['Watercolour Saturday']], ['painting', ['Watercolour Saturday', 'Oil']], ['dance', ['Kathak Juniors']], ['dance', ['Bharatanatyam']], ['music', ['Guitar beginners']], ['drawing', ['Evening batch']]] as [string, string[]][]) say('13376', s, names, '->', specialisationFrom(s, names)); });
test('13358', async () => { const pack = await (COURSE_FILES as any).drawing(), day = (n: number) => new Date(Date.UTC(2027, 0, 1 + n)).toISOString().slice(0, 10); const first = ideaOf(pack, 'c', day(0), [])!; say('13358 first', first.id, Object.keys(first).join());
  for (const state of ['not_relevant', 'saved', 'useful']) for (const times of [1, 2]) { let seen = 0; for (let d = 1; d < 120; d++) if (ideaOf(pack, 'c', day(d), [{ id: first.id, state, times, date: day(0) }])?.id === first.id) seen++; say('13358', state, `${times} times: offered again on ${seen} of 119 days`); } });
