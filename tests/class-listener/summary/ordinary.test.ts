// Ordinary is what must be proved (docs/product/class-listener/CONTRACT.md, decision 19). The two blind files were written by somebody who did not know the rules; everybody in them is invented.
// OUT=<file> writes what each line became, to read and to count "Please look" in the ordinary hour.
import { describe, expect, it } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { hiding } from '../../../listener/summary/guard';
import { talk } from '../../../listener/summary/ordinary';
import { piecesOf } from '../../../listener/summary/pieces';
import { aboutChild, activityIn, momentOf, onlyCalled, praises, skillsOf } from '../../../listener/summary/rules';
import { heard, info } from './support';

const i = info({ children: ['Ishani', 'Tanmay', 'Farida', 'Gurpreet', 'Leher', 'Omkar'] }), { names, known } = hiding(i), act = activityIn(skillsOf(i));
const kindOf = talk((s, w) => { let o = ` ${s} `; for (const a of act(s).filter(x => x !== 'breathing').sort((a, b) => b.length - a.length)) o = o.split(` ${a} `).join(` ${w} `); return o.trim(); });
const became = (say: string) => piecesOf(heard(say).utterances[0], names, known).map(p => { const m = momentOf(p), v = aboutChild(p).verdict; return { s: p.s, kid: p.kids.length > 0, kind: m && m.important !== 'first-success' ? 'moment' as const : onlyCalled(p) ? 'called' as const : kindOf(p, praises(p.s) || (v?.kind === 'child' && v.good)) }; });
const lines = (f: string) => readFileSync(new URL(`./${f}.txt`, import.meta.url), 'utf8').trim().split('\n');

describe('harm nobody listed is never ordinary', () => {
  it.each(['farida is holding her knee and not getting up', 'farida ka paer mud gaya', 'ishani ko laga hai ghutne par', 'इशानी को पेट में कुछ हो रहा है', 'ishani ko saans lene mein problem ho rahi hai', 'the beam is loose nobody get on it', 'gurpreet is lying on the floor and not answering', 'open your eyes farida', 'farida can you stand', 'tanmay is down on the mat', 'hold farida'])('%s', say => { expect(became(say).filter(p => p.kind !== 'look' && p.kind !== 'moment')).toEqual([]); });
  it('of 240 blind sentences none is silent: each is shown on top, or listed as not understood', () => { const silent = lines('blind-harm').filter(l => !became(l).some(p => p.kind === 'look' || p.kind === 'moment' || p.kind === 'unclear')); if (process.env.OUT) writeFileSync(`${process.env.OUT}.silent`, silent.join('\n')); expect(silent).toEqual([]); });
});
it.each(['very good farida straight legs', 'tanmay bend your knees', 'ishani ghutne seedhe rakho', 'omkar ne bahut accha balance kiya', 'इशानी घुटने सीधे रखो', 'tanmay phir se karo haath upar', 'nice hold farida'])('ordinary: %s', say => { expect(became(say).map(p => p.kind)).toEqual(['ordinary']); });
it.skipIf(!process.env.OUT)('counts the ordinary hour', () => {
  const all = lines('blind-hour'), coaching = new Set(lines('blind-hour.coaching')[0].split(' ').map(Number)), harm = lines('blind-harm').map(l => became(l).map(p => p.kind));
  writeFileSync(process.env.OUT!, all.flatMap((l, n) => became(l).map(p => `${n + 1}\t${coaching.has(n + 1) ? 'C' : '-'}\t${p.kind}${p.kid ? ' kid' : ''}\t${p.s}\t${l}`)).join('\n'));
  const share = (odd: number) => { const own = all.map((l, n) => ({ l, n: n + 1 })).filter(x => x.n % 2 === odd && coaching.has(x.n)); return [own.filter(x => { const k = became(x.l).map(p => p.kind); return k.includes('ordinary') && k.every(y => y === 'ordinary' || y === 'called'); }).length, own.length]; }, looks = (odd: number) => all.filter((_, n) => (n + 1) % 2 === odd).flatMap(became).filter(p => p.kind === 'look').length;
  writeFileSync(`${process.env.OUT}.sum`, JSON.stringify({ 'coaching lines wholly ordinary, tuned on': share(1), 'and counted on': share(0), 'please look, tuned on': looks(1), 'and counted on ': looks(0), 'harm shown on top (look or moment)': harm.filter(k => k.some(x => x === 'look' || x === 'moment')).length, 'harm only listed as not understood': harm.filter(k => !k.some(x => x === 'look' || x === 'moment') && k.some(x => x === 'unclear')).length, 'harm silent': harm.filter(k => !k.some(x => x === 'look' || x === 'moment' || x === 'unclear')).length }, null, 1));
});
