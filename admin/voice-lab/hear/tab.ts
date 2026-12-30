// Tab b, live transcript: the engines and what they need, words while someone talks, and one recording through several engines side by side. All words are put in as text, never as HTML.
import { LAB, LAB_ERRORS, type LabError, type LiveHearing, type Result, type Transcriber, type Transcript, type Status } from '../../../supabase/functions/_shared/voice-lab/contract.ts';
import type { Kept, KeptRecording, KeptTranscript, Lab, Tab } from '../tab.ts';
import { prepare } from '../record/microphone.ts';
import { SOUND, STATES, add, button, el as plain, megabytes, optionCard, progress, when } from '../ui.ts';
import { allEngines } from './list.ts';
import { differences, measure, samplesOf, unheard, type Bit } from './score.ts';

type Shown = { transcriber: Transcriber; status: Status };
const LOOK = '.hear>h2{margin:22px 0 8px}.hear ul{list-style:none;padding:0}.hear li,.hear .field{margin:0 0 12px}.hear .tick{display:flex;gap:10px;align-items:center;min-height:44px}.hear fieldset{border:0;padding:0;margin:0 0 12px}.hear legend{font-weight:600;font-size:14px;padding:0}.hear mark{background:#ffe9a8;color:#000;text-decoration:underline;text-decoration-thickness:2px}.hear .words{font-size:18px;overflow-wrap:anywhere}.hear .unsettled{color:var(--mut);text-decoration:underline dotted 2px;text-underline-offset:4px}.hear .btn[aria-disabled=true]{opacity:.45;cursor:not-allowed}.hear .row{margin:0 0 8px}.hear p+.row{margin-top:12px}.hear .card>.row,.hear .card>.btn{margin-top:12px}';
const REAL = 'These figures were counted before the counting was repaired, so they may change. Real voices, a phone and a gym: not measured yet.', MEASURED: Record<string, string> = { shruti: 'What we measured, with computer voices: English 30 of 174 words wrong, 20 of 174 with 30 names typed in my inputs; Hindi 4 of 80 and both mixed 32 of 88, with names or without. With noise: English 19 of 92 and Hindi 14 of 72, without names; both mixed 30 of 51. English names are often wrong. With voices in the background it may write words nobody said. Sound without a word is shown under the text. ' + REAL,
  'indic-hindi': 'What we measured, with computer voices: Hindi 5 of 80 words wrong, both mixed 38 of 88. With noise: Hindi 8 of 72, both mixed 22 of 51. It wrote no word where nobody spoke. Names in my inputs do not help it. Long recordings are heard in pieces of at most 20 seconds. ' + REAL };
const ENDED: Partial<Record<string, string>> = { taken: 'A call or another app took the microphone. All that was heard before is kept.', 'full-length': `Three minutes are the most. The recording ended there and is kept.` };
function el<K extends keyof HTMLElementTagNameMap>(tag: K, more: Partial<HTMLElementTagNameMap[K]> & { aria?: Record<string, string> } = {}, ...inside: (Node | string)[]): HTMLElementTagNameMap[K] {
  const { aria, ...own } = more, e = Object.assign(plain(tag), own); for (const [k, v] of Object.entries(aria ?? {})) e.setAttribute(k, v); e.append(...inside); return e;
}
const line = (text: string) => el('p', {}, text), seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`, say = (code: LabError) => LAB_ERRORS[code].say, bits = (l: Bit[]) => l.flatMap(b => [b.same ? b.text : el('mark', {}, b.text), ' ']);
/** An engine that breaks is a failed run, never a broken page. */
const safely = async <T>(go: () => Promise<Result<T>>): Promise<Result<T>> => { try { return await go(); } catch { return { ok: false, code: 'PROVIDER' }; } };
const SILENCE = (() => { const b = new Uint8Array(44 + 3200), v = new DataView(b.buffer); [...'RIFF    WAVEfmt '].forEach((c, i) => { b[i] = c.charCodeAt(0); }); v.setUint32(4, 36 + 3200, true); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, LAB.rate, true); v.setUint32(28, LAB.rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); [...'data'].forEach((c, i) => { b[36 + i] = c.charCodeAt(0); }); v.setUint32(40, 3200, true); return b; })();

export function wordsTab(engines: typeof allEngines): Tab {
  let refresh = () => {};
  return { id: 'live', name: 'Live transcript', show: () => refresh(), mount(host, lab) {
    let shown: Shown[] = [], recordings: KeptRecording[] = [], running: AbortController | null = null, talk: { stop(): void; leave(): void } | null = null, answersFor = '', loading = 0; const rows = new Map<string, { row: KeptTranscript; paint(): void }>();
    const optionOf = (id: string) => shown.find(s => s.transcriber.option.id === id), secondId = () => { const id = lab.choice().second ?? null, s = id ? optionOf(id) : null; return id && id !== liveEngine.value && s?.status.state === 'ready' && s.transcriber.option.place !== 'browser' ? id : null; };
    /** What the full phone did not take, until it does or the page is left. `isNew`: the row is not in the store at all; else only what was really said is missing there. */
    const unsaved = new Map<string, { row: KeptTranscript; isNew: boolean }>();
    const showUnsaved = () => { const n = unsaved.size, had = saveBox.contains(document.activeElement); saveBox.hidden = !n; saveNote.textContent = n ? `Not saved on this phone yet: ${n} transcript${n === 1 ? '' : 's'}. ${say('NO_ROOM')} Then press “Save again”. Closing this page loses them.` : ''; if (!n && had) run.focus(); rows.forEach(r => r.paint()); };
    const store = async (row: KeptTranscript) => { try { await lab.store.put('transcripts', row); } catch { unsaved.set(row.id, { row, isNew: true }); showUnsaved(); } };
    let saving = false;
    const saveAgain = async () => {
      if (saving) return; saving = true;
      for (const [id, was] of [...unsaved]) try {
        // Tabs c and d may change the row meanwhile, and a deleted one stays deleted. What was typed since then counts, and if that is saved already nothing is owed.
        if (was.isNew) await lab.store.put('transcripts', was.row); else await lab.store.change('transcripts', id, now => { const owed = unsaved.get(id); return owed ? { ...now, truth: owed.row.truth } : now; });
        const left = unsaved.get(id); if (left === was) unsaved.delete(id); else if (left) left.isNew = false;
      } catch { /* still no room: it stays in the list */ }
      saving = false; showUnsaved();
    };
    const keep = async (recording: string, engine: string, result: Result<Transcript>, live = false) => { const row: KeptTranscript = { live, id: crypto.randomUUID(), at: new Date().toISOString(), recording, engine, result, truth: truth.value.trim() || null, corrected: null, changed: 0, marked: [], is: null, note: '' }; await store(row); return row; };
    /** What is painted anew never takes the focus away. */
    const holding = (paint: () => void) => { const id = host.contains(document.activeElement) ? document.activeElement!.id : ''; paint(); if (id && document.activeElement?.id !== id) (document.getElementById(id) ?? document.getElementById(id.replace(/^hear-get-/, 'hear-')))?.focus(); };
    /** Stays where it is and keeps the focus while it cannot be used, so a second tap never lands on Stop. */
    const off = (b: HTMLButtonElement, is: boolean) => { b.setAttribute('aria-disabled', String(is)); }, isOff = (b: HTMLButtonElement) => b.getAttribute('aria-disabled') === 'true';
    const hide = (b: HTMLButtonElement, is: boolean, then: HTMLButtonElement) => { const had = document.activeElement === b; b.hidden = is; if (is && had) then.focus(); };
    const field = (name: string, input: HTMLElement & { id: string }, ...more: Node[]) => add(plain('div', null, 'field'), el('label', { htmlFor: input.id }, name), input, ...more);

    const list = el('ul'), missing = el('p', { aria: { role: 'status' } }), note = el('p', { aria: { role: 'status' } }), saveNote = el('p', { aria: { role: 'status' } }), saveBox = el('div', { className: 'card', hidden: true }, button('Save again', () => { void saveAgain(); }));
    /* words while talking */
    const liveEngine = el('select', { id: 'hear-live' }), second = el('select', { id: 'hear-second' }), warn = line(''), start = button('Start talking', () => { void begin(); }), stopTalk = button('Stop', () => talk?.stop(), true), level = el('progress', { max: 1, value: 0, hidden: true, aria: { 'aria-label': 'Loudness' } }), liveWords = el('p', { className: 'words' }), mayChange = el('p', { className: 'm', hidden: true }, 'Words with dots under them may still change.'), liveNote = el('p', { aria: { role: 'status' } }), pair = el('div', { className: 'grid' }); liveWords.dataset.testid = 'live-words';
    /* one recording, several engines */
    const which = el('select', { id: 'hear-recording' }), choices = el('fieldset', { aria: { role: 'group', 'aria-label': 'Engines to compare' } }), run = button('Run all', () => { void compareAll(); }), stopAll = button('Stop all', () => running?.abort(), true), truth = el('textarea', { id: 'hear-truth', rows: 3 }), none = line('No recording yet. Make one in the Recording tab or talk above.'), answers = el('div', { className: 'grid' });
    host.replaceChildren(el('div', { className: 'hear' }, el('style', {}, LOOK),
      el('h2', {}, 'Engines'), missing, list,
      el('h2', {}, 'Words while you talk'), field('Engine for live words', liveEngine), field('Second listener', second, el('span', { className: 'm' }, 'Hears the same recording after Stop, so that doubtful words can be found.')), warn, el('div', { className: 'row' }, start, stopTalk), level, liveNote, liveWords, mayChange, pair, saveNote, saveBox,
      el('h2', {}, 'One recording, several engines'), none, field('Recording', which), choices, el('div', { className: 'row' }, run, stopAll), note,
      field('What was really said', truth, el('span', { className: 'm' }, 'Type it to see wrong words. The same sound in another spelling or other letters counts as right. Numbers written as figures, and some English words in Hindi letters, still count as wrong.')), answers));

    const buttons = () => {
      const live = optionOf(liveEngine.value), o = live?.transcriber.option, busy = !!running || !!talk; off(run, busy || !recordings.length); off(start, busy || !live); hide(stopAll, !running, run); hide(stopTalk, !talk, start); none.hidden = !!recordings.length; liveEngine.disabled = second.disabled = which.disabled = busy;
      warn.textContent = !o ? 'No engine can write live words here yet. Download Shruti first.' : `${SOUND[o.sound]}${o.sound === 'may-leave' ? `: ${o.name} decides where it is turned into words.` : '.'}${o.ownMicrophone ? ' This service uses the microphone itself. Nothing is recorded, so there is no final transcript, Review or Run all.' : ''}`;
    };
    const cardOf = ({ transcriber: t, status }: Shown): HTMLElement => {
      const o = t.option, left = o.service ? lab.left()?.[o.service] : undefined, extra: Node[] = []; if (typeof left === 'number') extra.push(line(`${left} of ${LAB.usesPerDay} left today`));
      extra.push(line(o.live ? 'Writes words while you talk.' : 'Words come after Stop.'), line(MEASURED[o.id] ?? 'Its own sureness is not trusted.')); if (o.place === 'phone') extra.push(el('p', { className: 'm' }, `Licence: ${o.licence}`));
      if (status.state === 'needs-download') {
        const told = el('p', { aria: { role: 'status' } }), bar = progress(`Download of ${o.name}`), b = button(`Download ${megabytes(o.download ?? 0)}`, () => { void get(); }), stop = button('Stop download', () => halt?.abort(), true); let halt: AbortController | null = null; b.id = `hear-get-${o.id}`; bar.box.hidden = stop.hidden = true;
        const get = async () => {
          if (isOff(b)) return; halt = new AbortController(); off(b, true); bar.box.hidden = stop.hidden = false; told.textContent = '';
          // A moment of silence makes the engine fetch its model; that it hears nothing in it is the good end.
          const r = await safely(() => t.run({ sound: SILENCE, language: 'auto', names: [] }, { signal: halt!.signal, progress: bar.to })); bar.box.hidden = true; hide(stop, true, b); off(b, false); if (r.ok || r.code === 'NO_SPEECH' || /* its card then says why */ r.code === 'NOT_HERE' || r.code === 'OFFLINE') await load(); else told.textContent = say(r.code);
        }; extra.push(add(plain('div', null, 'row'), b, stop), bar.box, told);
      }
      const c = optionCard(o, status, ...extra), h = c.querySelector('h3')!; h.id = `hear-${o.id}`; h.tabIndex = -1; return el('li', { aria: { 'aria-labelledby': h.id } }, c);
    };
    const options = (s: HTMLSelectElement, all: [string, string][], now = s.value) => { const had = [...s.options].map(o => `${o.value} ${o.text}`).join('|'); if (had !== all.map(a => a.join(' ')).join('|')) s.replaceChildren(...all.map(([value, text]) => el('option', { value }, text))); if (all.some(([v]) => v === now)) s.value = now; };
    const paintSecond = () => {
      const fit = shown.filter(({ transcriber: { option: o }, status }) => status.state === 'ready' && o.place !== 'browser' && o.id !== liveEngine.value), now = secondId() ?? ''; options(second, [['', 'None'], ...fit.map(s => [s.transcriber.option.id, s.transcriber.option.name] as [string, string])], now); buttons();
    };
    const paintChoices = () => {
      const before = new Map([...choices.querySelectorAll('input')].map(i => [i.value, i.checked]));
      choices.replaceChildren(el('legend', {}, 'Engines'), ...shown.map(({ transcriber: { option: o }, status }) => { const can = status.state === 'ready' && o.place !== 'browser', why = can ? (o.sound === 'leaves' ? ' (sound leaves this phone)' : '') : ` (${o.place === 'browser' ? 'microphone only, cannot hear a recording' : STATES[status.state].slice(2).toLowerCase()})`; return el('label', { className: 'tick' }, el('input', { type: 'checkbox', id: `hear-c-${o.id}`, value: o.id, disabled: !can, checked: can && (before.get(o.id) ?? true) }), el('span', {}, `${o.name}${why}`)); }));
    };
    const paintRecordings = async () => {
      try { recordings = (await lab.store.all('recordings')).filter(r => r.whole); } catch { recordings = []; } const now = lab.recording()?.id ?? '';
      options(which, recordings.map((r: Kept) => [r.id, when(r.at)]), now); if (!running && !talk && answersFor && answersFor !== now) clear(); buttons();
    };
    const clear = () => { rows.clear(); answers.replaceChildren(); pair.replaceChildren(); truth.value = ''; answersFor = ''; };
    const load = async () => {
      const mine = ++loading, all = await engines(lab), next = await Promise.all(all.list.map(async transcriber => ({ transcriber, status: await transcriber.status() }))); if (mine !== loading) return; shown = next;
      holding(() => { missing.textContent = all.cloud ? `The cloud engines are missing: ${say(all.cloud.code)}` : ''; list.replaceChildren(...shown.map(cardOf)); options(liveEngine, shown.filter(s => s.transcriber.option.live && s.status.state === 'ready').map(s => [s.transcriber.option.id, s.transcriber.option.name])); paintChoices(); paintSecond(); });
    };

    const numbers = (r: Transcript): string[] => { const m = measure(truth.value, r.text, lab.inputs().names); return m ? [`${m.percent}% wrong words (${m.wrong} of ${m.words})`, ...(m.names ? [`Names right: ${m.names.right} of ${m.names.said}`] : []), `Words nobody said: ${m.invented.join(', ') || 'none'}`] : []; };
    const column = (t: Transcriber, recording: string, sound: Uint8Array, halt: AbortController) => {
      const o = t.option, name = el('h3', { id: `hear-a-${o.id}` }, o.name), body = el('div', { aria: { role: 'status' } }, line('Listening…')), a = el('article', { className: 'card', aria: { 'aria-labelledby': name.id } }, name, body);
      const go = async () => {
        const r = await safely(() => t.run({ sound, language: lab.inputs().language, names: lab.inputs().names }, { signal: halt.signal, progress: p => { body.replaceChildren(line(p < 1 ? `Getting ready: ${Math.round(p * 100)}%` : 'Listening…')); } })), row = await keep(recording, o.id, r), why = !r.ok && (r.code === 'NOT_HERE' || (r.code === 'OFFLINE' && o.place === 'phone')) ? await t.status().then(s => s.why, () => '') : '', samples = r.ok ? samplesOf(sound) : null, holes = r.ok && samples ? unheard(samples, r.words) : [];
        const pick = r.ok ? button('Use this one', () => { lab.use({ transcript: row.id }); lab.choose({ transcriber: o.id }); }, true) : null; if (pick) a.append(pick);
        const paint = () => { if (!r.ok) return body.replaceChildren(line(why || say(r.code))); body.replaceChildren(line(r.text), line(`Took ${seconds(r.ms)}`), ...numbers(r).map(line), ...holes.map(h => line(`There was sound but no word from second ${Math.round(h.from)} to ${Math.round(h.to)}.`))); };
        const mark = () => { if (pick) { pick.hidden = !!unsaved.get(row.id)?.isNew; const on = lab.transcript()?.id === row.id; pick.textContent = on ? '✓ In use' : 'Use this one'; } }; paint(); mark(); rows.set(row.id, { row, paint: () => { paint(); mark(); } }); return r;
      }; return { id: o.id, a, go };
    };
    /** The same recording through each engine; one that fails never stops the others. */
    const compare = async (recording: string, ids: string[], halt: AbortController): Promise<Map<string, Result<Transcript>>> => {
      rows.clear(); answers.replaceChildren(); answersFor = recording; const sound = await lab.store.sound(recording), all = shown.filter(s => ids.includes(s.transcriber.option.id)).map(s => column(s.transcriber, recording, sound, halt)); answers.replaceChildren(...all.map(c => c.a));
      return new Map(await Promise.all(all.map(async c => [c.id, await c.go()] as const)));
    };
    const compareAll = async () => {
      if (isOff(run) || running || talk) return; const halt = (running = new AbortController()), ids = [...choices.querySelectorAll('input')].filter(i => i.checked && !i.disabled).map(i => i.value), other = secondId(); if (ids.length && other && !ids.includes(other)) ids.push(other); buttons(); pair.replaceChildren(); note.textContent = ids.length ? '' : 'Choose at least one engine.';
      try { if (ids.length) await compare(which.value, ids, halt); } catch { note.textContent = 'This recording could not be read.'; } finally { running = null; buttons(); void load(); }
    };
    which.onchange = () => { clear(); lab.use({ recording: which.value }); };
    truth.oninput = () => rows.forEach(r => r.paint());
    truth.onchange = async () => {
      const text = truth.value.trim() || null, mine = [...rows]; for (const [id] of mine) { const waits = unsaved.get(id); if (waits) unsaved.set(id, { ...waits, row: { ...waits.row, truth: text } }); }
      // Tabs c and d may change the row meanwhile, and a deleted one stays deleted.
      for (const [id, { row }] of mine) if (!unsaved.get(id)?.isNew) try { await lab.store.change('transcripts', id, now => ({ ...now, truth: text })); unsaved.delete(id); } catch { unsaved.set(id, { row: { ...row, truth: text }, isNew: false }); }
      showUnsaved();
    };

    liveEngine.onchange = paintSecond; second.onchange = () => { lab.choose({ second: second.value || null }); buttons(); };
    const showWords: NonNullable<Parameters<NonNullable<Transcriber['live']>>[1]> = w => { const n = w.settled ?? 0, sure = w.words.slice(0, n).map(x => x.text).join(' '), open = w.words.slice(n).map(x => x.text).join(' '); liveWords.replaceChildren(sure, ...(open ? [' ', el('span', { className: 'unsettled' }, open)] : [])); mayChange.hidden = !open; };
    const begin = async () => {
      const t = optionOf(liveEngine.value)?.transcriber; if (isOff(start) || talk || running || !t?.live) return;
      const own = !!t.option.ownMicrophone, halt = new AbortController(); let stop = () => {}, recording = false, why = '', left = false, hearing: LiveHearing | null = null; const pressed = new Promise<void>(r => { stop = r; });
      // The recording itself is ended by the page. A service with its own microphone gives it back here; so does a start that is not done yet.
      talk = { stop: () => { if (!hearing) halt.abort(); stop(); }, leave: () => { if (recording) return; left = true; hearing?.cancel(); halt.abort(); stop(); } }; buttons(); clear(); note.textContent = ''; liveNote.textContent = 'Getting ready…'; liveWords.textContent = '';
      try {
        const { names, language } = lab.inputs(), l = await safely(() => t.live!({ names, language }, showWords, { signal: halt.signal })); if (!l.ok) { liveNote.textContent = say(l.code); return; } hearing = l.hearing; if (halt.signal.aborted) { hearing.cancel(); liveNote.textContent = say('STOPPED'); return; }
        if (own) { liveNote.textContent = 'Talk now. This talk is not being recorded.'; await pressed; if (left) { liveNote.textContent = say('STOPPED'); return; } const r = await hearing.finish(); hearing = null; mayChange.hidden = true; if (r.ok) liveWords.textContent = r.text; liveNote.textContent = r.ok ? speed(r) : say(r.code); return; }
        const k = await safely(() => lab.record(null, { piece: p => hearing?.feed(p), level: x => { level.value = x; }, ended: x => { why = ENDED[x] ?? (x in LAB_ERRORS ? say(x as LabError) : ''); stop(); } })); if (!k.ok) { hearing.cancel(); liveNote.textContent = say(k.code); return; }
        recording = true; level.hidden = false; liveNote.textContent = 'Talk now.'; await pressed; level.hidden = true; liveNote.textContent = 'Finishing…'; await k.recording.stop(); const live = await hearing.finish(); hearing = null; await keep(k.id, t.option.id, live, true);
        running = new AbortController(); buttons(); const other = secondId(), again = (await compare(k.id, [t.option.id, ...(other ? [other] : [])], running)).get(t.option.id);
        const d = differences(live.ok ? live.text : '', again?.ok ? again.text : ''), side = (label: string, r: Result<Transcript> | undefined, words: Bit[]) => el('section', { className: 'card', aria: { 'aria-label': label } }, el('h3', {}, label), el('p', {}, ...(!r?.ok ? [say(r?.code ?? 'PROVIDER')] : live.ok && again?.ok ? bits(words) : [r.text])));
        liveWords.textContent = ''; mayChange.hidden = true; pair.replaceChildren(side('While talking', live, d.left), side('Final', again, d.right), ...(live.ok && again?.ok ? [line('Underlined words differ.')] : [])); liveNote.textContent = [why, live.ok ? speed(live) : say(live.code)].filter(Boolean).join(' ');
      } catch { hearing?.cancel(); liveNote.textContent = say('PROVIDER'); } finally { talk = running = null; level.hidden = true; await paintRecordings(); void load(); }
    };
    const speed = (r: Transcript) => `${r.firstMs === null ? 'Time to the first word: not known' : `First word after ${seconds(r.firstMs)}`}. ${r.lagMs === null ? 'This engine does not say how far it was behind' : `Usually ${seconds(r.lagMs)} behind`}.`;
    host.addEventListener('leave', () => talk?.leave());
    refresh = () => { /* the part that records, while there is still a connection */ void prepare(); if (!running && !talk) void load(); void paintRecordings(); }; let online = lab.online(); lab.changed(() => { const back = lab.online() && !online; online = lab.online(); /* An engine or the cloud was missing for want of a connection. */ if (back && !running && !talk) void load(); if (!running && !talk) { void paintRecordings(); paintSecond(); } rows.forEach(r => r.paint()); }); refresh();
  } };
}
export const liveTab: Tab = wordsTab(allEngines);
