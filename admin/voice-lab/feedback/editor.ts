// The prompt of tab e: edit it, keep versions with a name, compare two, go back to the original. What stands in the field is what is sent, letter by letter. The live app's prompt is another file and never changes here.
import { LAB, LAB_ERRORS, type Failure, type PromptVersion } from '../../../supabase/functions/_shared/voice-lab/contract.ts';
import { mayUsePrompt, ORIGINAL } from '../../../supabase/functions/voice-lab/prompt.ts';
import type { Lab } from '../tab.ts';
import { add, button, choice, el, field, sure } from '../ui.ts';
import { differences, namesRefused, NOT_SAVED, promptOf, toSend } from './prompts.ts';

export type Editor = {
  box: HTMLElement; load(): Promise<void>; /** Our server's original instruction. */ original(text: string): void; /** Puts a text in the field and shows it. */ open(text: string): void;
  /** For a run that starts now. */ now(): { instruction: string | null; prompt: { id: string | null; name: string } }; /** May the text go out? If not, the field says why. */ may(names: readonly string[]): boolean;
  /** Which version a text is; null: the versions are not known yet. */ nameOf(text: string): { id: string | null; name: string } | null;
};
const FIELD = 'field', FIRST = 'original';
/** `renamed`: which text has which name has changed. */
export function editor(lab: Lab, renamed: () => void): Editor {
  let original = ORIGINAL, versions: PromptVersion[] = [], known = false, busy = false, before: string | null = null;
  const box = el('details'), title = el('summary'), area = el('textarea'); area.rows = 8; area.value = original; area.spellcheck = false;
  const text = field('Prompt', area, 'It goes to the AI exactly as it stands here. This never changes the live app. A name from your list is refused. Two things are not found: a misspelt name, and a name hidden inside a word in small letters. So check the text yourself before you run it.'), status = el('p'); status.setAttribute('role', 'status');
  const back = button('Bring my text back', () => { const t = before; before = null; if (t !== null) put(t, false); area.focus(); }, true), nameInput = el('input'); nameInput.type = 'text'; nameInput.autocomplete = 'off'; const name = field('Name for this version', nameInput);
  const list = field('Saved versions', choice([])), first = field('First text', choice([])), second = field('Second text', choice([])), unknown = el('div', null, 'note'), unknownText = el('p'), shown = el('div'); unknown.hidden = true; add(unknown, unknownText, button('Load the versions', () => void load(), true));
  const remove = button('Delete', () => void drop(), true);
  add(box, title, add(el('div', null, 'edit'), text.box, add(el('div', null, 'row'), button('Back to the original', () => { put(original); }, true), back), name.box, add(el('div', null, 'row'), button('Save as a new version', () => void save(), true)), status, unknown,
    list.box, add(el('div', null, 'row'), button('Open', () => { const t = textOf(list.input.value); if (t !== null) put(t); }, true), remove), el('h3', 'Compare two texts'), first.box, second.box, add(el('div', null, 'row'), button('Compare', compare, true)), shown));

  const textOf = (value: string): string | null => (value === FIELD ? area.value : value === FIRST ? original : versions.find(v => v.id === value)?.instruction ?? null);
  /** Text that is saved nowhere can be brought back. */
  function put(t: string, keep = true) { if (keep && area.value !== t && promptOf(area.value, original, versions).name === NOT_SAVED && area.value.trim()) before = area.value; area.value = t; text.fault(''); draw(); }
  function options(s: HTMLSelectElement, all: (readonly [string, string])[], start: string) { const had = s.value, now = all.some(([v]) => v === had) ? had : start; s.replaceChildren(...choice(all).children); s.value = now; }
  function draw() { title.textContent = `Prompt: ${promptOf(area.value, original, versions).name}`; back.hidden = before === null; remove.disabled = list.input.value === FIRST; }
  function drawLists() {
    const saved = [[FIRST, 'Original'], ...versions.map(v => [v.id, v.name] as const)] as (readonly [string, string])[]; options(list.input, saved, FIRST); options(first.input, [...saved, [FIELD, 'The text in the field']], FIRST); options(second.input, [...saved, [FIELD, 'The text in the field']], FIELD); draw();
  }
  function compare() {
    const a = textOf(first.input.value), b = textOf(second.input.value); if (a === null || b === null) return; const pieces = differences(a, b); if (pieces.every(p => p.is === 'same')) { shown.replaceChildren(el('p', 'The two texts are the same.')); return; }
    const all = el('pre'); all.tabIndex = 0; all.setAttribute('role', 'region'); all.setAttribute('aria-label', 'Differences'); add(all, ...pieces.map(p => (p.is === 'same' ? p.text : p.is === 'out' ? el('del', `−${p.text}`) : el('ins', `+${p.text}`)))); shown.replaceChildren(el('p', '− stands only in the first text, + only in the second.', 'm'), all);
  }
  const words = (f: Failure) => [LAB_ERRORS[f.code]?.say ?? LAB_ERRORS.PROVIDER.say, ...(f.words ?? [])].join(' ');
  function fault(names: readonly string[]): string {
    const t = area.value; if (!t.trim()) return 'The prompt is empty.'; if (t.length > LAB.instruction) return `At most ${LAB.instruction} letters. There are ${t.length}.`; const out = toSend(t, original) === null ? [] : mayUsePrompt(t, names); return out.length ? words({ ok: false, code: 'NAME_IN_PROMPT', words: [out.join(', ')] }) : '';
  }
  const may = (names: readonly string[]) => { const bad = fault(names); text.fault(bad); if (bad) { box.open = true; area.focus(); } return !bad; };
  async function load() {
    const a = await lab.ask('prompts', {}); unknown.hidden = a.ok; if (!a.ok) { unknownText.textContent = `Your saved versions are not known. ${LAB_ERRORS[a.code].say}`; return; } versions = a.versions; known = true; drawLists(); renamed();
  }
  async function save() {
    if (busy) return; const wrong = lab.namesFault(); if (wrong) { status.textContent = `Not saved. ${namesRefused(wrong)}`; return; } const called = nameInput.value.trim(), instruction = area.value, names = lab.inputs().names; status.textContent = ''; name.fault(''); if (!may(names)) return;
    const twin = promptOf(instruction, original, versions), bad = !called ? 'Give it a name first.' : called.length > LAB.promptName ? `At most ${LAB.promptName} letters.` : '', listed = bad ? [] : mayUsePrompt(called, names);
    if (twin.name !== NOT_SAVED || twin.id) { status.textContent = `This text is saved already, as “${twin.name}”.`; return; } if (bad || listed.length) { name.fault(bad || `Take this out of the name first: ${listed.join(', ')}`); nameInput.focus(); return; }
    busy = true; try {
      const a = await lab.ask('prompt-save', { name: called, instruction, names }); if (!a.ok) { if (a.code === 'TAKEN') name.fault(words(a)); else if (a.code === 'NAME_IN_PROMPT') text.fault(words(a)); else status.textContent = words(a); return; }
      versions = [a.version, ...versions.filter(v => v.id !== a.version.id)]; nameInput.value = ''; drawLists(); list.input.value = a.version.id; draw(); status.textContent = `Saved as “${a.version.name}”.`; renamed();
    } finally { busy = false; }
  }
  async function drop() {
    const v = versions.find(x => x.id === list.input.value); if (busy || !v || !sure(`Delete the prompt version “${v.name}”?`)) return; busy = true; try {
      const a = await lab.ask('prompt-delete', { id: v.id }); if (!a.ok && a.code !== 'GONE') { status.textContent = words(a); return; }
      if (lab.choice().prompt === v.id) lab.choose({ prompt: undefined }); versions = versions.filter(x => x.id !== v.id); drawLists(); status.textContent = a.ok ? `“${v.name}” is deleted.` : words(a); list.input.focus(); renamed();
    } finally { busy = false; }
  }
  area.oninput = () => { text.fault(''); draw(); }; nameInput.oninput = () => name.fault(''); list.input.onchange = draw; drawLists();
  return {
    box, load, may, original(t) { const untouched = area.value === original; original = t; if (untouched) area.value = t; draw(); }, open(t) { put(t); box.open = true; area.focus(); },
    now: () => ({ instruction: toSend(area.value, original), prompt: promptOf(area.value, original, versions) }), nameOf: t => (known ? promptOf(t, original, versions) : null),
  };
}
