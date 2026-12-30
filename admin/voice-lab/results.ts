// The Results tab: every run with my ratings, the file without sound, "Save as my choice", Delete one and Delete all (ACCEPTANCE.md VL-F). What it works out stands in runs.ts.
import { LAB_ERRORS, type Answers, type FeedbackProvider, type Option, type Status } from '../../supabase/functions/_shared/voice-lab/contract.ts';
import { fixedRules } from './feedback/rules.ts';
import * as tabE from './feedback/tab.ts';
import { allEngines } from './hear/list.ts';
import { FILE } from './record/file.ts';
import { recorders } from './record/list.ts';
import { csvOf, EDITED, groupsOf, KIND, RATING, whyNot, type Draft, type Group, type Known, type Ready, type Run } from './runs.ts';
import type { Lab, Tab } from './tab.ts';
import { add, button, card, choice, clock, el, field, newId, save, STATES, style, sure, when } from './ui.ts';

const CSS = `.rs-t{width:100%;border-collapse:collapse;font-size:15px}.rs-t td,.rs-t th{text-align:left;vertical-align:top;padding:9px 8px;overflow-wrap:anywhere}.rs-t thead th{color:var(--mut);font-size:14px}.rs-t tr[data-run]{border-top:1px solid var(--line)}.rs-g{background:var(--card)}.rs-g .row{justify-content:space-between}.rs-g h3{flex:1 1 180px}.rs-l{display:none}.rs h2{margin:0 0 8px}.rs .fields{padding:12px 0}.rs [data-why]:empty{display:none}.rs-t .btn{padding:9px 12px}@media(min-width:900px){.rs-t th,.rs-t td:nth-child(1):not([colspan]),.rs-t td:nth-child(4),.rs-t td:nth-child(5){white-space:nowrap;overflow-wrap:normal}.rs-b{width:320px}}
@media(max-width:899px){.rs-t,.rs-t tbody,.rs-t tr,.rs-t td{display:block}.rs-t thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.rs-t thead tr{width:1px}.rs-t thead th{display:block;width:1px;height:1px;padding:0;overflow:hidden}.rs-g{border-radius:14px;margin-top:18px}.rs-t tr[data-run]{border:1px solid var(--line);border-radius:14px;margin:8px 0;padding:6px 4px;background:var(--card)}.rs-t tr[data-run] td{display:grid;grid-template-columns:104px 1fr;gap:8px;padding:4px 8px}.rs-t tr[data-run] td.rs-b{display:block}.rs-t td.rs-b:empty{display:none!important}.rs-l{display:block;color:var(--mut);font-size:14px}}`;
const COLUMNS = ['Run', 'Recorder', 'Engine', 'Time', 'Wrong words', 'Rating', 'What to do'], ORIGINAL = 'original', NEW = 'edited';
const many = (n: number, one: string) => `${n} ${one}${n === 1 || one === 'feedback' ? '' : 's'}`;

/** Tab e hands out its providers under this name (CONTRACT.md section 2). Until it does: the fixed rules and what the server offers. */
async function minds(lab: Lab): Promise<{ option: Option; status(): Promise<Status> }[]> {
  const theirs = (tabE as Record<string, unknown>)[['feedback', 'Providers'].join('')]; if (typeof theirs === 'function') return await (theirs as (l: Lab) => Promise<FeedbackProvider[]>)(lab);
  const a = await lab.ask('options', {}); return [fixedRules, ...(a.ok ? a.options.filter(o => o.option.kind === 'feedback').map(o => ({ option: o.option, status: async () => o.status })) : [])];
}
type Asked = { option: Option; status(): Promise<Status> };
const states = (list: readonly Asked[]): Promise<Ready[]> => Promise.all(list.map(async p => ({ option: p.option, status: await p.status().catch((): Status => ({ state: 'not-on-this-phone', why: 'This could not be checked.' })) })));

/** `wipe` empties the whole device and opens the page anew; it gives the parts that could not be deleted. */
export function resultsTab(page: { wipe(): Promise<string[]> }): Tab {
  let again: () => void = () => undefined;
  return { id: 'results', name: 'Results', mount(host, lab) { again = mount(host, lab, page.wipe); }, show() { again(); } };
}

function mount(host: HTMLElement, lab: Lab, wipe: () => Promise<string[]>): () => void {
  style(CSS); host.classList.add('rs');
  let groups: Group[] = [], known: Known | null = null, asked: Record<'recorders' | 'transcribers' | 'feedback', readonly Asked[]> | null = null, saved: Answers['choice']['choice'] = null, savedNote = '', turn = 0, drawing = 0, seen = '';
  /** A run with an edited prompt that was taken into the choice, and the prompt chosen before it. */
  let edited: { run: string; was: string | null | undefined } | null = null;
  const options = (): Ready[] => (known ? [...known.recorders, ...known.transcribers, ...known.feedback] : []), nameOf = (id: string) => (id === FILE ? 'Sound file' : options().find(o => o.option.id === id)?.option.name ?? recorders.find(r => r.option.id === id)?.option.name ?? id);
  const engineName = (r: Run) => `${nameOf(r.engine)}, ${KIND[r.kind]} of ${when(r.at)}`;

  /* ---------- all runs ---------- */
  const title = el('h2', 'All runs'), none = el('p', 'No run yet. Record something, then press “Run all” in the tab Live transcript.'), list = el('div'), file = button('Save as a file (CSV)', () => save(`voice-lab-${new Date().toLocaleDateString('sv-SE')}.csv`, csvOf(groups, nameOf), 'text/csv'), true); title.tabIndex = -1; file.disabled = true;
  const cellOf = (label: string, ...what: (Node | string | null)[]) => { const c = el('td'); c.setAttribute('role', 'cell'); const l = el('span', label, 'rs-l'); l.setAttribute('aria-hidden', 'true'); return add(c, l, add(el('div'), ...what)); };
  const small = (t: string) => el('div', t, 'm'), key = <T extends HTMLElement>(e: T, k: string, name: string) => { e.dataset.key = k; e.setAttribute('aria-label', name); return e; };
  function rowOf(r: Run): HTMLElement {
    const line = el('tr'); line.setAttribute('role', 'row'); line.dataset.run = r.id; const doing = el('td', null, 'rs-b'); doing.setAttribute('role', 'cell');
    if (!r.failed && r.kind !== 'live') add(doing, add(el('div', null, 'row'), key(button('Into my choice', () => take(r), true), `take-${r.id}`, `Into my choice: ${engineName(r)}`), r.kind === 'transcript' && key(button('Open in Review', () => { lab.use({ transcript: r.id }); location.hash = '#review'; }, true), `open-${r.id}`, `Open in Review: ${engineName(r)}`)));
    return add(line, cellOf('Run', KIND[r.kind], small(when(r.at))), cellOf('Recorder', nameOf(r.recorder)), cellOf('Engine', nameOf(r.engine), r.kind === 'feedback' ? small(`Prompt: ${r.row.prompt.name}`) : null, r.failed ? el('div', `Failed: ${r.failed}`, 'err') : null),
      cellOf('Time', r.ms === null ? '–' : `${(r.ms / 1000).toFixed(1)}\u00a0s`), cellOf('Wrong words', r.wrong ? `${r.wrong.percent}%` : r.kind === 'feedback' || r.failed ? '–' : 'Not measured', r.wrong && small(`${r.wrong.wrong} of ${r.wrong.words}`)), cellOf('Rating', r.is ? RATING[r.is] : 'Not rated', r.note ? small(r.note) : null), doing);
  }
  function groupOf(g: Group): HTMLElement {
    const body = el('tbody'), line = el('tr', null, 'rs-g'), head = el('td'), q = g.recording.quality; body.setAttribute('role', 'rowgroup'); line.setAttribute('role', 'row'); head.setAttribute('role', 'cell'); head.colSpan = COLUMNS.length; head.setAttribute('aria-colspan', String(COLUMNS.length)); body.dataset.group = g.recording.id;
    add(head, add(el('div', null, 'row'), el('h3', `Recording of ${when(g.recording.at)}${q ? ` · ${clock(q.seconds)}` : ''}`), key(button('Delete', () => { void remove(g); }, true), `delete-${g.recording.id}`, `Delete the recording of ${when(g.recording.at)} with all its runs`)));
    return add(body, add(line, head), ...g.runs.map(rowOf));
  }
  function drawRuns() {
    // What did not change is left alone, so that nobody loses their place while another tab works.
    const now = JSON.stringify([groups, options().map(o => o.option.name)]); if (now === seen) return; seen = now; const at = list.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.key : undefined;
    none.hidden = !!groups.length; file.disabled = !groups.length; list.textContent = ''; if (!groups.length) return;
    const t = el('table', null, 'rs-t'), head = el('thead'), line = el('tr'); t.setAttribute('role', 'table'); t.setAttribute('aria-label', 'All runs'); head.setAttribute('role', 'rowgroup'); line.setAttribute('role', 'row'); for (const c of COLUMNS) { const h = el('th', c); h.setAttribute('role', 'columnheader'); h.scope = 'col'; add(line, h); }
    add(list, add(t, add(head, line), ...groups.map(groupOf))); if (at) [...list.querySelectorAll<HTMLElement>('[data-key]')].find(e => e.dataset.key === at)?.focus();
  }
  async function reread() {
    const mine = ++drawing, [r, t, f] = await Promise.all([lab.store.all('recordings'), lab.store.all('transcripts'), lab.store.all('feedback')]); if (mine !== drawing) return; groups = groupsOf(r, t, f, lab.inputs().names);
    // The prompt has a name now: tab e wrote its id into the run.
    const id = edited && f.find(x => x.id === edited!.run)?.prompt.id; if (id) { edited = null; lab.choose({ prompt: id }); }
    drawRuns(); drawChoice();
  }
  const redraw = () => { void reread().catch(() => lab.say('What is kept on this device could not be read. Reload the page.')); };
  async function remove(g: Group) {
    const t = g.runs.filter(r => r.kind !== 'feedback').length, f = g.runs.length - t, i = groups.indexOf(g), next = (groups[i + 1] ?? groups[i - 1])?.recording.id;
    if (!sure(`Delete this recording from this device, with its sound, ${many(t, 'transcript')} and ${many(f, 'feedback')}?`)) return;
    try { await lab.store.remove('recordings', g.recording.id); await reread(); } catch { lab.say('This recording could not be deleted. Reload the page and try again.'); return; }
    ([...list.querySelectorAll<HTMLElement>('[data-key]')].find(e => e.dataset.key === `delete-${next}`) ?? title).focus();
  }

  /* ---------- my choice ---------- */
  const mine = el('h2', 'My choice'), form = el('div', null, 'fields'), why = el('ul', null, 'err'), keep = button('Save as my choice', () => { void store(); }), look = button('Look again', () => { void ask(); }, true), stands = el('p', '', 'm'), wait = el('p', 'Looking what is ready…', 'm');
  mine.tabIndex = -1; why.dataset.why = ''; why.id = `why-${newId()}`; stands.dataset.saved = ''; wait.setAttribute('role', 'status'); keep.setAttribute('aria-describedby', why.id); keep.disabled = true;
  const draft = (): Draft => {
    const { at: _, ...before } = saved ?? { at: '' }, d: Draft = { ...before, ...lab.choice() }; if (edited && lab.choice().prompt !== edited.was) edited = null; return { ...d, prompt: edited ? EDITED : d.prompt ?? null };
  };
  const pick = (name: string, set: (v: string) => void) => { const s = choice([]), f = field(name, s); s.onchange = () => { set(s.value); drawChoice(); }; add(form, f.box); return s; };
  const selects = {
    recorder: pick('Recorder', v => lab.choose({ recorder: v })), transcriber: pick('Transcript', v => lab.choose({ transcriber: v })), second: pick('Second listener', v => lab.choose({ second: v || null })), feedback: pick('AI feedback', v => lab.choose({ feedback: v })),
    prompt: pick('Prompt', v => { if (v === NEW) return; edited = null; lab.choose({ prompt: v === ORIGINAL ? null : v }); }),
  };
  function fill(s: HTMLSelectElement, options: readonly (readonly [string, string])[], value: string) { const fresh = choice(options); if (fresh.innerHTML !== s.innerHTML) s.replaceChildren(...fresh.children); s.value = value; }
  function drawChoice() {
    wait.hidden = !!known; if (!known) return; const d = draft(), k = known;
    const offer = (from: Ready[], id: string | null | undefined, first: string) => [...(first ? [['', first] as const] : []), ...from.map(o => [o.option.id, o.status.state === 'ready' ? o.option.name : `${o.option.name} (${STATES[o.status.state].slice(2)})`] as const), ...(id && !from.some(o => o.option.id === id) ? [[id, id] as const] : [])];
    fill(selects.recorder, offer(k.recorders, d.recorder, d.recorder ? '' : 'Choose…'), d.recorder ?? ''); fill(selects.transcriber, offer(k.transcribers, d.transcriber, d.transcriber ? '' : 'Choose…'), d.transcriber ?? ''); fill(selects.feedback, offer(k.feedback, d.feedback, d.feedback ? '' : 'Choose…'), d.feedback ?? '');
    // An engine that opens the microphone itself cannot hear a recording again, so it checks nobody.
    fill(selects.second, offer(k.transcribers.filter(t => !t.option.ownMicrophone), d.second, 'None'), d.second ?? '');
    const p = d.prompt; fill(selects.prompt, [[ORIGINAL, 'Original'], ...(p === EDITED ? [[NEW, 'Edited, not saved'] as const] : []), ...(k.prompts ?? []).map(v => [v.id, v.name] as const), ...(typeof p === 'string' && !k.prompts?.some(v => v.id === p) ? [[p, 'Not known'] as const] : [])], p === EDITED ? NEW : p ?? ORIGINAL);
    const reasons = whyNot(d, k); if (reasons.join('\n') !== [...why.children].map(c => c.textContent).join('\n')) why.replaceChildren(...reasons.map(r => el('li', r))); if (!busy) keep.disabled = !!reasons.length;
    stands.textContent = saved ? `Saved ${when(saved.at)}: ${nameOf(saved.recorder)} · ${nameOf(saved.transcriber)}, ${saved.second ? `checked by ${nameOf(saved.second)}` : 'no second listener'} · ${nameOf(saved.feedback)} · ${saved.prompt ? k.prompts?.find(v => v.id === saved!.prompt)?.name ?? 'a prompt version' : 'Original prompt'}` : savedNote;
  }
  function take(r: Run) {
    const engine = r.kind === 'feedback' ? r.of.engine : r.engine, d = draft(); edited = null; lab.choose({ ...(r.recorder !== FILE && { recorder: r.recorder }), transcriber: engine, second: d.second && d.second !== engine ? d.second : null });
    if (r.kind === 'feedback') { lab.choose({ feedback: r.engine }); if (r.row.prompt.id === null && r.row.input.instruction !== null) edited = { run: r.id, was: lab.choice().prompt }; else lab.choose({ prompt: r.row.prompt.id }); }
    drawChoice(); mine.focus(); mine.scrollIntoView({ block: 'start' });
  }
  let busy = false;
  async function store() {
    if (busy || !known || !asked) return; busy = true;
    try {
      // Looked at once more: a download may be gone, a prompt deleted.
      const [r, t, f] = await Promise.all([states(asked.recorders), states(asked.transcribers), states(asked.feedback)]); known = { ...known, recorders: r, transcribers: t, feedback: f }; const d = draft(); if (whyNot(d, known).length) return;
      const a = await lab.ask('choice-save', { recorder: d.recorder!, transcriber: d.transcriber!, second: d.second ?? null, feedback: d.feedback!, prompt: d.prompt as string | null });
      if (a.ok) { saved = a.choice; lab.say('Saved as my choice. Nothing changes for coaches.', true); } else lab.say(`Not saved. ${LAB_ERRORS[a.code].say}`);
    } finally { busy = false; drawChoice(); }
  }
  async function ask() {
    const now = ++turn; wait.hidden = false; wait.textContent = 'Looking what is ready…';
    try {
      const [engines, ai, prompts, mineNow] = await Promise.all([allEngines(lab), minds(lab), lab.ask('prompts', {}), lab.ask('choice', {})]), list = { recorders, transcribers: engines.list, feedback: ai }, [r, t, f] = await Promise.all([states(list.recorders), states(list.transcribers), states(list.feedback)]); if (now !== turn) return;
      asked = list; known = { recorders: r, transcribers: t, feedback: f, prompts: prompts.ok ? prompts.versions : null, cloud: engines.cloud ? LAB_ERRORS[engines.cloud.code].say : '' };
      if (mineNow.ok) { saved = mineNow.choice; savedNote = 'Nothing is saved yet.'; } else if (!saved) savedNote = `Your saved choice could not be read. ${LAB_ERRORS[mineNow.code].say}`;
      drawRuns(); drawChoice();
    } catch { if (now === turn) wait.textContent = 'This could not be looked up. Press “Look again”.'; }
  }

  /* ---------- delete all ---------- */
  const GOES = 'all recordings, transcripts, feedback and ratings, my inputs, and the downloaded models, which must then be downloaded again';
  const all = button('Delete all', () => { void clear(); }, true), box = card(null, el('h2', 'Delete all'), el('p', `This takes away everything the lab keeps on this device: ${GOES}. Your saved choice and your named prompts stay on our server.`), all); box.dataset.all = ''; all.style.marginTop = '12px';
  async function clear() {
    if (!sure(`Delete everything from this device: ${GOES}?`)) return; all.disabled = true; const left = await wipe(); if (!left.length) return;
    all.disabled = false; all.focus(); redraw(); lab.say(`Not everything could be deleted. Still here: ${left.join(', ')}. Reload the page and try again.`);
  }

  const runs = el('section'), wish = card(null, mine, el('p', 'What I would take for the app. Nothing changes for coaches: a later version reads it.'), wait, form, why, add(el('div', null, 'row'), keep, look), stands);
  stands.style.marginTop = '10px'; runs.style.marginBottom = '20px'; add(host, add(runs, title, none, add(el('div', null, 'row'), file, el('span', 'All words and ratings, without the sound.', 'm')), list), wish, box);
  lab.changed(redraw); redraw(); void ask(); return () => { redraw(); void ask(); };
}
