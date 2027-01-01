// What Start class shows of the engines: which can run, which only need a download, which not, and their languages in plain words.
import { describe, expect, it } from 'vitest';
import { getIt, placed, spoken } from '../../../listener/screens/engines.ts';
import { ability } from './standin.ts';

const APPLE = [ability('apple-speech', { ready: false, why: 'Only on an iPhone', languages: [] }), ability('apple-dictation', { ready: false, why: 'Only on an iPhone', languages: [] })];
const ids = (list: { a: { id: string } }[]) => list.map(x => x.a.id);

describe('which engine stands where', () => {
  it('an engine that only needs a download is not among those that cannot run, and those stand below', () => {
    const { rows } = placed([ability('shruti', { ready: false, why: 'There is no build for this kind of processor' }), ability('android', { ready: false, needs: 'download', why: 'Hindi must first be downloaded' }), ability('indic'), ability('groq-whisper', { stays: 'leaves' })], 'hi', false);
    expect(rows.map(r => [r.a.id, r.at])).toEqual([['android', 'get'], ['indic', 'can'], ['shruti', 'off'], ['groq-whisper', 'off']]);
    expect(rows[0].line).toBe('Hindi must first be downloaded. Use Wi-Fi.'); expect(rows[1].line).toBeNull(); expect(rows[2].line).toBe('There is no build for this kind of processor'); expect(rows[3].line).toContain('Sound would leave the phone');
  });
  it('a download that would not help is not offered: sound that may leave, or Hindi only while English is chosen', () => {
    const get = { ready: false, needs: 'download' as const, why: 'It first needs a file' };
    expect(placed([ability('android', { ...get, stays: 'unknown' })], 'auto', false).rows[0]).toMatchObject({ at: 'off', line: expect.stringContaining('not known if its sound stays') });
    expect(placed([ability('indic', get)], 'en', false).rows[0]).toMatchObject({ at: 'off', line: expect.stringContaining('hears Hindi only') }); expect(placed([ability('indic', get)], 'hinglish', false).rows[0].at).toBe('get');
  });
  it('the button says the size when it is known', () => { expect(getIt(ability('indic', { mb: 138 }))).toBe('Get it and use it (138 MB)'); expect(getIt(ability('android'))).toBe('Get it and use it'); });
  it('an engine of the other kind of phone takes no row: Apple’s on Android, Android’s on an iPhone', () => {
    const android = placed([ability('shruti'), ...APPLE], 'auto', false); expect(ids(android.rows)).toEqual(['shruti']); expect(android.elsewhere).toEqual(['apple-speech', 'apple-dictation']);
    const iphone = placed([ability('shruti'), { ...APPLE[0], why: 'Needs iOS 26.' }, ability('android', { ready: false, why: 'Only on an Android phone.' }), ability('indic', { ready: false, why: 'Not built for the iPhone.' })], 'auto', true);
    expect(ids(iphone.rows)).toEqual(['shruti', 'apple-speech']); expect(iphone.elsewhere).toEqual(['android', 'indic']);
  });
  it('a ready engine, or one that can be got, always has its row, whatever phone it is made for', () => {
    for (const id of ['apple-speech', 'apple-dictation', 'android', 'indic', 'stand-in'] as const) for (const iphone of [true, false]) for (const more of [{}, { ready: false, needs: 'download' as const }]) { const p = placed([ability(id, more)], 'auto', iphone); expect(ids(p.rows), id).toEqual([id]); expect(p.elsewhere).toEqual([]); }
  });
});
describe('languages in plain words', () => {
  it('names Hindi, English (India) and English only, each once and in this order', () => { expect(spoken(['cmn-Hans-CN', 'de-DE', 'en-GB', 'en-IN', 'en-US', 'fr-FR', 'hi-IN', 'ja-JP'])).toBe('Hindi, English (India), English'); expect(spoken(['hi', 'en'])).toBe('Hindi, English'); expect(spoken(['en_in'])).toBe('English (India)'); });
  it('none of them: nothing, never a code', () => { expect(spoken(['cmn-Hans-CN', 'hil-PH'])).toBe(''); expect(spoken([])).toBe(''); });
});
