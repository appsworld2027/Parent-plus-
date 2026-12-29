// V6-R-77: what Save keeps on the phone goes through the one store: a sound or a PDF, never a video or a photo, and only this coach finds it.
import { expect, it } from 'vitest';
import { soundsOf } from '../src/v6/record/check/save';
import { memoryShelf } from '../src/v6/record/store/memory';
import { phoneStore } from '../src/v6/record/store/store';

it('a sound is kept, found again and taken away; a video or photo is refused; another coach finds nothing', async () => {
  const shelf = memoryShelf(), phone = phoneStore(shelf), mine = soundsOf(phone.of('u1')), sound = new Blob(['s'], { type: 'audio/wav' });
  await mine.keepSound('c1', sound, { seconds: 12, name: 'a.wav' }); expect((await mine.soundOf('c1'))?.type).toBe('audio/wav'); expect(await soundsOf(phone.of('u2')).soundOf('c1')).toBeNull();
  for (const type of ['video/webm', 'image/jpeg']) await expect(mine.keepSound('c2', new Blob(['v'], { type }), { seconds: 1 })).rejects.toThrow(); expect(shelf.bytes.size).toBe(1);
  await mine.removeSound('c1'); expect(await mine.soundOf('c1')).toBeNull(); expect(shelf.bytes.size).toBe(0);
});
