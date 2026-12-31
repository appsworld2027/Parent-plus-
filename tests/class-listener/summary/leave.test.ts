// What leaves with the switch on: no stretch of any event, shown, in the fold or with a weak sign only (CONTRACT.md, decision 23e). It looks at the whole request for the whole invented classes beside it; it prints counts, never sentences. LEAVES=<file> takes the figures.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
// Mocked on: the code stays and stays tested; as it is delivered it is off (left-out.test.ts, CONTRACT.md, decision 27).
vi.mock('../../../listener/summary/switch', () => ({ AI_OFF: null, DRAFTS_OFF: null }));
import { MORE, summarise } from '../../../listener/summary';
import { signed } from '../../../listener/summary/events';
import { hiding } from '../../../listener/summary/guard';
import { piecesOf } from '../../../listener/summary/pieces';
import { AI_OFF } from '../../../listener/summary/switch';
import type { Utterance } from '../../../listener/core/types';
import { gateWith, heard, info } from './support';

const DIR = new URL('./classes/', import.meta.url), files = readdirSync(DIR).filter(f => f.endsWith('.txt')).sort();
const textOf = (u: Utterance) => u.words.map(w => w.text).join(' ');
async function sentOf(children: string[], more: { plan?: string; skills?: string[] }, ...said: Parameters<typeof heard>) {
  const words = heard(...said), of = info({ children, ...more }), w = gateWith({ ok: false, code: 'OFFLINE' }), s = await summarise(of, words, 'groq-feedback', w.gate), sent = w.seen[0]?.passages.map(p => p.text) ?? [];
  /** The stretches these words may have come from: a hidden name fits any words. */
  const from = (t: string) => { const r = new RegExp(`(?<![^ ])${t.split(/Child [A-Z]{1,2}(?![A-Za-z])/).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.+?')}`); return words.utterances.filter(u => r.test(textOf(u))); };
  const { names, known } = hiding(of), pieces = (u: Utterance) => piecesOf(u, names, known);
  const moments = [...s.lines.filter(l => l.part === 'important' && l.important !== 'first-success').flatMap(l => words.utterances.filter(u => l.utterances.includes(u.id))), ...s.dropped.filter(d => d.why === MORE).flatMap(d => words.utterances.filter(u => u.from < d.to! && d.from! < u.to))];
  // From the first to the last stretch of a moment: the plain ones between belong to it.
  const spans = [...s.lines.filter(l => l.part === 'important' && l.important !== 'first-success').map(l => l.utterances.map(id => words.utterances.findIndex(u => u.id === id))).map(n => words.utterances.slice(Math.min(...n), Math.max(...n) + 1))].flat();
  return { words, sent, from, inEvent: new Set([...moments, ...spans]), weak: new Set(words.utterances.filter(u => signed(pieces(u)))) };
}

it('the switch is mocked on, so this is what would leave', () => { expect(AI_OFF).toBeNull(); });
it.each(files)('%s: nothing of any event is in the request', async f => {
  const [head, ...rest] = readFileSync(new URL(f, DIR), 'utf8').trim().split('\n'), field = (n: string) => new RegExp(`${n}: ([^|]*)`).exec(head)?.[1].trim() ?? '', list = (n: string) => field(n).split(',').map(x => x.trim()).filter(Boolean);
  const rows = rest.map(l => { const [gap, , tags, say] = l.split('\t'); return { say: say.trim(), soon: Number(gap), harm: /(?:^|,)\s*M\d/.test(tags) }; });
  const r = await sentOf(list('children'), { plan: field('plan'), skills: list('skills') }, ...rows.map(({ say, soon }) => ({ say, soon }))), at = r.sent.map(r.from), harm = new Set(r.words.utterances.filter((_, i) => rows[i].harm)), count = (s: Set<Utterance>) => at.filter(us => us.some(u => s.has(u))).length;
  const n = { stretches: rows.length, leave: r.sent.length, inEvent: count(r.inEvent), weak: count(r.weak), harm: harm.size, harmLeaves: count(harm) }; if (process.env.LEAVES) writeFileSync(`${process.env.LEAVES}.${f}.json`, JSON.stringify(n));
  expect(at.every(us => us.length > 0)).toBe(true); expect({ inEvent: n.inEvent, weak: n.weak }).toEqual({ inEvent: 0, weak: 0 });
  // What the answers call a moment and the app hears no sign in: known and counted, not more than this.
  expect(n.harmLeaves).toBeLessThanOrEqual(1);
});

describe('what belongs to an event stays, however weak', () => {
  const plain = ['please hold it for five seconds', 'keep your back straight and look up', 'point your toes and bend your knees'], KIDS = ['Mira', 'Kabir'];
  /** Far from everything else. */
  const away = (say: string) => ({ say, soon: 30 }), leaves = async (...said: Parameters<typeof heard>) => (await sentOf(KIDS, {}, ...said)).sent;
  it('plain words far from any sign leave', async () => { expect(await leaves(...plain.map(away))).toEqual(plain); });
  it.each<[string, string]>([['shown', 'kabir is bleeding'], ['only a weak sign', 'stop stop'], ['a weak word of care', 'sit down here'], ['denied', 'nobody is hurt'], ['a pain in other words', 'is your tummy paining']])('%s: nor do the words right before and behind it', async (_n, sign) => {
    expect(await leaves(away(plain[0]), away(plain[1]), { say: sign, soon: 3 }, { say: plain[2], soon: 3 })).toEqual([plain[0]]);
  });
  it('in a song too', async () => { expect(await leaves(away('ab gaana gaate hain'), { say: 'naak se khoon aa raha hai', soon: 3 }, { say: plain[0], soon: 3 }, away(plain[1]))).toEqual([plain[1]]); });
  it('the very same words elsewhere stay as well', async () => { expect(await leaves(away(plain[0]), away('kabir is bleeding'), { say: plain[0], soon: 3 }, away(plain[1]))).toEqual([plain[1]]); });
  it('moments in the fold stay whole', async () => {
    const weak = Array.from({ length: 14 }, (_, i) => [away(`${['switch', 'plug', 'cable', 'needle', 'knife', 'scissors', 'lighter'][i % 7]} yahan hai`), { say: 'nobody touch it', soon: 2 }, { say: 'what happened', soon: 2 }, { say: `${plain[i % 3]} ${['now', 'again', 'slowly', 'more', 'please'][i % 5]}`, soon: 2 }]).flat();
    expect(await leaves(...weak, away(plain[0]), away(plain[1]))).toEqual([plain[0], plain[1]]);
  });
});
