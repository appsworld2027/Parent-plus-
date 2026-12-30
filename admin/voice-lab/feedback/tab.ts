// Tab e, AI feedback: several providers on the transcript in use, side by side; what each was sent; the prompt and its versions; my rating (docs/product/voice-lab/CONTRACT.md).
import { LAB, LAB_ERRORS, type Feedback, type FeedbackInput, type FeedbackProvider, type Option, type Result, type Status } from '../../../supabase/functions/_shared/voice-lab/contract.ts';
import { deskOf } from '../review/desk.ts';
import { learn as learnEngines } from '../review/engines.ts';
import { ORIGINAL } from '../../../supabase/functions/voice-lab/prompt.ts';
import type { KeptFeedback, Tab } from '../tab.ts';
import { add, button, card, el, newId, optionCard, style, when } from '../ui.ts';
import { learn, type Known } from './providers.ts';
import { editor } from './editor.ts';
import { namesRefused, NOT_SAVED } from './prompts.ts';
import { LOOK, outcome, rating, seconds, whatWasSent } from './result.ts';
import { fixedRules } from './rules.ts';
export { feedbackProviders } from './providers.ts';

type Choosable = { provider: FeedbackProvider; status: Status; tick: HTMLInputElement; why: HTMLElement };
/** One run on the page. `row` null while it is working. Its card is filled once and never made anew, so nothing jumps under a reader. */
type Run = { id: string; at: string; engine: string; transcript: string; row: KeptFeedback | null; card: HTMLElement; title: HTMLElement; /** Which prompt, and the time. */ about: HTMLElement; take: HTMLButtonElement | null; /** Hands over a note that is being typed. */ note(): void; /** Not in the store: no room. */ unsaved: boolean };

let styled = false, again = () => {};
export const feedbackTab: Tab = { id: 'feedback', name: 'AI feedback', show: () => again(), mount(host, lab) {
  if (!styled) { styled = true; style(LOOK); }
  const desk = deskOf(lab); let known: Known = { providers: [fixedRules], original: ORIGINAL, code: null }, list: Choosable[] = [], busy = false, asking = false; const wanted = new Set<string>(), runs = new Map<string, Run>(), presses = new Map<string, { box: HTMLElement; grid: HTMLElement; changed: HTMLElement }>();
  const none = card('No transcript yet', el('p', 'First record something in the tab Recording. Then turn it into words in the tab Live transcript. Come back here when the words are there.')), main = el('div', null, 'fb');
  const inUse = el('p'), options = el('div', null, 'grid'), missing = add(el('div', null, 'note')), missingText = el('p'), status = el('p'), results = el('div', null, 'fb'); status.setAttribute('role', 'status'); missing.hidden = true; add(missing, missingText, button('Try again', () => void refresh(), true));
  const prompt = editor(lab, () => void relabel());
  const go = button('Run', () => { const chosen = list.filter(c => c.tick.checked && !c.tick.disabled); if (chosen.length) void start(chosen); else if (!busy) status.textContent = 'Tick at least one provider first.'; });
  add(main, inUse, el('h2', 'Who writes the feedback'), missing, options, prompt.box, add(el('div', null, 'row'), go), status, results); host.replaceChildren(none, main);

  const wordsNow = () => { const t = lab.transcript(); return t?.result.ok ? t.corrected ?? t.result.text : ''; }, nameOf = (engine: string) => known.providers.find(p => p.option.id === engine)?.option.name ?? engine;
  /** Why a provider cannot be chosen now; empty: it can. */
  function blocked(o: Option, s: Status): string {
    const words = wordsNow(); if (s.state !== 'ready') return s.why || LAB_ERRORS.NEEDS_KEY.say; if (!words.trim()) return 'There are no words in this transcript.'; if (!o.service) return '';
    if (!lab.online()) return 'No connection.'; if (lab.left()?.[o.service] === 0) return LAB_ERRORS.LIMIT.say; return words.length > LAB.words ? `The transcript is too long for a service: at most ${LAB.words} letters.` : '';
  }
  async function refresh() {
    if (asking) return; asking = true; try {
      const was = known.original; known = await learn(lab); if (known.code && was) known.original = was; prompt.original(known.original); const states = await Promise.all(known.providers.map(p => p.status()));
      list = known.providers.map((provider, i) => { const tick = el('input'), why = el('p', '', 'err'); tick.type = 'checkbox'; tick.checked = wanted.has(provider.option.id); tick.onchange = () => { if (tick.checked) wanted.add(provider.option.id); else wanted.delete(provider.option.id); }; return { provider, status: states[i], tick, why }; });
      options.replaceChildren(...list.map(c => optionCard(c.provider.option, c.status, c.why, add(el('label', null, 'use'), c.tick, `Use ${c.provider.option.name}`))));
    } finally { asking = false; } draw();
  }

  /* ---------- running ---------- */
  function place(r: Run) {
    let p = presses.get(r.at); if (!p) { const changed = el('p', 'The words were changed after this run.', 'm'), grid = el('div', null, 'grid'); changed.hidden = true; p = { box: add(el('section', null, 'stack'), el('h3', `Run of ${when(r.at)}`), changed, grid), grid, changed }; presses.set(r.at, p); }
    runs.set(r.id, r); p.grid.append(r.card);
  }
  function newRun(id: string, at: string, engine: string, transcript: string): Run { const box = card(null), title = el('h4', nameOf(engine)); box.tabIndex = -1; add(box, title); return { id, at, engine, transcript, row: null, card: box, title, about: el('p', '', 'm'), take: null, note: () => undefined, unsaved: false }; }
  function fill(r: Run, row: KeptFeedback) {
    const focused = r.card.contains(document.activeElement); r.row = row; const provider = row.engine, rate = row.result.ok ? rating(row, part => void change(r, old => ({ ...old, ...part }))) : null, own = row.input.instruction; if (rate) r.note = rate.now;
    if (row.result.ok) r.take = button('', () => { const p = r.row!.prompt; if (p.name === NOT_SAVED) lab.say('Save this prompt under a name first.'); else { lab.choose({ feedback: provider, prompt: p.id }); lab.say('Taken. Save your choice in the tab Results.', true); } }, true);
    const saving = el('div'); saving.className = 'note'; saving.dataset.saving = ''; saving.hidden = !r.unsaved; add(saving, el('p', `Not saved on this phone. ${LAB_ERRORS.NO_ROOM.say}`), button('Save again', () => void keep(r), true));
    r.card.replaceChildren(r.title, r.about, saving, ...outcome(row),
      ...(row.result.ok ? [] : [button('Run again', () => { const c = list.find(x => x.provider.option.id === provider), why = c ? blocked(c.provider.option, c.status) : 'This provider is not offered now.'; if (busy) lab.say('Wait until the running ones have finished.'); else if (why) lab.say(why); else void start([c!]); }, true)]), whatWasSent(row), rate?.box ?? '', add(el('div', null, 'row after'), r.take, own !== null && button('Open its prompt', () => prompt.open(own), true)));
    if (focused) r.card.focus();
  }
  async function keep(r: Run) {
    try { await lab.store.put('feedback', r.row!); r.unsaved = false; } catch { r.unsaved = true; } const note = r.card.querySelector<HTMLElement>('[data-saving]'); if (note) { if (!r.unsaved && note.contains(document.activeElement)) r.card.focus(); note.hidden = !r.unsaved; }
  }
  /** One change after the other: each reads the row as it stands, so a rating, a note and a prompt's name never undo each other. */
  let line = Promise.resolve();
  const change = (r: Run, to: (old: KeptFeedback) => KeptFeedback): Promise<void> => (line = line.then(async () => { const old = r.unsaved ? r.row : await lab.store.get('feedback', r.id).catch(() => r.row); if (!old) return; r.row = to(old); await keep(r); draw(); }));
  /** Kept runs take the name of the version that holds their text now, or lose it. */
  async function relabel() { for (const r of [...runs.values()]) { const row = r.row, own = row?.input.instruction; if (!row || own === null || own === undefined) continue; const is = prompt.nameOf(own); if (is && (is.id !== row.prompt.id || is.name !== row.prompt.name)) await change(r, old => ({ ...old, prompt: is })); } }
  async function start(chosen: Choosable[]) {
    const t = lab.transcript(); if (busy || !t) return; const inputs = lab.inputs(), cloud = chosen.some(c => c.provider.option.service), names = cloud ? lab.namesFault() : '', refused = names ? namesRefused(names) : cloud && !prompt.may(inputs.names) ? 'The prompt cannot be used as it is.' : ''; if (refused) chosen = chosen.filter(c => !c.provider.option.service);
    if (!chosen.length) { status.textContent = `${refused} Nothing was run.`; return; } busy = true; const using = prompt.now(), at = new Date().toISOString(), input: FeedbackInput = { words: wordsNow(), inputs, instruction: using.instruction }; let good = 0;
    try {
      go.textContent = 'Running…'; status.textContent = `Running ${chosen.length}.`;
      await Promise.all(chosen.map(async ({ provider }) => {
        const engine = provider.option.id, rules = !provider.option.service, own = rules ? { ...input, instruction: null } : input, r = newRun(newId(), at, engine, t.id), stop = new AbortController(); add(r.card, el('p', 'Working…'), button('Stop', () => stop.abort(), true)); place(r); draw();
        let result: Result<Feedback>; try { result = await provider.run(own, { signal: stop.signal }); } catch { result = { ok: false, code: 'PROVIDER' }; } if (result.ok) good++;
        fill(r, { id: r.id, at, transcript: t.id, engine, prompt: rules ? { id: null, name: 'None' } : using.prompt, input: own, result, sent: result.sent ?? [], is: null, note: '' }); await keep(r);
      }));
    } finally { busy = false; go.textContent = 'Run'; status.textContent = `Finished: ${good} of ${chosen.length} gave a result.${refused && ` ${refused} No service was asked.`}`; await sync(); void relabel(); }
  }

  /* ---------- what is shown ---------- */
  let turn = 0;
  function draw() {
    const t = lab.transcript(), words = wordsNow(); none.hidden = !!t; main.hidden = !t; missing.hidden = !known.code; missingText.textContent = known.code ? `The AI services are not known. ${LAB_ERRORS[known.code].say} The rules work all the same.` : '';
    if (t) inUse.textContent = `Words in use: ${when(t.at)}, written by ${desk.nameOf(t.engine)}${t.corrected !== null ? ', with your corrections' : ''}.`;
    for (const c of list) { const why = blocked(c.provider.option, c.status); c.tick.disabled = !!why; c.tick.checked = !why && wanted.has(c.provider.option.id); c.why.textContent = why && why !== c.status.why ? why : ''; }
    for (const r of runs.values()) { const name = nameOf(r.engine); if (r.title.textContent !== name) r.title.textContent = name; r.card.setAttribute('aria-label', `Result of ${name}`); r.card.hidden = r.transcript !== t?.id; if (!r.row) continue;
      const row = r.row, rules = row.engine === fixedRules.option.id, ms = row.result.ok ? row.result.ms : row.sent.reduce((n, s) => n + s.ms, 0), about = [rules ? 'No AI and no prompt' : `Prompt: ${row.prompt.name}`, ms ? `Time: ${seconds(ms)}` : ''].filter(Boolean).join(' · '); if (r.about.textContent !== about) r.about.textContent = about;
      if (r.take) { const c = lab.choice(), on = c.feedback === row.engine && c.prompt === row.prompt.id && row.prompt.name !== NOT_SAVED; r.take.textContent = on ? '✓ In my choice' : 'Take for my choice'; } }
    for (const [at, p] of presses) { const mine = [...runs.values()].filter(r => r.at === at); if (!mine.length) { p.box.remove(); presses.delete(at); continue; } p.box.hidden = mine.every(r => r.card.hidden); p.changed.hidden = !mine.some(r => !r.card.hidden && r.row && r.row.input.words !== words); }
    // Newest first. A box that stands where it belongs is not touched, so the place of the reader stays.
    [...presses].sort(([a], [b]) => (a < b ? 1 : -1)).forEach(([, p], i) => { if (results.children[i] !== p.box) results.insertBefore(p.box, results.children[i] ?? null); });
  }
  /** The kept runs: new ones get a card, deleted ones lose it. */
  async function sync() {
    const mine = ++turn, before = new Set(runs.keys()); let rows: KeptFeedback[]; try { rows = await lab.store.all('feedback'); } catch { return draw(); } if (mine !== turn) return; const there = new Set(rows.map(r => r.id));
    for (const row of [...rows].sort((a, b) => order(a.engine) - order(b.engine))) if (!runs.has(row.id)) { const r = newRun(row.id, row.at, row.engine, row.transcript); fill(r, row); place(r); }
    for (const r of runs.values()) if (before.has(r.id) && r.row && !r.unsaved && !there.has(r.id) && !busy) { r.card.remove(); runs.delete(r.id); } draw();
  }
  const order = (engine: string) => { const i = known.providers.findIndex(p => p.option.id === engine); return i < 0 ? 99 : i; };
  lab.changed(() => { void sync(); if (known.code === 'OFFLINE' && lab.online()) void refresh(); }); again = () => { learnEngines(lab, desk); void sync(); }; desk.on(draw); learnEngines(lab, desk); host.addEventListener('leave', () => { for (const r of runs.values()) r.note(); }); draw(); void prompt.load(); void refresh().then(sync).then(relabel);
} };
