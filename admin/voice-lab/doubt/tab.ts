// Tab d, Doubtful words: what no second listener confirms, why, and how well the marking did.
import { LAB_ERRORS, REASONS, type Reason } from '../../../supabase/functions/_shared/voice-lab/contract.ts';
import { disguise } from '../../../supabase/functions/_shared/review/names.ts';
import { accept, ends, textOf, undo, write, type End, type Sheet } from '../review/corrections.ts';
import { deskOf } from '../review/desk.ts';
import { clock, focusOn, h, look, nothingYet, paint, walk } from '../review/dom.ts';
import { learn } from '../review/engines.ts';
import { player } from '../review/player.ts';
import type { Tab } from '../tab.ts';
import { howWell, isMarked, STEPS, type Group, type Strictness } from './doubts.ts';

const STEP_NAMES: Record<Strictness, string> = { 1: 'mildest', 2: 'mild', 3: 'usual', 4: 'strict', 5: 'strictest' };
/** The other's wording with the stops of ours, so that a sentence keeps its end. */
export const withStops = (ours: string, other: string): string => { if (!other) return ''; const edge = /[^\p{L}\p{M}\p{N}]*/u, front = ours.match(new RegExp(`^${edge.source}`, 'u'))![0], back = ours.match(new RegExp(`${edge.source}$`, 'u'))![0]; return `${other.startsWith(front) ? '' : front}${other}${other.endsWith(back) ? '' : back}`; };
/** The listed name in place of the part that sounds like it: what hangs on it (“ko”, “’s”, a stop) stays. */
export const withName = (ours: string, name: string): string => { const there = disguise([{ id: '0', names: [name] }]).hide(ours).text, put = there.replace(/Child [A-Z]{1,2}/g, () => name); return put === there ? withStops(ours, name) : put; };
/** As if the tab itself were pressed; the focus goes along. The recording in use stays, so tab b has it chosen already. */
const toLive = () => { const tab = document.getElementById('tab-live'); tab?.click(); tab?.focus(); };
let again = () => {};
export const doubtTab: Tab = { id: 'doubt', name: 'Doubtful words', show: () => again(), mount(host, lab) {
  const desk = deskOf(lab), typed = new Map<string, string>(); let of = '';
  /** A wording of which it is not clear where a line ends in it. Forgotten as soon as the text is another one. */
  let asking: { sheet: Sheet; at: number; count: number; text: string; all: End[]; cuts: (number | null)[] } | null = null;
  const body = h('div', { class: 'rv' }), empty = h('div'), by = h('div', { class: 'rv-card' }), list = h('div', { class: 'rv' }), text = h('div', { class: 'rv-card' }), well = h('div', { class: 'rv-card' }), status = h('p', { role: 'status' }), note = h('p', { class: 'rv-m' }), tools = h('div', { class: 'rv-row' });
  const step = h('input', { type: 'range', min: 1, max: 5, step: 1, value: 3, 'aria-label': 'How strict', oninput: () => desk.set({ strictness: Number(step.value) as Strictness }) }), stepText = h('p');
  const audio = player(lab, host, () => { note.textContent = audio.state() === 'gone' ? 'The sound of this recording cannot be read, so nothing can be heard here.' : ''; });
  const hear = (at: number, count = 1) => { const now = desk.sheet()?.now ?? [], a = now[at]?.word, b = now[at + count - 1]?.word; if (a && b) audio.play(a.from, Math.max(b.to, a.from + 0.3) + 0.7); };
  /** After a word is settled the focus goes to the entry that took its place, else to the last one, else to the message. */
  const settled = (n: number) => { const last = desk.open().length - 1; if (last < 0 || !focusOn(list, `hear${Math.min(n, last)}`)) { status.tabIndex = -1; status.focus(); } };
  function settle(g: Group, n: number, text: string | null, cuts?: number[]) {
    const s = desk.sheet(); if (!s) return; asking = null;
    if (text !== null && !cuts) {
      const all = ends(s, g.at, g.count, text), known = all.map(e => (e.from === e.to ? e.from : null));
      if (known.includes(null)) { asking = { sheet: s, at: g.at, count: g.count, text, all, cuts: known }; draw(); focusOn(list, `end${n}-${known.indexOf(null)}`); return; } cuts = known as number[];
    }
    const next = text === null ? s : write(s, g.at, g.count, text, cuts);
    if (next === s) desk.act(x => accept(x, s.now.slice(g.at, g.at + g.count).flatMap(p => (p.first === null ? [] : [p.first])))); else desk.act(() => next); typed.clear(); settled(n);
  }
  /** Which line do the words belong to? Only the person can say it, so nothing is chosen beforehand. */
  function question(g: Group, n: number) {
    const a = asking!, s = a.sheet, typed = a.text.split(/\s+/).filter(Boolean), number = (line: number) => [...new Set(s.now.map(p => p.line))].indexOf(line) + 1, child = (line: number) => { const who = desk.lines()[line]; return who ? ` (${who})` : ''; };
    const place = (k: number) => { const w = typed[k ? k - 1 : 0], twice = typed.filter(t => t === w).length > 1; return `${k ? 'behind' : 'before'} “${w}”${twice ? `, word ${k || 1}` : ''}`; };
    const picks = a.all.map((e, i) => {
      if (e.from === e.to) return null; const least = Math.max(e.from, ...a.cuts.slice(0, i).map(c => c ?? 0));
      const pick: HTMLSelectElement = h('select', { 'data-k': `end${n}-${i}`, onchange: () => { a.cuts[i] = pick.value ? Number(pick.value) : null; for (let j = i + 1; j < a.cuts.length; j++) if (a.all[j].from < a.all[j].to && (a.cuts[j] ?? 0) < (a.cuts[i] ?? 0)) a.cuts[j] = null; draw(); } }, h('option', { value: '' }, 'Please choose'), ...Array.from({ length: e.to - least + 1 }, (_, k) => h('option', { value: least + k }, place(least + k)))); pick.value = a.cuts[i] === null ? '' : String(a.cuts[i]);
      return h('label', {}, `Line ${number(e.line)}${child(e.line)} ends`, pick);
    });
    const ready = !a.cuts.includes(null), then = ready ? write(s, a.at, a.count, a.text, a.cuts as number[]).now : [], touched = [a.all[0].line, ...a.all.map(e => e.next)];
    return h('div', { class: 'rv-card rv-warn', role: 'group', 'aria-label': 'To which line do the words belong?' }, h('p', {}, h('strong', {}, `“${a.text}” stands where one line ends and the next begins.`), ' The page cannot know which word belongs to which line, and a line can be about another child. Please say it.'),
      ready ? null : h('p', { class: 'rv-m' }, 'Now: ', touched.map(l => `Line ${number(l)}${child(l)}: “${textOf(s.now.filter(p => p.line === l))}”`).join(' ')), ...picks,
      ready ? h('div', { 'data-testid': 'lines-then' }, ...touched.map(l => h('p', {}, `Line ${number(l)}${child(l)}: ${then.some(p => p.line === l) ? `“${textOf(then.filter(p => p.line === l))}”` : 'no word left'}`))) : null,
      h('div', { class: 'rv-row' }, h('button', { type: 'button', class: 'rv-main', 'data-k': `sure${n}`, disabled: !ready, onclick: () => settle(g, n, a.text, a.cuts as number[]) }, 'Put it so'), h('button', { type: 'button', 'data-k': `back${n}`, onclick: () => { asking = null; draw(); focusOn(list, `hear${n}`); } }, 'Back')));
  }
  function entry(g: Group, n: number) {
    const w = desk.sheet()!.now[g.at].word, other = desk.second(), name = g.name && lab.inputs().names.includes(g.name) ? g.name : null, key = `${g.at} ${g.ours}`;
    const why = (r: Reason) => (r === 'NEAR_NAME' ? `${REASONS[r]}: ${g.name}` : REASONS[r]);
    const field = h('input', { type: 'text', 'data-k': `type${n}`, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', value: typed.get(key) ?? '', oninput: () => { typed.set(key, field.value); } });
    return h('li', { class: 'rv-card' },
      h('p', {}, h('strong', {}, `“${g.ours}”`), ` at ${clock(w.from)}${w.timed === 'estimated' ? ', about here' : ''}. `, g.state === 'noisy' ? 'Too noisy to be sure.' : 'Doubtful.'),
      g.other === null || !other ? null : h('p', {}, `${desk.nameOf(other.engine)} heard: `, g.other ? h('strong', {}, `“${g.other}”`) : 'nothing here'), h('p', { class: 'rv-m' }, `Why: ${g.reasons.map(why).join('. ')}.`),
      h('div', { class: 'rv-row' }, h('button', { type: 'button', 'data-k': `hear${n}`, 'aria-label': `Hear “${g.ours}”`, onclick: () => hear(g.at, g.count) }, 'Hear'), h('button', { type: 'button', 'data-k': `keep${n}`, onclick: () => settle(g, n, null) }, `Keep “${g.ours}”`),
        g.other === null ? null : h('button', { type: 'button', 'data-k': `take${n}`, onclick: () => settle(g, n, withStops(g.ours, g.other!)) }, g.other ? `Take “${g.other}”` : 'Take it out'), name && g.count === 1 ? h('button', { type: 'button', 'data-k': `name${n}`, onclick: () => settle(g, n, withName(g.ours, name)) }, `Take “${withName(g.ours, name).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{M}\p{N}]+$/gu, '')}”`) : null),
      h('form', { class: 'rv-row', onsubmit: e => { e.preventDefault(); if (field.value.trim()) settle(g, n, field.value); else field.focus(); } }, h('label', { style: 'flex:1 1 160px' }, 'Or type it', field), h('button', { 'data-k': `use${n}`, style: 'align-self:end' }, 'Use this')), asking && asking.at === g.at && asking.count === g.count ? question(g, n) : null);
  }
  function draw() {
    const row = desk.row(), s = desk.sheet(); body.hidden = !row; empty.hidden = !!row;
    if (!row || !s) { audio.load(null); of = ''; const t = lab.transcript(); paint(empty, nothingYet(t && !t.result.ok ? `This run gave no words: ${LAB_ERRORS[t.result.code].say} Run it again in the tab Live transcript, or choose another one.` : '')); return; }
    if (asking && asking.sheet !== s) asking = null; if (of !== row.id) { of = row.id; typed.clear(); } audio.load(row.recording);
    const other = desk.second(), others = desk.others(), marks = desk.marks(), open = desk.open(), touched = s.steps.length > 0, strict = desk.strictness(), me = desk.nameOf(row.engine);
    const pick = other ? h('select', { 'data-k': 'second', onchange: () => desk.set({ second: pick!.value }) }, ...others.map(o => h('option', { value: o.engine }, desk.nameOf(o.engine)))) : null; if (pick && other) { [...pick.options].forEach((o, i) => { o.value = others[i].engine; }); pick.value = other.engine; }
    paint(by, h('p', {}, `Written by ${me}.`), pick ? h('label', {}, 'Checked by', pick) : h('p', {}, h('strong', {}, `${REASONS.ONE_LISTENER}. `), 'So no word here is called sure. Run a second engine on this recording in the tab Live transcript.'), pick ? null : h('button', { type: 'button', class: 'rv-main', 'data-k': 'live', style: 'justify-self:start', onclick: toLive }, 'Open the tab Live transcript'),
      other && others.length > 1 ? h('p', { class: 'rv-m' }, `Compared with ${desk.nameOf(other.engine)} alone${{ here: ', as you chose here', live: ', the second listener you chose in the tab Live transcript', order: '. Without a choice of yours it is always the same one' }[desk.why()]}. Also listened, not compared: ${others.filter(o => o !== other).map(o => desk.nameOf(o.engine)).join(', ')}.`) : null,
      h('p', { class: 'rv-m' }, 'A word counts as sure only when two engines heard the same. Whisper’s own score is not trustworthy: it is as sure of words it made up as of real ones, so it changes nothing here.'),
      desk.trusted() ? h('p', { class: 'rv-m' }, `${me} gives a score of its own. A low one is a reason to look, a high one proves nothing. How good that score is has not been measured by us yet.`) : null);
    if (document.activeElement !== step) step.value = String(strict); step.setAttribute('aria-valuetext', `${strict} of 5, ${STEP_NAMES[strict]}`); stepText.textContent = `${strict} of 5, ${STEP_NAMES[strict]}. Stricter marks more words, never fewer. What another engine heard differently is always marked.`;
    const any = marks.some(isMarked), said = open.length ? `${open.length} place${open.length === 1 ? '' : 's'} to look at.` : any ? 'Every marked word is settled.' : other ? 'Nothing is marked.' : ''; const line = desk.saving() === 'failed' ? `${said} Your last change is not saved on this phone yet.` : said; if (status.textContent !== line) status.textContent = line;
    paint(tools, h('button', { type: 'button', 'data-k': 'undo', disabled: !touched, onclick: () => { desk.act(undo); if (!desk.sheet()?.steps.length) settled(0); } }, 'Undo'), desk.saving() === 'failed' ? h('button', { type: 'button', class: 'rv-main', 'data-k': 'retry', onclick: () => desk.retry() }, 'Save again') : null);
    paint(list, open.length ? h('ol', { 'aria-label': 'Doubtful words' }, ...open.map(entry)) : null, other && !open.length ? h('p', { class: 'rv-m' }, 'That does not prove that every word is right: two engines can make the same mistake.') : null);
    const at = new Map(open.flatMap(g => Array.from({ length: g.count }, (_, i) => [g.at + i, g.state] as const)));
    paint(text, h('h3', {}, 'The whole text'), h('p', { class: 'rv-m' }, 'Tap a word to hear it. ? and a dashed line: doubtful. ≈ and a wavy line: too noisy.'), h('div', { class: 'rv-words', role: 'group', 'aria-label': 'The whole text', onkeydown: e => walk(e, text) }, ...s.now.map((p, i) => { const state = at.get(i); return h('button', { type: 'button', class: 'rv-w', lang: /[\u0900-\u097F]/.test(p.word.text) ? 'hi' : null, 'data-word': i, 'data-k': `t${i}`, tabindex: i ? -1 : 0, onclick: () => hear(i) }, state ? h('span', { class: `rv-doubt${state === 'noisy' ? ' rv-noise' : ''}` }, p.word.text) : p.word.text, state ? h('span', { class: 'rv-sign', 'aria-hidden': 'true' }, state === 'noisy' ? '≈' : '?') : null, state ? h('span', { class: 'rv-sr' }, state === 'noisy' ? ' too noisy' : ' doubtful') : null); })));
    const truth = row.truth?.trim() ? row.truth : touched ? textOf(s.now) : null, n = (other || any) && truth !== null ? howWell(marks, truth) : null, number = (id: string, value: number, what: string) => h('div', {}, h('dt', {}, what), h('dd', { 'data-testid': id }, String(value)));
    paint(well, h('h3', {}, 'How well did the marking do?'), n ? h('dl', {}, number('wrong-marked', n.wrongMarked, 'wrong words that were marked'), number('wrong-missed', n.wrongMissed, 'wrong words that were not marked'), number('right-marked', n.rightMarked, 'right words marked for nothing')) : null,
      h('p', { class: 'rv-m' }, !other && !any ? 'There is nothing to count while only one engine listened.' : !n ? 'Three numbers stand here once you have corrected or kept a word: wrong words marked, wrong words not marked, right words marked for nothing.' : row.truth?.trim() ? 'Counted against what you typed as really said.' : 'Counted against your corrected text. A mistake you did not correct counts as right, so correct the whole text first.'));
  }
  body.append(by, h('div', { class: 'rv-card' }, h('h3', {}, 'How strict'), step, stepText), tools, status, note, list, text, well, audio.element); host.replaceChildren(h('div', { class: 'rv' }, look(), h('h2', {}, 'Doubtful words'), empty, body)); desk.on(draw); again = () => { learn(lab, desk); draw(); }; again();
} };
