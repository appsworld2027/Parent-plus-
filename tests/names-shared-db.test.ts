// The words two children share, where only the other one is written in the coach's language (QA-DEF-13794, 13796): supabase/candidates/202612253500_v6_names_shared.sql on a DISPOSABLE in-memory database, beside the same rule of the app.
// Fictional names only. NAMES_SHARED_RED=1 runs without the file.
import type { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { childNamesOf, forgetNames, knowSpellings, namesIn, ownNameOf } from '../src/shared/childNames';
import { academy, namesDatabase, owner, shown } from './support/namesDatabase';

const FILE = '202612253500_v6_names_shared', BEFORE = ['202612070600_staff_coach_attendance_writes', '202612231950_v6_rename_student', '202612231997_v6_names_and_class_words', '202612231998_v6_names_begin', '202612251000_v6_names_ask', '202612252300_v6_names_joined', '202612253300_v6_names_answer_stands'];
let db: PGlite, key = 9000;
beforeAll(async () => { ({ db } = await namesDatabase([...BEFORE, ...(process.env.NAMES_SHARED_RED === '1' ? [] : [FILE, FILE])])); /* twice: re-runnable */ }, 240_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); }); afterEach(async () => { forgetNames(); await db.exec('rollback; reset role'); });
const next = () => `00000000-0000-0000-0000-${String(key++).padStart(12, '0')}`;
const fails = async (q: string, p: unknown[] = []) => { await db.exec('savepoint s'); try { await db.query(q, p); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return `${(e as { code?: string }).code} ${(e as Error).message}`; } };
type Kid = [name: string, written?: string, script?: string];
/** Is a note for the first of these children stopped (refused or asked)? By the app, and by the database. */
async function stopped(kids: Kid[], text: string): Promise<[boolean, boolean]> {
  const all = kids.map(([name]) => ({ id: next(), name })), said = kids.flatMap(([, written, script = 'devanagari'], i) => (written ? [{ student: all[i].id, script, written }] : []));
  await db.exec('reset role');
  // Without the triggers of the tables, as in names-ask-db: they read the coach's public page again for every child.
  await db.exec('set session_replication_role = replica');
  for (const k of all) { await db.query('insert into public.students(id,academy_id,name) values ($1,$2,$3)', [k.id, academy, k.name]); await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,'2020-01-01')`, [academy, k.id, shown]); }
  await db.exec('set session_replication_role = origin');
  await db.exec(`set request.jwt.claim.sub='${owner}'; set role authenticated`);
  for (const s of said) expect(await fails('select public.v6_save_child_spelling($1,$2,$3,$4)', [s.student, all.find(k => k.id === s.student)!.name, s.script, s.written])).toBe('');
  knowSpellings(said, academy); const app = namesIn(text, childNamesOf(all.slice(1)), ownNameOf(all[0], all));
  const note = await fails(`select public.save_observation($1,$2,0,$3,null,'student',array[$4]::uuid[],$5,'recorded')`, [academy, next(), shown, all[0].id, text]); expect(note).toMatch(/^$|^22023|^P0409 A word may be/);
  return [app.certain || app.ask.length > 0, note !== ''];
}
const table = (rows: [Kid[], string][], stop: boolean) => { for (const [kids, text] of rows) it(`for ${kids[0][0]}, beside ${kids.slice(1).map(k => k.join(' ')).join(' and ')}: "${text}"`, async () => { expect(await stopped(kids, text)).toEqual([stop, stop]); }); };

describe('the child’s own name goes, also the part another child shares', () => table([
  [[['Kiran Patel'], ['Riya Patel', 'रिया पटेल']], 'किरण पटेल ने आज अच्छा गाया'], [[['Kiran Patel'], ['Riya Patel', 'રિયા પટેલ', 'gujarati']], 'કિરણ પટેલે આજે સરસ ગાયું'],
  [[['Tara Roy'], ['Tara Roy', 'तारा रॉय']], 'तारा रॉय ने आज अच्छा गाया'], 
  [[['Sara Maria Pinto'], ['Sara Maria Lobo', 'सारा मारिया लोबो']], 'सारा मारिया ने गाया'], [[['Anna Maria Pinto'], ['Anna Maria Lobo', 'ॲना मारिया लोबो']], 'मारिया ने गाया'], [[['Tara Roy'], ['Tara Bose', 'बोस तारा']], 'तारा ने गाया'],
  [[['Ali Khan'], ['Mohammed Ali', 'मोहम्मद अली']], 'अली ने गाया'],
  [[['Kiran Patel'], ['Riya Patel', 'रिया पटेल'], ['Diya Patel', 'दिया पटेल']], 'किरण पटेल ने गाया'],
], false));
describe('what is only the other child’s stays theirs (AGENTS.md A8)', () => table([
  [[['Kiran Patel'], ['Riya Patel', 'रिया पटेल']], 'रिया ने गाया'], [[['Kiran Patel'], ['Riya Patel', 'रिया पटेल']], 'रिया पटेल ने गाया'], [[['Mira Das'], ['Meera Sen', 'मीरा सेन']], 'मीरा सेन ने गाया'], [[['Mira Das'], ['Meera Sen', 'मीरा सेन']], 'सेन ने गाया'],
  [[['Anna Maria Pinto'], ['Anna Maria Lobo', 'ॲना मारिया लोबो']], 'ॲना मारिया लोबो ने गाया'], [[['Anna Maria Pinto'], ['Anna Maria Lobo', 'ॲना मारिया लोबो']], 'लोबो ने गाया'],
  [[['Tara Roy'], ['Tara Bose', 'बोस तारा']], 'बोस ने गाया'], [[['Tara Roy'], ['Tara Bose', 'बोस तारा']], 'बोस तारा ने गाया'],
  // A word that the rule does not hear as the shared name opens nothing (P266): Anna is not in the table of English names.
  [[['Anna Maria Pinto'], ['Anna Maria Lobo', 'ॲना मारिया लोबो']], 'ॲना मारिया ने गाया'],
  // Names that only sound or begin alike are two names.
  [[['Arun Das'], ['Aruna Sen', 'अरुणा सेन']], 'अरुणा ने गाया'], [[['San Roy'], ['Shan Das', 'शान दास']], 'शान ने गाया'], [[['Isha Das'], ['Ishan Das', 'ईशान दास']], 'ईशान ने गाया'], [[['Dev Rao'], ['Dev Devika', 'देव देविका']], 'देविका ने गाया'],
  // Two names, not two ways to type one: Hindi writes a and aa, y and i differently (P306 on #895).
  [[['Aman Das'], ['Amaan Rao', 'अमान राव']], 'अमान ने गाया'], [[['Sai Das'], ['Saee Rao', 'सई राव']], 'सई ने गाया'], [[['Harry Das'], ['Hari Rao', 'हरि राव']], 'हरि ने गाया'], [[['Ana Das'], ['Anna Rao', 'अन्ना राव']], 'अन्ना ने गाया'], [[['Shan Das'], ['Shaan Rao', 'शान राव']], 'शान ने गाया'],
  [[['Mary Das'], ['Mari Rao', 'मारी राव']], 'मारी ने गाया'], [[['Kay Das'], ['Kai Rao', 'काई राव']], 'काई ने गाया'], [[['Jay Das'], ['Jai Rao', 'जय राव']], 'जय ने गाया'], [[['Ravi Aman'], ['Diya Amaan', 'दिया अमान']], 'अमान ने गाया'],
  // Another child's first name that is this child's last name: "Dev helped" in a note for Aarav Dev. Also where a third child lends the last name.
  [[['Aarav Dev'], ['Dev Shah', 'देव शाह']], 'देव ने मदद की'], [[['Aarav Dev'], ['Riya Dev', 'रिया देव'], ['Dev Shah', 'देव शाह']], 'देव ने मदद की'],
  // However alike they are typed: only a word typed exactly the same is shared (P307, QA-DEF-14908). More of them: names-twins-db.test.ts.
  [[['Mira Das'], ['Meera Sen', 'मीरा सेन']], 'मीरा दास ने गाया'], [[['Riya Das'], ['Ria Shah', 'रिया शाह']], 'रिया दास ने गाया'], [[['Mira Das'], ['Meera Kapoor Sen', 'मीरा सेन']], 'मीरा ने गाया'], [[['Puja Das'], ['Pooja Rao', 'पूजा राव']], 'पूजा ने गाया'],
  // A shared word that is, or sounds like, a third child's first name.
  [[['Ali Khan'], ['Mohammed Ali', 'मोहम्मद अली'], ['Aly Sen', 'अली सेन']], 'अली ने गाया'], [[['Aarav Dev'], ['Riya Dev', 'रिया देव'], ['Dev Shah', 'देव शाह']], 'देवसोबत खेळला'],
  // The same without a word that is refused in any case: an ending that is only asked about.
  [[['Aarav Dev'], ['Dev Shah', 'देव शाह']], 'देवसोबत खेळला'], [[['Dev Rao'], ['Dev Devika', 'देविका देव']], 'देविका ने गाया'],
  // More words written than typed: nobody knows which is which, so only the first can be shared.
  [[['Riya Das'], ['Riya Shah', 'रिया रियांशी शाह']], 'रियांशी ने गाया'], [[['Kiran Patel'], ['Riya Patel', 'रिया-पटेल']], 'रिया पटेल ने गाया'],
  // Who has a spelling of their own in these letters is written that way.
  [[['Kiran Patel', 'किरन'], ['Riya Patel', 'रिया पटेल']], 'पटेल ने गाया'],
], true));
it('the file travels in plain letters, and refuses a database that is not at 202612253300', async () => {
  const sql = readFileSync(`supabase/candidates/${FILE}.sql`, 'utf8'); expect(sql).toMatch(/^[\t\n\x20-\x7E]*$/);
  await db.exec(`create or replace function coach_private.child_own_name(child uuid) returns text language sql stable security definer set search_path = '' as $$ select s.name from public.students s where s.id = child $$`); expect(await fails(sql)).toMatch(/child_own_name/);
});
