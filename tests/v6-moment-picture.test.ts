// V6.6-CHG-42, V6-R-87, V6-GAP-26: who may get a picture, what is suggested as its caption, and which caption is stopped. Fictional names.
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import { captionNames, preview, standing, suggestCaption, type MomentForShare } from '../src/v6/picture/model';

const meera = { id: 'k1', name: 'Meera Shah' }, rehan = { id: 'k2', name: 'Rehan Iyer' }, kids = [meera, rehan];
const m = (more: Partial<MomentForShare> = {}): MomentForShare => ({ id: 'c1', mode: 'photo', academy: 'a1', session: 's1', batch: 'b1', className: 'Little Artists', activity: 'Colour table', who: [meera], nobody: false, words: '', good: true, points: [], ...more });
const yes = { photos: true, videos: true, sharing: true, ai_notes: false }, agreed = [{ student_id: 'k1', ...yes }, { student_id: 'k2', ...yes }], facts = { owner: true, agreements: agreed, connected: ['k1', 'k2'] };

describe('whether a picture may be shared at all', () => {
  it('one child whose parent agreed and is connected', () => expect(standing(m(), facts)).toBe('ok'));
  it('nobody in the picture: the parents of the class', () => expect(standing(m({ who: [], nobody: true }), facts)).toBe('ok'));
  it('two children or more never, whatever was agreed', () => expect(standing(m({ who: kids }), facts)).toBe('two'));
  it('nothing is drawn: not the owner, no class, nobody said yet who can be seen, a sound, a file, words', () => {
    expect(standing(m(), { ...facts, owner: false })).toBe('none'); expect(standing(m({ session: null }), facts)).toBe('none'); expect(standing(m({ who: [] }), facts)).toBe('none'); expect(standing(null, facts)).toBe('none');
    for (const mode of ['audio', 'file', 'text']) expect(standing(m({ mode: mode as never }), facts)).toBe('none');
  });
  it('agreements that could not be read are no agreement: nothing is offered', () => { expect(standing(m(), { ...facts, agreements: null })).toBe('none'); expect(standing(m({ who: [], nobody: true }), { ...facts, agreements: null })).toBe('none'); });
  it('photos and sharing are both needed; a still from a video needs videos too', () => {
    const but = (x: object) => ({ ...facts, agreements: [{ student_id: 'k1', ...yes, ...x }] });
    expect(standing(m(), but({ sharing: false }))).toBe('not-agreed'); expect(standing(m(), but({ photos: false }))).toBe('not-agreed'); expect(standing(m(), but({ videos: false }))).toBe('ok'); expect(standing(m({ mode: 'video' }), but({ videos: false }))).toBe('not-agreed'); expect(standing(m(), { ...facts, agreements: [] })).toBe('not-agreed');
  });
  it('a parent who is not connected cannot get one; unknown is left to the server', () => {
    expect(standing(m(), { ...facts, connected: ['k2'] })).toBe('not-connected'); expect(standing(m({ who: [], nobody: true }), { ...facts, connected: ['k9'] })).toBe('not-connected'); expect(standing(m({ who: [], nobody: true }), { ...facts, connected: ['k2'] })).toBe('ok'); expect(standing(m(), { ...facts, connected: null })).toBe('ok');
  });
});
describe('the suggested caption', () => {
  it('the first good note about this child, never one that needs practice, an idea, another child’s or a safety matter', () => {
    const points = [{ body: 'Rehan ran off', student: 'k2' }, { body: 'needs help with scissors', student: 'k1', work: true }, { body: 'try clay next', idea: true }, { body: 'went quiet on the mat', student: 'k1', safety: true }, { body: 'fell on the mat', student: 'k1' }, { body: 'mixed green all alone', student: 'k1' }];
    expect(suggestCaption(m({ points }), kids)).toBe('Mixed green all alone');
  });
  it('else the first sentence the coach wrote, without the time in front', () => expect(suggestCaption(m({ words: '0:04 Balanced for ten seconds. Then she sat down.' }), kids)).toBe('Balanced for ten seconds.'));
  it('words without a "going well" are not known to be good: nothing is suggested, the coach writes', () => { for (const words of ['A classmate was unkind to her.', 'His mother has not paid the fee.']) expect(suggestCaption(m({ words, good: false }), kids)).toBe(''); });
  it('another child becomes a classmate; for the whole class every child becomes a child', () => { expect(suggestCaption(m({ words: 'Meera helped Rehan' }), kids)).toBe('Meera helped a classmate'); expect(suggestCaption(m({ words: 'Meera mixed green', who: [], nobody: true }), kids)).toBe('A child mixed green'); });
  it('words about somebody who got hurt are never suggested, nor a name the rule still finds', () => { expect(suggestCaption(m({ words: 'She got hurt on the beam' }), kids)).toBe(''); expect(suggestCaption(m({ words: 'With Rehanbhai at the table' }), kids)).toBe(''); });
  it('at most 140 letters, also when the last one takes two places', () => { const long = suggestCaption(m({ words: `${'x'.repeat(139)}😀😀` }), kids); expect([...long]).toHaveLength(140); expect(long.endsWith('😀')).toBe(true); });
});
describe('a caption that names a child', () => {
  it('another child stops it, by first name, full name and in small letters; the child’s own name may stand', () => { for (const c of ['Rehan helped too', 'next to rehan iyer']) expect(captionNames(m(), c, kids).certain, c).toBe(true); expect(captionNames(m(), 'Meera mixed green', kids)).toMatchObject({ certain: false, ask: [] }); });
  it('for the whole class any child stops it', () => expect(captionNames(m({ who: [], nobody: true }), 'Meera mixed green', kids).certain).toBe(true));
  describe('a name written with a longer or shorter vowel (QA-DEF-15162)', () => {
    const neil = { id: 'k3', name: 'Neil Das' }, ben = { id: 'k4', name: 'Ben Roy' }, all = [...kids, neil, ben];
    it('is asked about, in capital and in small letters, also when the list has the long one', () => {
      expect(captionNames(m(), 'Reehan helped too', all)).toEqual({ certain: false, ask: ['Reehan'] }); expect(captionNames(m(), 'next to reehan, at the table', all).ask).toEqual(['reehan']); expect(captionNames(m(), 'Neel drew the sun', all).ask).toEqual(['Neel']);
      expect(captionNames(m(), 'Rohan helped', [meera, { id: 'k5', name: 'Roohan Iyer' }]).ask).toEqual(['Rohan']);
    });
    it('for the whole class too, and it is asked once', () => { expect(captionNames(m({ who: [], nobody: true }), 'Reehan and Reehan mixed green', all).ask).toEqual(['Reehan']); expect(captionNames(m(), 'Rehaan helped', all).ask).toEqual(['Rehaan']); });
    it('the child in the picture may be written either way', () => expect(captionNames(m(), 'Mera mixed green', all)).toEqual({ certain: false, ask: [] }));
    it('everyday words are not asked about', () => { for (const words of ['Tried it alone and smiled at the end', 'It has been a good day', 'Needed no help at all']) expect(captionNames(m(), words, all), words).toEqual({ certain: false, ask: [] }); });
    it('such words are never suggested as a caption', () => expect(suggestCaption(m({ words: 'Reehan helped at the table' }), all)).toBe(''));
  });
  it('the word to take out is known', () => expect(captionNames(m(), 'Rehan helped too', kids).word).toBe('Rehan'));
});
describe('the card the coach sees is the card the parent gets', () => {
  it('coach, class, activity', () => expect(preview(m(), 'Ananya', kids)).toBe('Ananya · Little Artists · Colour table'));
  it('a class or activity called after another child is left out as the server does', () => { expect(preview(m({ activity: 'Rehan’s game' }), 'Ananya', kids)).toBe('Ananya · Little Artists'); expect(preview(m({ className: 'Rehan Iyer 1:1' }), 'Ananya', kids)).not.toContain('Rehan'); });
});
