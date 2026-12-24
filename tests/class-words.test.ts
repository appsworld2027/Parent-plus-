// The words a guest may read in the name of a class. V6-R-26, A8; P125 24 Dec 2026.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PACK_MANIFESTS } from '../src/curriculum/packs/manifests';
import { classNameForGuests } from '../src/shared/childNames';
import { CLASS_WORDS, plainClassName } from '../src/shared/classWords';
import { GUEST_CLASS_BESIDE_CHILDREN, GUEST_CLASS_NAMES } from './class-words-cases';

/** Mini, Clay, Surya, Yog, Nritya, Sangeet and Chitrakala are names of children too. */
const HELD_BACK = ['chitrakala', 'clay', 'ju jitsu', 'mini basketball', 'mini tennis', 'nritya', 'sangeet', 'surya namaskar', 'yog'];
it.each(GUEST_CLASS_NAMES)('"%s": %s', (name, yes) => expect(plainClassName(name)).toBe(yes));
it.each(GUEST_CLASS_BESIDE_CHILDREN)('"%s" beside %j: %s', (name, children, shown) => expect(classNameForGuests(name, children) === name).toBe(shown));
describe('the list', () => {
  it('has every subject and course the library has', () => {
    const labels = Object.values(PACK_MANIFESTS).flatMap(p => [p.label, p.code.replaceAll('_', ' '), ...p.keywords, ...Object.entries(p.specialisations as Record<string, string[]>).flat(2)]).concat((JSON.parse(readFileSync('src/library/data/specialisations.json', 'utf8')) as { id: string }[]).map(s => s.id));
    expect(labels.length).toBeGreaterThan(100);
    expect([...new Set(labels)].filter(l => !plainClassName(l)).sort(), 'each of these has a word that is also a child’s name, so it reads "Class group"').toEqual(HELD_BACK);
  });
  it('is in small letters, each word once, and has no name of a month or of a child', () => {
    expect(CLASS_WORDS.filter(w => w !== w.toLowerCase().normalize('NFC') || /\s/.test(w))).toEqual([]); expect(new Set(CLASS_WORDS).size).toBe(CLASS_WORDS.length);
    for (const w of ['mini', 'rhythm', 'melody', 'kala', 'may', 'april', 'june', 'sandhya', 'usha', 'joy', 'asha', 'tara', 'kiran', 'sagar', 'arya', 'शाम', 'नवीन', 'योग']) expect(CLASS_WORDS, w).not.toContain(w);
  });
});
