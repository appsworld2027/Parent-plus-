// The whole-way measurement of spoken notes (testing/v6/ai-measure/path.measure.ts): a line on a wrong child is never counted as anything else. No service is asked here.
import { describe, expect, test } from 'vitest';
import { scoreNote, table, type Row } from '../testing/v6/ai-measure/score';

const line = (o: object) => ({ section: 'student' as const, student: null, ask: [], unknown: false, guess: false, text: 'Was brave', said: null, safety: null, ...o }), name = (id: string) => ({ a: 'Aarav Patil', k: 'Kabir Menon' })[id] ?? id;
describe('which child a line stands on', () => {
  test('without a mark, with one, asked, and lost', () => {
    expect(scoreNote(['Aarav Patil', 'Kabir Menon'], [line({ student: 'a' }), line({ student: 'k', guess: true })], name)).toMatchObject({ sure: 1, guess: 1, asked: 0, lost: [], wrongSure: [], wrongGuess: [] });
    expect(scoreNote(['Aarav Patil', 'Kabir Menon'], [line({ ask: ['a', 'x'] })], name)).toMatchObject({ sure: 0, asked: 1, lost: ['Kabir Menon'], wrongAsk: [] });
  });
  test('a wrong child is told, also beside a right one', () => {
    expect(scoreNote(['Aarav Patil'], [line({ student: 'a' }), line({ student: 'k' })], name)).toMatchObject({ sure: 1, wrongSure: ['Kabir Menon: Was brave'] });
    expect(scoreNote([], [line({ student: 'k', guess: true }), line({ ask: ['a'] }), line({ unknown: true })], name)).toMatchObject({ wrongSure: [], wrongGuess: ['Kabir Menon: Was brave'], wrongAsk: ['Aarav Patil? Was brave'], open: 1 });
  });
  test('the table: words invented in an empty room, and notes without an answer, are named', () => {
    const row = (o: Partial<Row>): Row => ({ id: 'en01', language: 'en', room: 'quiet', said: 'x', heard: 'x', code: '', ms: 1000, words: 1, wrong: 0, pairs: [], ...scoreNote([], [], name), ...o });
    const t = table([row({}), row({ id: 'no01', said: '', heard: 'Thank you all' }), row({ id: 'en02', heard: '', code: 'BUSY' })], 'try'); expect(t).toContain('| all | 1 |'); expect(t).toContain('no01 WORDS NOBODY SAID: Thank you all'); expect(t).toContain('en02 (BUSY)');
  });
});
