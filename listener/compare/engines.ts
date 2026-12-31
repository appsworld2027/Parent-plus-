// Every engine that can be compared, ready or not. What is missing stands there too, greyed out with the reason.
import { CLOUD_EARS, isCloudEar, mostSeconds, SERVICE_OF } from '../gate/ears';
import { say } from '../gate/words';
import type { Ability, EngineId, Gate, Hearing } from '../core/types';
import { ENGINES } from '../report/words';
import type { Span } from './piece';

export const NAME = ENGINES;
export type Engines = { list: Ability[]; /** Nobody is signed in, or not an admin: the comparison stays shut. */ signIn: boolean };
const PHONE: EngineId[] = ['shruti', 'android', 'indic'], APPLE: EngineId[] = ['apple-speech', 'apple-dictation'];
const missing = (id: EngineId, why: string, stays: Ability['stays']): Ability => ({ id, ready: false, why, runsAs: null, stays, cost: id === 'sarvam-saaras' ? 'paid' : 'free', languages: [] });

export async function enginesOf(hearing: Hearing, gate: Gate): Promise<Engines> {
  const [phone, cloud] = await Promise.all([hearing.abilities().catch(() => null), gate.cloud().catch(() => ({ ok: false as const, code: 'OFFLINE' }))]);
  const own = (phone ?? []).filter(a => !isCloudEar(a.id)), wanted = own.some(a => APPLE.includes(a.id)) ? [] : PHONE, extra = own.filter(a => !wanted.includes(a.id));
  const here = [...wanted.map(id => own.find(a => a.id === id) ?? missing(id, phone ? 'It is not in this build of the app.' : 'The engines of this phone could not be asked.', 'phone')), ...extra];
  const away = 'ok' in cloud ? CLOUD_EARS.map(id => missing(id, say(cloud.code), 'leaves')) : cloud.engines;
  return { list: [...here, ...away].map(a => (a.ready || a.why ? a : { ...a, why: 'It cannot run on this phone.' })), signIn: 'ok' in cloud && (cloud.code === 'SIGN_IN' || cloud.code === 'NOT_ADMIN') };
}

/** Why this engine cannot take this piece now; null: it can. Without a piece: why it could take none. Not known where the sound goes is a no (contract, decision 21). */
export function whyNot(a: Ability, s: Span | null, left: ReturnType<Gate['left']>): string | null {
  if (!a.ready) return a.why ?? 'It cannot run on this phone.';
  if (!isCloudEar(a.id)) return a.stays === 'phone' ? null : a.stays === 'leaves' ? 'Its sound would leave the phone without your tap, so it is not used.' : 'It is not known if its sound stays on the phone, so it is not used.';
  if (left?.[SERVICE_OF[a.id]] === 0) return say('LIMIT');
  return s && s.to - s.from > mostSeconds(a.id) + 0.01 ? `It takes at most ${mostSeconds(a.id)} seconds. Choose a shorter piece.` : null;
}
