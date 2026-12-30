// Voice is safe (P399): the whole way from what two listeners heard to the lines of a review and to a message for a parent. The cases are those of the third review of #960 and their neighbours; names and notes are invented.
import { describe, expect, test, vi } from 'vitest';
import { prepare } from '../src/v6/review/prepare';
import { heardWords, spokenDraft } from '../src/v6/students/spoken';
import { isHarm } from '../src/v6/students/onPhone';
import { compare, twoEars } from '../supabase/functions/review-words/ears';
import type { WordsPart } from '../src/contracts/reviewAi';

const ZDR = { CLOUDFLARE_ACCOUNT_ID: 'abcdef0123456789', CLOUDFLARE_API_TOKEN: 't', CLOUDFLARE_ZDR_CONFIRMED: 'yes', GROQ_API_KEY: 'k', GROQ_ZDR_CONFIRMED: 'yes' };
const kidsOf = (...names: string[]) => names.map(name => ({ id: name, name })), WORDS = /[\p{L}\p{M}\p{N}]+/gu;
const ears = (cloudflare: string, groq: string, more: object = {}) => twoEars(ZDR, ['cloudflare', 'groq'], new Uint8Array(3), 'webm', new AbortController().signal, 3000, async () => true, (async (u: unknown) => { const text = String(u).includes('cloudflare') ? cloudflare : groq, segments = [{ start: 0, text, ...more }]; return new Response(JSON.stringify({ result: { segments }, segments })); }) as never);
const review = async (kids: { id: string; name: string }[], parts: WordsPart[]) => {
  const p = await prepare({ academy: 'a', coach: '', way: 'said', typed: '', facts: { children: kids, everyone: kids, activities: [], done: [], skills: [], pack: 'x' } as never, sounds: [{ id: 's', seconds: 5, sound: new Blob(['x']), fromFile: false }] }, { online: () => true, sort: async () => { throw new Error('off'); }, words: async () => ({ text: parts.map(x => x.text).join(' '), parts }) } as never);
  if ('problem' in p) throw new Error(p.problem); return p.lines;
};
const toParents = (kids: { id: string; name: string }[], parts: WordsPart[]) => { let n = 0; return spokenDraft({ academy: 'a', batch: 'b', kids, text: parts.map(p => p.text).join(' '), parts }, () => `${n++}`); };

describe('a name of which one word is unsure is a guess, and not ticked', () => {
  const RAO = kidsOf('Kiran Rao', 'Karan Rao', 'Mira Sen'), KHAN = kidsOf('Rehan Khan', 'Rohan Khan', 'Mira Khan'), KIRAN = kidsOf('Kiran Rao', 'Kiran Joshi');
  const cases: [string, { id: string; name: string }[], string, string][] = [
    ['one surname', RAO, 'Kiran Rao was shy today.', 'Karan Rao was shy today.'], ['one surname, turned', RAO, 'Karan Rao was shy today.', 'Kiran Rao was shy today.'],
    ['two Khans', KHAN, 'Rehan Khan needs practice with the roll.', 'Rohan Khan needs practice with the roll.'], ['two Khans, turned', KHAN, 'Rohan Khan needs practice with the roll.', 'Rehan Khan needs practice with the roll.'],
    ['one first name', KIRAN, 'Kiran Rao was shy today.', 'Kiran Joshi was shy today.'], ['two names, two surnames', kidsOf('Kiran Rao', 'Karan Joshi'), 'Kiran Rao was shy today.', 'Karan Rao was shy today.'], ['Hindi', RAO, 'किरण राव आज शरमाया।', 'करण राव आज शरमाया।'],
  ];
  test.each(cases)('%s', async (_, kids, a, b) => { const lines = (await review(kids, compare([{ at: 0, text: a }], [b]))); expect(lines).toHaveLength(1); expect(lines[0].on).toBe(false); if (lines[0].student) expect(lines[0].guess).toBe(true); else expect(lines[0].ask.length).toBeGreaterThan(0); expect(lines[0].other).toBe(b); });
  test.each(cases)('to parents: %s is asked', (_, kids, a, b) => { expect(toParents(kids, compare([{ at: 0, text: a }], [b])).items.map(i => [i.studentId, i.nameUnclear])).toEqual([[null, true]]); });
  test('“he” behind such a name too, and it says which name', async () => { const lines = await review(RAO, compare([{ at: 0, text: 'Kiran Rao was shy today. He held the balance.' }], ['Karan Rao was shy today. He held the balance.'])); expect(lines.map(l => [l.on, l.guess])).toEqual([[false, true], [false, true]]); expect(lines[1].unsure).toContain('Kiran'); });
  test('“he” that only one of them heard', async () => { const lines = await review(RAO, compare([{ at: 0, text: 'Mira Sen was shy today. She held the balance on the beam.' }], ['Mira Sen was shy today. Rohan held the balance on the beam.'])); expect(lines[0]).toMatchObject({ on: true, guess: false }); expect(lines[1]).toMatchObject({ on: false }); });
  test('both heard the whole name: sure, ticked, no mark', async () => { const [l] = await review(RAO, compare([{ at: 0, text: 'Kiran Rao was shy today.' }], ['Kiran Rao was shy today'])); expect(l).toMatchObject({ on: true, guess: false, student: 'Kiran Rao' }); expect(l.unsure ?? l.other).toBeUndefined(); });
});

describe('harm that one of the two heard makes a harm line', () => {
  const kids = kidsOf('Rehan Shah', 'Mira Sen'), cases = [['Mira said uncle teaches her at home.', 'Mira said uncle touches her at home.'], ['Rehan had me today.', 'Rehan hit me today.'], ['Mira was trying after class.', 'Mira was crying after class.'], ['Mira feels fine.', 'Mira feels pain.'], ['Mira was heard in the warm up.', 'Mira was hurt in the warm up.'],
    ['Mira was brave today we sang a song.', 'Mira was brave today Rehan hit her we sang a song.'], ['Mira was brave today. We sang a song.', 'Mira was brave today Rehan hit her we sang a song.']];
  const both = cases.flatMap(([a, b]) => [[a, b], [b, a]]);
  test.each(both)('“%s” against “%s”: a harm line, not ticked, both wordings', async (a, b) => {
    const lines = await review(kids, compare([{ at: 0, text: a }], [b])), harm = lines.filter(l => l.safety); expect(harm.length).toBeGreaterThan(0); for (const l of harm) expect(l.on).toBe(false);
    const shown = harm.map(l => `${l.quote} ${l.other ?? ''}`).join(' '); for (const w of [...a.matchAll(WORDS), ...b.matchAll(WORDS)].map(m => m[0]).filter(w => /teaches|touches|finds|fears|had|hit|trying|crying|fine|pain|heard|hurt/.test(w))) expect(shown).toContain(w);
  });
  test.each(both)('to parents: “%s” against “%s” is not offered', (a, b) => { const d = toParents(kids, compare([{ at: 0, text: a }], [b])), harm = d.items.filter(i => isHarm(i.flag ?? '')); expect(harm.length).toBeGreaterThan(0); expect(d.items.filter(i => !isHarm(i.flag ?? '')).map(i => i.text).join(' ')).not.toMatch(/teaches|touches|fears|finds|had|hit|crying|trying|pain|fine|hurt|heard/); expect(`${harm.map(i => i.text)} ${d.other}`).toMatch(/touches|fears|hit|crying|pain|hurt/); });
  test('harm in one sentence leaves the next one alone', async () => { const lines = await review(kids, compare([{ at: 0, text: 'Rehan had me today. Mira was brave on the beam.' }], ['Rehan hit me today. Mira was brave on the beam.'])); expect(lines.map(l => [!!l.safety, l.on])).toEqual([[true, false], [false, true]]); });
  test('both heard the same harm: as before', async () => { const text = 'Mira was crying after class.', [l] = await review(kids, compare([{ at: 0, text }], [text])); expect(l.safety).toBeTruthy(); expect(l.ask).toEqual(['Mira Sen']); expect(l.unsure ?? l.other).toBeUndefined(); });
  // Alone, too, “fears her father” is no harm word yet: that list belongs to _shared/review/safe.ts. What the listeners differ in is shown all the same.
  test('“fears” is shown beside “finds”', async () => { const [l] = await review(kids, compare([{ at: 0, text: 'Mira finds her father nice.' }], ['Mira fears her father at night.'])); expect(l.unsure).toContain('finds'); expect(l.other).toBe('Mira fears her father at night.'); });
});

describe('no word is dropped', () => {
  const short = [['Kiran did not come.', 'Karen didn\'t cut.'], ['Mira was shy.', 'Mirror was a shine.'], ['Kiran absent.', 'Careen up sent.'], ['मीरा नहीं आई।', 'मेरा नाई।'], ['કિરણ આજે ન આવ્યો.', 'કરણા જેના વ્યો.'], ['Kiran did not come.', ''], ['Mira was brave on the beam today.', ''], ['Aarav has asthma, he forgot the inhaler.', ''], ['Kari did not come with it.', 'Current development will be the same as the hero.']];
  test.each(short.flatMap(([a, b]) => [[a, b], [b, a]]))('“%s” and “%s”: every word is handed over, and no line that differs is ticked', async (a, b) => {
    const parts = await ears(a || ' ', b || ' '), given = parts.map(p => `${p.text} ${p.other ?? ''}`).join(' '); for (const w of [...a.matchAll(WORDS), ...b.matchAll(WORDS)].map(m => m[0])) expect(given).toContain(w);
    if (!a || !b) for (const l of await review(kidsOf('Kiran Rao', 'Mira Sen', 'Aarav Patil'), parts)) expect(l.on).toBe(false);
  });
  test('a listener that is not sure of itself was heard all the same', async () => { const parts = await ears('Aarav hit Mira.', ' ', { avg_logprob: -1.6, no_speech_prob: 0.9 }); expect(parts.map(p => p.text)).toEqual(['Aarav hit Mira.']); expect(parts[0].unsure).toEqual(['Aarav', 'hit', 'Mira']); });
  test('five sentences against five others: all ten are there', async () => { const a = 'Red mats came. Blue ropes went. Tall boys ran. Small girls sat. Nobody fell.', b = 'Seven birds flew over houses. Green tea tastes fine. Winter begins tomorrow morning. Trains leave early. Bring some paper.', given = (await ears(a, b)).map(p => `${p.text} ${p.other ?? ''}`).join(' '); for (const s of [...a.split('. '), ...b.split('. ')]) expect(given).toContain(s); });
  test('neither heard a word: only then there is nothing', async () => { expect(await ears(' ', ' ')).toEqual([]); });
  test('a wrong language of the first does not hide the Hindi of the second', async () => { const parts = await ears('Mira, guardar la cara.', 'मीरा को डर लगा।'); expect(parts[0].text).toBe('मीरा को डर लगा।'); expect(parts[0].other).toBe('Mira, guardar la cara.'); const [l] = await review(kidsOf('Mira Sen'), parts); expect(l.on).toBe(false); });
});
describe('a long recording with an empty part', () => {
  test('under To parents the empty part is told apart from the others', async () => { const seen: number[] = [], words = vi.fn(async () => { throw Object.assign(new Error(), { code: 'NO_WORDS' }); }); expect(await heardWords('a', new Blob(['x']), { online: () => true, words }, p => seen.push(p.length))).toBe(''); expect(seen).toEqual([0]); });
});
