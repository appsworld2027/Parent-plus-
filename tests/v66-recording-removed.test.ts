// V6-R-77, V6-ACT-104 and 209: deleting a recording never leaves its sound on the phone with nothing left that could delete it (review P358). What the server is sure to refuse takes no sound away.
import { describe, expect, it } from 'vitest';
import { takeAway, takeSound, type Taking } from '../src/v6/record/recordings/remove';

const r = (more = {}) => ({ id: 'c1', state: 'saved' as const, hasSound: true, share: null, ...more });
function world(broken: { phone?: boolean; server?: boolean } = {}, online = true) {
  const log: string[] = [], step = (name: string, bad = false) => async () => { log.push(name); if (bad) throw new Error(name); };
  const io: Taking = { online, phone: step('phone', broken.phone), server: step('server', broken.server), queue: step('queue'), flag: step('flag', broken.server) }; return { log, io };
}
describe('delete a recording', () => {
  it('the phone first, then the server', async () => { const { log, io } = world(); await takeAway(r(), io); expect(log).toEqual(['phone', 'server']); });
  it('the phone refuses: nothing else is touched, so it can be tried again', async () => { const { log, io } = world({ phone: true }); await expect(takeAway(r(), io)).rejects.toThrow('phone'); expect(log).toEqual(['phone']); });
  it('a recording without a sound does not wait for the phone', async () => { const { log, io } = world({ phone: true }); await takeAway(r({ hasSound: false }), io); expect(log).toEqual(['phone', 'server']); });
  it('no connection: the sound stays', async () => { const { log, io } = world({}, false); await expect(takeAway(r(), io)).rejects.toThrow(); expect(log).toEqual([]); });
  it('its picture is with a parent: the server says so before the sound goes', async () => { const { log, io } = world({ server: true }); await expect(takeAway(r({ share: 's1' }), io)).rejects.toThrow('server'); expect(log).toEqual(['server']); const taken = world(); await takeAway(r({ share: 's1' }), taken.io); expect(taken.log).toEqual(['server', 'phone']); });
  it('one that waits here goes without a connection, and the phone is first there too', async () => {
    const off = world({}, false); await takeAway(r({ state: 'waiting' }), off.io); expect(off.log).toEqual(['phone', 'queue']);
    const on = world({ server: true }); await takeAway(r({ state: 'refused' }), on.io); expect(on.log).toEqual(['phone', 'queue', 'server']);
    const bad = world({ phone: true }); await expect(takeAway(r({ state: 'waiting' }), bad.io)).rejects.toThrow('phone'); expect(bad.log).toEqual(['phone']);
  });
});
describe('remove only the sound', () => {
  it('the phone first; when it refuses, the server is not told that the sound is gone', async () => { const good = world(); await takeSound(good.io); expect(good.log).toEqual(['phone', 'flag']); const bad = world({ phone: true }); await expect(takeSound(bad.io)).rejects.toThrow('phone'); expect(bad.log).toEqual(['phone']); });
  it('no connection: the sound stays', async () => { const { log, io } = world({}, false); await expect(takeSound(io)).rejects.toThrow(); expect(log).toEqual([]); });
});
