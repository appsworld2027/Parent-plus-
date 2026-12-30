// Tab c, Review: play with the words following, tap a word to hear it, correct with undo, give a line to a child.
import { LAB_ERRORS } from '../../../supabase/functions/_shared/voice-lab/contract.ts';
import type { Tab } from '../tab.ts';
import { add, changedWords, undo, write } from './corrections.ts';
import { deskOf } from './desk.ts';
import { clock, focusOn, h, look, nothingYet, paint, walk, words } from './dom.ts';
import { learn } from './engines.ts';
import { asEnglish, keepLetters } from './letters.ts';
import { player } from './player.ts';

const SPEEDS = [0.75, 1, 1.25, 1.5];
let again = () => {};
export const reviewTab: Tab = { id: 'review', name: 'Review', show: () => again(), mount(host, lab) {
  const desk = deskOf(lab); again = () => learn(lab, desk); let english = false, speed = 1, of = '';
  /** The word that is open, and what is typed for it. `at` counts the words as they stand now. */
  let edit: { at: number; how: 'write' | 'before' | 'after'; draft: string } | null = null;
  const top = h('div'), sound = h('div', { class: 'rv-card' }), tools = h('div', { class: 'rv-card' }), status = h('p', { role: 'status' }), text: HTMLElement = h('div', { class: 'rv', onkeydown: e => walk(e, text) }), empty = h('div');
  const play = h('button', { type: 'button', class: 'rv-main', onclick: () => (audio.element.paused ? audio.play() : audio.pause()) }, 'Play'), time = h('span', { class: 'rv-m' }), note = h('p', { class: 'rv-m' });
  const place = h('input', { type: 'range', min: 0, max: 1, step: 0.1, value: 0, 'aria-label': 'Place in the recording', oninput: () => audio.seek(Number(place.value)) });
  const speeds = h('div', { class: 'rv-row', role: 'group', 'aria-label': 'Speed' }, ...SPEEDS.map(r => h('button', { type: 'button', 'aria-pressed': r === 1 ? 'true' : 'false', onclick: e => { speed = r; audio.rate(r); for (const b of speeds.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); } }, `${r}×`)));
  const audio = player(lab, host, follow); sound.append(h('div', { class: 'rv-row' }, play, time), place, speeds, note, audio.element);
  const shown = (t: string) => (english ? asEnglish(t) : t);

  function follow() {
    const now = desk.sheet()?.now ?? [], t = audio.element.currentTime, long = audio.seconds(), ready = audio.state() === 'ready';
    play.textContent = audio.element.paused ? 'Play' : 'Pause'; play.disabled = !ready; place.disabled = !ready; place.max = String(long || 1); if (document.activeElement !== place || !audio.element.paused) place.value = String(t); place.setAttribute('aria-valuetext', `${clock(t)} of ${clock(long)}`); time.textContent = `${clock(t)} of ${clock(long)}`;
    note.textContent = audio.state() === 'gone' ? 'The sound of this recording cannot be read. You can still correct the words.' : now.some(p => p.word.timed === 'estimated') ? 'For some words the engine gave no time; their place in the sound is an estimate.' : '';
    let at = -1; if (t > 0 || !audio.element.paused) now.forEach((p, i) => { if (p.word.from <= t && (p.word.to > t || p.word.from > (now[at]?.word.from ?? -1))) at = i; }); if (now.length && t > now[now.length - 1].word.to + 1) at = -1;
    text.querySelectorAll<HTMLElement>('[data-word]').forEach(b => { if (Number(b.dataset.word) === at) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  }
  const hear = (at: number) => { const w = desk.sheet()?.now[at]?.word; if (w) audio.play(w.from, Math.max(w.to, w.from + 0.3) + 0.7); };
  function close(at = edit?.at ?? 0) { edit = null; draw(); if (!focusOn(text, `w${at}`)) focusOn(text, 'none'); }
  function start(at: number, how: 'write' | 'before' | 'after') { const w = desk.sheet()?.now[at]; edit = { at, how, draft: how === 'write' && w ? shown(w.word.text) : '' }; draw(); focusOn(text, 'field'); }
  function save() {
    const s = desk.sheet(); if (!edit || !s) return; const { at, how, draft } = edit, own = s.now[at]?.word.text ?? '';
    if (how === 'write') { const typed = english ? keepLetters(own, draft) : draft; if (typed.trim()) desk.act(x => write(x, at, 1, typed)); close(at); }
    else { const behind = how === 'before' || !s.now.length ? at - 1 : at; desk.act(x => add(x, behind, draft, x.now[at]?.line)); /* Also before the first word of a line: into that line, not the one above. */ close(draft.trim() ? behind + 1 : at); }
  }
  function panel() {
    const s = desk.sheet()!, { at, how, draft } = edit!, w = s.now[at]?.word, name = w ? shown(w.text) : '';
    return h('form', { class: 'rv-card rv-warn', 'aria-label': w ? `The word “${name}”` : 'Add words', onsubmit: e => { e.preventDefault(); save(); }, onkeydown: e => { if ((e as KeyboardEvent).key === 'Escape') { e.preventDefault(); close(); } } },
      w ? h('p', {}, `“${name}” at ${clock(w.from)}${w.timed === 'estimated' ? ', about here' : ''}`) : null,
      h('label', {}, how === 'write' ? 'Write it as' : 'Words to add', h('input', { type: 'text', 'data-k': 'field', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', value: draft, oninput: e => { edit!.draft = (e.target as HTMLInputElement).value; } })),
      how === 'write' ? null : h('p', { class: 'rv-m' }, w ? `They go ${how} “${name}”.` : 'They become the text.'),
      h('div', { class: 'rv-row' }, h('button', { class: 'rv-main', 'data-k': 'save' }, 'Save'), w ? h('button', { type: 'button', 'data-k': 'again', onclick: () => hear(at) }, 'Hear again') : null,
        how === 'write' ? h('button', { type: 'button', onclick: () => { desk.act(x => write(x, at, 1, '')); close(Math.max(0, Math.min(at, (desk.sheet()?.now.length ?? 1) - 1))); } }, 'Delete word') : null,
        how === 'write' ? h('button', { type: 'button', onclick: () => start(at, 'before') }, 'Add before') : null, how === 'write' ? h('button', { type: 'button', onclick: () => start(at, 'after') }, 'Add after') : null,
        h('button', { type: 'button', onclick: () => close() }, 'Close')));
  }
  function draw() {
    const row = desk.row(), s = desk.sheet(), some = !!row && !!s; for (const e of [top, sound, tools, status, text]) e.hidden = !some; empty.hidden = some;
    if (!row || !s) { audio.load(null); edit = null; of = ''; const t = lab.transcript(); paint(empty, nothingYet(t && !t.result.ok ? `This run gave no words: ${LAB_ERRORS[t.result.code].say} Run it again in the tab Live transcript, or choose another one.` : '')); return; }
    if (of !== row.id) { of = row.id; edit = null; } if (edit && edit.at >= s.now.length && s.now.length) edit = null; audio.load(row.recording); audio.rate(speed);
    paint(top, h('p', {}, `Written by ${desk.nameOf(row.engine)}. Tap a word to hear it and to correct it.`));
    const n = changedWords(s), said = n ? `You changed ${words(n)}.` : 'You changed nothing yet.', state = desk.saving(), line = state === 'failed' ? `${said} Not saved on this phone yet.` : said; if (status.textContent !== line) status.textContent = line;
    paint(tools, h('div', { class: 'rv-row', role: 'group', 'aria-label': 'Letters' }, ...([['As written', false], ['English letters', true]] as const).map(([name, on]) => h('button', { type: 'button', 'data-k': name, 'aria-pressed': String(english === on), onclick: () => { english = on; edit = null; draw(); } }, name))),
      h('p', { class: 'rv-m' }, 'English letters change only how Hindi letters look. Words already in English letters stay as they are; “As written” shows the first text again.'),
      h('div', { class: 'rv-row' }, h('button', { type: 'button', 'data-k': 'undo', 'aria-disabled': s.steps.length ? null : 'true', disabled: !s.steps.length, onclick: () => { edit = null; desk.act(undo); if (!desk.sheet()?.steps.length) focusOn(text, 'w0'); } }, 'Undo'), state === 'failed' ? h('button', { type: 'button', class: 'rv-main', 'data-k': 'retry', onclick: () => desk.retry() }, 'Save again') : null));
    const names = lab.inputs().names, given = desk.lines(), lines = [...new Set(s.now.map(p => p.line))];
    paint(text, h('p', { class: 'rv-m' }, 'Under each line you may say which child it is about. That stays on this device: no AI and no server gets it.'), ...lines.map((id, i) => {
      const who = given[id] ?? '', options = [...names, ...(who && !names.includes(who) ? [who] : [])], first = s.now.findIndex(p => p.line === id);
      const pick = h('select', { 'data-k': `line${id}`, onchange: () => desk.give(id, pick.value || null) }, h('option', { value: '' }, 'Nobody'), ...options.map(o => h('option', { value: o }, names.includes(o) ? o : `${o} (no longer on your list)`))); [...pick.options].forEach((o, j) => { o.value = j ? options[j - 1] : ''; }); pick.value = who;
      return h('section', { class: 'rv-card', 'aria-label': `Line ${i + 1}` }, h('div', { class: 'rv-words' }, ...s.now.flatMap((p, at) => (p.line !== id ? [] : [h('button', { type: 'button', class: 'rv-w', lang: /[\u0900-\u097F]/.test(shown(p.word.text)) ? 'hi' : null, 'data-word': at, 'data-k': `w${at}`, tabindex: at === (edit?.at ?? first) || (at === first && s.now[edit?.at ?? first]?.line !== id) ? 0 : -1, 'aria-expanded': edit?.at === at ? 'true' : null, onclick: () => { hear(at); start(at, 'write'); } }, shown(p.word.text))]))),
        edit && s.now[edit.at]?.line === id ? panel() : null, h('label', {}, h('span', {}, `Line ${i + 1} is about`), pick));
    }), s.now.length ? null : h('div', { class: 'rv-card' }, h('p', {}, 'Every word is deleted. “Undo” brings them back.'), edit ? panel() : h('button', { type: 'button', 'data-k': 'none', onclick: () => start(0, 'after') }, 'Add words')));
    follow();
  }
  host.replaceChildren(h('div', { class: 'rv' }, look(), h('h2', {}, 'Review'), empty, top, sound, tools, status, text)); desk.on(draw); draw(); again();
} };
