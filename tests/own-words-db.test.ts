// QA-DEF-15020: the app and the database agree. The database asks nothing about the app's own sentence for home either, on a DISPOSABLE in-memory database; a child of the academy in it is found by both. Fictional names only.
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { loadPack } from '../src/curriculum';
import { shipped } from '../src/library';
import { namesInNote } from '../src/voice/service';
import { compose, emptyForm } from '../src/v6/students/model';
import { academy, namesDatabase, owner, shown } from './support/namesDatabase';
vi.mock('../src/auth/client', () => ({ supabase: null }));
vi.mock('../src/roster/service', () => ({ saveStudent: vi.fn() }));
let db: PGlite;
beforeAll(async () => { ({ db } = await namesDatabase(['202612231997_v6_names_and_class_words', '202612231998_v6_names_begin', '202612251000_v6_names_ask', '202612252300_v6_names_joined', '202612253300_v6_names_answer_stands', '202612253500_v6_names_shared', '202612253600_v6_own_name_endings', '202612254300_v6_few_questions'])); }, 240_000);
afterAll(async () => { await db?.close(); });
const database = async (said: string) => (await db.query<{ w: string[] }>('select public.v6_words_to_ask($1,null,$2) w', [shown, said])).rows[0].w;

it('Hindi and Spoken English: neither asks about the app’s own sentences, and both ask once a child is called so', async () => {
  const notes = (await Promise.all((['hindi', 'spoken_english'] as const).map(c => loadPack(c)))).flatMap(p => ((p as { homeTasks?: { text: string }[] }).homeTasks ?? []).map(x => compose(emptyForm(), { topic: '', home: x.text }, null, shipped)!));
  const everyone = async () => { await db.exec('reset role'); return (await db.query<{ id: string; name: string }>('select id, name from public.students where academy_id = $1', [academy])).rows; }, asOwner = () => db.exec(`reset role; set request.jwt.claim.sub='${owner}'; set role authenticated;`);
  const app = (kids: { id: string; name: string }[], m: (typeof notes)[number]) => namesInNote({ studentId: null, scope: 'batch', text: m.text }, kids, m.starts, m.own);
  let kids = await everyone(); await asOwner(); expect(notes.length).toBeGreaterThan(10); expect(kids.length).toBeGreaterThan(0);
  for (const m of notes) { expect(app(kids, m), m.text).toEqual({ certain: false, ask: [] }); expect(await database(m.text), m.text).toEqual([]); }
  await db.exec('reset role'); await db.query(`insert into public.students(id,academy_id,name) values ('00000000-0000-0000-0000-000000009001',$1,'Hind')`, [academy]);
  kids = await everyone(); await asOwner(); const said = notes.filter(m => /Hindi/.test(m.text)); expect(said.length).toBeGreaterThan(3);
  for (const m of said) { const here = app(kids, m); expect(here.ask, m.text).toEqual(await database(m.text)); expect(here.ask, m.text).toEqual(['Hindi']); }
}, 120_000);
