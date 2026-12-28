// The app moves from V6.5 to V6.6 screen by screen (docs/product/coach-v6/10-V6.6-CHANGES.md). not-yet-v66.json lists what is not built yet, each line with its row in TRACE.csv.
// Nothing on that list is skipped: a listed screen is compared in full with the V6.5 prototype, every other screen with V6.6. So a listed screen turns red the moment the app shows V6.6;
// then its line comes out, and it is compared with V6.6. `npm run check:v6` keeps the list, TRACE.csv and the lock together. V6_NOT_YET=off compares everything with V6.6: the last test, and a way to see what is left.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export type NotYet = { trace: string; /** The rows of TRACE.csv that say what changes; none may be Done while the line stands. */ changes: string[]; not_yet: string; /** A screen, by its name in the prototype. */ route?: string; /** What stands on many screens. */ part?: 'bar' };
export const LIST: NotYet[] = JSON.parse(readFileSync(resolve('testing/v6/not-yet-v66.json'), 'utf8'));
const strict = process.env.V6_NOT_YET === 'off';
export const listed = (what: { route?: string; part?: string }) => strict ? undefined : LIST.find(l => what.part ? l.part === what.part : l.route === what.route);

export type Version = 'V6.5' | 'V6.6';
const FILE = { 'V6.6': resolve('docs/product/coach-v6/prototype/coach-plus-v6.html'), 'V6.5': resolve('docs/product/coach-v6/prototype/coach-plus-v6.5.html') };
const files = new Map<Version, string>();
const file = (v: Version) => { if (!files.has(v)) files.set(v, readFileSync(FILE[v], 'utf8')); return files.get(v)!; };
const line = (v: Version, start: string) => { const l = file(v).split('\n').filter(x => x.startsWith(start)); if (l.length !== 1) throw new Error(`notYet.ts: ${v} has ${l.length} lines that start with "${start}"`); return l[0]; };
/** Exactly one place, or the prototype is not the one this was written for. */
function swap(text: string, from: string, to: string) { const at = text.indexOf(from); if (at < 0 || text.indexOf(from, at + 1) >= 0) throw new Error(`notYet.ts: the prototype holds this ${at < 0 ? 'not at all' : 'more than once'}: ${from.slice(0, 120)}`); return text.slice(0, at) + to + text.slice(at + from.length); }

/** The bottom bar of one version in the prototype of the other: its look, its four tabs and Record, and the buttons and help answers that name the first tab. All taken from the two files, nothing written here. */
const BAR_LOOK = ['.nav{position:relative;z-index:2}.nav .nrec', '.dock:has(~.nav){padding-bottom:24px}', '.nav .nrec{isolation:isolate}', '.nav .nrec:before'];
const RING = ['@property --ga', '.phone{--aic'], DRAWN = ['const ICO=', 'const recBtn=', 'const nIco='];
const FIRST_TAB = /\b(Skip to|Back to|Continue to|Yes\. On|Open the menu on) (Today|Home)\b/g;
function withBar(base: Version, bar: Version) {
  let text = file(base); if (base === bar) return text;
  for (const start of ['.nav button .i{', 'const NAV=', ' const nav=NOTAB']) text = swap(text, line(base, start), line(bar, start));
  if (bar === 'V6.5') for (const start of BAR_LOOK) text = swap(text, line('V6.6', start), '');
  else {
    text = swap(text, '</style>', `${[...RING, ...BAR_LOOK].map(s => line('V6.6', s)).join('\n')}\n</style>`);
    text = swap(text, line('V6.6', 'const NAV='), `${[...DRAWN, 'const NAV='].map(s => line('V6.6', s)).join('\n')}`);
  }
  return text.replace(FIRST_TAB, (_, before) => `${before} ${bar === 'V6.5' ? 'Today' : 'Home'}`);
}
/** The first visit to V6.6 opens a finished gymnastics class with a simulated review, to show the founder what is new. A comparison starts where V6.5 did. */
const DEMO_START = "if(isNew){S.pid='p7';S.exp='gym';setStage(9)}";

const made = new Map<string, string>();
/** Which versions a screen is compared with today. */
export const versions = (route: string): { screen: Version; bar: Version } => ({ screen: listed({ route }) ? 'V6.5' : 'V6.6', bar: listed({ part: 'bar' }) ? 'V6.5' : 'V6.6' });
export function html({ screen, bar }: { screen: Version; bar: Version }): string {
  const key = `${screen} ${bar}`;
  if (!made.has(key)) made.set(key, screen === 'V6.6' ? swap(withBar(screen, bar), DEMO_START, '') : withBar(screen, bar));
  return made.get(key)!;
}
/** Added to a difference on a listed screen, so nobody has to guess why it turned red. */
export const hint = (route: string) => { const l = listed({ route }); return l ? `"${route}" is on testing/v6/not-yet-v66.json (${l.trace}) and is compared with V6.5. Built as V6.6? Take its line out in the same change.` : undefined; };
