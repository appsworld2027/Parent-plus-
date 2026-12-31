// Every engine that can be compared, ready or not. What is missing stands there too, greyed out with the reason.
import { CLOUD_EARS, isCloudEar } from '../gate/ears';
import { say } from '../gate/words';
import type { Ability, EngineId, Gate, Hearing } from '../core/types';

export const NAME: Record<EngineId, string> = {
  shruti: 'Shruti', android: 'Android’s own recogniser', indic: 'IndicConformer Hindi', 'apple-speech': 'Apple SpeechTranscriber', 'apple-dictation': 'Apple DictationTranscriber',
  'cloudflare-whisper': 'Whisper on Cloudflare', 'groq-whisper': 'Whisper on Groq', 'sarvam-saaras': 'Saaras by Sarvam', 'stand-in': 'Stand-in (test only)',
};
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
