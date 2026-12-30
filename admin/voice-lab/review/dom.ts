// Small parts the tabs Review and Doubtful words share. Text always goes in as text: nothing here takes HTML.
type Child = Node | string | null | false | undefined;
type Attributes = Record<string, string | number | boolean | null | undefined | ((e: Event) => void)>;
/** `on…` is a listener, `value`, `checked` and `disabled` are set as properties, everything else is an attribute; null and false leave it out. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attributes: Attributes = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attributes)) if (typeof v === 'function') e.addEventListener(k.slice(2), v); else if (k === 'disabled') (e as HTMLButtonElement).disabled = !!v; else if (v !== null && v !== undefined && v !== false && k !== 'value') e.setAttribute(k, v === true ? '' : String(v));
  e.append(...children.filter((c): c is Node | string => !!c)); if ('value' in attributes && attributes.value !== null) (e as unknown as HTMLInputElement).value = String(attributes.value); return e;
}
/** Puts new parts in place; the focus, and the place in a text field, stay with the part of the same `data-k`. */
export function paint(host: HTMLElement, ...children: Child[]): void {
  const had = host.contains(document.activeElement) ? (document.activeElement as HTMLInputElement) : null, k = had?.dataset.k, field = had?.tagName === 'INPUT' && had.type === 'text' ? [had.selectionStart, had.selectionEnd] : null;
  host.replaceChildren(...children.filter((c): c is Node | string => !!c)); if (!k) return;
  const next = focusOn(host, k); if (next && field) (next as HTMLInputElement).setSelectionRange(field[0], field[1]);
}
export function focusOn(host: HTMLElement, k: string): HTMLElement | null { const e = host.querySelector<HTMLElement>(`[data-k="${CSS.escape(k)}"]`); e?.focus({ preventScroll: true }); e?.scrollIntoView({ block: 'nearest' }); return e; }
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const words = (n: number) => `${n} word${n === 1 ? '' : 's'}`;
/** The look of both tabs, in the colours of the page. */
export const LOOK = `
.rv{display:grid;gap:14px;grid-template-columns:minmax(0,1fr)}.rv [hidden]{display:none!important}.rv p,.rv h2,.rv h3{margin:0}.rv-m{color:var(--mut,#a9bccb);font-size:14px}.rv-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.rv button{min-height:44px;min-width:44px;max-width:100%;padding:8px 14px;border-radius:999px;border:1px solid var(--line,#2f4152);background:var(--card,#16222f);color:var(--ink,#eaf3fa);font:inherit;font-weight:600;cursor:pointer;overflow-wrap:anywhere}
.rv button[aria-pressed=true]{background:var(--acc,#8fe3c4);color:#10202b;border-color:transparent}.rv button.rv-main{background:var(--main,#3abeff);color:#04202e;border-color:transparent}.rv button[disabled]{opacity:.5;cursor:not-allowed}
.rv :focus-visible{outline:3px solid var(--main,#3abeff);outline-offset:2px}.rv input[type=text],.rv select{width:100%;min-height:44px;border:1px solid var(--line,#2f4152);background:#0f1a26;color:inherit;border-radius:12px;padding:9px 12px;font:inherit;font-size:16px}.rv input[type=range]{width:100%;height:44px;margin:0;accent-color:var(--main,#3abeff)}
.rv label{display:grid;gap:4px;font-weight:600;font-size:14px;min-width:0}.rv-card{border:1px solid var(--line,#2f4152);border-radius:18px;padding:12px;background:var(--card,#16222f);display:grid;gap:10px;grid-template-columns:minmax(0,1fr);overflow-wrap:anywhere}.rv-warn{border-color:var(--warn,#f2c26b)}
.rv-words{display:flex;flex-wrap:wrap;gap:2px}.rv button.rv-w{border-radius:8px;border-color:transparent;background:none;padding:4px 6px;font-weight:400;font-size:17px}.rv button.rv-w[aria-expanded=true]{border:2px solid var(--main,#3abeff)}.rv button.rv-w[aria-current=true]{background:var(--main,#3abeff);color:#04202e;font-weight:700}
.rv-doubt{text-decoration:underline dashed;text-decoration-thickness:2px;text-underline-offset:5px;text-decoration-color:var(--warn,#f2c26b)}.rv-noise{text-decoration-style:wavy}.rv-sign{color:var(--warn,#f2c26b);font-weight:700}.rv button[aria-current=true] .rv-sign{color:inherit}
.rv-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}.rv ol,.rv ul{list-style:none;margin:0;padding:0;display:grid;gap:12px;grid-template-columns:minmax(0,1fr)}.rv dl{display:grid;gap:10px;margin:0}.rv dl div{display:flex;gap:12px;align-items:baseline}.rv dt{order:2}.rv dd{margin:0;font-size:24px;font-weight:700;min-width:1.6em}`;
export const look = () => h('style', {}, LOOK);
/** "No transcript yet", for both tabs. */
export const nothingYet = (why: string) => h('div', { class: 'rv-card' }, h('h3', {}, 'No transcript yet'), h('p', {}, why || 'First make a recording in the tab Recording. Then let an engine write the words in the tab Live transcript. They appear here by themselves.'));
/** Arrow keys, Home and End walk over the words; Tab goes to the next part of the page. */
export function walk(e: Event, host: HTMLElement): void {
  const { key } = e as KeyboardEvent, all = [...host.querySelectorAll<HTMLElement>('[data-word]')], at = all.indexOf(e.target as HTMLElement); if (at < 0) return;
  const to = key === 'ArrowRight' || key === 'ArrowDown' ? at + 1 : key === 'ArrowLeft' || key === 'ArrowUp' ? at - 1 : key === 'Home' ? 0 : key === 'End' ? all.length - 1 : -1; if (!all[to] || to === at) return;
  e.preventDefault(); all[at].tabIndex = -1; all[to].tabIndex = 0; all[to].focus();
}
