// Common first names in Latin letters and in the script of the message, written down before the first run. Each is asked about in both directions (P125, 24 Dec 2026). Fictional children.
import { expect, it } from 'vitest';
import { namesIn } from '../src/shared/childNames';
import { COMMON, NOT_NEAR, PAIRS, SPELLINGS } from './names-scripts-cases';

const silent = (text: string, name: string) => { const r = namesIn(text, [name]); return !r.certain && !r.ask.length; };
it('the list in Latin letters, the message in the own script', () => { expect(PAIRS.filter(([latin, own]) => silent(own, latin)).map(p => p.join(' '))).toEqual([]); });
it('the list in the own script, the message in Latin letters', () => { expect(PAIRS.filter(([latin, own]) => silent(latin, own)).map(p => p.join(' '))).toEqual([]); });
it('P280’s 351 common names, both ways (QA-DEF-13737)', () => { expect(COMMON.length).toBe(351); expect(COMMON.flatMap(([latin, own]) => [...(silent(`${own} ने आज अच्छा गाया`, latin) ? [`${own} beside ${latin}`] : []), ...(silent(`${latin} sang very well`, own) ? [`${latin} beside ${own}`] : [])])).toEqual([]); });
it('two usual spellings of one name in one script (QA-DEF-13722)', () => { expect(SPELLINGS.flatMap(([a, b]) => [[a, b], [b, a]]).filter(([a, b]) => silent(`${a} ने गाया`, b) || silent(`${a} sang`, b)).map(p => p.join(' beside '))).toEqual([]); });
it('an everyday word that only looks near is not asked about', () => { expect(NOT_NEAR.filter(([text, name]) => !silent(text, name)).map(p => p.join(' | '))).toEqual([]); });
