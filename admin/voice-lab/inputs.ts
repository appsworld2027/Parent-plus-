// My inputs: subject, class, age group, invented names, skills, language. Kept on this device only (VL-I-06).
import { LAB, type Inputs, type Language } from '../../supabase/functions/_shared/voice-lab/contract.ts';
import { add, button, choice, el, field } from './ui.ts';

const PLACE = 'voice-lab-inputs', LANGUAGES: readonly (readonly [Language, string])[] = [['auto', 'Auto'], ['en', 'English'], ['hi', 'Hindi'], ['hinglish', 'Hinglish']];
export const NONE: Inputs = { subject: '', className: '', ages: '', names: [], skills: [], language: 'auto' };
type Texts = Record<'subject' | 'className' | 'ages' | 'names' | 'skills', string>;
/** A list typed with commas or one to a line; twice the same counts once. */
export const listed = (t: string): string[] => { const seen = new Set<string>(); return t.split(/[,;\n،]/).map(x => x.trim().replace(/\s+/g, ' ')).filter(x => { const k = x.toLowerCase(); return !!x && !seen.has(k) && !!seen.add(k); }); };
/** What is wrong with each field, in words; empty: nothing. */
export function faultsOf(t: Texts): Record<keyof Texts, string> {
  const line = (x: string) => (x.trim().length > LAB.inputLetters ? `At most ${LAB.inputLetters} letters.` : ''), names = listed(t.names), skills = listed(t.skills);
  return { subject: line(t.subject), className: line(t.className), ages: line(t.ages),
    names: names.length > LAB.names ? `At most ${LAB.names} names. There are ${names.length}.` : names.some(n => n.length > LAB.nameLetters) ? `At most ${LAB.nameLetters} letters for one name.` : '',
    skills: skills.length > LAB.skills ? `At most ${LAB.skills} skills. There are ${skills.length}.` : skills.some(s => s.length > LAB.inputLetters) ? `At most ${LAB.inputLetters} letters for one skill.` : '' };
}
export function kept(keep: Pick<Storage, 'getItem'>): Inputs | null {
  try {
    const j = JSON.parse(keep.getItem(PLACE) ?? 'null'); if (!j || typeof j !== 'object') return null; const s = (x: unknown) => (typeof x === 'string' ? x.slice(0, LAB.inputLetters) : ''), l = (x: unknown, most: number, letters: number) => (Array.isArray(x) ? x.filter((y): y is string => typeof y === 'string' && !!y && y.length <= letters).slice(0, most) : []);
    return { subject: s(j.subject), className: s(j.className), ages: s(j.ages), names: l(j.names, LAB.names, LAB.nameLetters), skills: l(j.skills, LAB.skills, LAB.inputLetters), language: LANGUAGES.some(([v]) => v === j.language) ? j.language : 'auto' };
  } catch { return null; }
}
/** Names with a fault, as they were typed: they come back after a reload, so the list before them is never used without a word. */
const faulty = (keep: Pick<Storage, 'getItem'>): string | null => { try { const t = JSON.parse(keep.getItem(PLACE) ?? 'null')?.faulty; return typeof t === 'string' ? t : null; } catch { return null; } };
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;
const short = (i: Inputs) => [i.subject, i.className, i.ages && `ages ${i.ages}`, count(i.names.length, 'name'), count(i.skills.length, 'skill'), LANGUAGES.find(([v]) => v === i.language)![1]].filter(Boolean).join(' · ');

/** The box at the top. A field with a fault is not taken over; the last good value stays in use. `namesFault`: why the list of names on the screen cannot be used, and then the box opens at it; empty: it can. */
export function mountInputs(host: HTMLDetailsElement, keep: Storage, changed: () => void): { now(): Inputs; namesFault(): string; forget(): void } {
  let now = kept(keep) ?? { ...NONE }; host.open = !kept(keep); const line = el('span', '', 'm');
  const text = (tag: 'input' | 'textarea') => { const i = el(tag); if (i instanceof HTMLInputElement) i.type = 'text'; else i.rows = 2; i.autocomplete = 'off'; return i as HTMLInputElement; };
  const f = { subject: field('Subject', text('input'), 'For example: Gymnastics'), className: field('Class', text('input')), ages: field('Age group', text('input'), 'For example: 5 to 7'), names: field('Children’s names, invented', text('textarea'), 'Put a comma between them. Never a real child. A name written inside another word in the same letters is not found.'), skills: field('Skills', text('textarea'), 'Put a comma between them.') };
  const language = field('Language spoken', choice(LANGUAGES, now.language)), keys = Object.keys(f) as (keyof typeof f)[];
  const fill = () => { f.subject.input.value = now.subject; f.className.input.value = now.className; f.ages.input.value = now.ages; f.names.input.value = now.names.join(', '); f.skills.input.value = now.skills.join(', '); language.input.value = now.language; line.textContent = short(now); };
  const read = () => {
    const t = Object.fromEntries(keys.map(k => [k, f[k].input.value])) as Texts, bad = faultsOf(t), next = { ...now }; for (const k of keys) f[k].fault(bad[k]);
    if (!bad.subject) next.subject = t.subject.trim(); if (!bad.className) next.className = t.className.trim(); if (!bad.ages) next.ages = t.ages.trim(); if (!bad.names) next.names = listed(t.names); if (!bad.skills) next.skills = listed(t.skills); next.language = language.input.value as Language;
    now = next; try { keep.setItem(PLACE, JSON.stringify(bad.names ? { ...now, faulty: t.names } : now)); } catch { /* private window: kept until the page closes */ } line.textContent = short(now); changed(); return keys.every(k => !bad[k]);
  };
  const summary = add(el('summary'), el('b', 'My inputs '), line), body = add(el('div', null, 'fields'), ...keys.map(k => f[k].box), language.box, el('p', 'Kept on this device only. For AI feedback, and when you save a prompt, our server gets them, hides the names before an AI is asked, and keeps nothing.', 'm'), button('Done', () => { if (read()) { host.open = false; summary.focus(); } }));
  host.textContent = ''; add(host, summary, body); fill(); for (const k of keys) f[k].input.oninput = read; language.input.onchange = read;
  const typed = faulty(keep); if (typed !== null) { f.names.input.value = typed; host.open = !read(); }
  return { now: () => ({ ...now, names: [...now.names], skills: [...now.skills] }),
    namesFault() { const why = faultsOf({ subject: '', className: '', ages: '', skills: '', names: f.names.input.value }).names; if (why) { host.open = true; f.names.input.focus(); } return why; },
    forget() { now = { ...NONE }; try { keep.removeItem(PLACE); } catch { /* nothing was kept */ } fill(); for (const k of keys) f[k].fault(''); changed(); } };
}
