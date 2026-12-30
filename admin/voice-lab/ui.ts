// Small parts every tab uses, in the look of public/admin/voice.html. Every word from a service, a file or the store is set as text, never as HTML.
import type { LabService, Option, Status } from '../../supabase/functions/_shared/voice-lab/contract.ts';

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string | null, cls?: string): HTMLElementTagNameMap[K] { const e = document.createElement(tag); if (text !== undefined && text !== null) e.textContent = text; if (cls) e.className = cls; return e; }
export function add<T extends Element>(to: T, ...parts: (Node | string | null | undefined | false)[]): T { for (const p of parts) if (p) to.append(p); return to; }
/** `quiet`: the second choice beside a main button. */
export function button(text: string, onclick: () => void, quiet = false): HTMLButtonElement { const b = el('button', text, quiet ? 'btn q' : 'btn'); b.type = 'button'; b.onclick = onclick; return b; }
/** A box with a heading. */
export function card(title: string | null, ...parts: (Node | string | null | undefined | false)[]): HTMLElement { const c = el('article', null, 'card'); return add(c, title ? el('h3', title) : null, ...parts); }
/** A field with its name above and room for a fault below: `fault(text)` marks it and is read out, `fault('')` takes it away. */
export function field<T extends HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(name: string, input: T, hint = ''): { box: HTMLElement; input: T; fault(text: string): void } {
  const id = input.id ||= `f-${newId()}`, bad = el('span', '', 'err'); bad.id = `${id}-bad`; bad.setAttribute('role', 'alert'); const note = hint ? el('span', hint, 'm') : null; if (note) note.id = `${id}-note`; const label = el('label', name); label.htmlFor = id;
  const about = (t: string) => { const ids = [note?.id, t && bad.id].filter(Boolean).join(' '); if (ids) input.setAttribute('aria-describedby', ids); else input.removeAttribute('aria-describedby'); }; about('');
  return { box: add(el('div', null, 'field'), label, note, input, bad), input, fault(t) { bad.textContent = t; if (t) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid'); about(t); } };
}
export function choice(options: readonly (readonly [value: string, text: string])[], value?: string): HTMLSelectElement { const s = el('select'); for (const [v, t] of options) { const o = el('option', t); o.value = v; add(s, o); } if (value !== undefined) s.value = value; return s; }

export const SERVICE_NAMES: Record<LabService, string> = { cloudflare: 'Cloudflare', groq: 'Groq', sarvam: 'Sarvam' };
export const STATES: Record<Status['state'], string> = { ready: '✓ Ready', 'needs-download': '↓ Needs download', 'needs-key': '! Needs key', 'not-on-this-phone': '✕ Not on this phone' };
export const SOUND: Record<Option['sound'], string> = { stays: 'Sound stays on this phone', leaves: 'Sound leaves this phone', 'may-leave': 'Sound may leave this phone' };
/** Where the sound and the words go, one text for the tabs a, b and e (CONTRACT.md section 1). */
export const privacy = (o: Option): string => (o.kind !== 'feedback' ? SOUND[o.sound] : o.service ? 'Your words and your inputs go to our server. It hides the names before an AI is asked, and keeps nothing. The sound stays.' : 'Nothing leaves this phone.');
export const statusLabel = (s: Status): HTMLElement => { const t = el('span', STATES[s.state], 'tag'); t.dataset.state = s.state; return t; };
export const megabytes = (bytes: number): string => `${Math.max(1, Math.round(bytes / 1e6))} MB`;
/** One option as the founder reads it: name, state and why, where the sound goes, cost and limit (VL-B-01). `more`: buttons or a tick box of the tab. */
export function optionCard(o: Option, s: Status, ...more: (Node | null)[]): HTMLElement {
  const c = el('article', null, 'card option'); c.dataset.option = o.id; c.dataset.state = s.state;
  return add(c, add(el('header'), el('h3', o.name), statusLabel(s)), s.why ? el('p', s.why) : null, el('p', privacy(o)), el('p', [o.cost, o.limit, o.download && s.state === 'needs-download' ? `Download: ${megabytes(o.download)}` : '', o.mostSeconds ? `At most ${o.mostSeconds} seconds` : ''].filter(Boolean).join(' · '), 'm'), ...more);
}
/** A bar for a download or a long run, read out by name; `to(0.4)`. */
export function progress(name: string): { box: HTMLElement; to(part: number): void } { const p = el('progress'), t = el('span', '0%', 'm'); p.max = 100; p.value = 0; p.setAttribute('aria-label', name); return { box: add(el('div', null, 'row bar'), p, t), to(part) { const n = Math.round(Math.min(1, Math.max(0, part)) * 100); p.value = n; t.textContent = `${n}%`; } }; }
/** The browser's own player for a WAV. `free` gives the memory back. */
export function player(sound: Uint8Array, name: string): { audio: HTMLAudioElement; free(): void } { const url = URL.createObjectURL(new Blob([sound as Uint8Array<ArrayBuffer>], { type: 'audio/wav' })), a = el('audio'); a.controls = true; a.preload = 'metadata'; a.src = url; a.setAttribute('aria-label', name); return { audio: a, free() { a.pause(); a.removeAttribute('src'); URL.revokeObjectURL(url); } }; }
/** 0:07, 2:31. */
export const clock = (seconds: number): string => { const s = Math.max(0, Math.floor(seconds + 1e-6)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
/** 30 Dec, 14:05, in the time of this device. */
export const when = (iso: string): string => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const newId = (): string => crypto.randomUUID();
/** Asks once before something is deleted. */
export const sure = (question: string): boolean => window.confirm(question);
/** Rules for one tab only; the shared look stands in voice.html. */
export function style(css: string): void { add(document.head, el('style', css)); }
/** Gives a text to the person as a file. */
export function save(name: string, text: string, type = 'text/plain'): void { const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` })), a = el('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 10_000); }
