// New students in the outbox. Only the academy's owner may add them (the database refuses everyone else), and a child who arrived once is never written again.
import { refusalOf, type Item, type NewItem } from './outbox';

export type Kid = { id: string; name: string };
export type StudentsData = { kids: Kid[]; /** The class they join, or none. */ batch: string | null };
export type StudentsIO = { save: (academy: string, kid: Kid, batch: string | null) => Promise<unknown>; /** Which of these are on the list already. */ have: (academy: string, ids: string[]) => Promise<string[]> };

/** Each "Add these students" is its own item: the ids were made once, for that tap. */
export const studentsItem = (a: { owner: string; academy: string; kids: Kid[]; batch: string | null }): NewItem<StudentsData> => ({ kind: 'students', key: a.kids[0]?.id ?? '', owner: a.owner, academy: a.academy, data: { kids: a.kids, batch: a.batch } });
export const createStudentsSender = (io: StudentsIO) => async ({ academy, data, tried }: Item<StudentsData>) => {
  // Tried before: some may have arrived without us hearing, and may have been renamed or given a parent since. Those are left alone.
  const there = new Set(tried ? await io.have(academy, data.kids.map(k => k.id)) : []), left: Kid[] = []; let no: string | null = null;
  for (const kid of data.kids) {
    if (there.has(kid.id)) continue;
    try { await io.save(academy, kid, data.batch); } catch (error) { const code = refusalOf(error); if (!code) throw error; no ??= code; left.push(kid); }
  }
  // Somebody who may not add students (42501) keeps no child's name on this phone.
  if (no) throw Object.assign(new Error('Not all students were saved'), { code: no, left: { ...data, kids: no === '42501' ? [] : left } });
};
