// What the memory may say where a line speaks of children: who is meant, and what a child's page or a message may repeat. Everything else about the memory is days.ts, and both are asked for here. Pure: no clock, no database, no React.
import { shipped, type Words } from '../../library';
import { lastFive, newestFirst, type ClassDay, type MemoryNote } from './days';
import { askedAbout, classmates, mentionsIn, type KnownChild } from './names';

export * from './days';
const isMoment = (n: MemoryNote) => n.section === 'class' || n.section === 'student';
/** Whom each line speaks of: the child it was kept about, and everybody the words about the class or a child name (QA-DEF-15060); an idea for next time says nobody was there, as in V6. A first name two of them share says nobody; one that only one child of the list has is that child.
 * All lines are read in one go: getting ready for the names of an academy is the slow part, and a phone would wait for it at every line. */
function spokenOf(notes: readonly MemoryNote[], list: ReadonlySet<string>, known: readonly KnownChild[]): Set<string>[] {
  const said = notes.map(n => new Set(n.student ? [n.student] : [])), starts: number[] = []; let text = '';
  for (const n of notes) { starts.push(text.length); text += isMoment(n) ? `${n.body}.\n\n` : ''; }
  let i = 0;
  for (const { from, ids } of notes.length ? mentionsIn(text, known) : []) {
    while (i + 1 < starts.length && starts[i + 1] <= from) i++;
    if (notes[i].student && ids.includes(notes[i].student!)) continue; const here = ids.length > 1 ? ids.filter(id => list.has(id)) : ids; if (here.length === 1) said[i].add(here[0]);
  }
  return said;
}
/** In how many of the last five classes each child of the list is mentioned. A count, never a judgement. `known`: everybody the academy has, to tell two of one name apart. */
export function mentions(days: readonly ClassDay[], children: readonly KnownChild[], known: readonly KnownChild[] = children): { classes: number; children: { id: string; name: string; count: number }[] } {
  const last = lastFive(days.filter(d => d.mine)), lines = last.flatMap(d => d.notes.filter(n => n.mine).map(note => ({ day: d.session, note }))), said = spokenOf(lines.map(l => l.note), new Set(children.map(c => c.id)), known);
  return { classes: last.length, children: children.map(c => ({ id: c.id, name: c.name, count: new Set(lines.filter((_, i) => said[i].has(c.id)).map(l => l.day)).size })).sort((a, b) => b.count - a.count) };
}

/* ---------- a line on the right page ---------- */
/** A line as a child's page shows it: every other child is "a classmate", also in the exact words (V6-R-84, V6-GAP-22). `children`: everybody the academy has today, also those who left. */
export function forChildPage<N extends Pick<MemoryNote, 'body' | 'quote'>>(note: N, children: readonly KnownChild[], own: string, t: Words): N {
  return { ...note, body: classmates(note.body, children, own, t) ?? t('memory.line-names-another'), quote: note.quote === null ? null : classmates(note.quote, children, own, t) };
}
/** Kept lines a message to this child's parent may start from: no safety word, no other child, and nothing that may be somebody's name. */
export const toParent = <N extends Pick<MemoryNote, 'body' | 'safety'>>(notes: readonly N[], children: readonly KnownChild[], own: string): N[] => notes.filter(n => !n.safety && inDoubt(n.body, children, own) === null);
const inDoubt = (body: string, children: readonly KnownChild[], own: string): string | null => askedAbout(body, children, own) ?? (classmates(body, children, own, shipped, true) === body ? null : '');
/** The lines `toParent` keeps back, so that none is lost without a word: the coach sees each one with the word it is asked about ('' when it is the whole line) and adds it with one tap. Never a safety line: that has its own way. */
export const heldForParent = <N extends Pick<MemoryNote, 'body' | 'safety'>>(notes: readonly N[], children: readonly KnownChild[], own: string): { note: N; word: string }[] => notes.flatMap(note => { const word = note.safety ? null : inDoubt(note.body, children, own); return word === null ? [] : [{ note, word }]; });
/** What was kept for the next class and means this child and nobody else, newest first, at most three. A name two children share claims nothing. */
export const nextFor = (days: readonly ClassDay[], child: KnownChild, children: readonly KnownChild[]): (MemoryNote & { startsAt: string })[] =>
  newestFirst(days).flatMap(d => d.notes.filter(n => n.section === 'next' && mentionsIn(n.body, children).some(m => m.ids.length === 1 && m.ids[0] === child.id)).map(n => ({ ...n, startsAt: d.startsAt }))).slice(0, 3);
