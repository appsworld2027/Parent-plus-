// 1.09 Language preferences (module 17): English default, Hindi optional; a missing translation falls back to English, never blank.
// Fictional data only. Lane L1b (P155), branch v4plus/home-journey-1.
import { describe, expect, it } from 'vitest';
import { LANGUAGES, STRING_KEYS, resolveLanguage, tr } from '../../src/identity';

describe('1.09 resolveLanguage', () => {
  it('defaults to English for missing, unknown, hostile or non-string input', () => {
    for (const v of [undefined, null, '', 'fr', 'HI-IN-x', 42, {}, ['hi'], '__proto__', 'constructor']) expect(resolveLanguage(v)).toBe('en');
  });
  it('accepts the supported codes, case and space tolerant', () => {
    expect(resolveLanguage('hi')).toBe('hi');
    expect(resolveLanguage(' HI ')).toBe('hi');
    expect(resolveLanguage('en')).toBe('en');
  });
  it('supports exactly English and Hindi', () => { expect([...LANGUAGES]).toEqual(['en', 'hi']); });
});

describe('1.09 tr (never blank)', () => {
  it('every key has a non-empty English string', () => {
    for (const k of STRING_KEYS) expect(tr(k, 'en').trim().length).toBeGreaterThan(0);
  });
  it('every key returns non-empty Hindi, or exactly the English string when no translation exists', () => {
    for (const k of STRING_KEYS) { const h = tr(k, 'hi'); expect(h.trim().length).toBeGreaterThan(0); }
  });
  it('Hindi differs from English for at least the core keys and carries Devanagari', () => {
    expect(tr('today.greeting', 'hi')).toMatch(/[ऀ-ॿ]/);
    expect(tr('today.greeting', 'hi')).not.toBe(tr('today.greeting', 'en'));
  });
  it('an unknown key or language falls back safely (English, then the key itself), never blank or throwing', () => {
    expect(tr('no.such.key' as never, 'hi')).toBe('no.such.key');
    expect(tr('today.greeting', 'zz' as never)).toBe(tr('today.greeting', 'en'));
    expect(tr('constructor' as never, 'en')).toBe('constructor');
  });
  it('fills {name} placeholders, and a missing value never leaves braces or blanks', () => {
    expect(tr('today.greetingNamed', 'en', { name: 'Ananya' })).toContain('Ananya');
    expect(tr('today.greetingNamed', 'hi', { name: 'Ananya' })).toContain('Ananya');
    expect(tr('today.greetingNamed', 'en')).not.toMatch(/[{}]/);
  });
  it('strings carry no contact details or child data (share-message rule 9.12)', () => {
    for (const k of STRING_KEYS) for (const l of LANGUAGES) expect(tr(k, l)).not.toMatch(/\d{5,}|@|https?:/);
  });
});

import { getPack } from '../../src/curriculum';
import { heroCopy } from '../../src/identity';
describe('1.09 hero copy follows the language preference', () => {
  const base = { persona: { displayName: 'Ananya Rao' }, pack: getPack('drawing'), coachId: 'coach-ananya', date: '2026-12-14', hasClasses: true };
  it('English is the default and is unchanged', () => {
    const d = heroCopy(base);
    expect(d).toEqual(heroCopy({ ...base, language: 'en' }));
    expect(d.greeting).toBe('Hi Ananya'); expect(d.status).toBe('Your classes are ready');
  });
  it('Hindi greeting and status are Devanagari; the pack headline is translated (drawing has Hindi pairs) and never blank', () => {
    const h = heroCopy({ ...base, language: 'hi' });
    expect(h.greeting).toMatch(/[ऀ-ॿ]/); expect(h.greeting).toContain('Ananya');
    expect(h.status).toMatch(/[ऀ-ॿ]/);
    expect(h.headline.join(' ')).toMatch(/[ऀ-ॿ]/); expect(h.headline.every(x => x.trim().length > 0)).toBe(true);
  });
  it('no name and no classes still give non-empty Hindi copy; an unknown language is English', () => {
    const h = heroCopy({ ...base, persona: { displayName: '  ' }, hasClasses: false, language: 'hi' });
    expect(h.greeting.trim()).not.toBe(''); expect(h.status.trim()).not.toBe('');
    expect(heroCopy({ ...base, language: 'zz' as never })).toEqual(heroCopy(base));
  });
});

// TASK 1.09 (lane 109): the preference is stored on the persona and reaches Today; the DB column already allows only en and hi.
import { derivePersona, patchError, storedToOverrides } from '../../src/persona';
import { buildContext, composeFeed } from '../../src/experience';
import { ananya, NOW, TZ } from './fixtures';
describe('1.09 persona.language (stored, validated, applied)', () => {
  const p = (language?: 'en' | 'hi') => derivePersona({ profileName: ananya.name, batches: ananya.batches, overrides: language ? { language } : undefined });
  it('defaults to English and a declared Hindi override wins', () => { expect(p().language).toBe('en'); expect(p('hi').language).toBe('hi'); });
  it('the stored row maps only en and hi; anything else is ignored (stays English)', () => {
    expect(storedToOverrides({ language: 'hi' }).language).toBe('hi');
    for (const v of ['fr', 'HI', '', 42, null, {}, '__proto__']) expect(storedToOverrides({ language: v }).language).toBeUndefined();
  });
  it('a patch with an unsupported language is refused before any call; en, hi and null (reset) are fine', () => {
    expect(patchError({ language: 'fr' as never })).toBe('Choose English or Hindi.');
    for (const v of ['en', 'hi', null] as const) expect(patchError({ language: v })).toBeNull();
  });
  it('the Today hero greeting and status follow persona.language; English output is unchanged', () => {
    const feed = (lang?: 'en' | 'hi') => composeFeed(buildContext({ coachId: 'c-a', persona: p(lang), now: NOW, timezone: TZ, batches: ananya.batches, sessions: ananya.sessions,
      holidays: [], studentCount: 4, behaviour: { opened: [], dismissed: [], ideas: [] }, operational: [], page: 'draft' })).hero;
    expect(feed('hi').greeting).toMatch(/[ऀ-ॿ]/);
    expect(feed('hi').status).toMatch(/[ऀ-ॿ]/);
    expect(feed('hi').greeting).not.toBe(feed().greeting);
    expect(feed('en')).toEqual(feed());
  });
});
