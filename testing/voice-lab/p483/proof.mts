// P483's failing cases, on the page's own functions. From the root: node --experimental-transform-types --no-warnings testing/voice-lab/p483/proof.mts
// Each line says what the page gives and what it should give; ends with 1 while one is wrong.
import { measure } from '../../../admin/voice-lab/hear/score.ts';
import { groups, howWell, mark } from '../../../admin/voice-lab/doubt/doubts.ts';
import { open, textOf, write, type Sheet } from '../../../admin/voice-lab/review/corrections.ts';
import type { Transcript, Word } from '../../../supabase/functions/_shared/voice-lab/contract.ts';

let wrong = 0; const see = (what: string, got: unknown, want: unknown) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) wrong++; console.log(`${ok ? 'right' : 'WRONG'}  ${what}: ${JSON.stringify(got)}${ok ? '' : `, should be ${JSON.stringify(want)}`}`); };
/** `pause`: a new line begins before this word. */
const said = (engine: string, text: string, pause = -1): Transcript => { let at = 0; const words = text.split(' ').map((t, i): Word => { if (i === pause) at += 1.5; const w: Word = { text: t, from: at, to: at + 0.3, timed: 'engine', score: null }; at += 0.35; return w; }); return { engine, text, pieces: [], words, ms: 1, firstMs: null, lagMs: null }; };
const marks = (a: Transcript, b: Transcript) => mark(a, [b], null, [], 3, false), lines = (s: Sheet) => [...new Set(s.now.map(p => p.line))].map(l => textOf(s.now.filter(p => p.line === l)));

console.log('B1 the same words in other letters');
see('tab b, wrong words', measure('mira ko do baar girne ke baad himmat aayi', 'मीरा को दो बार गिरने के बाद हिम्मत आई', [])!.wrong, 0);
see('tab b, wrong words', measure('aaj sab ne accha kiya hai', 'आज सब ने अच्छा किया है', [])!.wrong, 0);
const hindi = said('a', 'मीरा ने जंप किया'); see('tab d, wrong words not marked', howWell(marks(hindi, { ...hindi, engine: 'b' }), 'mira ne jump kiya').wrongMissed, 0);

console.log('B2 names, every word heard right');
for (const [truth, heard, names, all] of [['Mira danced', 'mira danced', ['Mira'], 1], ['मीरा नाची', 'मीरा नाची', ['Mira'], 1], ['May danced well', 'May danced well', ['May'], 1], ['Arav jumped', 'Arav jumped', ['Arav', 'Aarav'], 1]] as [string, string, string[], number][]) { const n = measure(truth, heard, names)!.names!; see(`"${heard}", list ${names.join(', ')}: right of said`, [n.right, n.said], [all, all]); }

console.log('B3 one wording taken over the end of a line');
const a = said('a', 'mira danced really very well cover fell down', 5), b = said('b', 'mira danced kabir fell down'), first = open(a.words), g = groups(marks(a, b))[0]; see('lines before', lines(first), ['mira danced really very well', 'cover fell down']);
see('Kabir stands in the line given to Mira', lines(write(first, g.at, g.count, g.other!))[0].includes('kabir'), false);
process.exit(wrong ? 1 : 0);
