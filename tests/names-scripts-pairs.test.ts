// Common first names in Latin letters and in the script of the message, written down before the first run. Each is asked about in both directions (P125, 24 Dec 2026). Fictional children.
import { expect, it } from 'vitest';
import { namesIn } from '../src/shared/childNames';
import { PAIRS } from './names-scripts-cases';

const silent = (text: string, name: string) => { const r = namesIn(text, [name]); return !r.certain && !r.ask.length; };
it('the list in Latin letters, the message in the own script', () => { expect(PAIRS.filter(([latin, own]) => silent(own, latin)).map(p => p.join(' '))).toEqual([]); });
it('the list in the own script, the message in Latin letters', () => { expect(PAIRS.filter(([latin, own]) => silent(latin, own)).map(p => p.join(' '))).toEqual([]); });
