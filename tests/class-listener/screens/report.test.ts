// The report is made from the files of the class; a figure the phone does not give is left out, never shown as 0 (ORDER.md, section 5).
import { describe, expect, it } from 'vitest';
import { exportText, makeReport, rows, type Facts } from '../../../listener/report/index.ts';
import { ID, info, meter, pieces, summary, transcript } from './standin.ts';

const facts = (more: Partial<Facts> = {}): Facts => ({ info: info(), pieces: pieces(3600), meters: [meter(0, 90), meter(3600, 81)], transcript: transcript(200), summaries: [summary()], ratings: [], summaryReadyAfter: 42, phone: { phone: 'Test phone', system: 'Android 17', app: '0.1.0' }, ...more });
const by = { engine: 'shruti', ai: 'rules' } as const;
const shown = (more: Partial<Facts> = {}) => Object.fromEntries(rows(makeReport(ID, facts(more))).map(r => [r.label, r.value]));

describe('figures', () => {
  it('counts minutes recorded and missing apart: a call and a hole are missing, not recorded', () => {
    const p = pieces(3600, [10, 11]).filter((_, i) => i !== 20), r = makeReport(ID, facts({ pieces: p }));
    expect(r.minutes * 60).toBeCloseTo(3585, 0); expect(r.missing * 60).toBeCloseTo(15, 0);
    expect(shown({ pieces: p })).toMatchObject({ 'Time recorded': '59 min 45 s', 'Time missing': '15 s' });
    expect(shown()['Time missing']).toBe('None');
  });
  it('says battery, worst heat, most memory, time to the summary, engine, words and doubtful words', () => {
    const s = shown({ meters: [meter(0, 90), meter(1800, 85, { heat: 'moderate', memoryMb: 340 }), meter(3600, 81, { heat: 'light' })] });
    expect(s).toMatchObject({ 'Battery used': '9 %', Heat: 'Moderate warning', 'Most memory used': '340 MB', 'Summary ready after': '42 s', Engine: 'Shruti (cactus 4.2.2)', 'Summary written by': 'Fixed rules, no AI', 'Where the sound was': 'Sound stays on the phone', Words: '200', 'Words marked doubtful': '12 (6 %)' });
  });
  it('leaves the battery out when the phone does not say it (-1)', () => { expect(shown({ meters: [meter(0, -1), meter(3600, -1)] })).not.toHaveProperty('Battery used'); });
  it('leaves out what the phone does not give', () => {
    const s = shown({ meters: [], summaryReadyAfter: null, transcript: null });
    for (const label of ['Battery used', 'Heat', 'Most memory used', 'Summary ready after', 'Engine', 'Where the sound was', 'Words', 'Words marked doubtful']) expect(s, label).not.toHaveProperty(label);
    expect(shown({ meters: [meter(0, 90), meter(60, 95, { charging: true })] })).not.toHaveProperty('Battery used');
    expect(shown({ meters: [meter(0, 90, { heat: 'unknown' })] })).not.toHaveProperty('Heat');
    expect(shown({ pieces: [] })).not.toHaveProperty('Time recorded');
  });
  it('does not say "0 doubtful" for an engine that gives no scores', () => {
    const t = transcript(20); for (const u of t.utterances) for (const w of u.words) { w.score = null; w.doubtful = false; }
    const s = shown({ transcript: t }); expect(s.Words).toBe('20'); expect(s).not.toHaveProperty('Words marked doubtful');
    expect(makeReport(ID, facts({ transcript: t })).doubtful).toBeNull(); expect(makeReport(ID, facts({ transcript: null })).doubtful).toBeNull();
  });
  it('says "None" when the engine gives scores and doubted no word: a real 0 is a figure', () => {
    const t = transcript(20); for (const u of t.utterances) for (const w of u.words) w.doubtful = false;
    expect(makeReport(ID, facts({ transcript: t })).doubtful).toBe(0); expect(shown({ transcript: t })['Words marked doubtful']).toBe('None');
  });
  it('keeps a memory that was not measured as not known, never as 0', () => { expect(makeReport(ID, facts({ meters: [] })).memoryMb).toBeNull(); expect(makeReport(ID, facts({ meters: [meter(0, 90, { memoryMb: 0 })] })).memoryMb).toBeNull(); });
  it('adds up the requests and their size over every AI that was used', () => {
    const sent = { ai: 'groq-feedback' as const, body: 'x', bytesOut: 9000, bytesIn: 1000, ms: 5 };
    expect(shown({ summaries: [summary(), summary({ ai: 'groq-feedback', sent: [sent, sent] })] })).toMatchObject({ 'AI requests': '2', 'Size of the AI requests': '20.0 KB' });
    expect(shown()).toMatchObject({ 'AI requests': '0' }); expect(shown()).not.toHaveProperty('Size of the AI requests');
  });
  it('does not count a request that was prepared but never left', () => {
    const left = { ai: 'groq-feedback' as const, body: 'x', bytesOut: 9000, bytesIn: 1000, ms: 5 }, stayed = { ...left, bytesOut: 0, bytesIn: 0 };
    expect(shown({ summaries: [summary({ ai: 'groq-feedback', sent: [stayed, left] })] })).toMatchObject({ 'AI requests': '1', 'Size of the AI requests': '10.0 KB' });
    const none = shown({ summaries: [summary({ ai: 'groq-feedback', sent: [stayed] })] }); expect(none).toMatchObject({ 'AI requests': '0' }); expect(none).not.toHaveProperty('Size of the AI requests');
  });
  it('counts my ratings for each AI', () => {
    expect(shown({ ratings: [{ ...by, line: '1', verdict: 'right' }, { ...by, line: '2', verdict: 'wrong-child' }, { ...by, ai: 'groq-feedback', line: '1', verdict: 'wrong' }, { ...by, line: null, verdict: 'missing', part: 'child', text: 'Zoya jumped' }] })).toMatchObject({
      'My rating of Fixed rules, no AI': '1 right, 0 wrong, 1 wrong child, 1 missing', 'My rating of GPT-OSS 120B on Groq': '0 right, 1 wrong, 0 wrong child, 0 missing' });
  });
});
describe('export', () => {
  it('holds the figures and no name, no word of the class, no text I typed and no sound', () => {
    const text = exportText(makeReport(ID, facts({ info: info({ name: 'Mira and Kabir' }), ratings: [{ ...by, line: null, verdict: 'missing', part: 'child', text: 'Zoya jumped far' }] })));
    expect(text).toContain('Battery used: 9 %'); expect(text).toContain('Test phone'); expect(text).toContain('1 missing');
    for (const no of ['Mira', 'Kabir', 'Zoya', 'jumped', 'मीरा', '.aac', 'Forward roll', 'Tuesday']) expect(text).not.toContain(no);
  });
});
