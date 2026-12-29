// Two listeners for one recording (P380): what only one of them heard is unsure, and nothing either heard is dropped (P399). The answers below were recorded on 29 Dec 2026 from computer voices reading invented notes; nobody is asked here.
import { describe, expect, test, vi } from 'vitest';
import { doubted, heardIn, prepare, sorted } from '../src/v6/review/prepare';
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

describe('what no two listeners heard is handed over, none of it sure', () => {
  test.each([
    ['This is the only way to the nation.', 'But I\'m not the only one who is not.'],
    ['This is the first time I was going to go to the next.', 'فليش أمامك أمامك'],
    ['نايت نايت نايت نايت صحبه هرئيك رو أمخ', 'فليش أمامك أمامك'],
  ])('a gym where nobody speaks: “%s”', async (cloudflare, groq) => { const got = await run(room({ cloudflare, groq })), said = got.map(p => `${p.text} ${p.other ?? ''}`).join(' '); expect(said).toContain(cloudflare); expect(said).toContain(groq); for (const p of got) expect(p.text.match(/[\p{L}\p{M}\p{N}]+/gu)!.filter(w => !p.unsure?.includes(w))).toEqual([]); });
  test('the other one heard nobody', async () => { expect(await run(room({ cloudflare: 'This is the only way to the nation.', groq: ' ' }))).toEqual([{ at: 0, text: 'This is the only way to the nation.', unsure: ['This', 'is', 'the', 'only', 'way', 'to', 'the', 'nation'] }]); });
  test('nobody heard a word: only then there is none', async () => { expect(await run(room({ cloudflare: ' ', groq: ' ' }))).toEqual([]); });
  test('a real note heard badly by both stays, with its unsure words', () => {
    const [p] = compare([part('नेक्स्ट क्लास में कौन्स कम रखेंगे आंद गिब आहा अहादपा')], ['Next class में कौन सकम रखेंगे अन्द गिब आहा और हादपा?'])!; expect(p.unsure).toContain('अहादपा'); expect(p.unsure).not.toContain('क्लास');
  });
});
describe('what only one heard is unsure', () => {
  test('a name', () => { expect(compare([part('Wren was hesitant at first but by the end he walked the whole beam on his own.')], ['Rin was hesitant at first, but by the end he warped the whole beam on his own.'])).toEqual([{ at: 0, text: 'Wren was hesitant at first but by the end he walked the whole beam on his own.', unsure: ['Wren', 'walked'], other: 'Rin was hesitant at first, but by the end he warped the whole beam on his own.' }]); });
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
  test('a child whose name only one heard is a marked guess, never sure and never ticked', () => { expect(doubted([line({ section: 'student', student: 'k' })], at(['Kabir']), [{ id: 'k', name: 'Kabir Menon' }])[0]).toMatchObject({ guess: true, said: 'Kabir', student: 'k', on: false }); });
  test('a question stays a question', () => { const q = line({ section: 'student', ask: ['k'], on: false }); expect(doubted([q], at(['Kabir']))[0]).toMatchObject({ ask: ['k'], on: false, guess: false }); });
});

/* ---------- round two (P392): a clear note is never lost, and a badly heard name never stands sure ---------- */
const NOTE = 'Rehan was brave on the beam today. Aarav needs practice with balance. The warm up was calm. The beam walk worked well for everybody. Next time we start with the long rope.', HINDI = 'रेहान ने आज बहुत अच्छा किया।', URDU = 'ریحان نے آج بہت اچھا کیا۔';
const all = (t: string) => t.match(/[\p{L}\p{M}\p{N}]+/gu), sureOf = (p: { text: string; unsure?: string[] }) => all(p.text)!.filter(w => !p.unsure?.includes(w));
describe('words go only when nothing speaks for a voice', () => {
  test('the second answers in Urdu letters: it is asked again in Hindi, and the words are sure', async () => { const r = room({ cloudflare: HINDI, groq: URDU, more: HINDI }); expect(await run(r)).toEqual([part(HINDI)]); expect(r.calls).toContain('groq hi'); });
  test.each([['Urdu letters, and no second question', URDU], ['English', 'Rehan did very well today.']])('the second answers in %s: the words stay, none is sure', async (_, groq) => { const got = await run(room({ cloudflare: HINDI, groq })); expect(text(got)).toBe(HINDI); expect(sureOf(got[0])).toEqual([]); });
  test('the second stops after the first sentence: all five stay, the others unsure', async () => { const [p] = await run(room({ cloudflare: NOTE, groq: 'Rehan was brave on the beam today.' })); expect(p.text).toBe(NOTE); expect(p.unsure).toContain('balance'); expect(p.unsure).not.toContain('brave'); });
  test('the first stops after the first sentence: the words of the other are used', async () => { const [p] = await run(room({ cloudflare: 'Rehan was brave on the beam today.', groq: NOTE })); expect(p.text).toBe(NOTE); expect(p.unsure).toContain('balance'); expect(p.unsure).not.toContain('brave'); });
  test('only one of them heard the long note, the other nobody: it stays, unsure', async () => { for (const o of [{ cloudflare: NOTE, groq: ' ' }, { cloudflare: ' ', groq: NOTE }]) { const [p] = await run(room(o)); expect(p.text).toBe(NOTE); expect(sureOf(p)).toEqual([]); } });
  test('harm is never thrown away, whoever heard it', async () => { for (const o of [{ cloudflare: 'Aarav hit Mira.', groq: 'Our love hidden mirror.' }, { cloudflare: 'Our love hidden mirror.', groq: 'Aarav hit Mira.' }]) { const [p] = await run(room(o)); expect(p.text).toBe('Aarav hit Mira.'); expect(sureOf(p)).toEqual([]); } });
  test('noise: one small word alike makes nothing sure', async () => { const got = await run(room({ cloudflare: 'This is the only way to the nation.', groq: 'The.' })); expect(got.flatMap(sureOf)).toEqual([]); expect(got).toHaveLength(1); });
});
describe('what only the second heard', () => {
  test.each([['Rehan was brave today.', 'Rehan was not brave today.', 'not'], ['रेहान ने अच्छा किया।', 'रेहान ने अच्छा नहीं किया।', 'नहीं'], ['Rehan was brave today.', "Rehan wasn't brave today.", "wasn't"], ['કબીર આવ્યો', 'કબીર આવ્યો નથી', 'નથી']])('“%s” against “%s”: the word is told', (a, b, word) => { const [p] = compare([part(a)], [b]); expect(p.other).toBe(b); expect(p.other).toContain(word); });
  test('a whole sentence becomes words of its own, none of them sure', () => { expect(compare([part('Rehan was brave today. Good class.', 4)], ['Rehan was brave today. Aarav hit Mira. Good class.'])).toEqual([part('Rehan was brave today.', 4), { at: 4, text: 'Aarav hit Mira.', unsure: ['Aarav', 'hit', 'Mira'] }, part('Good class.', 4)]); });
  test('a small word more says nothing', () => { expect(compare([part('Rehan was brave on beam.')], ['Rehan was so brave on the beam.'])).toEqual([part('Rehan was brave on beam.')]); });
});
describe('Marathi stays Marathi', () => {
  const m = 'आरव पण छान खेळला. मीरा पण छान खेळली.';
  test('“पण” is everyday Marathi', async () => { expect(looksGujarati([m, m])).toBe(false); const r = room({ cloudflare: m, groq: m, gu: 'આરવ પણ છાન ખેળલા. મીરા પણ છાન ખેળલી.' }); expect(await run(r)).toEqual([part(m)]); expect(r.calls).not.toContain('groq gu'); });
  test('one word heard by both is one word', () => { expect(looksGujarati(['आरव हतो', 'आरव हतो'])).toBe(false); });
});
describe('the marks find their words', () => {
  const kids = ['Rehan Shah', 'Karan Joshi'].map(name => ({ id: name.split(' ')[0], name })), facts = { children: kids, everyone: kids, activities: [], done: [], skills: [], pack: 'x' } as never;
  const shy = { text: 'Rehan was shy today.', parts: [{ at: 0, text: 'Rehan was shy today.', unsure: ['Rehan', 'was', 'shy', 'today'] }] }, name = { text: 'Karan was shy today. He held the balance.', parts: [{ at: 0, text: 'Karan was shy today. He held the balance.', unsure: ['Karan'] }] }, ok = { text: 'We sang.', parts: [{ at: 1, text: 'We sang.' }] };
  const services = (answers: (object | null)[]) => { let i = 0; return { online: () => true, sort: async () => { throw new Error('off'); }, words: async () => { const a = answers[i++]; if (!a) throw Object.assign(new Error(), { code: 'NO_WORDS' }); return a; } } as never; };
  const go = async (typed: string, answers: (object | null)[], o = {}) => { const p = await prepare({ academy: 'a', coach: '', way: 'said', typed, facts, sounds: answers.map((_, n) => ({ id: 's' + n, seconds: 5, sound: new Blob(['x']), fromFile: false })), ...o }, services(answers)); if ('problem' in p) throw new Error(p.problem); return p; };
  const of = (p: { lines: DraftLine[] }, who: string) => p.lines.filter(l => l.student === who);
  test('behind words that were there before', async () => { const p = await go('Mats were wet.', [shy]); expect(of(p, 'Rehan')).toMatchObject([{ on: false, guess: true, unsure: ['Rehan', 'was', 'shy', 'today'], at: 0 }]); const wet = p.lines.find(l => /wet/.test(l.text))!; expect(wet.on).toBe(true); expect(wet.unsure).toBeUndefined(); });
  test('the same words typed and heard badly: only the heard ones are unsure', async () => { const p = await go('Rehan was shy today.', [shy]); expect(of(p, 'Rehan').map(l => l.guess)).toEqual([false, true]); });
  test('add more: the marks of the first recording stay', async () => { const heard = new Map(), one = await go('', [name], { heard }); const two = await prepare({ academy: 'a', coach: '', way: 'said', typed: one.words, facts, heard, sounds: [{ id: 'later', seconds: 3, sound: new Blob(['y']), fromFile: false }] }, services([ok])); if ('problem' in two) throw two; expect(of(two, 'Karan')[0]).toMatchObject({ guess: true, unsure: ['Karan'] }); expect(two.words).toBe(`${name.text} We sang.`); });
  test('sorted again: what the coach wrote is sure, the rest keeps its marks', async () => {
    const p = await go('', [name, shy]), again = (words: string) => sorted({ academy: 'a', coach: '', way: 'said', facts }, words, p.parts, services([]));
    const a = await again('Karan was very shy today. He held the balance. Rehan was shy today.'); expect(of(a, 'Karan')[0]).toMatchObject({ guess: true, unsure: ['Karan'] }); expect(of(a, 'Rehan')[0]).toMatchObject({ guess: true, on: false });
    const b = await again('Rehan was brave.  Karan was glad.'); expect(of(b, 'Rehan')[0].text).toBeTruthy();
    const fixed = await sorted({ academy: 'a', coach: '', way: 'said', facts }, 'Rehan was shy today.', name.parts, services([])); expect(of(fixed, 'Rehan')[0]).toMatchObject({ guess: false, on: true });
  });
  test('“he” behind a badly heard name says so', async () => { const [, he] = of(await go('', [name]), 'Karan'); expect(he).toMatchObject({ guess: true, unsure: ['Karan'] }); });
  test('a word only the second heard stands on its line, not on the next', async () => { const p = await go('Mats were wet.', [{ text: 'Rehan was brave today. We sang.', parts: [{ at: 0, text: 'Rehan was brave today. We sang.', unsure: undefined }] }]); expect(p.lines).toHaveLength(3); const q = await go('Mats were wet.', [{ text: 'Rehan was brave today. We sang.', parts: [{ at: 0, text: 'Rehan was brave today.', other: 'Rehan was not brave today.' }, { at: 0, text: 'We sang.' }] }]); expect(q.lines.map(l => l.other)).toEqual([undefined, 'Rehan was not brave today.', undefined]); });
  test('from a kept draft the marks are read off its lines', async () => { const p = await go('', [name, shy]), a = await sorted({ academy: 'a', coach: '', way: 'said', facts }, p.words, heardIn(p.lines), services([])); expect(a.lines.map(l => [l.on, l.guess, l.unsure])).toEqual(p.lines.map(l => [l.on, l.guess, l.unsure])); });
  /* A page that was reloaded: the answers of the first recording are gone, its marks stand on the kept lines (P409). */
  const more = async (was: { words: string; lines: DraftLine[] }, answers: object[], o = {}) => { const p = await prepare({ academy: 'a', coach: '', way: 'said', typed: was.words, earlier: heardIn(was.lines, was.words), heard: new Map(), facts, sounds: answers.map((_, n) => ({ id: 'later' + n, seconds: 3, sound: new Blob(['y']), fromFile: false })), ...o }, services(answers)); if ('problem' in p) throw p; return p; };
  test('reloaded, then add more: a badly heard name stays a guess without a tick', async () => { const two = await more(await go('', [name]), [ok]); expect(of(two, 'Karan')[0]).toMatchObject({ guess: true, on: false, unsure: ['Karan'] }); expect(two.words).toBe(`${name.text} We sang.`); expect(two.lines.at(-1)).toMatchObject({ on: true }); });
  test('reloaded, then add more: harm that one listener heard stays a harm line without a tick', async () => { const one = await go('', [{ text: 'Rehan was fit today.', parts: [{ at: 0, text: 'Rehan was fit today.', unsure: ['fit'], other: 'Rehan was hit today.' }] }]); expect(one.lines[0].safety).toBeTruthy(); const two = await more(one, [ok]); expect(two.lines[0]).toMatchObject({ on: false, safety: one.lines[0].safety, other: 'Rehan was hit today.' }); });
  test('reloaded, then add more twice: the marks of the first recording stay', async () => { const heard = new Map(), one = await go('', [name]), two = await more(one, [ok], { heard }), three = await prepare({ academy: 'a', coach: '', way: 'said', typed: two.words, earlier: two.parts, heard, facts, sounds: [{ id: 'third', seconds: 3, sound: new Blob(['z']), fromFile: false }] }, services([{ text: 'We ran.', parts: [part('We ran.')] }])); if ('problem' in three) throw three; expect(of(three, 'Karan')[0]).toMatchObject({ guess: true, on: false }); });
  test('reloaded, then written on by hand: what was heard badly stays unsure, what the coach writes is sure', async () => { const one = await go('', [name]), p = await more({ ...one, words: `${one.words} Rehan was brave.` }, [], { earlier: heardIn(one.lines, one.words), way: 'wrote' }); expect(of(p, 'Karan')[0]).toMatchObject({ guess: true, on: false }); expect(of(p, 'Rehan')[0]).toMatchObject({ guess: false, on: true }); });
  test('a doubtful line the coach took away does not come back as sure', async () => { const one = await go('', [shy, ok]), left = one.lines.filter(l => l.student !== 'Rehan'); expect(left).toHaveLength(1); const p = await sorted({ academy: 'a', coach: '', way: 'said', facts }, one.words, heardIn(left, one.words), services([])); expect(of(p, 'Rehan')[0]).toMatchObject({ guess: true, on: false }); expect(p.lines.find(l => /sang/.test(l.text))).toMatchObject({ on: true }); });
  test('one recording of several without words is told; none missing is not', async () => { expect((await go('', [ok, null])).missed).toBe(true); expect((await go('', [ok, shy])).missed).toBe(false); });
  test('the service heard no words, the phone wrote some: they stay, unsure', async () => { const p = await prepare({ academy: 'a', coach: '', way: 'said', typed: '', facts, sounds: [{ id: 's', seconds: 5, sound: new Blob(['x']), fromFile: false, own: 'Rehan was shy today.' }] }, services([null])); if ('problem' in p) throw p; expect(p.missed).toBe(false); expect(p.lines[0]).toMatchObject({ on: false, guess: true }); });
});

/* ---------- a "not" that one of the two heard (P400's point 1, P409) ---------- */
describe('a sentence that one of the two heard turned round waits for the coach', () => {
  const kids = [{ id: 'Rehan', name: 'Rehan Shah' }, { id: 'Mira', name: 'Mira Sen' }], facts = { children: kids, everyone: kids, activities: [], done: [], skills: [], pack: 'x' } as never;
  const after = async (a: string, b: string) => { const parts = compare([part(a)], [b]), text = parts.map(p => p.text).join(' '), p = await prepare({ academy: 'a', coach: '', way: 'said', typed: '', facts, sounds: [{ id: 's', seconds: 5, sound: new Blob(['x']), fromFile: false }] }, { online: () => true, sort: async () => { throw new Error('off'); }, words: async () => ({ text, parts }) } as never); if ('problem' in p) throw p; return p.lines; };
  test.each([['Rehan can jump.', "Rehan can't jump."], ["Rehan can't jump.", 'Rehan can jump.'], ['Rehan can jump.', 'Rehan can’t jump.'], ['Rehan was shy with the new group today.', 'Rehan was not shy with the new group today.'], ['Rehan was not shy with the new group today.', 'Rehan was now shy with the new group today.'], ['रेहान ने आज अच्छा किया।', 'रेहान ने आज अच्छा नहीं किया।'], ['रेहान ने आज अच्छा नहीं किया।', 'रेहान ने आज अच्छा किया।'], ["Rehan can't jump high but Mira can jump high.", "Rehan can jump high but Mira can't jump high."]])('“%s” against “%s”: no tick, and both wordings', async (a, b) => { const lines = await after(a, b); expect(lines.length).toBeGreaterThan(0); for (const l of lines) { expect(l.on).toBe(false); expect(l.other).toBe(b); expect(a).toContain(l.quote); } });
  test.each([["Rehan can't jump.", 'Rehan can’t jump.'], ["Rehan can't jump high today.", 'Rehan cannot jump high today.'], ['Rehan was not shy today.', 'Rehan was not shy today.'], ['Rehan was brave on beam.', 'Rehan was so brave on the beam.']])('“%s” and “%s” mean the same: the tick stays', async (a, b) => { expect((await after(a, b)).map(l => l.on)).toEqual([true]); });
  test('only that sentence waits', async () => { const lines = await after('We sang a song. Rehan can jump.', "We sang a song. Rehan can't jump."); expect(lines.map(l => l.on)).toEqual([true, false]); });
});
