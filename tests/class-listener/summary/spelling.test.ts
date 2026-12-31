// One "not", however it is written: read before any sign is (docs/product/class-listener/CONTRACT.md, decision 23e). A quote stays word for word. Nobody here exists.
import { describe, expect, it, vi } from 'vitest';
// Mocked on: the code stays and stays tested; as it is delivered it is off (left-out.test.ts, CONTRACT.md, decision 27).
vi.mock('../../../listener/summary/switch', () => ({ AI_OFF: null, DRAFTS_OFF: null }));
import { summarise } from '../../../listener/summary';
import { signed } from '../../../listener/summary/events';
import { hiding } from '../../../listener/summary/guard';
import { piecesOf } from '../../../listener/summary/pieces';
import { gateWith, heard, info, noGate } from './support';

const KIDS = ['Mira', 'Kabir'], { names, known } = hiding({ children: KIDS });
const WAYS: Record<string, string[]> = { do: ['do not', "don't", 'don’t', 'dont'], does: ['does not', "doesn't", 'doesn’t', 'doesnt'], did: ['did not', "didn't", 'didn’t', 'didnt'], can: ['can not', 'cannot', "can't", 'can’t', 'cant'], must: ['must not', "mustn't", 'mustn’t', 'mustnt'], should: ['should not', "shouldn't", 'shouldn’t', 'shouldnt'] };
const read = (say: string) => piecesOf(heard(say).utterances[0], names, known), sentences = ['eat that', 'climb on the wall', 'hit him', 'breathe', 'move', 'feel well', 'fall down', 'touch the wire', 'find mira', 'work hard mira', 'swing the arms high'];
const plainOnes = ['please hold it for five seconds', 'keep your back straight and look up'];
const sentWith = async (say: string) => { const w = gateWith({ ok: false, code: 'OFFLINE' }); await summarise(info({ children: KIDS }), heard(plainOnes[0], { say, soon: 30 }, { say: plainOnes[1], soon: 30 }), 'groq-feedback', w.gate); return w.seen[0].passages.map(p => p.text); };

describe.each(Object.entries(WAYS))('%s not', (_n, ways) => {
  it.each(sentences)('every spelling is read as the same words: ... %s', async rest => {
    const all = await Promise.all(ways.map(async way => { const say = `you ${way} ${rest}`, s = await summarise(info({ children: KIDS }), heard(say), 'rules', noGate.gate); return { read: read(say).map(p => p.s), sign: signed(read(say)), lines: s.lines.map(l => [l.part, l.important, l.child]) }; }));
    for (const a of all) expect(a).toEqual(all[0]);
  });
});
it.each(WAYS.do)('"%s eat that" stays on this phone, and so does the same with a capital letter', async way => {
  for (const say of [`${way} eat that`, `${way[0].toUpperCase()}${way.slice(1)} eat that`]) expect(await sentWith(say)).toEqual(plainOnes);
});
it('the quote is what was said, word for word', async () => {
  for (const way of Object.values(WAYS).flat()) { const say = `kabir is bleeding you ${way} touch him`, s = await summarise(info({ children: KIDS }), heard(say), 'rules', noGate.gate); expect(s.lines.find(l => l.part === 'important')?.quote).toBe(say); }
});
it('a full stop or a silence between the two words keeps them apart', () => {
  expect(read('that will do. Not now')[0].s).toMatch(/do$/); expect(read('we do, not now').map(p => p.s).join(' ')).not.toContain('dont');
  expect(piecesOf(heard({ say: 'what we do not now', gaps: { 3: 1 } }).utterances[0], names, known).map(p => p.s).join(' ')).not.toContain('dont');
});
