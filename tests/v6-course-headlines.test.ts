// QA-DEF-14222: the pages of the other subjects open with their own course's headline, and a subject stands in small letters inside a sentence.
import { describe, expect, it } from 'vitest';
import { ALL_PACK_CODES, courseHeld, loadPack } from '../src/curriculum';
import { createLibrary } from '../src/library';
import { drawnSubject, v6Home, v6SubjectLabel } from '../src/onboarding/v6Subjects';

const TONES = ['playful', 'friendly', 'professional'] as const, ALL = ALL_PACK_CODES.filter(c => c !== 'general' && !drawnSubject(c)), OTHERS = ALL.filter(c => !courseHeld(c));
const lib = (subject: string, tone: string = 'playful') => createLibrary({ subject, lookSubject: v6Home([subject]), subjectName: v6SubjectLabel(subject) ?? 'Activity', saved: { tone } as never });

describe('the page of a subject V6 does not draw', () => {
  it.each(OTHERS)('%s: the headline is the course’s own, one for each tone', async code => {
    const { headlines } = (await loadPack(code)).copy;
    for (const [i, tone] of TONES.entries()) { const line = lib(code, tone).themeText('page.headline'); expect(line).toBe(headlines[i].join(' ')); expect(line.length).toBeLessThanOrEqual(50); }
  });
  it('no two of them open with the same words', () => { for (const tone of TONES) expect(new Set(OTHERS.map(c => lib(c, tone).themeText('page.headline'))).size).toBe(OTHERS.length); });
  it('inside a sentence the subject has small letters, at its start a capital; a language keeps its own', () => {
    expect(lib('martial_arts').themeText('page.about')).toBe('Small, happy steps in every martial arts class, with plenty of time to play and try.');
    expect(lib('chess', 'professional').themeText('poster.headline')).toBe('Chess classes. New batch open.'); expect(lib('yoga', 'friendly').themeText('poster.headline')).toBe('Join our yoga classes.');
    expect(lib('hindi').themeText('page.about')).toContain('every Hindi class'); expect(lib('spoken_english').themeText('page.about')).toContain('every spoken English class');
  });
  it('a subject without a course, or whose course is still being checked, keeps the neutral words', () => { for (const c of ALL.filter(x => courseHeld(x))) expect(lib(c).themeText('page.headline'), c).toBe('Little steps, big smiles.'); expect(lib('general').themeText('page.headline')).toBe('Little steps, big smiles.'); });
});
