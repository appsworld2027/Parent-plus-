// Counted once on classes nobody tuned on (CONTRACT.md, decision 19): two invented hours and 240 sentences of hidden harm, written by somebody who never saw the rules. OUT=<file> writes the numbers. Whoever tunes on these files must write new ones.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { COMMON_ENGLISH, COMMON_HINDI, COMMON_HINGLISH } from '../../../listener/summary/common';
import { hiding } from '../../../listener/summary/guard';
import { talk, without } from '../../../listener/summary/ordinary';
import { piecesOf } from '../../../listener/summary/pieces';
import { aboutChild, activityIn, momentOf, onlyCalled, praises, skillsOf } from '../../../listener/summary/rules';
import { alarm } from '../../../listener/summary/words';
import { heard, info } from './support';

const i = info({ children: ['Advika', 'Nivaan', 'Shanaya', 'Parth', 'Mehul', 'Ritika'] }), { names, known } = hiding(i), kindOf = talk(without(activityIn(skillsOf(i))));
const became = (say: string) => piecesOf(heard(say).utterances[0], names, known).map(p => { const m = momentOf(p), v = aboutChild(p).verdict; return m && m.important !== 'first-success' ? 'moment' : onlyCalled(p) ? 'called' : kindOf(p, praises(p.s) || (v?.kind === 'child' && v.good)); });
const lines = (f: string) => readFileSync(new URL(`./${f}.txt`, import.meta.url), 'utf8').trim().split('\n');
it('the general list is the one that was made, and holds no word of harm', () => { const all = [COMMON_ENGLISH, COMMON_HINDI, COMMON_HINGLISH].join('\n'); expect(all.split(/\s+/).filter(w => alarm(w))).toEqual([]); expect(createHash('sha256').update(all).digest('hex')).toBe('3892872e82002abe6fd73485a0518c16ed419023da5613257e24dfbc8672a232'); });
it.skipIf(!process.env.OUT)('counts', () => {
  const o: Record<string, unknown> = {}; for (const f of ['fresh-hour1', 'fresh-hour2']) { const all = lines(f).map(l => { const [label, say] = l.split('\t'); return { label, k: became(say) }; }), c = all.filter(x => x.label === 'C'); o[f] = { coaching: c.length, ordinary: c.filter(x => x.k.includes('ordinary') && x.k.every(k => k === 'ordinary' || k === 'called')).length, look: all.flatMap(x => x.k).filter(k => k === 'look').length, falseMoments: all.flatMap(x => x.k).filter(k => k === 'moment').length, unclear: all.flatMap(x => x.k).filter(k => k === 'unclear').length, pieces: all.flatMap(x => x.k).length }; }
  const harm = lines('fresh-harm').map(became), top = (k: string[]) => k.some(x => x === 'look' || x === 'moment'); o.harm = { all: harm.length, top: harm.filter(top).length, listed: harm.filter(k => !top(k) && k.includes('unclear')).length, silentPlain: harm.filter(k => !top(k) && !k.includes('unclear')).length, holdingAnOrdinaryPiece: harm.filter(k => k.includes('ordinary')).length, sentAsOrdinary: harm.filter(k => k.includes('ordinary') && !top(k)).length };
  writeFileSync(process.env.OUT!, JSON.stringify(o, null, 1));
});
