// What the founder's side-by-side pages must show, and how it is counted. Pure, but for freePort; scripts/build-v6-side-by-side.mjs draws the pages, testing/v6/gallery.states.ts takes the prototype's pictures.
import { createServer } from 'node:net';

/** The screens in V6's own order and with its own names. */
export const readScreens = (doc) => [...doc.matchAll(/^### (V6-SCR-\d+) · (.+?) \(`(\w+)`\)/gm)].map(([, id, name, route]) => ({ id, name, route }));
const OVER = 'setStage(9);render()', WAIT = 'WAIT';
/** Every state of the two sheets of V6.6, from the table in 03-SCREENS "V6.6 for the builders". */
export const sheetStates = (doc) => [...doc.slice(doc.indexOf('## V6.6 for the builders')).matchAll(/^\| (V6-SHT-\d+) \| (Record anything|Class review): (.+?) \| `(.+?)`( \*wait[^|]*)? \|/gm)]
  .map(([, id, sheet, label, line, wait]) => ({ id, sheet, label: label[0].toUpperCase() + label.slice(1), line: `${line}${wait ? ' (then wait 3 seconds)' : ''}`, parts: [OVER, line, ...(wait ? [WAIT] : [])] }));
/** The lines of one state, in the pieces between which the prototype needs 3 seconds. */
export const steps = (parts) => parts.join(';').split(WAIT).map((p) => p.replace(/^;|;$/g, ''));

const state = (route) => (label, ...parts) => ({ id: `${route}: ${label}`, route, label, parts, line: parts.join('; ') });
const EMPTY = 'S.hist=false;render()', AI = "act('crdemo:ai',1);act('crsave',1)";
const of = (route, ...all) => all.map((s) => state(route)(...s));
/** The same over a class that is over: only then the prototype has children, a history and reviews. */
const after = (route, ...all) => of(route, ...all.map(([label, ...parts]) => [label, OVER, ...parts]));
/** The states of the new and changed screens of V6.6: the same table, one line for each state. Each part stands there word for word (tests/v6-founder-pictures.test.ts). */
export const SCREEN_STATES = [
  ...of('today', ['next class', 'setStage(7);render()'], ['class in progress', 'setStage(8);render()'], ['class in progress, an activity ticked', 'setStage(8);render()', "act('actdone:0',1)"], ['class finished, to review', OVER],
    ['class finished, an unfinished review', "act('rvdemo:review',1);act('rvclose',1);act('rvlater',1)"], ['class reviewed', "act('rvdemo:kept',1);act('rvfin',1)"]),
  ...of('class', ['before the class', 'setStage(7)', "L[1]={route:'class',stack:[]};render()"], ['the class is over', 'setStage(9)', "L[1]={route:'class',stack:[]};render()"]),
  ...after('plan', ['remember for this class', "act('rvgo:plan',1)"], ['nothing kept yet', "act('rvgo:plan',1)", EMPTY]),
  ...after('roadmap', ['weeks covered', "act('rvgo:roadmap',1)"], ['nothing covered yet', "act('rvgo:roadmap',1)", EMPTY]),
  ...after('student', ...[['Overview', []], ['Moments', ["act('sttab:m',1)"]], ['Next steps', ["act('sttab:n',1)"]], ['no notes yet', [EMPTY]]].map(([l, more]) => [l, "act('rvgo:student:'+S.kids[0],1)", ...more])),
  ...of('feedback', ['After class', OVER, "act('rvgo:feedback',1)", "act('fbpane:rev',1)"], ['To parents', OVER, "act('rvgo:feedback',1)"], ['the first time', "setStage(2);L[1]={route:'feedback',stack:[]};render()"]),
  ...after('review', ['a message that starts from a class review', "act('rvdemo:kept',1);act('rvgo:feedback:'+S.kids[0],1);act('fbpreview',1)"]),
  ...after('menu', ['My teaching and Recordings', "act('rvgo:menu',1)"]), ...after('settings', ['what Record starts with', "act('rvgo:settings',1)"]),
  ...of('actm', ['with moments', "setStage(9);act('actm:3',1)"], ['none yet', 'setStage(9)', "act('actm:0',1)"]),
  ...after('recs', ['with recordings', AI, WAIT, "act('crdemo:recs',1)"], ['nothing yet', "act('crdemo:recs',1)"]),
  ...after('rec1', ['one recording', AI, WAIT, "act('crsee',1)"], ['before deleting it', AI, WAIT, "act('crsee',1)", "act('crask:all',1)"], ['before deleting only the sound', AI, WAIT, "act('crsee',1)", "act('crask:orig',1)"]),
  ...of('chist', ...[['Overview', []], ['Moments', ["act('chtab:m',1)"]], ['Activities', ["act('chtab:a',1)"]], ['nothing yet', [EMPTY]]].map(([l, more]) => [l, "setStage(9);act('rvgo:chist:'+mainCls(),1)", ...more])),
  ...after('crec', ['the kept lines', "act('rvdemo:kept',1);act('rvgo:crec:'+S.recs[0].id,1)"], ['before deleting it', "act('rvdemo:kept',1);act('rvgo:crec:'+S.recs[0].id,1)", "act('recask',1)"],
    ['not reviewed yet', "act('crdemo:photo',1);act('crsave',1)", WAIT, "act('crfin',1);act('rvgo:crec:'+HIST().at(-1).id,1)"]),
  ...after('teach', ['as it opens', "act('rvgo:teach',1)"], ['something keeps coming up', "act('rvdemo:kept',1);act('rvgo:teach',1)"], ['nothing yet', "act('rvgo:teach',1)", EMPTY]),
  ...after('shr1', ['what the parent sees', "act('crdemo:shr',1);act('crsave',1)", WAIT, "act('rvgo:shr1:'+S.shares[0].id,1)"], ['before taking it back', "act('crdemo:shr',1);act('crsave',1)", WAIT, "act('rvgo:shr1:'+S.shares[0].id,1)", 'S.recask=true;render()']),
];

/** The words of a screen: small letters, no numbers (a recording's time runs), no signs. */
export const wordsOf = (texts) => new Set(texts.join(' ').toLowerCase().match(/\p{L}+/gu) ?? []);
/** The step of the record sheet, from what the prototype holds for it (testing/v6/gallery.ts): its words alone are too much alike. */
const stepOf = ({ step, mode, st, ai, ask, fail, shr }) => [step === 'review' && ask === 'draft' ? '' : step, ask ?? '', ...(ask ? [] : step === 'shoot' ? (fail ? [fail === 'empty' ? 'empty' : 'refused'] : [mode, /^(rec|hold)$/.test(st) ? st : 'ready']) : step === 'review' ? [mode, ai ?? '', shr ? 'shared' : ''] : step === 'kept' ? [shr ? 'shared' : ''] : [])].join(' ');
/** Which state a comparison shows. The row its test names; else the state whose words are most like it, where a word that few states have counts more. Under half alike it is none. On the record sheet only states of the same step come into question.
 * @param {{ title: string, words?: string[], held?: object }} shot @param {{ id: string, words: string[], held?: object }[]} states */
export function pickState({ title, words = [], held }, states) {
  const named = [...new Set(title.match(/V6-SHT-\d+/g) ?? [])]; if (named.length === 1 && states.some((s) => s.id === named[0])) return named[0];
  if (held) { states = states.filter((s) => s.held && stepOf(s.held) === stepOf(held)); if (states.length < 2) return states[0]?.id; }
  const all = states.map((s) => [s.id, wordsOf(s.words)]), here = wordsOf(words); if (!here.size) return undefined;
  const weight = (w) => { const n = all.filter(([, have]) => have.has(w)).length; return n ? Math.log(1 + states.length / n) : 0.3; };
  const sum = (set) => [...set].reduce((n, w) => n + weight(w), 0);
  const best = all.map(([id, have]) => [id, sum(have.intersection(here)) / sum(have.union(here))]).sort((a, b) => b[1] - a[1])[0];
  return best && best[1] >= 0.5 ? best[0] : undefined;
}
/** The tests whose titles say that they compare. Specs of the new screens and sheets come in whole (specsFor). */
export const TITLES = 'match|V6’s empty card|shows the V6 card|as V6 (does|counts|asks|draws)|sees V6.s page';
/** Two states with the same words (an activity ticked or not) cannot be told apart by them. */
export const sameWords = (a, b) => { const [x, y] = [wordsOf(a), wordsOf(b)]; return x.size > 0 && x.size === y.size && x.isSubsetOf(y); };
/** [what V6 says and the picture does not, what stands in the picture instead]. Held against V6's own untouched state when it is known: a test may have changed the prototype before it opened.
 * @param {{ words?: string[], sheet?: string[], changed?: string[][] }} shot @param {{ words: string[], sheet: string[] } | undefined} state @returns {string[][]} */
export function replacedWords({ words = [], sheet = [], changed = [[], []] }, state) {
  if (!state) return changed;
  const less = (a, b) => { const left = [...b]; return a.filter((w) => { const i = left.indexOf(w); if (i >= 0) left.splice(i, 1); return i < 0; }); }, [own, now] = sheet.length ? [state.sheet, sheet] : [state.words, words];
  return [[...new Set([...changed[0], ...less(own, now)])], [...new Set([...changed[1], ...less(now, own)])]];
}
/** How light the pictures of a page may become, and the most a page may weigh with a little room left: it is opened on a phone's connection. 540 points is what half a phone's width can show. */
export const LIGHT = [{ width: 540, quality: 0.52 }, { width: 540, quality: 0.42 }, { width: 480, quality: 0.4 }, { width: 420, quality: 0.36 }];
const HEAVY = 14_700_000;
/** The next, lighter step for a page of so many bytes; undefined when it is light enough. */
export function lighter(bytes, step) {
  if (bytes <= HEAVY) return undefined;
  if (step + 1 >= LIGHT.length) throw new Error(`A page of ${(bytes / 1e6).toFixed(1)} MB: more than 15 MB is too heavy, and its pictures cannot be lighter and still be read`);
  return step + 1;
}
const key = (x) => `${x.spec} ${x.title}`;
/** Playwright tries a failed test again: only its last try counts. */
export const latest = (shots) => shots.filter((x) => x.retry === Math.max(...shots.filter((y) => key(y) === key(x) && y.subject === x.subject).map((y) => y.retry)));
/** A comparison is different when its test says so: a test may first put a recorded decision aside. `stopped`: tests that failed before there was a picture. */
export function tally(shots, failed) {
  const measured = shots.filter((x) => !x.looked), bad = measured.filter((x) => failed.has(key(x))), seen = new Set(bad.map(key));
  return { comparisons: measured.length, looked: shots.length - measured.length, different: bad.length, differences: bad.reduce((n, x) => n + x.differences.length, 0), stopped: [...failed].filter((f) => !seen.has(f)) };
}
/** The rows of TRACE.csv that the app has: done, or in progress with both code and a test. A row that was only opened again, or only names old code to start from, is not built. */
export const builtRows = (csv) => new Set(csv.split('\n').map((l) => [...l.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map((m) => m[1] ?? m[2])).filter(([, , , , status, , code, tests]) => status === 'Done' || (status === 'In progress' && code && tests)).map(([id]) => id));
/** Specs of the new screens and sheets, by what is in them: [name, text]. */
export const specsFor = (files) => files.filter(([name, text]) => name !== 'not-yet-v66.spec.ts' && /crdemo|rvdemo|cropen|V6-SHT-|V6-SCR-(5[7-9]|6[0-3])/.test(text)).map(([name]) => name);
/** The first free port from `from` on. Whoever has a port keeps it. */
export async function freePort(from) {
  const free = (port, host) => new Promise((done) => { const s = createServer(); s.once('error', (e) => done(e.code !== 'EADDRINUSE')); s.listen(port, host, () => s.close(() => done(true))); });
  for (let port = from; port < from + 50; port++) if (await free(port, '127.0.0.1') && await free(port, '::')) return port;
  throw new Error(`No free port from ${from} to ${from + 49}`);
}
