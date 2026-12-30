// The two Whisper listeners at Groq, and the one way a Whisper is asked here: as the live app asks (services.ts), with the time of each word.
import { LAB } from '../../_shared/voice-lab/contract.ts';
import { hear, hearHindi, MODELS, type Heard, type Service } from '../../_shared/review/services.ts';
import type { CloudEar, EarRun } from './list.ts';
/** "hi" for mixed speech spoils its English words, so only plain Hindi and plain English are named. A second question (Hindi in Urdu letters) goes out through `ask` too, which counts it. */
export async function whisper(service: Service, r: EarRun, model?: string): Promise<Heard[]> {
  const more = { model, wordTimes: true };
  if (r.language === 'en' || r.language === 'hi') return (await hear(r.env, [service], r.sound, 'wav', r.language, r.signal, r.ms, r.ask, false, more)).pieces;
  return hearHindi(r.env, [service], r.sound, 'wav', r.signal, r.ms, async () => true, r.ask, more);
}
const option = { kind: 'transcriber', place: 'cloud', service: 'groq', sound: 'leaves', cost: 'Free', limit: `${LAB.usesPerDay} requests a day in this lab for everything at Groq; the live app uses the same free day`, licence: 'MIT (Whisper, by OpenAI)', scoreTrusted: false, live: false } as const;
export const groq: CloudEar = { option: { ...option, id: 'groq-whisper', name: 'Whisper large on Groq', maker: 'https://console.groq.com/docs/model/whisper-large-v3' }, hear: r => whisper('groq', r) };
export const groqTurbo: CloudEar = { option: { ...option, id: 'groq-whisper-turbo', name: 'Whisper turbo on Groq', maker: 'https://console.groq.com/docs/model/whisper-large-v3-turbo' }, hear: r => whisper('groq', r, MODELS.groq.hearToo) };
