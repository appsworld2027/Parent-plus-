// QA-DEF-14910: a private message that only the server refuses for a name: the coach reads which word, also when the app itself finds nothing to refuse. Fictional names only.
import { afterEach, expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import { forgetNames, knowSpellings } from '../src/shared/childNames';
import { namesInNote } from '../src/voice/service';
import { refusedWord } from '../src/v6/names/refusedWord';
const kids = [{ id: 'k', name: 'Kiran Patel' }, { id: 'r', name: 'Riya Patel' }, { id: 'a', name: 'Aarav Rao' }]; afterEach(forgetNames);
const spell = () => knowSpellings([{ student: 'r', script: 'devanagari', written: 'रिया पटेल' }], 'a1');
it('a word the app takes for the child\u2019s own last name', () => { spell(); const text = 'किरण पटेल ने अच्छा गाया'; expect(namesInNote({ studentId: 'k', scope: 'student', text }, kids).certain).toBe(false); expect(refusedWord(text, 'k', kids)).toBe('पटेल'); });
it('a word the app finds itself is named as before', () => { spell(); expect(refusedWord('रिया ने गाया', 'k', kids)).toBe('रिया'); expect(refusedWord('Aarav sang', 'k', kids)).toBe('Aarav'); });
it('nothing is guessed when no word fits', () => { expect(refusedWord('She sang well', 'k', kids)).toBeUndefined(); expect(refusedWord('Kiran sang well', 'k', kids)).toBeUndefined(); });
/** Zoe came on another phone a minute ago: the server knows her, this list does not (QA-DEF-14961, P311). */
const namesakes = [{ id: 'k', name: 'Kiran Patel' }, { id: 'o', name: 'Kiran Rao' }, { id: 'r', name: 'Riya Patel' }];
for (const text of ['Kiran helped Zoe today', 'Kiran Patel helped Zoe today', 'Zoe and Kiran sang', 'Kiran’s friend Zoe came', 'किरण ने Zoe को सिखाया']) it(`"${text}": never the child it is about`, () => { knowSpellings([{ student: 'o', script: 'devanagari', written: 'किरण राव' }], 'a1'); expect(refusedWord(text, 'k', namesakes)).toBeUndefined(); });
it('a word after the child’s own name is still found', () => { spell(); expect(refusedWord('किरण पटेल ने Zoe को सिखाया', 'k', kids)).toBe('पटेल'); });
