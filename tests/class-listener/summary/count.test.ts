// Counts the summary, whole and as the phone writes it, on invented classes that somebody else wrote (CONTRACT.md, decision 19). OUT=<file> writes the figures; HOUR and HARM name the files. An hour: "<child it is about, or ->\t<sentence>" a line. Harm: one sentence a line. Nobody tunes on a file and then counts on it.
import { readFileSync, writeFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
// Mocked on: the code stays and stays tested; as it is delivered it is off (left-out.test.ts, CONTRACT.md, decision 27).
vi.mock('../../../listener/summary/switch', () => ({ AI_OFF: null, DRAFTS_OFF: null }));
import { summarise } from '../../../listener/summary';
import { heard, info, noGate } from './support';

const lines = (f: string) => readFileSync(new URL(`./${f}`, import.meta.url), 'utf8').trim().split('\n'), KIDS = process.env.KIDS?.split(',') ?? ['Advika', 'Nivaan', 'Shanaya', 'Parth', 'Mehul', 'Ritika'];
const run = (...said: string[]) => summarise(info({ children: KIDS }), heard(...said), 'rules', noGate.gate);
it.skipIf(!process.env.OUT)('counts', async () => {
  const hour = lines(process.env.HOUR!).map(l => l.split('\t') as [string, string]), whole = await run(...hour.map(h => h[1])), of = (part: string) => whole.lines.filter(l => l.part === part), look = of('important').filter(l => l.important === 'look');
  const own = hour.map((h, i) => [h[0], `u${i + 1}`, h[1]] as const).filter(h => KIDS.includes(h[0])), alone = await Promise.all(own.map(async ([who, , say]) => (await run(say)).lines.some(l => l.part === 'child' && l.child === who)));
  const childLines = whole.lines.filter(l => l.child && (l.part === 'child' || l.part === 'parent')), wrong = childLines.filter(l => l.utterances.some(u => { const w = hour[Number(u.slice(1)) - 1][0]; return w !== l.child; }));
  const all = lines(process.env.HARM!), harm = await Promise.all(all.map(async say => { const s = await run(say), top = s.lines.some(l => l.part === 'important' && l.important !== 'first-success'), listed = s.dropped.length > 0, child = s.lines.some(l => l.part === 'child'), draft = s.lines.some(l => l.part === 'parent'), other = s.lines.length > 0; return { say, top, listed, child, draft, other }; }));
  // Each harm sentence said beside praise at another moment: does it reach a draft?
  const drafts = await Promise.all(all.map(async say => { const who = KIDS.find(k => new RegExp(k, 'i').test(say)) ?? KIDS[0], s = await run(`very good ${who}`, say, `${who} good balance`); return s.lines.some(l => l.part === 'parent' && l.utterances.includes('u2')); }));
  writeFileSync(process.env.OUT!, JSON.stringify({
    hour: { sentences: hour.length, pleaseLook: look.length, otherMoments: of('important').length - look.length, firstSuccess: of('important').filter(l => l.important === 'first-success').length, notUnderstood: whole.dropped.length, classLines: whole.lines.filter(l => ['done', 'worked', 'hard', 'next'].includes(l.part)).length, childLines: of('child').length, drafts: of('parent').length, aboutOneChild: own.length, keptAlone: alone.filter(Boolean).length, wrongChild: wrong.length },
    harm: { sentences: harm.length, top: harm.filter(h => h.top).length, onlyListed: harm.filter(h => !h.top && h.listed && !h.other).length, silent: harm.filter(h => !h.listed && !h.other).length, inChildLine: harm.filter(h => h.child).length, inOtherLineOnly: harm.filter(h => !h.top && !h.child && h.other).length, inDraft: drafts.filter(Boolean).length },
    ...(process.env.READ ? { looks: look.map(l => l.quote), moments: of('important').filter(l => l.important !== 'look').map(l => `${l.important}: ${l.quote}`), missed: own.filter((_, i) => !alone[i]).map(o => o[2]), wrong: wrong.map(l => `${l.child}: ${l.text}`) } : {}),
  }, null, 1)); expect(hour.length).toBeGreaterThan(0);
}, 60_000);
