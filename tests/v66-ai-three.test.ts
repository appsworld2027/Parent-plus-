// Three states for a child in a line (10-V6.6-CHANGES 4.4, P314 28 Dec 2026): sure; a guess, which stands on the child with V6's mark; or a question. A safety line is always a question. Long notes are asked in parts. Invented children only, no service is asked.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { LIMITS, SERVER_MS, sortWaitMs, type SortLine } from '../src/contracts/reviewAi';
import { shipped as t } from '../src/library';
import { newDraft, toSave, type DraftFacts } from '../src/v6/review/draft';
import { answerAsk, fromAnswer, kindOf, notThem, sortWords, type SortContext } from '../src/v6/review/sort';
import type { Deps } from '../supabase/functions/_shared/review/http';
import { prepareMoment } from '../supabase/functions/_shared/review/moment';
import { safetyOf } from '../supabase/functions/_shared/review/safe';
import { prepareSort } from '../supabase/functions/_shared/review/sort';
import { createReviewSort } from '../supabase/functions/review-sort/handler';

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`, academy = id(1), kid = (name: string) => ({ id: name, names: [name] });
const R = ['Rehan Khan', 'Aarav Mehta', 'Mira Shah'], raw = (child: string | null, quote: string, over: object = {}) => ({ section: child ? 'student' : 'class', child, text: 'Did it well', quote, activity: null, worked: null, skills: [], theme: null, ...over });
const ask = (list: string[], words: string, others: string[] = []) => prepareSort({ academy, words, way: 'said', children: list.map(kid), others, activities: [], skills: [] });
/** The lines of a service that puts the last sentence on each child in it, or on the child before for "he". */
function lines(list: string[], words: string, others: string[] = []): SortLine[] {
  const p = ask(list, words, others); if (!p.question) return p.check(null)!.lines; const rows = (JSON.parse(p.question.user).words as string).split('\n'), last = rows[rows.length - 1], of = last.match(/Child [A-Z]+/g) ?? rows.join(' ').match(/Child [A-Z]+/g)?.slice(-1) ?? [];
  return p.check({ lines: [...new Set(of)].map(c => raw(c, last)), ideas: [] })!.lines;
}
const state = (l: SortLine | undefined) => (!l ? 'none' : l.student ? (l.guess ? 'guess' : 'sure') : 'ask'), first = (...a: Parameters<typeof lines>) => { const l = lines(...a)[0]; return [state(l), l?.student ?? l?.ask.join() ?? '']; };
const ctx = (list: string[], everyone: string[] = []): SortContext => ({ children: list.map(name => ({ id: name, name })), everyone: everyone.map(name => ({ id: name, name })), activities: [], skills: [], way: 'said' });
const phone = (list: string[], words: string, everyone: string[] = []) => sortWords(words, ctx(list, everyone)).map(l => (kindOf(l) === 'ask' ? 'ask' : l.student ? (l.guess ? 'guess' : 'sure') : 'nobody'));

describe('server and phone: the same three answers', () => {
  test.each(['Rehan climbed well.', 'Rehan ne climb kiya.', 'Today Rehan did well.', 'Aaj Rehan ne accha kiya.', 'Kal Rehan ne accha kiya.', 'Sirf Rehan ne accha kiya.', 'Haan Rehan ne accha kiya.', 'Finally Rehan did well.', 'I gave Rehan more time.', 'Next time give Rehan more paint.', 'Give Rehan more time.', 'Help Rehan more.', 'Praise Rehan for trying.', 'Remind Rehan to wait.', 'Saw Rehan try again.', 'Rehan’s balance was better.'])('sure: %s', w => { expect(first(R, w)).toEqual(['sure', 'Rehan Khan']); expect(phone(R, w)).toEqual(['sure']); });
  test.each([['दिया ने अच्छा गाया।', ['Diya Rao', 'Kabir Sethi']], ['Arav climbed well.', ['Aarav Mehta', 'Mira Shah']], ['रेहान ने अच्छा किया।', R], ['rehan climbed well.', R], ['Riya climbed well.', ['Rhea Das']]] as [string, string[], string[]?][])('a guess, on that child: %s', (w, list, others) => { expect(first(list, w, others)).toEqual(['guess', list[0]]); expect(phone(list, w, others)).toEqual(['guess']); });
  // V6's own class has a Diya, and V6 asks and marks nothing (P314, 28 Dec 2026).
  test.each([['Khushi climbed well.', 'Khushi Verma'], ['Khushi ne climb kiya.', 'Khushi Verma'], ['Diya’s balance was better.', 'Diya Rao'], ['Diya was very engaged but needs more practice with colour mixing.', 'Diya Rao'], ['Diya helped a friend finish.', 'Diya Rao'], ['Give Krishna more time.', 'Krishna Rao'], ['Joy was excited.', 'Joy Das']])('a name that is also a word, with a capital, where a person stands: sure: %s', (w, who) => { expect(first([who, 'Aarav Mehta'], w)).toEqual(['sure', who]); expect(phone([who, 'Aarav Mehta'], w)).toEqual(['sure']); });
  test.each([['Khushi ki baat hai.', 'Khushi Verma'], ['Sab khushi se khele.', 'Khushi Verma'], ['The joy was visible.', 'Joy Das'], ['May was hot.', 'May Rao'], ['Maine Diya jalaya.', 'Diya Rao'], ['Hope to do more next time.', 'Hope Das']])('the word itself is never sure: %s', (w, who) => { expect(first([who], w)[0], w).not.toBe('sure'); expect(phone([who], w), w).not.toContain('sure'); });
  test('typed in small letters: sure, unless one may mean the word; heard: a guess', () => { const typed = (n: string, w: string) => { const l = sortWords(w, { ...ctx([n]), way: 'wrote' })[0]; return l.student ? (l.guess ? 'guess' : 'sure') : 'other'; }; expect(typed('Raj Rao', 'raj was shy.')).toBe('sure'); expect(typed('Rehan Khan', 'rehan was shy.')).toBe('sure'); expect(typed('Khushi Rao', 'khushi was shy.')).toBe('guess'); expect(phone(['Rehan Khan'], 'rehan was shy.')).toEqual(['guess']); });
  // The note is about this class (P314, 28 Dec 2026).
  test('a namesake in another class changes nothing for the exact name; another spelling stays a guess, another surname a question', () => {
    for (const other of ['Rehan Shah', 'रेहान शाह', 'Rehaan Roy']) { expect(first(R, 'Rehan climbed well.', [other]), other).toEqual(['sure', 'Rehan Khan']); expect(phone(R, 'Rehan climbed well.', [other]), other).toEqual(['sure']); }
    expect(first(['Rehan Khan', 'Rehaan Roy'], 'Rehan climbed well.')[0]).toBe('ask'); expect(first(R, 'Rehan Shah climbed well.', ['Rehan Shah'])[0]).toBe('ask'); expect(phone(R, 'Rehan Shah climbed well.', ['Rehan Shah'])).toEqual(['ask']); expect(first(['Aarav Mehta'], 'Arav climbed well.', ['Aarav Roy'])[0]).toBe('guess');
  });
  test('the word as said comes with a guess', () => { expect(lines(R, 'Arav climbed well.')[0]).toMatchObject({ student: 'Aarav Mehta', guess: true, ask: [], unknown: 'Arav' }); });
  test('"he" and "she" right after one named child', () => { for (const w of ['Rehan was calm. He tried again.', 'Rehan was calm. She tried again.', 'Arav was calm. He tried again.']) { expect(state(lines(R, w)[0]), w).toBe('guess'); expect(phone(R, w)[1], w).toBe('guess'); } expect(first(R, 'Rehan was hesitant at first, but by the end he walked alone.')).toEqual(['guess', 'Rehan Khan']); });
  test.each([['two of this class', ['Mira Shah', 'Mira Iyer'], 'Mira climbed well.'], ['two that sound alike', ['Rhea Das', 'Riya Roy'], 'Riya climbed well.'], ['not in the class', R, 'Kiyan was fast.'], ['another surname', R, 'Rehan Shah climbed.'], ['spelled as a child of another class', ['Rhea Das'], 'Riya climbed well.', ['Riya Roy']],
    ...['The child behind Rehan climbed.', 'The kid next to Rehan climbed.', 'Two boys around Rehan climbed.', 'Everyone except Rehan climbed.', 'Unlike Rehan, the new child climbed well.', 'Rehan’s mother was happy.', 'Rehan\'s sister climbed well.', 'Rehan ki mummy khush thi.', 'Rehan ke siwa sab ne climb kiya.', 'Rehan ke peeche wala baccha khush tha.', 'Rehan ko chhod kar sab chadhe.', 'Not Rehan, the tall one.', 'Rehan ran, Zubin climbed.', 'Rehan ran as Mia climbed.', 'Rehan sir ne climb kiya.', 'Coach Rehan climbed.', 'Rehan watched while the smallest child climbed.', 'Rehan ke jagah kunal aaya.'].map(w => ['not the one who does it, or somebody else is there', R, w])] as [string, string[], string, string[]?][])('asked, %s: %#', (_w, list, w, others) => { expect(first(list, w, others)[0], w).toMatch(/ask|none/); expect(phone(list, w, others), w).not.toContain('sure'); expect(phone(list, w, others), w).not.toContain('guess'); });
  test('रेहान के पीछे वाला बच्चा, रेहान की मम्मी', () => { for (const w of ['रेहान के पीछे वाला बच्चा खुश था।', 'रेहान की मम्मी खुश थी।', 'रेहान के सिवा सब ने गाया।']) expect(first(['रेहान खान'], w)[0], w).toBe('ask'); });
  test('two children: the one who does it is a guess, the one it is done to is asked', () => {
    expect(lines(R, 'Aarav gave Mira a turn.').map(l => [state(l), l.student ?? l.ask.join()])).toEqual([['guess', 'Aarav Mehta'], ['ask', 'Mira Shah']]); expect(phone(R, 'Aarav gave Mira a turn.')).toEqual(['sure', 'ask']);
    for (const w of ['Aarav was shy but confident with Mira.', 'Aarav jumped and gave Mira a turn.']) { expect(lines(R, w).map(state), w).toEqual(['guess', 'ask']); expect(phone(R, w), w).toEqual(['sure', 'ask']); } expect(lines(['Rehan Khan', 'Kabir Sethi'], 'Rehan ne ball li aur Kabir ko di.').map(state)).toEqual(['guess', 'ask']); expect(phone(['Rehan Khan', 'Kabir Sethi'], 'Rehan और Kabir ने मिलकर tower बनाया।')).toEqual(['guess', 'guess']); expect(lines(R, 'Aarav was away, so I gave Mira more turns.').map(state)).toEqual(['guess', 'guess']);
    expect(lines(R, 'Rehan and Mira worked well.').map(state)).toEqual(['guess', 'guess']); expect(phone(R, 'Rehan was brave but Aarav needs practice.')).toEqual(['sure', 'sure']); expect(lines(R, 'Rehan or Mira worked well.').map(state)).toEqual(['ask', 'ask']);
  });
  test('"she" after somebody’s mother, or after two children, is nobody', () => { for (const w of ['Rehan’s mother came. She was happy.', 'Rehan and Mira ran. She was happy.']) expect(lines(R, w).filter(l => l.quote.startsWith('She')), w).toEqual([]); });
});

describe('how much is asked', () => {
  const all = JSON.parse(readFileSync('testing/v6/ai-measure/notes.json', 'utf8')) as { children: string[]; notes: { id: string; text: string; about: string[] }[] };
  test('the 34 invented notes, names clear: at most one line in five is a question, and every other line is on the right child', () => {
    let count = 0, asked = 0; const wrong: string[] = [];
    for (const n of all.notes.filter(x => x.about.length)) {
      const p = ask(all.children, n.text), rows = p.question ? (JSON.parse(p.question.user).words as string).split('\n') : [];
      const got = p.question ? p.check({ lines: rows.flatMap(r => [...new Set(r.match(/Child [A-Z]+/g) ?? [])].map(c => raw(c, r))), ideas: [] })!.lines : [];
      for (const l of got.filter(x => x.section === 'student' && !x.safety)) { count++; if (!l.student) asked++; else if (!n.about.includes(l.student)) wrong.push(`${n.id} ${l.student}`); }
    }
    expect(wrong).toEqual([]); expect(count).toBeGreaterThan(30); expect(asked / count, `${asked} of ${count}`).toBeLessThanOrEqual(0.2);
  });
});

describe('safety lines are always asked', () => {
  test.each(['Rehan was crying.', 'Rehan fell.', 'The child behind Rehan fell.', 'The kid next to Rehan was crying.', 'Rehan’s mother was crying.', 'Everyone except Rehan was crying.', 'Rehan was not hurt.', 'Rehan came. He was crying.'])('%s', w => {
    const l = ask(R, w).check({ lines: [], ideas: [] })!.lines.filter(x => x.safety); expect(l).toHaveLength(1); expect(l[0]).toMatchObject({ student: null, ask: ['Rehan Khan'] });
    const p = sortWords(w, ctx(R)).filter(x => x.safety); expect(p).toHaveLength(1); expect(p[0]).toMatchObject({ student: null, on: false, ask: ['Rehan Khan'] });
  });
  test('whose mother it was stays in the line', () => { expect(ask(R, 'Rehan’s mother was crying.').check(null)!.lines[0].text).toBe('Rehan’s mother was crying'); });
  test('a line of the service that speaks of an accident', () => { const p = ask(R, 'Rehan was brave.'); expect(p.check({ lines: [raw('Child A', 'Child A was brave', { text: 'Fell and was bleeding' })], ideas: [] })!.lines).toMatchObject([{ student: null, ask: ['Rehan Khan'], safety: 'injury' }]); });
  test('one answer for a spelling does not settle a safety line', () => { const l = answerAsk(sortWords('Kiyan was fast. Kiyan fell.', ctx(R)), 0, 'Rehan Khan'); expect(l.map(x => x.student)).toEqual(['Rehan Khan', null]); });
  test('an answer of the server that names a child for it is asked all the same', () => { const w = 'Rehan fell.', a = fromAnswer({ lines: [{ id: 'l0', section: 'student', text: 'Fell', quote: w, from: 0, to: w.length, student: 'Rehan Khan', ask: [], unknown: null, guess: false, activity: null, worked: null, skills: [], theme: null, safety: 'injury' }], ideas: [], rest: [] }, w, ctx(R)); expect(a.lines[0]).toMatchObject({ student: null, ask: ['Rehan Khan'], on: false }); });
});

describe('a guess on the phone', () => {
  const facts = { children: [{ id: 'Aarav Mehta', name: 'Aarav Mehta' }, { id: 'Mira Shah', name: 'Mira Shah' }], everyone: [], activities: [], done: [], skills: [], pack: 'x', topic: null, course: null, month: null, week: null, lesson: null } as DraftFacts;
  test('stands on the child, ticked, with the word that was said', () => { expect(sortWords('Arav was calm.', ctx(R))[0]).toMatchObject({ student: 'Aarav Mehta', on: true, guess: true, said: 'Arav', ask: [], unknown: false }); });
  test('one tap takes it off the child; the answer settles every line with that spelling and is no guess', () => {
    const l = sortWords('Arav was calm. We sang. Arav ran fast. He sat down.', ctx(R)), off = notThem(l, l[0].id); expect(off[0]).toMatchObject({ student: null, on: false, said: 'Arav', guess: false }); expect(kindOf(off[0])).toBe('ask'); expect(off[2]).toMatchObject({ student: 'Aarav Mehta', guess: true });
    const done = answerAsk(off, 0, 'Mira Shah'); expect(done.map(x => [x.student, x.guess])).toEqual([['Mira Shah', false], [null, false], ['Mira Shah', false], ['Mira Shah', false]]); expect(done[0].touched).toBe(true); /* an idea about the first child goes */
  });
  test('"he" that was somebody else can be answered as well', () => { const l = sortWords('Rehan was calm. He tried again.', ctx(R)), off = notThem(l, l[1].id); expect(off[1]).toMatchObject({ student: null, said: 'he' }); expect(answerAsk(off, 1, 'Mira Shah').map(x => x.student)).toEqual(['Rehan Khan', 'Mira Shah']); });
  test('saved only as the coach left it: ticked, on that child; a line that was taken off waits for an answer', () => { const l = sortWords('Arav was calm.', ctx(R)), d = { ...newDraft({ session: 's', batch: 'b', name: 'n', startsAt: '', endsAt: '' }), step: 'review' as const, lines: l }; expect(toSave(d, facts, t).lines.map(x => x.student)).toEqual(['Aarav Mehta']); expect(toSave({ ...d, lines: notThem(l, l[0].id) }, facts, t).lines).toEqual([]); });
  test('a part of a long note that came back is read as a whole: "he" finds the child before it', () => { const w = 'Rehan was calm. He tried again.', at = (q: string) => ({ quote: q, from: w.indexOf(q), to: w.indexOf(q) + q.length }), a = fromAnswer({ lines: [], ideas: [], rest: [at('Rehan was calm.'), at('He tried again.')] }, w, ctx(R)); expect(a.lines.map(l => [l.student, l.guess, w.slice(l.from!, l.from! + l.quote!.length)])).toEqual([['Rehan Khan', false, 'Rehan was calm.'], ['Rehan Khan', true, 'He tried again.']]); });
  test('what the server is not sure of is not made sure by the phone', () => { const w = 'Rehan was calm.', line = (o: object) => fromAnswer({ lines: [{ id: 'l0', section: 'student', text: 'Calm', quote: w, from: 0, to: w.length, student: 'Rehan Khan', ask: [], unknown: null, guess: false, activity: null, worked: null, skills: [], theme: null, safety: null, ...o }], ideas: [], rest: [] }, w, ctx(R)).lines[0]; expect(line({})).toMatchObject({ student: 'Rehan Khan', guess: false }); expect(line({ guess: true })).toMatchObject({ student: 'Rehan Khan', guess: true, on: true, said: 'Rehan' }); expect(line({ student: null, ask: ['Rehan Khan'] })).toMatchObject({ student: null, on: false, ask: ['Rehan Khan'] }); });
});

describe('words that were missed', () => {
  test.each(['Aarav ne Mira ko chheda.', 'आरव ने मीरा को छेड़ा।', 'Aarav Mira ko chhed raha tha.', 'आरव मीरा को छेड़ रहा था।', 'Chhedkhani hui.', 'छेड़छाड़ हुई।', 'Aarav ne Mira ko patak diya.', 'आरव ने मीरा को पटक दिया।', 'आरव ने मीरा को पटका।', 'Aarav ne Mira ko gira diya.', 'आरव ने मीरा को गिरा दिया।', 'Aarav poked Mira in the eye.', 'Aarav poked her.', 'Mira poked Aarav.', 'Mira teased Aarav.', 'Mira teased Ishaan.', 'He poked his eye.', 'Aarav teased Mira.', 'Aarav called Joy a bad word.'])('harm: %s', s => { expect(['harm', 'disclosure', 'injury']).toContain(safetyOf(s)); });
  test.each(['Mira ka pair dukh raha tha.', 'मीरा का पैर दुख रहा था।', 'Mira ke pet mein dard tha.', 'Mira ka sir dukhta hai.', 'मीरा का सिर दुख रहा है।', 'Rehan stubbed his toe.', 'Rehan pulled a muscle.', 'Rehan banged his forehead.', 'Mira got poked in the eye.'])('injury: %s', s => { expect(['injury', 'harm']).toContain(safetyOf(s)); });
  test.each(['मीरा सहम गई।', 'Mira had a meltdown.', 'Mira hid under the table and would not come out.', 'Mira ko dukh hua.'])('distress: %s', s => { expect(safetyOf(s)).toBe('distress'); });
  test.each(['Usne ball ko patak diya.', 'गेंद को पटक दिया।', 'Rehan ne ball patki.', 'Rehan ne ball ko pakda.', 'दिया ने गेंद पकड़ी और कबीर को दी।', 'Mira ne ball pakdi aur Kabir ko di.', 'Humne raag chheda.', 'हमने तान छेड़ी।', 'Rehan poked a hole in the paper.', 'Pair upar rakho.', 'Mira called out the answer.'])('fine: %s', s => { expect(safetyOf(s)).toBeNull(); });
});

describe('long notes', () => {
  afterEach(() => { vi.useRealTimers(); });
  const env = { REVIEW_SORT_AI: 'on', CLOUDFLARE_ACCOUNT_ID: 'acc00000000000000000', CLOUDFLARE_API_TOKEN: 't', CLOUDFLARE_ZDR_CONFIRMED: 'yes', GROQ_API_KEY: 'k', GROQ_ZDR_CONFIRMED: 'yes' }, note = (n: number) => Array.from({ length: n }, (_, i) => `The game number ${'bcdfghjklmpqrstvwxz'[i % 19]}${'bcdfghjklmpqrstvwxz'[Math.floor(i / 19)]} went on.`).join(' ');
  type Sent = { words: string; before?: string }; const of = (i?: RequestInit): Sent => JSON.parse(JSON.parse(String(i!.body)).messages[1].content);
  const says = (u: Sent) => new Response(JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify({ lines: u.words.split('\n').map((q, n) => raw(null, q, { text: `The game went on ${'abcdefghijklmnopqrstuvwxyz'[n % 26]}${'abcdefghijklmnopqrstuvwxyz'[Math.floor(n / 26)]}` })), ideas: [] }) } }] }));
  const run = async (words: string, fetcher: (u: Sent, url: string, i?: RequestInit) => Promise<Response>) => {
    const reserve = vi.fn(async () => 'ok' as const), sent: Sent[] = [], d: Deps = { env, verifyUser: async () => ({ id: id(2) }), coach: async () => new Set(), names: async () => [], reserve, fetch: (async (url: unknown, i?: RequestInit) => { const u = of(i); sent.push(u); return fetcher(u, String(url), i); }) as typeof fetch };
    const r = await createReviewSort(d)(new Request('https://f.test/x', { method: 'POST', headers: { Authorization: 'Bearer good' }, body: JSON.stringify({ academy, words, way: 'said', children: [{ id: id(3), names: ['Rehan Khan'] }], activities: [], skills: [] }) })); return { status: r.status, body: await r.json() as { code?: string; lines: SortLine[]; rest: { quote: string; from: number; to: number }[] }, sent, reserve };
  };
  const kept = (words: string, b: { lines: SortLine[]; rest: { quote: string; from: number; to: number }[] }) => [...b.lines, ...b.rest].sort((a, z) => a.from - z.from).map(x => words.slice(x.from, x.to));
  test.each([1100, 2300, 3500, 5900])('%i letters: at most 3 questions side by side, one use, nothing lost or doubled', async letters => {
    const words = note(Math.floor(letters / 28)); let open = 0, most = 0; const r = await run(words, async u => { most = Math.max(most, ++open); await new Promise(ok => setTimeout(ok, 5)); open--; return says(u); });
    expect(r.status).toBe(200); expect(r.sent.length).toBeLessThanOrEqual(3); expect(most).toBe(r.sent.length); expect(r.reserve).toHaveBeenCalledTimes(1); expect(kept(words, r.body).join(' ')).toBe(words); expect(r.body.lines.length).toBeLessThanOrEqual(LIMITS.lines); expect(new Set(r.body.lines.map(l => l.id)).size).toBe(r.body.lines.length);
  });
  test('a part that fails or is late comes back as said; the others stand, within 15 seconds', async () => {
    const words = note(100); vi.useFakeTimers(); for (const bad of [async () => new Response('{}', { status: 500 }), () => new Promise<Response>(() => undefined)]) {
      let r: Awaited<ReturnType<typeof run>> | null = null; void run(words, async u => (u.words.includes('number bb went') ? bad() : says(u))).then(x => { r = x; }); await vi.advanceTimersByTimeAsync(SERVER_MS.sort); expect(r).not.toBeNull(); const got = r!; expect(got.status).toBe(200); expect(got.body.rest.length).toBeGreaterThan(20); expect(got.body.rest[0].quote).toBe('The game number bb went on.'); expect(got.body.lines.length).toBeGreaterThan(20); expect(kept(words, got.body).join(' ')).toBe(words);
    }
  });
  test('when every part fails it is no answer', async () => { expect((await run(note(100), async () => new Response('{}', { status: 429 }))).body.code).toBe('BUSY'); expect((await run(note(100), async () => new Response('{}', { status: 500 }))).body.code).toBe('PROVIDER'); });
  test('a quote of one part is not looked for in another', () => { const words = `${note(43)} Good energy. ${note(43)}`, p = ask(R, words), n = p.questions.findIndex(q => q.user.includes('Good energy')), other = p.questions.map((_q, i) => ({ lines: i === n ? [] : [raw(null, 'Good energy')], ideas: [] })); expect(p.checkAll(other)!.lines).toEqual([]); });
  test('dictation without a stop: cut between words, no safety word lost at the cut', () => { const w = 'we ran and jumped around the hall '.repeat(110).trim().replaceAll(' and ', ' '), p = ask(R, w), users = p.questions.map(q => (JSON.parse(q.user) as Sent).words); expect(users).toHaveLength(3); expect(w.startsWith(users.join(' ').replace(/\s+/g, ' '))).toBe(true); for (const u of users) expect(u.length).toBeLessThan(1500);
    for (let pad = 440; pad < 500; pad += 3) { const line = `${'la '.repeat(200).slice(0, pad).trim()} then rehan kicked him very hard ${'la '.repeat(60).trim()}`; expect(ask(R, line).questions.map(q => q.user).join(), String(pad)).not.toMatch(/kicked|him/); } });
  test('the app waits 15 seconds for every length, the server answers before', () => { for (const n of [10, 301, 6000]) expect(sortWaitMs('a'.repeat(n))).toBe(15_000); expect(SERVER_MS.sort).toBeLessThan(15_000); expect(SERVER_MS).not.toHaveProperty('sortLong'); });
});

describe('the notes of a moment', () => {
  const heard = (said: string, visible: string[], child: string | null = null) => { const p = prepareMoment({ academy, at: [1], seconds: 9, said, wrote: '', subject: 'Gym', theme: '', activity: null, skills: ['Balance'], children: [...R, 'Khushi Verma'].map(kid), others: ['Kabir Sethi'], visible, none: false }), sent = (JSON.parse(p.question.user).heard as string).split('\n'), quote = sent[sent.length - 1], c = child ?? /Child [A-Z]+/.exec(quote)?.[0] ?? 'Child A'; return p.check({ title: 'x', happened: [{ at: 1, text: 'The mats are ready' }], points: [{ text: 'Legs were wide', from: 'words', at: null, quote, child: c, skill: 'Balance', going: 'well', try_next: null }] })!.points.map(x => [x.student, x.guess, x.skills.length]); };
  test('sure, and a guess that keeps its skill', () => { expect(heard('Rehan climbed well.', R)).toEqual([['Rehan Khan', false, 1]]); expect(heard('Khushi climbed well.', [...R, 'Khushi Verma'])).toEqual([['Khushi Verma', false, 1]]); expect(heard('Arav climbed well.', R)).toEqual([['Aarav Mehta', true, 1]]); expect(heard('Rehan was calm. He tried again.', R, 'Child A')).toEqual([['Rehan Khan', true, 1]]); });
  test('no name in the words, and only one child can be seen: a guess', () => { expect(heard('Legs were wide this time.', ['Rehan Khan'])).toEqual([['Rehan Khan', true, 1]]); expect(heard('Legs were wide this time.', R)).toEqual([[null, false, 0]]); });
  test('never on a child when somebody else is meant, or for a safety word', () => { for (const w of ['The child behind Rehan climbed.', 'Rehan’s mother was happy.', 'The other boy did it well.']) for (const [s] of heard(w, ['Rehan Khan'])) expect(s, w).toBeNull(); const p = prepareMoment({ academy, at: [1], seconds: 9, said: 'Rehan was brave.', wrote: '', subject: 'Gym', theme: '', activity: null, skills: [], children: R.map(kid), visible: R, none: false }); expect(p.check({ title: 'x', happened: [], points: [{ text: 'Fell on the mat', from: 'words', at: null, quote: 'Child A was brave', child: 'Child A', skill: null, going: null, try_next: null }] })!.points).toMatchObject([{ student: null, guess: false, safety: 'injury' }]);
    const seen = prepareMoment({ academy, at: [1], seconds: 9, said: '', wrote: '', subject: 'Gym', theme: '', activity: null, skills: [], children: R.map(kid), visible: ['Rehan Khan'], none: false }), saw = (text: string) => seen.check({ title: 'x', happened: [], points: [{ text, from: 'picture', at: 1, quote: '', child: 'Child A', skill: null, going: null, try_next: null }] })!.points[0].student; expect(saw('Stands on the beam')).toBe('Rehan Khan'); expect(saw('Fell on the mat')).toBeNull(); });
});
