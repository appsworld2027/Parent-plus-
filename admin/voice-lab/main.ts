// Starts the Voice lab page: signing in, the six tabs and what they share (Lab in tab.ts).
import client from '../../config/public-client.json';
import { LAB_ERRORS, SERVICES, type Left } from '../../supabase/functions/_shared/voice-lab/contract.ts';
import { createAsk } from './ask.ts';
import { doubtTab } from './doubt/tab.ts';
import { feedbackTab } from './feedback/tab.ts';
import { standBy, transcribers } from './hear/list.ts';
import { liveTab } from './hear/tab.ts';
import { mountInputs } from './inputs.ts';
import { recordFor } from './record/lab.ts';
import { recordTab } from './record/tab.ts';
import { resultsTab } from './results.ts';
import { reviewTab } from './review/tab.ts';
import { emptyDevice } from './runs.ts';
import { createSession, type Keep } from './session.ts';
import { openStore } from './store.ts';
import type { Lab, Tab } from './tab.ts';
import { add, choice, el, SERVICE_NAMES, when } from './ui.ts';
import { createUse } from './use.ts';

const TABS: readonly Tab[] = [recordTab, liveTab, reviewTab, doubtTab, feedbackTab, resultsTab({ wipe })], USES_TRANSCRIPT: readonly Tab['id'][] = ['review', 'doubt', 'feedback'];
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const nowhere: Keep = { getItem: () => null, setItem: () => undefined, removeItem: () => undefined }, place = (which: 'localStorage' | 'sessionStorage'): Keep => { try { return window[which]; } catch { return nowhere; } };
const session = createSession({ url: client.supabaseUrl, key: client.supabasePublishableKey, fetch: fetch.bind(window), keep: place('sessionStorage') }), using = createUse(place('localStorage'));
const device = openStore(), waiting: (() => void)[] = []; let left: Left | null = null, shownTab: Tab['id'] | null = null, turn = 0;
const mounted = new Set<Tab['id']>();

function say(text: string, good = false) { const m = $('msg'); m.hidden = !text; m.className = good ? 'ok' : ''; $('msgtext').textContent = text; }
/** Several changes at once are told once. */
let telling = false; const tell = () => { if (telling) return; telling = true; queueMicrotask(() => { telling = false; for (const t of waiting) try { t(); } catch (e) { console.error(e); } }); };

/* ---------- the recording and the transcript in use (use.ts) ---------- */
async function reread() { using.rows(...await Promise.all([device.all('recordings'), device.all('transcripts')])); drawPick(); }
function drawPick() {
  const box = $('pickbox'), all = using.list(); box.hidden = !all.length || !shownTab || !USES_TRANSCRIPT.includes(shownTab); if (!all.length) { box.textContent = ''; return; }
  const now = using.transcript()?.id ?? '', list = all.map(t => [t.id, `${when(using.madeAt(t))} · ${names.get(t.engine) ?? t.engine}${t.corrected !== null ? ' · corrected' : ''}`] as const);
  const s = choice(now ? list : [['', 'None yet for the recording in use'], ...list], now), old = document.getElementById('pick') as HTMLSelectElement | null;
  if (old && old.innerHTML === s.innerHTML) { old.value = now; return; } const had = document.activeElement === old && !!old;
  // A narrow phone cuts the picker's own text off; the screen reader has it from the picker already.
  const whole = el('p', list.find(([id]) => id === now)?.[1] ?? '', 'm'); whole.id = 'picktext'; whole.setAttribute('aria-hidden', 'true');
  s.id = 'pick'; s.onchange = () => { if (s.value) lab.use({ transcript: s.value }); }; box.textContent = ''; add(box, add(el('label', 'Transcript in use'), s), whole); if (had) s.focus();
}
/** Names of the engines as the founder knows them. */
const names = new Map<string, string>();

function showLeft(l: Left) { left = l; $('left').textContent = `Free requests left today: ${SERVICES.map(s => `${SERVICE_NAMES[s]} ${l[s]}`).join(' · ')}. A new day begins at 5:30 in the morning, India time.`; tell(); }
const online = () => navigator.onLine !== false, inputs = mountInputs($<HTMLDetailsElement>('inputs'), localStorage, tell);
const lab: Lab = {
  inputs: inputs.now, namesFault: inputs.namesFault, left: () => left, online, transcript: using.transcript, recording: using.recording, say, changed(then) { waiting.push(then); }, choose(part) { using.choose(part); tell(); }, choice: using.choice,
  use(what) { using.use(what); drawPick(); tell(); },
  record: (recorder, on) => record(recorder, on),
  ask: createAsk({ session, url: client.supabaseUrl, key: client.supabasePublishableKey, fetch: fetch.bind(window), online, left: showLeft }),
  store: { ...device, async put(table, row) { await device.put(table, row); await reread(); tell(); }, async change(table, id, to) { const row = await device.change(table, id, to); await reread(); tell(); return row; }, async remove(table, id) { await device.remove(table, id); await reread(); tell(); }, async clear() { await device.clear(); await reread(); tell(); } } as typeof device,
};
const record = recordFor(lab, lab.store as typeof device);
/** Delete all. The page then opens anew, so that no name, text or model stays in its memory or on the screen. */
const WIPED = 'cp-lab-wiped';
async function wipe(): Promise<string[]> {
  leave(); const left = await emptyDevice({ clear: () => device.clear(), caches: 'caches' in window ? caches : null, keep: localStorage, forget() { inputs.forget(); using.forget(); } });
  if (!left.length) { place('sessionStorage').setItem(WIPED, '1'); location.reload(); } return left;
}

/* ---------- tabs ---------- */
/** The tab is no longer seen. Whoever has a microphone open listens for "leave" on its host, or on the document, and gives it back. */
const leave = () => { if (shownTab) $(`panel-${shownTab}`).dispatchEvent(new Event('leave', { bubbles: true })); };
function show(id: Tab['id'], focus = false) {
  if (shownTab !== id) leave(); const again = shownTab === id; shownTab = id;
  for (const t of TABS) { const on = t.id === id, b = $(`tab-${t.id}`); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; $(`panel-${t.id}`).hidden = !on; }
  if (location.hash !== `#${id}`) history.replaceState(null, '', `#${id}`); drawPick(); if (focus) $(`tab-${id}`).focus(); const tab = TABS.find(t => t.id === id)!, host = $(`panel-${id}`);
  // One broken tab never takes the others with it.
  try { if (!mounted.has(id)) { mounted.add(id); tab.mount(host, lab); } else if (!again) tab.show?.(); } catch (e) { console.error(e); host.textContent = 'This part could not be opened. Reload the page. Your recordings are safe on this device.'; }
}
const fromAddress = (): Tab['id'] => TABS.find(t => `#${t.id}` === location.hash)?.id ?? 'record';
function drawTabs() {
  const list = $('tabs'), panels = $('panels'); list.textContent = ''; panels.textContent = ''; mounted.clear(); shownTab = null;
  for (const t of TABS) {
    const b = el('button', t.name, 'tab'); b.type = 'button'; b.id = `tab-${t.id}`; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', `panel-${t.id}`); b.onclick = () => show(t.id); add(list, b);
    const p = el('section'); p.id = `panel-${t.id}`; p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', b.id); p.hidden = true; add(panels, p);
  }
}
$('tabs').onkeydown = e => { const i = TABS.findIndex(t => t.id === shownTab), n = TABS.length, to = ({ ArrowRight: (i + 1) % n, ArrowDown: (i + 1) % n, ArrowLeft: (i + n - 1) % n, ArrowUp: (i + n - 1) % n, Home: 0, End: n - 1 } as Record<string, number>)[e.key]; if (to === undefined) return; e.preventDefault(); show(TABS[to].id, true); };
window.addEventListener('hashchange', () => { if (shownTab) show(fromAddress()); });
window.addEventListener('pagehide', leave); for (const e of ['online', 'offline']) window.addEventListener(e, tell);

/* ---------- signing in and out ---------- */
let opened = false;
const closed = (text = '') => { turn++; $('app').hidden = true; $('checking').hidden = true; $('in').hidden = false; $('inmsg').textContent = text; };
session.ended(() => { leave(); closed(`${LAB_ERRORS.SIGN_IN.say} Your recordings are still on this device.`); });
async function start() {
  if (!session.signedIn()) return closed(); const mine = ++turn; $('in').hidden = true; $('app').hidden = true; $('checking').hidden = false; $('again').hidden = true; $('checktext').textContent = 'One moment…';
  const ok = await session.admin(); if (mine !== turn) return;
  if (ok === 'no') { session.signOut(); return closed('This account is not an admin. Ask for it to be added.'); }
  if (ok === 'unknown') { $('checktext').textContent = 'We could not check whether you are an admin, so the page stays closed.'; $('again').hidden = false; return; }
  await reread().catch(() => say('This browser keeps nothing on the device, so recordings cannot be saved here. A private window does that. Open the page in a normal window.')); if (mine !== turn) return;
  $('checking').hidden = true; $('app').hidden = false; $('left').textContent ||= 'Free requests left today: not known yet.';
  // Signed in again in the middle: the tabs stand as they were.
  if (!opened) { opened = true; void standBy(); drawTabs(); show(fromAddress()); } const tidy = place('sessionStorage'); if (tidy.getItem(WIPED)) { tidy.removeItem(WIPED); say('Everything is deleted from this device.', true); $('tab-results').focus(); } void options();
}
async function options() { const a = await lab.ask('options', {}); if (!a.ok) { if (a.code !== 'SIGN_IN' && !left) $('left').textContent = `Free requests left today: not known. ${LAB_ERRORS[a.code].say}`; return; } for (const o of a.options) names.set(o.option.id, o.option.name); /* the engines on the phone too; the answer is here, so nothing is asked twice */ for (const t of await transcribers({ ...lab, ask: (async () => a) as unknown as Lab['ask'] })) names.set(t.option.id, t.option.name); drawPick(); tell(); }
$<HTMLFormElement>('in').onsubmit = e => { e.preventDefault(); const pw = $<HTMLInputElement>('pw'), go = $('go') as HTMLButtonElement; if (go.disabled) return; go.disabled = true; $('inmsg').textContent = ''; session.signIn($<HTMLInputElement>('em').value.trim(), pw.value).then(() => { pw.value = ''; return start(); }, (x: Error) => { $('inmsg').textContent = x.message; }).finally(() => { go.disabled = false; }); };
$('out').onclick = () => { leave(); session.signOut(); opened = false; shownTab = null; $('tabs').textContent = ''; $('panels').textContent = ''; say(''); closed('You are signed out. Recordings stay on this device until you delete them.'); };
$('again').onclick = () => { void start(); }; $('refresh').onclick = () => { void options(); }; $('msgx').onclick = () => say('');
void start();
