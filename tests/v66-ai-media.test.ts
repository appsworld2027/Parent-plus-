// V6.6 (6.4, 6.5): review-words takes sound and nothing else, moment-notes takes small still pictures and nothing else. Judged by what is in the file, not by what it is called.
import { describe, expect, test } from 'vitest';
import { cleanWords, lookAtSound, withoutSilence, withoutTags } from '../supabase/functions/_shared/review/sound';
import { cleanPicture } from '../supabase/functions/_shared/review/picture';
import { cat, flac, id3, jpeg, mp3, mp4, ogg, oggSound, text, wav, wavTagged, webm } from './support/reviewMedia';

describe('sound', () => {
  test.each([['webm', webm({ seconds: 42 }), 42], ['webm as a phone records it, without a length', webm({ seconds: 61, live: true }), 61], ['mp4', mp4(['soun'], 75), 75], ['ogg', ogg(30), 30], ['wav', wav(2, 0.1), 2], ['mp3', mp3(10), 10]])('%s is known, with its length', (_w, bytes, seconds) => {
    const s = lookAtSound(bytes)!; expect(s.video).toBe(false); expect(s.seconds!).toBeGreaterThan(seconds - 1.1); expect(s.seconds!).toBeLessThan(seconds + 1.1);
  });
  test('a video is told apart, whatever it is called', () => { expect(lookAtSound(webm({ seconds: 5, video: true }))!.video).toBe(true); expect(lookAtSound(mp4(['vide', 'soun'], 5))!.video).toBe(true); });
  test('an mp4 that does not say its length has none', () => { expect(lookAtSound(mp4(['soun'], 0))).toMatchObject({ kind: 'mp4', seconds: null }); });
  test.each([['a picture', jpeg(10, 10)], ['a PDF', text('%PDF-1.7 hello there')], ['nothing', new Uint8Array()], ['a few letters', text('abc')], ['an mp4 without sound', mp4([], 5)], ['a broken webm', webm({ seconds: 5 }).slice(0, 12)]])('%s is no sound', (_w, bytes) => { expect(lookAtSound(bytes)).toBeNull(); });
  test('a file that lies about its sizes ends the reading, not the server', () => { const bad = mp4(['soun'], 5); bad.fill(255, 40, 60); expect(() => lookAtSound(bad)).not.toThrow(); const b2 = webm({ seconds: 5 }); b2.fill(255, 30, 50); expect(() => lookAtSound(b2)).not.toThrow(); });

  test('what a file says about itself is cut off: title, place, device, cover', () => {
    const say = (b: Uint8Array) => new TextDecoder('latin1').decode(b), secret = 'Mira 18.5+73.8';
    for (const [kind, tagged] of [['mp3', cat(id3(secret), mp3(3), text('TAG' + secret.padEnd(125)))], ['mp4', mp4(['soun'], 5, secret)], ['webm', webm({ seconds: 5, tag: secret })], ['ogg', ogg(4, secret)], ['wav', wavTagged(2, secret)], ['flac', flac(secret)]] as const) {
      expect(say(tagged), kind).toContain('Mira'); const clean = withoutTags(tagged, kind); expect(say(clean), kind).not.toMatch(/Mira|18\.5/); const before = lookAtSound(tagged)!, after = lookAtSound(clean)!; expect(after.kind, kind).toBe(kind); expect(after.seconds!, kind).toBeCloseTo(before.seconds!, 0);
    }
    const plain = webm({ seconds: 5, live: true }); expect(withoutTags(plain, 'webm')).toEqual(plain);
  });
  test('an Ogg page that was changed carries its right check number', () => { const o = withoutTags(ogg(4, 'Mira'), 'ogg'); expect(oggSound(o)).toBe(true); });
  test('a silent recording has nothing to send', () => { expect(withoutSilence(wav(5, 0))).toEqual({ silent: true }); });
  test('long silences are left out, and a second is found again', () => {
    const r = withoutSilence(cat(wav(12, t => (t < 1 || t > 10 ? 0.2 : 0))));
    if (r.silent) throw new Error('not silent'); expect(lookAtSound(r.bytes)!.seconds!).toBeLessThan(5); expect(r.at(0.5)).toBeCloseTo(0.5, 0); expect(r.at(lookAtSound(r.bytes)!.seconds! - 0.5)).toBeGreaterThan(10);
  });
  test('other kinds of sound go on as they are', () => { const o = ogg(3), r = withoutSilence(o); expect(!r.silent && r.bytes).toBe(o); });
});

describe('words nobody said', () => {
  const seg = (textOf: string, start: number, more = {}) => ({ start, text: textOf, noSpeech: 0.01, sure: -0.2, repeats: 1.2, ...more });
  test('clear words stay, with the second they start', () => { expect(cleanWords([seg(' Good class today. ', 0.4), seg('Mira was calm.', 6.7)])).toEqual({ text: 'Good class today. Mira was calm.', parts: [{ at: 0, text: 'Good class today.' }, { at: 6, text: 'Mira was calm.' }] }); });
  test.each(['Thank you for watching!', 'Thanks for watching.', 'Please subscribe to my channel', 'Subtitles by the Amara.org community', '[Music]', '♪', 'देखने के लिए धन्यवाद', '...'])('%s is what the service writes into silence', t => { expect(cleanWords([seg(t, 0)]).parts).toEqual([]); });
  test('"Thank you." alone is nothing; at the end of a note it stays', () => { expect(cleanWords([seg('Thank you.', 0)]).parts).toEqual([]); expect(cleanWords([seg('We learned to say please.', 0), seg('Thank you.', 3)]).parts).toHaveLength(2); });
  test('parts the service itself doubts are left out', () => { expect(cleanWords([seg('We sang.', 0), seg('Mira won the cup.', 4, { noSpeech: 0.9, sure: -0.9 }), seg('blah blah', 8, { sure: -1.6 }), seg('la la la la la la', 9, { repeats: 3.1 })]).text).toBe('We sang.'); });
  test('the same sentence over and over is said once', () => { expect(cleanWords([0, 2, 4, 6].map(at => seg('Go on.', at))).text).toBe('Go on.'); });
});

describe('pictures', () => {
  test('a small JPEG passes, without place, date, comment or anything behind the picture', () => {
    const p = cleanPicture(jpeg(1080, 607, { exif: 'GPS 18.5,73.8 Phone', comment: 'Mira at home', behind: 'ftypmp42 hidden video' }))!; const all = new TextDecoder('latin1').decode(p);
    expect(all).not.toMatch(/GPS|Mira|ftyp/); expect([...p.slice(0, 2), ...p.slice(-2)]).toEqual([0xff, 0xd8, 0xff, 0xd9]); expect(cleanPicture(p)).toEqual(p);
  });
  test.each([['wider than 1080', jpeg(1081, 600)], ['higher than 1080', jpeg(600, 1081)], ['without a size', jpeg(0, 0)], ['a PNG', cat(new Uint8Array([0x89, 0x50, 0x4e, 0x47]), text('....'))], ['a video', mp4(['vide'], 3)], ['a sound', wav(1, 0.1)], ['half a picture', jpeg(100, 100).slice(0, 20)], ['nothing', new Uint8Array()]])('%s does not', (_w, bytes) => { expect(cleanPicture(bytes)).toBeNull(); });
});
