// The order in which a recording goes away (V6-ACT-104, 209). The sound on this phone first: when the phone refuses, everything still stands and can be tried again; the other way round the sound stays with nothing left that could delete it. Pure.
import type { Recording } from './model';

/** Each step throws when it did not work. */
export type Taking = { online: boolean; /** The sound on this phone. */ phone: () => Promise<unknown>; /** The row on the server. */ server: () => Promise<unknown>; /** What waits in the outbox. */ queue: () => Promise<unknown>; /** Tells the server that the sound is gone. */ flag: () => Promise<unknown> };
/** The screens say "offline" by themselves. */
const connected = (io: Taking) => { if (!io.online) throw new Error('offline'); };
/** Takes a recording away everywhere. */
export async function takeAway(r: Pick<Recording, 'state' | 'hasSound' | 'share'>, io: Taking): Promise<void> {
  const phone = () => (r.hasSound ? io.phone() : io.phone().catch(() => undefined));
  // Another phone may have sent it already, so the server is asked too when it can be.
  if (r.state !== 'saved') { await phone(); await io.queue(); if (io.online) await io.server().catch(() => undefined); return; }
  connected(io);
  // Its picture is with a parent: the server refuses until it is taken back, so no sound goes before the answer.
  if (r.share) { await io.server(); await phone(); return; }
  await phone(); await io.server();
}
/** Only the sound: the words stay. */
export async function takeSound(io: Taking): Promise<void> { connected(io); await io.phone(); await io.flag(); }
