// A listed name written together with another word: hidden in every field, back in its place in what is shown, and never given to the wrong child (VL-E-07, VL-E-08). Invented names only.
import { describe, expect, it } from 'vitest';
import type { FeedbackRequest, Inputs, Part } from '../../supabase/functions/_shared/voice-lab/contract';
import { checkAnswer, readyFor } from '../../supabase/functions/_shared/voice-lab/check';
import { mayUsePrompt, ORIGINAL, question } from '../../supabase/functions/voice-lab/prompt';
import { runFeedback } from '../../supabase/functions/voice-lab/feedback/run';
import { counted } from '../../supabase/functions/voice-lab/counted';
import { sortByRules } from '../../admin/voice-lab/feedback/rules';
import { ENV, json } from './server-support';

const inputs: Inputs = { subject: 'Dance', className: 'Little Stars', ages: '5 to 7', names: ['Mira', 'Kabir', 'Zoya'], skills: ['Roll'], language: 'auto' };
const ask = (over: Partial<FeedbackRequest> = {}, own: Partial<Inputs> = {}) => question({ engine: 'groq-feedback', words: 'We danced.', instruction: null, ...over, inputs: { ...inputs, ...own } });
const NAME = /mira|kabir|zoya|मीरा|कबीर/iu, none = { coach: [], parent: [], children: [], next: [], unsure: [] };
const look = (words: string, answer: Partial<Record<Part, unknown[]>>, own: Partial<Inputs> = {}) => checkAnswer({ ...none, ...answer }, readyFor(words, { ...inputs, ...own }))!;
/** The joined word, and whom it may be. */
const JOINED: [string, number[]][] = [['TeamMira', [0]], ['MiraKabir', [0, 1]], ['Mira2', [0]], ['2Kabir', [1]], ['KABIRcoach', [1]], ['MIRATeam', [0]], ['कोचKabir', [1]], ['मीराKabir', [0, 1]], ['Kabirकोच', [1]], ['coachMIRAteam', [0]], ['KABIRcoachMIRATeam', [0, 1]], ['Zoya5Kabir', [1, 2]], ['Team\u00ADMira', [0]], ['कोच\u200CKabir', [1]], ['Cafe\u0301Mira', [0]], ['MiraBen', [0]], ['MeeraTeam', [0]]];

describe.each(JOINED)('%s', (word, kids) => {
  it('stands in no part of the question', () => {
    const { ready, question: q } = ask({ words: `${word} danced well. Today ${word} jumped.\nWe liked ${word}, and sang.` }, { subject: `${word} dance`, className: word, ages: `5, ${word} is 6`, skills: [`${word} roll`, 'Roll'] });
    expect(q!.user).toContain('danced well'); expect(q!.user.replace(/Child [A-Z]{1,2}/g, '')).not.toMatch(NAME); expect(JSON.stringify(q!.schema)).not.toMatch(NAME); expect(JSON.parse(q!.user).skills).toHaveLength(2);
    expect(new Set(ready.names.labelsIn(q!.user).flatMap(l => ready.names.who(l)!.ids.map(Number)))).toEqual(new Set(kids));
  });
  it('is refused in a prompt, and given back whole', () => { expect(mayUsePrompt(`Praise ${word} first.`, inputs.names)).toEqual([word]); });
});
describe('the line and its words', () => {
  it.each([['DanceMira', 0], ['Mira2', 0], ['कोचKabir', 1], ['todayKabir', 1]])('%s danced: the line goes to that child, with the words as they were typed', (word, child) => {
    const words = `We sang first. ${word} danced well. We went home.`, { said } = readyFor(words, inputs), s = said.sentences[1], label = s.people[0], r = look(words, { children: [{ child: label, text: `${label} danced well.`, quote: s.sent }] });
    expect(r.dropped).toEqual([]); expect(r.children).toHaveLength(1); expect(r.children[0]).toMatchObject({ child, quote: `${word} danced well.` }); expect(words.slice(r.children[0].from, r.children[0].to)).toBe(r.children[0].quote);
  });
  it.each([['TeamMira', 'Team Mira'], ['KABIRcoach', 'KABIR coach'], ['MiraShah', 'Mira Shah'], ['MiraKabir', 'Mira Kabir'], ['DanceMira', 'Dance Mira']])('%s is read as "%s" is: the same goes out and the same is kept; a team is not the child', (joined, spaced) => {
    const of = (w: string) => { const words = `${w} danced well.`, { said } = readyFor(words, inputs), [s] = said.sentences, r = look(words, { children: s.people.map(child => ({ child, text: 'Danced well.', quote: s.sent })), coach: [{ text: s.sent, quote: s.sent }] }); return { sent: s.sent, children: r.children.map(l => [l.child, l.text]), coach: r.coach.map(l => l.text), why: r.dropped.map(d => d.why) }; };
    expect(of(joined)).toEqual(of(spaced));
  });
  it.each(['MiraKabir', 'मीराKabir', 'KABIRcoachMIRATeam'])('%s danced: nobody can say who, so neither child gets the line', word => {
    const words = `${word} danced well.`, { said } = readyFor(words, inputs), [s] = said.sentences; expect(s.people.length).toBe(2);
    for (const child of [...s.people, 'Child A', 'Child B']) { const r = look(words, { children: [{ child, text: 'Danced well.', quote: s.sent }] }); expect(r.children).toEqual([]); expect(r.dropped).toHaveLength(1); }
  });
  it('capitals that may be cut in two ways, for two listed children: neither is taken for the other', () => {
    const names = ['Kabi', 'Kabir'], words = 'KABIRohan danced well.', { said, names: hidden } = readyFor(words, { ...inputs, names }), [s] = said.sentences; expect(s.sent.replace(/Child [A-Z]{1,2}/g, '')).not.toMatch(/kabi/i);
    expect(new Set(s.people.flatMap(l => hidden.who(l)!.ids))).toEqual(new Set(['0', '1'])); for (const child of ['Child A', 'Child B', ...s.people]) expect(look(words, { children: [{ child, text: 'Danced well.', quote: s.sent }] }, { names }).children).toEqual([]);
  });
  it('a name that itself has a capital inside is that child, and not the other one who is called like its end', () => {
    for (const [words, sent] of [['DeVansh danced well.', 'Child A danced well.'], ['Today TeamDeVansh danced.', 'Today Team Child A danced.'], ['Vansh danced well.', 'Child B danced well.']]) expect(readyFor(words, { ...inputs, names: ['DeVansh', 'Vansh'] }).said.sent).toBe(sent);
    expect(readyFor('DeVansh danced well.', { ...inputs, names: ['Devansh', 'Vansh'] }).said.sent).not.toMatch(/vansh/i);
  });
  it('a name that was listed with a digit is hidden with it and without; two of them are asked', () => {
    for (const w of ['Mira1', 'Mira', 'TeamMira1']) expect(readyFor(`${w} danced well.`, { ...inputs, names: ['Mira1'] }).said.sent, w).not.toMatch(/mira/i);
    const two = { ...inputs, names: ['Mira1', 'Mira2'] }, r = readyFor('Mira2 danced well.', two), [s] = r.said.sentences; expect(s.sent).not.toMatch(/mira/i); expect(look('Mira2 danced well.', { children: [{ child: s.people[0], text: 'Danced well.', quote: s.sent }] }, two).children.map(l => l.child)).not.toContain(0);
  });
  it('an answer that writes a joined name itself is dropped', () => { const r = look('We danced.', { coach: [{ text: 'We danced like TeamMira.', quote: 'We danced' }] }); expect(r.coach).toEqual([]); expect(r.dropped[0].why).toBe('NAME'); });
  it('harm to a joined name stays here', () => { expect(ask({ words: 'Zoya hit TeamMira on the head.' }).question).toBeNull(); });
  it('the fixed rules on the page: the same children, the words as typed', () => {
    const r = sortByRules({ words: 'DanceMira was brave. Mira2 jumped. MiraKabir ran.', inputs } as never); expect(r.ok).toBe(true); if (!r.ok) return; expect(r.children.map(l => [l.child, l.quote])).toEqual([[0, 'DanceMira was brave.'], [0, 'Mira2 jumped.']]); expect(r.unsure.map(l => l.quote)).toEqual(['MiraKabir ran.']); expect(r.dropped).toEqual([]);
  });
});
it('what holds no listed name stays as it was typed', () => {
  const words = 'We used JavaScript and YouTube. The admiral2 and ADMIRALs had 3rd place at 5pm. कोचadmiral sang.'; expect(readyFor(words, inputs).names.apart(words)).toBe(words); expect(readyFor('We used YouTube with admiral2.', inputs).said.sent).toBe('We used YouTube with admiral2.');
});
it('a link with a joined name in it goes as a link: no part of it is left', () => {
  for (const link of ['https://example.test/TeamMira/secretpart', 'www.example.test/x/MiraKabir/secretpart', 'TeamMira@example.test', 'TeamMira.com/secretpart']) { const s = readyFor(`See TeamKabir,${link} now.`, inputs).said.sent; expect(s, link).toContain('an address'); expect(s, link).not.toMatch(/mira|kabir|secretpart/i); }
});
it('the question that is shown is, letter for letter, the one that left', async () => {
  const sent: never[] = [], caught: string[] = [], way = counted({ env: ENV, service: 'groq', sent, use: async () => ({ cloudflare: 1, groq: 1, sarvam: 1 }), send: (async (_u: string, i: RequestInit) => { caught.push(String(i.body)); return json({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(none) } }] }); }) as typeof fetch });
  const r = await runFeedback({ engine: 'groq-feedback', words: 'TeamMira and MiraKabir danced.', instruction: null, inputs: { ...inputs, className: 'TeamMira' } }, { env: ENV, ask: way.ask, sent, signal: new AbortController().signal, code: way.code });
  expect(caught).toHaveLength(1); expect(caught[0]).not.toMatch(NAME); expect(r.sent!.map(s => s.body)).toEqual(caught);
});
it('a prompt, or words, built to be slow are read in well under a second', () => {
  const names = Array.from({ length: 30 }, (_, i) => ['Mira', 'Kabir', 'Zoya', 'Aarav', 'Diya', 'Rehan'][i % 6] + 'abcde'[Math.floor(i / 6)]);
  for (const [name, bad] of [['one word', 'aक1'], ['many words', 'aक1b '], ['capitals', 'MirXa'], ['both cuts', 'ABcD ']] as const) {
    let t = performance.now(); mayUsePrompt(bad.repeat(8000 / bad.length), names); expect(performance.now() - t, `prompt, ${name}`).toBeLessThan(900); t = performance.now(); readyFor(bad.repeat(6000 / bad.length), { ...inputs, names }); expect(performance.now() - t, `words, ${name}`).toBeLessThan(900);
  }
  expect(mayUsePrompt(ORIGINAL, names)).toEqual([]); const knot = 'aक1'.repeat(2666); expect(mayUsePrompt(`Be kind. ${knot}`, names)).toEqual([knot]);
});
