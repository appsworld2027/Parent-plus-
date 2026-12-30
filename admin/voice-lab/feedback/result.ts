// One run on the page: what the provider made of the words, what our checks took away, and exactly what was sent. Every word is set as text.
import { readyFor } from '../../../supabase/functions/_shared/voice-lab/check.ts';
import { DROPS, LAB_ERRORS, type Dropped, type FeedbackLine, type LabError, type Sent, type Withheld } from '../../../supabase/functions/_shared/voice-lab/contract.ts';
import type { KeptFeedback, Rating } from '../tab.ts';
import { add, el, field, newId, SERVICE_NAMES } from '../ui.ts';
import { fixedRules } from './rules.ts';
import { readAnswer, readBody } from './sent.ts';

export const LOOK = `.fb .after{margin-top:12px}.fb{display:grid;gap:14px}.fb>*{margin:0}.fb h4{font-size:15px;margin:12px 0 0}.fb h5{font-size:14px;margin:10px 0 2px;color:var(--mut)}.fb ul{list-style:none;padding:0;margin:4px 0}.fb li{margin:0 0 8px}.fb .q{color:var(--mut);font-size:14px;display:block}.fb .use{display:flex;align-items:center;gap:10px;min-height:44px;margin-top:6px}
.fb summary{min-height:44px;padding:10px 0;cursor:pointer;font-weight:600}.fb pre{white-space:pre-wrap;overflow-wrap:anywhere;max-height:320px;overflow:auto;margin:0;padding:10px;border:1px solid var(--line);border-radius:12px;background:#0f1a26;font:13px/1.5 ui-monospace,Menlo,monospace}.fb article:focus{outline:none}.fb ins{background:#163d2d;color:var(--ink);text-decoration:none}.fb del{background:#4a2323;color:var(--ink)}.fb textarea{max-height:420px}.fb .edit{display:grid;gap:12px;padding-bottom:12px}`;
export const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
/** A long text with its name above: it scrolls by itself, by finger and by keyboard. */
export function long(name: string, text: string): DocumentFragment { const p = el('pre', text); p.tabIndex = 0; p.setAttribute('role', 'region'); p.setAttribute('aria-label', name); return add(document.createDocumentFragment() as unknown as Element, el('h5', name), p) as unknown as DocumentFragment; }
function part(name: string, lines: HTMLElement[], none = 'Nothing.'): HTMLElement { const head = el('h4', name), s = el('section'); head.id = `fb-${newId()}`; s.setAttribute('aria-labelledby', head.id); return add(s, head, lines.length ? add(el('ul'), ...lines) : el('p', none, 'm')); }
const quoted = (t: string) => (t.trim() ? el('span', `“${t}”`, 'q') : null);
const PARTS: Record<Dropped['part'], string> = { coach: 'For the coach', parent: 'For parents', children: 'Each child', next: 'Next step', unsure: 'Not sure about' };
const WITHHELD: Record<Withheld['why'], string> = { SAFETY: 'It may be about harm, so a person must read it.', ORDER: 'It reads like an order to a machine, or in letters we cannot check.' };
const droppedLines = (list: readonly Dropped[]) => list.map(d => add(el('li'), d.text || '(empty line)', quoted(d.quote), el('span', `${PARTS[d.part]}. ${DROPS[d.why]}.`, 'q')));
const withheldLines = (list: readonly Withheld[]) => list.map(w => add(el('li'), `“${w.quote}”`, el('span', WITHHELD[w.why], 'q')));

/** After these our server had sent nothing on. For any other failure without a copy, the page cannot know. */
const NOTHING_LEFT: readonly LabError[] = ['METHOD', 'SIGN_IN', 'NOT_ADMIN', 'INVALID', 'NEEDS_KEY', 'LIMIT', 'NAME_IN_PROMPT', 'NOTHING_TO_SEND', 'UNAVAILABLE'];
function whySentIsEmpty({ engine, result: r }: KeptFeedback): string {
  if (engine === fixedRules.option.id) return 'Nothing was sent. The rules work on this phone.';
  return r.ok || r.sent || NOTHING_LEFT.includes(r.code) ? 'Nothing was sent to a service.' : 'Not known here: no copy came back from our server. The request may have reached the service.';
}
/** Read out of the text that left (sent.ts), never out of this page's own inputs. */
function request(s: Sent): Node[] {
  const read = readBody(s.body), answer = readAnswer(s.raw), json = (v: unknown) => JSON.stringify(v, null, 2);
  return [el('p', `${SERVICE_NAMES[s.service] ?? s.service}: ${s.method} ${s.url}`), el('p', `Time: ${seconds(s.ms)} · Size: ${s.bytes} bytes · ${s.status === null ? 'No answer came' : `Answer code: ${s.status}`}`), el('p', 'The key travels in a header and is never shown.', 'm'),
    ...(read ? [el('p', `Model: ${read.model}`), long('Instruction', read.instruction), ...(read.inputs ? [long('My inputs as they were sent', json(read.inputs))] : []), long('Transcript as it was sent', read.words), long('Answer form', json(read.form)), long('Settings', json(read.settings))] : []),
    long('Complete request', s.body), ...(answer === null ? [] : [long('Answer, easier to read', answer)]), s.raw ? long('Raw answer', s.raw) : el('p', 'There is no answer to show.')];
}
export function whatWasSent(row: KeptFeedback): HTMLElement {
  const box = el('details'), inside = el('div'), r = row.result; add(box, el('summary', 'See what was sent'), inside); let drawn = false;
  // Long texts are made only when somebody wants to read them.
  box.ontoggle = () => {
    if (drawn || !box.open) return; drawn = true; if (!row.sent.length) add(inside, el('p', whySentIsEmpty(row))); else add(inside, ...row.sent.flatMap(request));
    if (r.ok && row.sent.length && r.labels.length) add(inside, part('Who the labels are', r.labels.map(l => el('li', `${l.label} is ${l.name || 'somebody not on your list'} on this phone.`))));
    if (r.ok) add(inside, part('What our checks removed', [...droppedLines(r.dropped), ...withheldLines(r.withheld)]));
  }; return box;
}
/** What a run gave, or why it gave nothing. */
export function outcome(row: KeptFeedback): Node[] {
  const { result: r, input } = row; if (!r.ok) {
    const back = readyFor(input.words, input.inputs).withheld, say = LAB_ERRORS[r.code]?.say ?? 'The service failed.'; return [el('p', r.words?.length ? `${say} ${r.words.join(', ')}` : say), ...(back.length ? [part('Kept back, not sent to an AI', withheldLines(back))] : [])];
  }
  const line = (l: FeedbackLine) => add(el('li'), l.child === null ? null : el('strong', `${input.inputs.names[l.child] ?? 'A child'}: `), l.text, quoted(l.quote));
  return [...(['coach', 'parent', 'children', 'next', 'unsure'] as const).map(p => part(PARTS[p], r[p].map(line))), ...(r.dropped.length ? [part('Dropped lines', droppedLines(r.dropped))] : []), ...(r.withheld.length ? [part('Kept back, not sent to an AI', withheldLines(r.withheld))] : [])];
}
/** Good, OK or Bad, and a note. `keep` gets what changed; `now` hands over a note that is still being typed. */
export function rating(row: KeptFeedback, keep: (part: Partial<Rating>) => void): { box: HTMLElement; now(): void } {
  const buttons = el('div', null, 'row'), names = [['good', 'Good'], ['ok', 'OK'], ['bad', 'Bad']] as const; let is = row.is, wait: ReturnType<typeof setTimeout> | null = null; buttons.setAttribute('role', 'group'); buttons.setAttribute('aria-label', 'My rating');
  const all = names.map(([value, name]) => { const b = el('button', name, 'pill'); b.type = 'button'; b.onclick = () => { is = is === value ? null : value; show(); keep({ is }); }; add(buttons, b); return [value, b] as const; }), show = () => { for (const [value, b] of all) b.setAttribute('aria-pressed', String(is === value)); }; show();
  const area = el('textarea'); area.rows = 2; area.value = row.note; const now = () => { if (wait === null) return; clearTimeout(wait); wait = null; keep({ note: area.value }); }; area.oninput = () => { if (wait !== null) clearTimeout(wait); wait = setTimeout(now, 600); }; area.onchange = now;
  return { box: add(el('div', null, 'stack'), el('h4', 'My rating'), buttons, field('Note', area, 'It stays on this phone.').box), now };
}
