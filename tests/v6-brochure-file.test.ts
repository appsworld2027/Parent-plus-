// The brochure file of every subject is made, with the gains the screen shows: no library line may trip the safety check (QA-DEF-13576).
import { describe, expect, it } from 'vitest';
import { ALL_PACK_CODES } from '../src/curriculum';
import { brochurePdf } from '../src/creative';
import { V4_THEME } from '../src/identity';
import { createLibrary } from '../src/library';
import { assetSnapshot, glanceOf } from '../src/v6/identity/facts';
import { gainsOf } from '../src/v6/identity/gains';

const lib = createLibrary({ subject: 'drawing', subjectName: 'Drawing & Art' }), url = `https://coach.example.test/c/${'ab'.repeat(32)}`, base = { coachName: 'Ananya', activity: 'Drawing', area: 'Indiranagar', ageGroup: '5 – 12 years', about: 'A gentle programme for young children.', timings: [] };
describe('the brochure as a file', () => {
  it.each([...ALL_PACK_CODES])('%s', code => { const gains = gainsOf(code, lib.text).split(' · '), r = brochurePdf(assetSnapshot({ ...base, gains, glance: glanceOf({ age: '5 – 12 years', daysAWeek: 3, minutes: 60 }, lib.text) }, url), V4_THEME, { learnerTokens: [], pageOrigin: 'https://coach.example.test' });
    if (!r.ok) throw new Error(JSON.stringify(r)); const all = r.texts.map(t => t.text).join(' '); for (const g of gains) expect(all).toContain(g.replaceAll('’', '\x92')); });
  const ctx = { learnerTokens: [] as string[], pageOrigin: 'https://coach.example.test' }, said = (r: ReturnType<typeof brochurePdf>) => { if (!r.ok) throw new Error(JSON.stringify(r)); return r.texts.map(t => t.text); };
  it('has the title of its screen, once (QA-DEF-13800)', () => {
    const all = said(brochurePdf(assetSnapshot({ ...base, title: 'Drawing Programme', by: 'with Coach Ananya' }, url), V4_THEME, ctx)); expect(all.slice(0, 2)).toEqual(['Drawing Programme', 'with Coach Ananya']); expect(all.join(' ')).not.toMatch(/Drawing (programme|with Ananya)/);
    expect(brochurePdf(assetSnapshot({ ...base, ownName: 'Ananya', title: 'Drawing Programme', by: 'with Coach Ananya' }, url), V4_THEME, { ...ctx, learnerTokens: ['Ananya Kumar'] }).ok).toBe(true); // the coach's own name
    for (const other of [{ title: 'Kabir’s Programme' }, { by: 'with Coach Ananya and Kabir' }]) expect(brochurePdf(assetSnapshot({ ...base, ownName: 'Ananya', title: 'Drawing Programme', by: 'with Coach Ananya', ...other }, url), V4_THEME, { ...ctx, learnerTokens: ['Kabir'] })).toMatchObject({ ok: false, reason: 'unsafe_text' });
  });
  it('says nothing about a plan it was not given, and the fee the page gives (QA-DEF-13802, 13803)', () => {
    const all = said(brochurePdf(assetSnapshot({ ...base, fee: 'Rs 1500 a month' }, url), V4_THEME, ctx)).join(' '); expect(all).not.toMatch(/approves|What we will cover/); expect(all).toContain('Rs 1500 a month'); expect(all).not.toContain('ask the coach');
    expect(said(brochurePdf(assetSnapshot({ ...base, fee: '' }, url), V4_THEME, ctx)).join(' ')).toContain('Fees: ask the coach');
  });
  it('no heading stands over nothing', () => {
    expect(said(brochurePdf(assetSnapshot({ ...base, area: '', ageGroup: '' }, url), V4_THEME, ctx))).not.toContain('Who and where'); expect(said(brochurePdf(assetSnapshot({ ...base, area: '' }, url), V4_THEME, ctx))).toContain('Who and where');
  });
  it('letters the built-in fonts do not have are drawn as pictures (QA-DEF-13801)', () => {
    const drawn: string[] = [], letters = { width: (t: string, size: number) => [...t].length * size * 0.6, picture: (t: string, size: number) => { drawn.push(t); return { bytes: Uint8Array.from([0xff, 0xd8, 0xff, 0xd9]), width: 40, height: 20, w: [...t].length * size * 0.6, h: size * 1.6, up: size * 1.2 }; } };
    const hindi = assetSnapshot({ ...base, coachName: 'मीरा', area: 'इंदिरानगर', title: 'Drawing Programme', by: 'with Coach मीरा' }, url), r = brochurePdf(hindi, V4_THEME, { ...ctx, letters });
    expect(said(r)).toEqual(expect.arrayContaining(['Drawing Programme', 'with Coach मीरा', 'इंदिरानगर'])); expect(drawn).toEqual(['with Coach मीरा', 'इंदिरानगर', expect.stringContaining('मीरा')]);
    const file = r.ok ? Buffer.from(r.pdf).toString('latin1') : ''; expect(file.match(/\/Subtype \/Image/g)).toHaveLength(3); expect(file.match(/\/L\d+ Do/g)).toHaveLength(3); expect(file).not.toMatch(/\?\?/);
    // Every address in the file's own table is right: a reader opens it.
    for (const [i, at] of [...file.slice(file.lastIndexOf('xref\n')).matchAll(/^(\d{10}) 00000 n/gm)].entries()) expect(file.slice(Number(at[1])).startsWith(`${i + 1} 0 obj`), String(i + 1)).toBe(true);
    expect(brochurePdf(hindi, V4_THEME, ctx)).toEqual({ ok: false, reason: 'unprintable', field: 'coachName' }); // nothing to draw with: refused, never printed as "?"
  });
  it('words drawn as a picture also stand in the file as unseen text, so any reader finds them (QA-DEF-13804)', () => {
    const letters = { width: (t: string, size: number) => [...t].length * size * 0.6, picture: (t: string, size: number) => ({ bytes: Uint8Array.from([0xff, 0xd8, 0xff, 0xd9]), width: 40, height: 20, w: [...t].length * size * 0.6, h: size * 1.6, up: size * 1.2 }) };
    const r = brochurePdf(assetSnapshot({ ...base, coachName: 'Łucja', title: 'Drawing Programme', by: 'with Coach Łucja 😀' }, url), V4_THEME, { ...ctx, letters }), file = r.ok ? Buffer.from(r.pdf).toString('latin1') : '';
    const letter = new Map([...file.matchAll(/^<([0-9A-F]{4})> <([0-9A-F]+)>$/gm)].map(m => [m[1], (m[2].match(/.{4}/g) ?? []).map(u => String.fromCharCode(parseInt(u, 16))).join('')]));
    const unseen = [...file.matchAll(/BT 3 Tr \/F3 [^\n]*<([0-9A-F]+)> Tj ET/g)].map(m => (m[1].match(/.{4}/g) ?? []).map(c => letter.get(c)).join(''));
    expect(unseen).toEqual(['with Coach Łucja 😀', expect.stringContaining('Łucja')]); expect(file).not.toContain('/ActualText'); // two notes would be read twice
    const plain = brochurePdf(assetSnapshot(base, url), V4_THEME, ctx); expect(plain.ok && Buffer.from(plain.pdf).toString('latin1')).not.toContain('/F3');
  });
  it('at a glance says only what is known', () => { expect(glanceOf({ age: '', daysAWeek: 1, minutes: null }, lib.text)).toBe(lib.text('brochure.one-day')); expect(glanceOf({ age: '', daysAWeek: 0, minutes: null }, lib.text)).toBe(''); });
});
