// Every name and sentence that more than one screen says. Plain words; no sentence here holds anything of a class.
import type { Ability, AiId, EngineId, Important, Language, Part, StopReason } from '../core/types.ts';

export const ENGINES: Record<EngineId, string> = {
  shruti: 'Shruti', android: 'Android’s own recogniser', indic: 'IndicConformer Hindi', 'apple-speech': 'Apple SpeechTranscriber', 'apple-dictation': 'Apple DictationTranscriber',
  'cloudflare-whisper': 'Whisper on Cloudflare', 'groq-whisper': 'Whisper on Groq', 'sarvam-saaras': 'Saaras', 'stand-in': 'Stand-in (for tests only)',
};
export const AI_IDS = ['rules', 'cloudflare-feedback', 'groq-feedback', 'phone-ai'] as const satisfies readonly AiId[];
export const AIS: Record<AiId, string> = { rules: 'Fixed rules, no AI', 'cloudflare-feedback': 'Gemma 4 on Cloudflare', 'groq-feedback': 'GPT-OSS 120B on Groq', 'phone-ai': 'The phone’s own AI' };
export const isCloud = (ai: AiId) => ai === 'cloudflare-feedback' || ai === 'groq-feedback';
export const LANGUAGES: Record<Language, string> = { auto: 'Work it out', en: 'English', hi: 'Hindi', hinglish: 'Hindi and English mixed' };
export const STAYS: Record<Ability['stays'], string> = { phone: 'Sound stays on the phone', leaves: 'Sound leaves the phone', unknown: 'Not known if the sound stays on the phone' };
export const AI_STAYS: Record<Ability['stays'], string> = { phone: 'Nothing leaves the phone', leaves: 'Picked words leave the phone, names hidden. Sound never does.', unknown: 'Not known if the words stay on the phone' };
export const PARTS: Record<Part, string> = { done: 'What was done', worked: 'What worked', hard: 'What was hard', child: 'Each child', important: 'Important moments', next: 'For the next class', parent: 'Drafts for parents' };
export const IMPORTANT: Record<Important, string> = { safety: 'Safety', injury: 'Injury', upset: 'Child upset', 'first-success': 'First success', look: 'Please look' };
export const HEAT = { none: 'No warning', light: 'Light warning', moderate: 'Moderate warning', severe: 'Severe warning', critical: 'Critical warning' } as const;
export const STOPPED: Record<StopReason, string> = {
  asked: 'You stopped the recording.', killed: 'The phone closed the app, so the recording was cut off.', 'microphone-lost': 'The recording stopped: the microphone was lost.', 'phone-full': 'The recording stopped: the phone has no room left.',
  battery: 'The recording stopped: the battery was nearly empty.', refused: 'The recording stopped: the microphone was refused.', error: 'The recording stopped because of a fault in the recorder.',
};
const FAILURES: Record<string, string> = {
  SIGN_IN: 'Please sign in again.', NOT_ADMIN: 'This account is not an Admin.', LIMIT: 'Today’s free requests are used up for this service.', FULL: 'The service is full just now. Try again later.', SLOW: 'The service took too long.',
  WRONG_PASSWORD: 'That e-mail and password do not match.', TOO_MANY_TRIES: 'Too many tries. Wait a minute.', SIGN_IN_DOWN: 'Signing in does not work just now. Try again.', NOT_THERE_YET: 'Our server cannot write class summaries: this part is not there yet.', 'not-in-this-build': 'The cloud is not in this version of the app yet.',
  OFFLINE: 'No connection. Your recording is safe on this phone.', NEEDS_KEY: 'This service has no key yet.', UNAVAILABLE: 'Our own check could not be made. Nothing was sent on.',
};
export const failure = (code: string) => FAILURES[code] ?? 'The service failed. Try again later.';

const two = (n: number) => String(n).padStart(2, '0');
/** 3:07, or 1:02:07 from an hour on. */
export function clock(seconds: number): string { const s = Math.max(0, Math.floor(seconds)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`; }
/** "59 min 45 s", for people and for a screen reader. */
export function span(seconds: number): string { const s = Math.max(0, Math.round(seconds)), m = Math.floor(s / 60); return m ? (s % 60 ? `${m} min ${s % 60} s` : `${m} min`) : `${s} s`; }
export const size = (bytes: number) => (bytes < 1000 ? `${bytes} bytes` : `${(bytes / 1000).toFixed(1)} KB`);
export const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;
const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
export function day(iso: string): string { const d = new Date(iso); return Number.isNaN(d.getTime()) ? 'Date not known' : `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${two(d.getHours())}:${two(d.getMinutes())}`; }
