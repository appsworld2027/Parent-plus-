// Tab b, live transcript: the engines and what they need, words while someone talks, and one recording through several engines side by side. All words are put in as text, never as HTML.
import { LAB, LAB_ERRORS, type LabError, type LiveHearing, type Recorder, type Result, type RecordInput, type Status, type Transcriber, type Transcript } from '../../../supabase/functions/_shared/voice-lab/contract.ts';
import type { Kept, KeptRecording, KeptTranscript, Lab, Tab } from '../tab.ts';
import { allEngines } from './list.ts';
import { differences, measure, samplesOf, unheard, type Bit } from './score.ts';
import { megabytes } from './shruti.ts';

/** Records and stores like the Recording tab, and hands the sound on for live words. Owner: record/ (B1). */
export type Keep = (lab: Lab, recorder: Recorder, on: { heard?: RecordInput['piece']; level?(loud: number): void; ended?(): void }, signal: AbortSignal) => Promise<Result<{ recording: string; stop(): Promise<KeptRecording>; cancel(): void }>>;
type Parts = { engines: typeof allEngines; recorders: Recorder[]; /** Null until the Recording tab gives it: then live words are not offered. */ keep: Keep | null };
type Shown = { transcriber: Transcriber; status: Status };

const LOOK = `.hear ul{list-style:none;padding:0}.hear li,.hear article{border:1px solid #8888;border-radius:8px;padding:8px 12px;margin:8px 0;overflow-wrap:anywhere}.hear .answers{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr))}.hear p{margin:4px 0}.hear textarea,.hear select,.hear progress{width:100%;box-sizing:border-box;font:inherit}.hear button,.hear select{min-height:44px}.hear mark{background:#ffe9a8;color:#000;text-decoration:underline;text-decoration-thickness:2px}.hear fieldset{border:0;padding:0;margin:8px 0;min-width:0}.hear fieldset label{display:block;padding:8px 0}`;
const STATE: Record<Status['state'], string> = { ready: 'Ready', 'needs-download': 'Needs download', 'needs-key': 'Needs key', 'not-on-this-phone': 'Not on this phone' }, SOUND = { stays: 'Sound stays on this phone', leaves: 'Sound leaves this phone', 'may-leave': 'Sound may leave this phone' };
function el<K extends keyof HTMLElementTagNameMap>(tag: K, more: Partial<HTMLElementTagNameMap[K]> & { aria?: Record<string, string> } = {}, ...inside: (Node | string)[]): HTMLElementTagNameMap[K] {
  const { aria, ...own } = more, e = Object.assign(document.createElement(tag), own); for (const [k, v] of Object.entries(aria ?? {})) e.setAttribute(k, v); e.append(...inside); return e;
}
const line = (text: string) => el('p', {}, text), seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`, say = (code: LabError) => LAB_ERRORS[code].say, bits = (l: Bit[]) => l.flatMap(b => [b.same ? b.text : el('mark', {}, b.text), ' ']);
/** An engine that breaks is a failed run, never a broken page. */
const safely = async <T>(go: () => Promise<Result<T>>): Promise<Result<T>> => { try { return await go(); } catch { return { ok: false, code: 'PROVIDER' }; } };
const SILENCE = (() => { const b = new Uint8Array(44 + 3200), v = new DataView(b.buffer); [...'RIFF    WAVEfmt '].forEach((c, i) => { b[i] = c.charCodeAt(0); }); v.setUint32(4, 36 + 3200, true); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, LAB.rate, true); v.setUint32(28, LAB.rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); [...'data'].forEach((c, i) => { b[36 + i] = c.charCodeAt(0); }); v.setUint32(40, 3200, true); return b; })();

export function wordsTab(parts: Parts): Tab {
  let refresh = () => {};
  return { id: 'live', name: 'Live transcript', show: () => refresh(), mount(host, lab) {
    let shown: Shown[] = [], recordings: KeptRecording[] = [], running: AbortController | null = null, talk: { stop(): void } | null = null; const rows = new Map<string, { row: KeptTranscript; paint(): void }>();
    const keepRow = (recording: string, engine: string, result: Result<Transcript>, live = false): KeptTranscript => ({ live, id: crypto.randomUUID(), at: new Date().toISOString(), recording, engine, result, truth: truth.value.trim() || null, corrected: null, changed: 0, marked: [], is: null, note: '' });
    const store = async (row: KeptTranscript) => { try { await lab.store.put('transcripts', row); } catch { note.textContent = say('NO_ROOM'); } };

    const list = el('ul'), missing = el('p', { aria: { role: 'status' } }), note = el('p', { aria: { role: 'status' } });
    /* words while talking */
    const liveEngine = el('select', { id: 'hear-live' }), warn = line(''), start = el('button', { type: 'button' }, 'Start talking'), stopTalk = el('button', { type: 'button', hidden: true }, 'Stop'), liveWords = el('p'), liveNote = el('p', { aria: { role: 'status' } }), pair = el('div', { className: 'answers' }); liveWords.dataset.testid = 'live-words';
    /* one recording, several engines */
    const which = el('select', { id: 'hear-recording' }), choices = el('fieldset', { aria: { role: 'group', 'aria-label': 'Engines to compare' } }), run = el('button', { type: 'button' }, 'Run all'), stopAll = el('button', { type: 'button', hidden: true }, 'Stop all'), truth = el('textarea', { id: 'hear-truth', rows: 3 }), none = line('No recording yet. Make one in the Recording tab or talk above.'), answers = el('div', { className: 'answers' });
    host.replaceChildren(el('div', { className: 'hear' }, el('style', {}, LOOK),
      el('h2', {}, 'Engines'), missing, list,
      el('h2', {}, 'Words while you talk'), el('label', { htmlFor: 'hear-live' }, 'Engine for live words'), liveEngine, warn, start, stopTalk, liveNote, liveWords, pair,
      el('h2', {}, 'One recording, several engines'), none, el('label', { htmlFor: 'hear-recording' }, 'Recording'), which, choices, run, stopAll, note,
      el('label', { htmlFor: 'hear-truth' }, 'What was really said'), truth, line('Type it to see wrong words. The same sound in another spelling or other letters counts as right.'), answers));

    const buttons = () => { const live = shown.find(s => s.transcriber.option.id === liveEngine.value); run.disabled = !!running || !!talk || !recordings.length; /* Start buttons stay where they are, so a second tap never lands on Stop. */ stopAll.hidden = !running; start.disabled = !!talk || !!running || !parts.keep || !live; stopTalk.hidden = !talk; none.hidden = !!recordings.length;
      warn.textContent = !parts.keep ? 'Live words come with the Recording tab.' : !live ? 'No engine can write live words here yet. Download Shruti first.' : live.transcriber.option.sound === 'stays' ? `${SOUND.stays}.` : `${SOUND[live.transcriber.option.sound]}: ${live.transcriber.option.name} decides where it is turned into words. Recording at the same time may fail.`; };
    const card = ({ transcriber: t, status }: Shown): HTMLElement => {
      const o = t.option, name = el('h3', { id: `hear-${o.id}` }, o.name), left = o.service && lab.left()?.[o.service], c = el('li', { aria: { 'aria-labelledby': name.id } }, name, line(`${STATE[status.state]}${status.why ? `. ${status.why}` : ''}`), line(`${SOUND[o.sound]}. ${o.cost}. ${o.limit}`));
      if (typeof left === 'number') c.append(line(`${left} of ${LAB.usesPerDay} left today`)); c.append(line(o.live ? 'Writes words while you talk.' : 'Words come after Stop.'), line(o.scoreTrusted ? 'Says how sure it is of each word. Not measured by us yet.' : 'Its own sureness is not trusted.'));
      if (status.state === 'needs-download') {
        const b = el('button', { type: 'button' }, `Download ${megabytes(o.download ?? 0)}`), stop = el('button', { type: 'button', hidden: true }, 'Stop download'), bar = el('progress', { max: 1, value: 0, hidden: true, aria: { 'aria-label': `Download of ${o.name}` } }), told = el('p', { aria: { role: 'status' } });
        b.onclick = async () => {
          if (b.disabled) return; const halt = new AbortController(); stop.onclick = () => halt.abort(); b.disabled = true; bar.hidden = stop.hidden = false; told.textContent = '';
          // A moment of silence makes the engine fetch its model; that it hears nothing in it is the good end.
          const r = await safely(() => t.run({ sound: SILENCE, language: 'auto', names: [] }, { signal: halt.signal, progress: p => { bar.value = p; } })); bar.hidden = stop.hidden = true; b.disabled = false; if (r.ok || r.code === 'NO_SPEECH') await load(); else told.textContent = say(r.code);
        }; c.append(b, stop, bar, told);
      }
      return c;
    };
    const options = (s: HTMLSelectElement, all: [string, string][]) => { const now = s.value; s.replaceChildren(...all.map(([value, text]) => el('option', { value }, text))); if (all.some(([v]) => v === now)) s.value = now; };
    const paintRecordings = async () => { try { recordings = (await lab.store.all('recordings')).filter(r => r.whole); } catch { recordings = []; } options(which, recordings.map((r: Kept) => [r.id, new Date(r.at).toLocaleString()])); buttons(); };
    const load = async () => {
      const all = await parts.engines(lab); shown = await Promise.all(all.list.map(async transcriber => ({ transcriber, status: await transcriber.status() }))); missing.textContent = all.cloud ? `The cloud engines are missing: ${say(all.cloud.code)}` : ''; list.replaceChildren(...shown.map(card));
      options(liveEngine, shown.filter(s => s.transcriber.option.live && s.status.state === 'ready').map(s => [s.transcriber.option.id, s.transcriber.option.name]));
      const before = new Map([...choices.querySelectorAll('input')].map(i => [i.value, i.checked])); choices.replaceChildren(...shown.map(({ transcriber: t, status }) => { const can = status.state === 'ready' && t.option.place !== 'browser'; return el('label', {}, el('input', { type: 'checkbox', value: t.option.id, disabled: !can, checked: can && (before.get(t.option.id) ?? true) }), ` ${t.option.name}${can ? '' : ` (${t.option.place === 'browser' ? 'microphone only, cannot hear a recording' : STATE[status.state].toLowerCase()})`}`); })); buttons();
    };

    const numbers = (r: Transcript): string[] => { const m = measure(truth.value, r.text, lab.inputs().names); return m ? [`${m.percent}% wrong words (${m.wrong} of ${m.words})`, ...(m.names ? [`Names right: ${m.names.right} of ${m.names.said}`] : []), `Words nobody said: ${m.invented.join(', ') || 'none'}`] : []; };
    const column = (t: Transcriber, recording: string, sound: Uint8Array, halt: AbortController) => {
      const o = t.option, name = el('h3', { id: `hear-a-${o.id}` }, o.name), body = el('div', { aria: { role: 'status' } }, line('Listening…')), a = el('article', { aria: { 'aria-labelledby': name.id } }, name, body);
      const go = async () => {
        const r = await safely(() => t.run({ sound, language: lab.inputs().language, names: lab.inputs().names }, { signal: halt.signal, progress: p => { if (p < 1) body.replaceChildren(line(`Getting ready: ${Math.round(p * 100)}%`)); else body.replaceChildren(line('Listening…')); } })), row = keepRow(recording, o.id, r);
        const paint = () => { if (!r.ok) return body.replaceChildren(line(say(r.code))); const samples = samplesOf(sound), holes = samples ? unheard(samples, r.words) : []; body.replaceChildren(line(r.text), line(`Took ${seconds(r.ms)}`), ...numbers(r).map(line), ...holes.map(h => line(`There was sound but no word from second ${Math.round(h.from)} to ${Math.round(h.to)}.`))); };
        paint(); rows.set(row.id, { row, paint }); await store(row);
      }; return { a, go };
    };
    run.onclick = async () => {
      if (running || talk) return; const halt = (running = new AbortController()), recording = which.value, picked = [...choices.querySelectorAll('input')].filter(i => i.checked && !i.disabled).map(i => i.value), use = shown.filter(s => picked.includes(s.transcriber.option.id)); buttons(); note.textContent = use.length ? '' : 'Choose at least one engine.'; rows.clear(); answers.replaceChildren();
      try { if (use.length) { const sound = await lab.store.sound(recording), all = use.map(s => column(s.transcriber, recording, sound, halt)); answers.replaceChildren(...all.map(c => c.a)); await Promise.all(all.map(c => c.go())); } } catch { note.textContent = 'This recording could not be read.'; } finally { running = null; buttons(); void load(); }
    };
    stopAll.onclick = () => running?.abort(); which.onchange = () => { if (!running) { rows.clear(); answers.replaceChildren(); truth.value = ''; } };
    truth.oninput = () => rows.forEach(r => r.paint()); truth.onchange = () => { for (const r of rows.values()) { r.row = { ...r.row, truth: truth.value.trim() || null }; void store(r.row); } };

    liveEngine.onchange = buttons;
    start.onclick = async () => {
      const t = shown.find(s => s.transcriber.option.id === liveEngine.value)?.transcriber, keep = parts.keep; if (talk || running || !t?.live || !keep) return;
      const halt = new AbortController(); let stop = () => {}; const pressed = new Promise<void>(r => { stop = r; }); talk = { stop }; buttons(); liveNote.textContent = 'Getting ready…'; liveWords.textContent = ''; pair.replaceChildren(); let hearing: LiveHearing | null = null;
      try {
        const { names, language } = lab.inputs(), l = await safely(() => t.live!({ names, language }, w => { liveWords.textContent = w.text; }, { signal: halt.signal })); if (!l.ok) { liveNote.textContent = say(l.code); return; } hearing = l.hearing;
        const recorder = parts.recorders[0], k = recorder ? await safely(() => keep(lab, recorder, { heard: p => hearing?.feed(p), ended: stop }, halt.signal)) : null; if (!k?.ok && t.option.place !== 'browser') { liveNote.textContent = say(k ? k.code : 'NOT_HERE'); hearing.cancel(); return; }
        liveNote.textContent = k?.ok ? 'Talk now.' : 'Talk now. This talk is not being recorded.'; await pressed; liveNote.textContent = 'Finishing…'; const kept = k?.ok ? await k.stop() : null, live = await hearing.finish(); hearing = null; if (kept) await store(keepRow(kept.id, t.option.id, live, true)); if (!live.ok) { liveNote.textContent = say(live.code); return; }
        liveWords.textContent = ''; liveNote.textContent = `${live.firstMs === null ? 'Time to the first word: not known' : `First word after ${seconds(live.firstMs)}`}. ${live.lagMs === null ? 'This engine does not say how far it was behind' : `Usually ${seconds(live.lagMs)} behind`}.`;
        const again = kept && t.option.place !== 'browser' ? await safely(async () => t.run({ sound: await lab.store.sound(kept.id), names, language }, { signal: halt.signal })) : null; if (again && kept) await store(keepRow(kept.id, t.option.id, again));
        const d = differences(live.text, again?.ok ? again.text : live.text), side = (label: string, ...inside: (Node | string)[]) => el('section', { aria: { 'aria-label': label } }, el('h3', {}, label), el('p', {}, ...inside));
        pair.replaceChildren(side('While talking', ...bits(d.left)), side('Final', ...(again?.ok ? bits(d.right) : [again ? say(again.code) : 'This engine cannot hear the recording again, so its live words are its final words.'])), line('Underlined words differ.'));
      } catch { hearing?.cancel(); liveNote.textContent = say('PROVIDER'); } finally { talk = null; await paintRecordings(); }
    };
    stopTalk.onclick = () => talk?.stop();
    refresh = () => { if (!running && !talk) void load(); void paintRecordings(); }; lab.changed(() => { if (!running && !talk) void paintRecordings(); }); refresh();
  } };
}
export const liveTab: Tab = wordsTab({ engines: allEngines, recorders: [], keep: null });
