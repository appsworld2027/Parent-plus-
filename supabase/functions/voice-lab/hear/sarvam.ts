// Sarvam's Saaras: Hindi in Hindi letters, English in English letters. Built and tested with written answers only; without a key it says "Needs key".
import { LAB, type Language } from '../../_shared/voice-lab/contract.ts';
import { ServiceFault } from '../../_shared/review/services.ts';
import type { CloudEar } from './list.ts';
/** Mixed speech is Hindi with English words to it, which "codemix" writes as spoken. */
const SPOKEN: Record<Language, string> = { auto: 'unknown', en: 'en-IN', hi: 'hi-IN', hinglish: 'hi-IN' };
export const sarvam: CloudEar = {
  option: { id: 'sarvam-saaras', kind: 'transcriber', name: 'Saaras by Sarvam', place: 'cloud', service: 'sarvam', sound: 'leaves', cost: 'Paid after a small free credit', limit: `At most 30 seconds a recording; ${LAB.usesPerDay} requests a day in this lab`, maker: 'https://docs.sarvam.ai', licence: 'A paid service, not open', scoreTrusted: false, live: false, mostSeconds: 30 },
  async hear({ env, sound, language, signal, ms, ask }) {
    const form = new FormData(); form.append('file', new Blob([sound as BlobPart], { type: 'audio/wav' }), 'sound.wav');
    for (const [k, v] of [['model', 'saaras:v4'], ['mode', 'codemix'], ['language_code', SPOKEN[language]], ['timestamp_granularity', 'word']]) form.append(k, v);
    const r = await ask('https://api.sarvam.ai/speech-to-text', { method: 'POST', signal: AbortSignal.any([signal, AbortSignal.timeout(Math.max(0, ms))]), headers: { 'api-subscription-key': env.SARVAM_API_KEY ?? '' }, body: form });
    if (!r.ok) throw new ServiceFault(r.status === 429 || r.status === 503 ? 'full' : 'fault');
    const b = await r.json() as { transcript?: unknown; words?: unknown } | null; if (typeof b?.transcript !== 'string') throw new ServiceFault('fault');
    const words = (Array.isArray(b.words) ? b.words : []).flatMap(w => (typeof w?.text === 'string' && Number.isFinite(w.start) && Number.isFinite(w.end) ? [{ text: w.text as string, start: w.start as number, end: w.end as number }] : []));
    return b.transcript.trim() ? [{ start: words[0]?.start ?? 0, end: words[words.length - 1]?.end ?? null, text: b.transcript, noSpeech: null, sure: null, repeats: null, words }] : [];
  },
};
