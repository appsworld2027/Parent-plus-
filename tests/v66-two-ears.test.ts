// Two listeners for one recording (P380): what only one of them heard is unsure, and what no two heard is no note. The answers below were recorded on 29 Dec 2026 from computer voices reading invented notes; nobody is asked here.
import { describe, expect, test, vi } from 'vitest';
import { doubted } from '../src/v6/review/prepare';
import type { DraftLine } from '../src/v6/review/sort';
import { compare, looksGujarati, twoEars } from '../supabase/functions/review-words/ears';

const ZDR = { CLOUDFLARE_ACCOUNT_ID: 'abcdef0123456789', CLOUDFLARE_API_TOKEN: 't', CLOUDFLARE_ZDR_CONFIRMED: 'yes', GROQ_API_KEY: 'k', GROQ_ZDR_CONFIRMED: 'yes' }, part = (text: string, at = 0) => ({ at, text });
type Said = string | number; const reply = (s: Said) => (typeof s === 'number' ? new Response('{}', { status: s }) : new Response(JSON.stringify({ result: { segments: [{ start: 0, text: s }] }, segments: [{ start: 0, text: s }] })));
/** Each listener says its line; `gu`: the answer when Gujarati is asked for. */
function room(o: { cloudflare?: Said; groq?: Said; more?: Said; gu?: Said }) {
  const calls: string[] = []; let groq = 0;
  const ask = vi.fn(async (url: unknown, init?: RequestInit) => {
    const cf = String(url).includes('cloudflare'), language = cf ? JSON.parse(String(init!.body)).language : (init!.body as FormData).get('language'); calls.push(`${cf ? 'cloudflare' : 'groq'}${language ? ` ${language}` : ''}`);
    return reply(language === 'gu' ? o.gu ?? 500 : cf ? o.cloudflare ?? 500 : groq++ ? o.more ?? 500 : o.groq ?? 500);
  });
  return { calls, ask: ask as unknown as typeof fetch };
}
const run = (r: ReturnType<typeof room>, services: ('cloudflare' | 'groq')[] = ['cloudflare', 'groq'], again = async () => true, ms = 5000) => twoEars(ZDR, services, new Uint8Array(3), 'webm', new AbortController().signal, ms, again, r.ask);
const text = (a: { text: string }[]) => a.map(p => p.text).join(' ');

describe('what no two listeners heard is no note', () => {
  test.each([
    ['This is the only way to the nation.', 'But I\'m not the only one who is not.'],
    ['This is the first time I was going to go to the next.', 'فليش أمامك أمامك'],
    ['نايت نايت نايت نايت صحبه هرئيك رو أمخ', 'فليش أمامك أمامك'],
  ])('a gym where nobody speaks: “%s”', async (cloudflare, groq) => { expect(await run(room({ cloudflare, groq }))).toEqual([]); });
  test('the other one heard nobody', async () => { expect(await run(room({ cloudflare: 'This is the only way to the nation.', groq: ' ' }))).toEqual([]); });
  test('a real note heard badly by both stays, with its unsure words', () => {
    const [p] = compare([part('नेक्स्ट क्लास में कौन्स कम रखेंगे आंद गिब आहा अहादपा')], ['Next class में कौन सकम रखेंगे अन्द गिब आहा और हादपा?'])!; expect(p.unsure).toContain('अहादपा'); expect(p.unsure).not.toContain('क्लास');
  });
});
describe('what only one heard is unsure', () => {
  test('a name', () => { expect(compare([part('Wren was hesitant at first but by the end he walked the whole beam on his own.')], ['Rin was hesitant at first, but by the end he warped the whole beam on his own.'])).toEqual([{ at: 0, text: 'Wren was hesitant at first but by the end he walked the whole beam on his own.', unsure: ['Wren', 'walked'] }]); });
  test('both the same: no mark, whatever the script and the commas', () => { expect(compare([part('Good energy today. The beam walk worked.')], ['good energy today the beam walk worked'])![0].unsure).toBeUndefined(); });
  test('an invented sentence in a pause of a good recording is unsure as a whole, the good one is not', () => {
    const [a, b] = compare([part('Kabir was brave on the beam today and he listened well.'), part('See the nation again.', 9)], ['Kabir was brave on the beam today and he listened well.'])!; expect(a.unsure).toBeUndefined(); expect(b.unsure).toEqual(['See', 'the', 'nation', 'again']);
  });
  test('only one answered at all: every word is unsure, none is lost', () => { expect(compare([part('Good class.')], [])).toEqual([{ at: 0, text: 'Good class.', unsure: ['Good', 'class'] }]); });
});
describe('who is asked', () => {
  test('both services once, the first one’s words are kept', async () => { const r = room({ cloudflare: 'Good class today.', groq: 'Good class today' }); expect(await run(r)).toEqual([part('Good class today.')]); expect(r.calls.sort()).toEqual(['cloudflare', 'groq']); });
  test('the first is full: the second and its other ear', async () => { const r = room({ cloudflare: 429, groq: 'Good class today.', more: 'Good class today.' }); expect(await run(r)).toEqual([part('Good class today.')]); expect(r.calls).toEqual(['cloudflare', 'groq', 'groq']); });
  test('the second is full: the words stay, all unsure', async () => { expect(await run(room({ cloudflare: 'Good class.', groq: 429 }))).toEqual([{ at: 0, text: 'Good class.', unsure: ['Good', 'class'] }]); });
  test('all full is "full", as before', async () => { await expect(run(room({ cloudflare: 429, groq: 429 }))).rejects.toMatchObject({ kind: 'full' }); await expect(run(room({ cloudflare: 500, groq: 429 }))).rejects.toMatchObject({ kind: 'fault' }); });
  test('the stand-in stays alone', async () => { const r = room({}); expect(text(await twoEars({}, ['stand-in'], new Uint8Array(3), 'webm', new AbortController().signal, 5000, async () => true, r.ask))).toMatch(/stand-in/); expect(r.calls).toEqual([]); });
});
describe('Gujarati', () => {
  test.each(['कबीर आजे बोल सरस पकड़ियो कब्बीरे आजे', 'तेहान पहला दर्तो हतो पण पची ते एकलो', 'आर्वे त्रन रंग बेगा करिने नव', 'કબીરે આજે'])('in whatever letters: %s', t => expect(looksGujarati([t])).toBe(true));
  test.each(['आज क्लास में बहुत अच्छा माहौल था। सब बच्चों ने मिलकर खेला।', 'आरव ने तीन रंग मिलाए और नया रंग बनाया।', 'Good class today.', 'जोई ने आज पूरा पजल खुद कम्प्लीट किया'])('not Hindi or English: %s', t => expect(looksGujarati([t, t])).toBe(false));
  const hindi = { cloudflare: 'तेहान पहला दर्तो हतो पण पछी ते एकलो भीम पर चाल्यो', groq: 'तेहान पहला दर्तो हतो पण पची ते एकलो बीम पर चालियो' }, gu = 'તેહાન પહેલા દરતો હતો પણ પછી તે એકલો બીમ પર ચાલ્યો';
  test('is asked for once more, in Gujarati', async () => { const r = room({ ...hindi, gu }), got = await run(r); expect(text(got)).toBe(gu); expect(r.calls).toContain('groq gu'); expect(got[0].unsure ?? []).not.toContain('પર'); });
  test('not allowed, failed, or not in Gujarati letters: the first words stay', async () => { for (const [g, again] of [[gu, false], [500, true], ['Thank you', true]] as const) expect(text(await run(room({ ...hindi, gu: g }), undefined, async () => again))).toBe(hindi.cloudflare); });
});
describe('on the phone', () => {
  const line = (o: Partial<DraftLine>) => ({ id: 'l', section: 'class', student: null, text: '', quote: 'Kabir was brave on the beam.', from: 0, on: true, guess: false, said: null, ask: [], safety: null, ...o }) as DraftLine;
  const at = (unsure?: string[], textOf = 'Kabir was brave on the beam.') => [{ at: 0, text: textOf, unsure }];
  test('the unsure words of a line, and only of that line', () => { const [a, b] = doubted([line({}), line({ from: 29, quote: 'Good class.' })], [...at(['brave']), part('Good class.', 5)]); expect(a).toMatchObject({ unsure: ['brave'], on: true }); expect(b.unsure).toBeUndefined(); });
  test('a line that is unsure nearly as a whole waits for the coach’s tick', () => { expect(doubted([line({})], at(['Kabir', 'was', 'brave', 'on', 'the', 'beam']))[0]).toMatchObject({ on: false }); });
  test('a child whose name only one heard is a marked guess, never sure', () => { expect(doubted([line({ section: 'student', student: 'k' })], at(['Kabir']), [{ id: 'k', name: 'Kabir Menon' }])[0]).toMatchObject({ guess: true, said: 'Kabir', student: 'k', on: true }); });
  test('a question stays a question', () => { const q = line({ section: 'student', ask: ['k'], on: false }); expect(doubted([q], at(['Kabir']))[0]).toMatchObject({ ask: ['k'], on: false, guess: false }); });
});
