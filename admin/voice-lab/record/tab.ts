// Tab a, Recording: choose a recorder, record, hear it again, read how good it is, compare the recorders (ORDER.md section 3a). The microphone itself is Lab.record (lab.ts).
import { LAB, LAB_ERRORS, type LabError, type Recording } from '../../../supabase/functions/_shared/voice-lab/contract.ts';
import type { DeviceStore } from '../store.ts';
import type { KeptRecording, Lab, Tab } from '../tab.ts';
import { add, button, card, clock, el, player, SOUND, statusLabel, style, sure, when } from '../ui.ts';
import { cutOff, keepCut, noRoom } from './cut.ts';
import { FILE, keepSamples, samplesOfFile } from './file.ts';
import type { LabRecorder } from './kind.ts';
import { recorders } from './list.ts';
import { prepare } from './microphone.ts';
import { advice, type Advice } from './quality.ts';
import { report, verdict } from './report.ts';

const FULL = clock(LAB.seconds), TOO_LONG = 'This file is longer than 3 minutes. Take a shorter one. Nothing was cut and nothing was kept.', OTHER_WAY = 'You can also choose “Use a sound file”.';
const CLOSER: Record<Advice, string> = { '': '', quiet: 'Come closer. It is too quiet.', noisy: 'Come closer. It is too noisy around you.' };
const ENDED: Partial<Record<string, string>> = { taken: 'The recording ended: a call or a pulled headset took the microphone. What you said until then is kept.', 'full-length': '3 minutes are full, so the recording stopped by itself. All of it is kept.', left: 'The recording stopped because you left this tab. What you said is kept.', NO_ROOM: `${LAB_ERRORS.NO_ROOM.say} What was saved stays.` };
const nameOf = (id: string) => (id === FILE ? 'Sound file' : recorders.find(r => r.option.id === id)?.option.name ?? id);
const CSS = `.recorder{display:grid;grid-template-columns:auto 1fr;gap:2px 12px;align-items:center;padding:10px 0;min-height:44px;border-top:1px solid var(--line);font-weight:400;font-size:16px;cursor:pointer}.recorder:first-of-type{border-top:0}.recorder>div{display:flex;gap:8px;flex-wrap:wrap;align-items:baseline}.recorder>span{grid-column:2}.choose{border:0;padding:0;margin:0 0 10px}p+.choose{margin-top:12px}[hidden]+.choose{margin-top:0}.choose legend{font-weight:700;font-size:17px;padding:0}
.live{display:grid;gap:10px;margin:10px 0 0}.live meter{width:100%;height:22px}.clock{font-size:26px;font-weight:700;font-variant-numeric:tabular-nums}.closer{font-weight:700;color:var(--warn);min-height:1.5em}.go{min-width:132px}.report{margin:0;display:grid;gap:4px 16px;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr))}.report dt{margin:4px 0 0}.panelstack>*+*{margin-top:12px}.panelstack details.card{padding:6px 14px}.panelstack details.card[open]{padding-bottom:14px}.kept{scroll-margin-top:70px}.kept .row,.kept [data-player],.cmp>*+*{margin-top:8px}.fold>summary{min-height:44px;padding:9px 0;cursor:pointer;font-weight:700;font-size:17px}.kept .fold>summary{font-size:15px}`;
/** Said by its player, started by hand; `free` gives the memory back. */
type Playing = { free(): void; pause(): void };

function mount(host: HTMLElement, lab: Lab): void {
  style(CSS); void prepare(); const store = lab.store as DeviceStore; host.classList.add('panelstack');
  /* ---------- what runs ---------- */
  let busy = false, running: Recording | null = null, paused = false, watch = advice(), origin: HTMLButtonElement | null = null; const starters = new Set<HTMLButtonElement>(), playing = new Map<string, Playing>();
  /** What the starter wants to know once Stop has stored everything. */ let after: (() => Promise<void>) | null = null;
  const state = el('span', '', 'm'), time = el('span', '', 'clock'), meter = el('meter'), closer = el('p', '', 'closer'); state.setAttribute('role', 'status'); closer.setAttribute('role', 'status'); time.dataset.testid = 'clock'; meter.min = 0; meter.max = 1; meter.setAttribute('aria-label', 'How loud');
  const stopB = button('Stop', () => { void stop(); }), pauseB = button('Pause', hold, true), live = add(el('div', null, 'live'), add(el('div', null, 'row'), time, state), meter, closer, add(el('div', null, 'row'), stopB, pauseB)); stopB.classList.add('go');
  const setTime = () => { const s = running?.seconds() ?? 0; time.dataset.seconds = String(s); const t = `${clock(s)} of ${FULL}`; if (time.textContent !== t) time.textContent = t; };
  /** Only a new word is written, so a screen reader hears it once and not ten times a second. */ const put = (e: HTMLElement, t: string) => { if (e.textContent !== t) e.textContent = t; };
  const lockUp = () => { for (const b of starters) b.disabled = busy; for (const r of host.querySelectorAll<HTMLInputElement>('input[name=recorder]')) r.disabled = busy || r.dataset.no === '1'; fileB.disabled = busy; };
  function hold() { if (!running) return; paused = !paused; if (paused) running.pause(); else { watch = advice(); running.resume(); } put(closer, ''); meter.value = 0; pauseB.textContent = paused ? 'Go on' : 'Pause'; put(state, paused ? 'Paused' : 'Recording'); }
  const quiet = () => { for (const p of playing.values()) p.pause(); };
  function finished() { if (!busy) return; const had = live.contains(document.activeElement) || document.activeElement === document.body; busy = false; running = null; live.remove(); lockUp(); if (origin) { origin.hidden = false; if (had && host.offsetParent) origin.focus(); } }
  async function stop() { const r = running; if (!r) return; running = null; stopB.setAttribute('aria-disabled', 'true'); put(state, 'Saving…'); const s = await r.stop().catch(e => { console.error(e); return null; }); finished(); if (s && !s.seconds) lab.say('No sound came from the microphone, so nothing was kept.'); await draw(); await after?.(); }
  /** Starts one recording at `from`; its controls stand in that button's place until it ends. `done`: its id, or why there is none. */
  async function begin(recorder: string, from: HTMLButtonElement, done?: (id: string | null, why?: LabError) => void) {
    if (busy) return; busy = true; origin = from; paused = false; watch = advice(); quiet(); lab.say(''); let id = '', over = false; pauseB.textContent = 'Pause'; put(closer, ''); meter.value = 0; stopB.removeAttribute('aria-disabled');
    const a = await lab.record(recorder, {
      level(l) { if (paused || !running) return; const s = running.seconds(); setTime(); meter.value = l; put(closer, CLOSER[watch(l, s)]); },
      ended(why) { over = true; finished(); void (async () => { const kept = await store.get('recordings', id); lab.say(!kept && why !== 'NO_ROOM' ? 'The recording ended before any sound came, so nothing was kept.' : ENDED[why] ?? LAB_ERRORS[why as LabError].say); await draw(); done?.(kept?.whole ? id : null); })(); },
    }).catch(e => { console.error(e); return { ok: false as const, code: 'NOT_HERE' as const }; });
    if (!a.ok) { finished(); lockUp(); if (host.offsetParent) from.focus(); if (a.code !== 'STOPPED') { if (!done) lab.say(`${LAB_ERRORS[a.code].say} ${OTHER_WAY}`); done?.(null, a.code); } return; }
    id = a.id; if (over) return; running = a.recording; from.hidden = true; from.after(live); setTime(); put(state, 'Recording'); lockUp(); stopB.focus(); after = async () => { const kept = await store.get('recordings', id); done?.(kept?.whole ? id : null); };
  }

  /* ---------- choose and record ---------- */
  const intro = el('p', 'Choose a recorder, press Record and say two or three sentences about an invented class. Or take a sound file from this device.'), choose = add(el('fieldset', null, 'choose'), el('legend', 'Recorder')), recordB = button('Record', () => { void begin(chosen(), recordB); }); recordB.classList.add('go'); starters.add(recordB);
  const chosen = () => host.querySelector<HTMLInputElement>('input[name=recorder]:checked')?.value ?? 'standard';
  const file = el('input'), fileB = button('Use a sound file', () => file.click(), true); file.type = 'file'; file.accept = 'audio/*,video/*,.wav,.mp3,.m4a,.aac,.ogg,.flac,.webm'; file.hidden = true; file.setAttribute('aria-label', 'Sound file');
  file.onchange = () => { const f = file.files?.[0]; file.value = ''; if (f) void take(f); };
  async function take(f: File) {
    if (busy) return; busy = true; const had = document.activeElement === fileB; lockUp(); lab.say('Reading the file…', true); let text = '', id = '';
    try { const s = await samplesOfFile(f), kept = s.ok && s.samples.length ? await keepSamples(store, s.samples) : s.ok ? { ok: false as const, code: 'NOT_SOUND' as const } : s; if (kept.ok) id = kept.row.id; else text = kept.code === 'TOO_LONG' ? TOO_LONG : LAB_ERRORS[kept.code].say; } catch (e) { console.error(e); text = 'This file could not be kept on this device.'; }
    busy = false; lockUp(); if (had) fileB.focus(); if (id) lab.use({ recording: id }); lab.say(text); await draw();
  }
  const line = (r: LabRecorder) => { const i = el('input'); i.type = 'radio'; i.name = 'recorder'; i.value = r.option.id; i.setAttribute('aria-label', r.option.name); i.onchange = () => lab.choose({ recorder: r.option.id }); const does = el('span', r.does); does.dataset.testid = 'does'; const head = add(el('div'), el('b', r.option.name)), why = el('span', '', 'err'), facts = el('span', `${SOUND[r.option.sound]} · ${r.option.cost} · ${r.option.limit}`, 'm');
    does.id = `rec-${r.option.id}-does`; why.id = `rec-${r.option.id}-why`; facts.id = `rec-${r.option.id}-facts`; i.setAttribute('aria-describedby', `${does.id} ${why.id} ${facts.id}`); void r.status().then(s => { add(head, statusLabel(s)); why.textContent = s.why; if (s.state !== 'ready') { i.dataset.no = '1'; i.disabled = true; if (i.checked) { const other = host.querySelector<HTMLInputElement>('input[name=recorder]:not([data-no])'); if (other) other.checked = true; } } }); return add(el('label', null, 'recorder'), i, head, does, why, facts); };
  const wish = lab.choice().recorder; add(choose, ...recorders.map(line)); for (const i of choose.querySelectorAll('input')) i.checked = i.value === (recorders.some(r => r.option.id === wish) ? wish : 'standard');

  /* ---------- the recordings ---------- */
  const cuts = el('div'), list = el('div', null, 'stack'), none = el('p', 'Nothing is recorded yet.', 'm'), shown = new Map<string, { box: HTMLElement; mark(use: boolean): void }>(), title = el('h2', 'My recordings'); title.tabIndex = -1;
  const drop = (key: string) => { playing.get(key)?.free(); playing.delete(key); };
  async function play(id: string, place: HTMLElement, name: string, start: boolean) { drop(place.dataset.player ??= crypto.randomUUID()); const p = player(await store.sound(id), name); p.audio.tabIndex = 0; place.textContent = ''; add(place, p.audio); playing.set(place.dataset.player, { free: p.free, pause: () => p.audio.pause() }); p.audio.onplay = () => { for (const [k, o] of playing) if (k !== place.dataset.player) o.pause(); }; if (start) { p.audio.focus(); await p.audio.play().catch(() => undefined); } }
  async function remove(id: string, box: HTMLElement) { if (!sure('Delete this recording, with its transcripts and feedback, from this device?')) return; const next = (box.nextElementSibling ?? box.previousElementSibling) as HTMLElement | null; for (const p of box.querySelectorAll<HTMLElement>('[data-player]')) drop(p.dataset.player!); await store.remove('recordings', id); await draw(); (next?.isConnected ? next : title).focus(); }
  const about = (r: KeptRecording) => `${nameOf(r.recorder)}, ${when(r.at)}`;
  function recordingCard(r: KeptRecording, open: boolean) {
    const box = card(null), place = el('div'), used = el('span', '✓ In use', 'tag'), useB = button('Use this one', () => { lab.use({ recording: r.id }); }, true), playB = button('Play', () => { void play(r.id, place, `Recording of ${about(r)}`, true).then(() => { playB.hidden = true; }); }), q = r.quality, fold = el('details', null, 'fold');
    box.classList.add('kept'); box.dataset.recording = r.id; box.tabIndex = -1; box.setAttribute('aria-label', `Recording: ${about(r)}`); used.dataset.state = 'ready'; add(box, add(el('header'), el('h3', nameOf(r.recorder)), el('span', `${when(r.at)}${q ? ` · ${clock(q.seconds)}` : ''}`, 'm'), used), q && el('p', verdict(q)), place, add(el('div', null, 'row'), playB, useB, button('Delete', () => { void remove(r.id, box); }, true)));
    for (const b of box.querySelectorAll('button')) b.setAttribute('aria-description', about(r)); if (q) { fold.open = open; add(box, add(fold, el('summary', 'Quality report'), report(q, r.recorder === FILE))); }
    return { box, mark(use: boolean) { used.hidden = !use; if (use && document.activeElement === useB) playB.hidden ? box.focus() : playB.focus(); useB.hidden = use; } };
  }
  let drawing: Promise<void> = Promise.resolve(), first = true;
  const draw = () => drawing = drawing.then(async () => {
    const rows = (await store.all('recordings')).filter(r => r.whole), use = lab.recording()?.id; for (const [id, c] of shown) if (!rows.some(r => r.id === id)) { for (const p of c.box.querySelectorAll<HTMLElement>('[data-player]')) drop(p.dataset.player!); c.box.remove(); shown.delete(id); }
    rows.forEach((r, i) => { let c = shown.get(r.id); if (!c) { c = recordingCard(r, i === 0 || !first); shown.set(r.id, c); } if (list.children[i] !== c.box) list.insertBefore(c.box, list.children[i] ?? null); c.mark(r.id === use); }); first = false; none.hidden = !!rows.length; intro.hidden = !!rows.length;
    const cut = await cutOff(store); cuts.hidden = !cut.length; const same = cut.map(c => c.row.id).join(); if (cuts.dataset.now === same) return; cuts.dataset.now = same; for (const p of cuts.querySelectorAll<HTMLElement>('[data-player]')) drop(p.dataset.player!); cuts.textContent = '';
    for (const { row, seconds } of cut) {
      const place = el('div'), box = card('This recording was cut off', el('p', `${about(row)}: ${clock(seconds)} are still here. At the end up to 2 seconds may be missing.`), place); box.dataset.cut = row.id; box.classList.add('kept');
      const keep = async () => { try { await keepCut(store, row); } catch (e) { console.error(e); lab.say(noRoom(e) ? LAB_ERRORS.NO_ROOM.say : 'It could not be kept just now. Try again.'); return; } lab.use({ recording: row.id }); await draw(); shown.get(row.id)?.box.focus(); };
      add(cuts, add(box, add(el('div', null, 'row'), button('Keep it', () => { void keep(); }), button('Play', () => { void play(row.id, place, 'Recording that was cut off', true); }, true), button('Delete', () => { void remove(row.id, box); }, true))));
    }
  }).catch(e => { console.error(e); });

  /* ---------- compare ---------- */
  const grid = el('div', null, 'grid');
  for (const r of recorders) {
    const place = el('div'), said = el('p', '', 'm'), box = card(r.option.name); said.setAttribute('role', 'status'); box.dataset.compare = r.option.id; box.classList.add('cmp');
    const go = button(`Record with ${r.option.name}`, () => { put(said, ''); void begin(r.option.id, go, (id, why) => { void (async () => { if (!id) { put(said, `This one did not work: ${why ? LAB_ERRORS[why].say : 'no sound came.'} The others go on.`); return; } const row = await store.get('recordings', id); await play(id, place, `${r.option.name}, for comparing`, false); put(said, row?.quality ? verdict(row.quality) : ''); })(); }); }, true); starters.add(go);
    void r.status().then(s => { if (s.state !== 'ready') { starters.delete(go); go.disabled = true; put(said, s.why); } }); add(grid, add(box, place, said, go));
  }
  const compare = add(el('details', null, 'card fold'), el('summary', 'Compare recorders'), add(el('div', null, 'stack'), el('p', 'Say the same sentence with each one, then hear them side by side. For example: “Mira was brave today. Kabir held his balance for ten seconds.”'), grid));

  add(host, cuts, add(card(null), intro, choose, recordB), add(el('div', null, 'row'), fileB, el('span', 'WAV, M4A or MP3, up to 3 minutes. It is kept on this device. It leaves only when you run an engine that says so.', 'm'), file), compare, title, none, list); cuts.hidden = true;
  host.addEventListener('leave', quiet); lab.changed(() => { void draw(); }); redraw = () => { void prepare(); void draw(); }; void draw();
}
let redraw = () => {};
export const recordTab: Tab = { id: 'record', name: 'Recording', mount, show: () => redraw() };
