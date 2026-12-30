// Ready-made rows and answers for the Voice lab tests. Invented children, invented words.
import type { KeptFeedback, KeptRecording, KeptTranscript } from '../../../admin/voice-lab/tab.ts';
import type { Feedback, Inputs, Option, OptionsAnswer, Sent, Status, Transcript, Word } from '../../../supabase/functions/_shared/voice-lab/contract.ts';

export const INPUTS: Inputs = { subject: 'Gymnastics', className: 'Little Tigers', ages: '5 to 7', names: ['Mira', 'Kabir', 'Zoya'], skills: ['balance', 'forward roll'], language: 'auto' };
export const SPOKEN = 'Mira was brave today. Kabir held his balance for ten seconds.';
/** A transcript whose words are spread evenly over `seconds`. */
export function transcript(text = SPOKEN, over: Partial<Transcript> & { seconds?: number } = {}): Transcript {
  const { seconds = 6, ...rest } = over, words = text.split(/\s+/).filter(Boolean), step = seconds / Math.max(1, words.length);
  const list: Word[] = words.map((w, i) => ({ text: w, from: +(i * step).toFixed(2), to: +((i + 1) * step).toFixed(2), timed: 'engine', score: null }));
  return { engine: 'groq-whisper', text: words.join(' '), pieces: words.length ? [{ from: 0, to: seconds, text: words.join(' ') }] : [], words: list, ms: 900, firstMs: null, lagMs: null, ...rest };
}
export const recording = (over: Partial<KeptRecording> = {}): KeptRecording => ({ id: 'rec-1', at: '2026-12-30T10:00:00.000Z', recorder: 'standard', whole: true, quality: null, ...over });
export function keptTranscript(over: Partial<KeptTranscript> = {}): KeptTranscript { const result = over.result ?? { ok: true as const, ...transcript() }; return { id: 'tr-1', at: '2026-12-30T10:01:00.000Z', recording: 'rec-1', engine: result.ok ? result.engine : 'groq-whisper', truth: null, corrected: null, changed: 0, marked: [], live: false, steps: [], children: [], is: null, note: '', ...over, result }; }
export const sent = (over: Partial<Sent> = {}): Sent => { const body = over.body ?? JSON.stringify({ model: 'stand-in', messages: [{ role: 'system', content: 'Write feedback.' }, { role: 'user', content: '{"words":"Child A was brave today."}' }] }); return { service: 'groq', method: 'POST', url: 'https://service.example/v1/chat', body, ms: 700, bytes: new TextEncoder().encode(body).length, status: 200, raw: '{"stand":"in"}', ...over }; };
export function feedback(words = SPOKEN, over: Partial<Feedback> = {}): Feedback {
  const line = (text: string, quote: string, child: number | null) => { const from = Math.max(0, words.indexOf(quote)); return { text, quote, from, to: from + quote.length, child }; };
  return { engine: 'groq-feedback', coach: [line('Mira was brave today.', 'Mira was brave today.', null)], parent: [line('A brave day.', 'was brave today', null)], children: [line('Brave today.', 'Mira was brave today.', 0), line('Held his balance.', 'Kabir held his balance for ten seconds.', 1)], next: [], unsure: [], dropped: [{ part: 'next', text: 'Try a cartwheel.', quote: '', why: 'NO_SOURCE' }], withheld: [], labels: [{ label: 'Child A', name: 'Mira' }, { label: 'Child B', name: 'Kabir' }], sent: [sent()], ms: 800, ...over };
}
export function keptFeedback(over: Partial<KeptFeedback> = {}): KeptFeedback { const result = over.result ?? { ok: true as const, ...feedback() }; return { id: 'fb-1', at: '2026-12-30T10:02:00.000Z', transcript: 'tr-1', engine: 'groq-feedback', prompt: { id: null, name: 'Original' }, input: { words: SPOKEN, inputs: INPUTS, instruction: null }, sent: result.ok ? result.sent : [], is: null, note: '', ...over, result }; }

const cloud = (o: Pick<Option, 'id' | 'kind' | 'name' | 'service'> & Partial<Option>): Option => ({ place: 'cloud', sound: 'leaves', cost: 'Free', limit: '20 requests a day in this lab', maker: 'https://maker.example', licence: 'MIT', scoreTrusted: false, live: false, ...o });
const READY: Status = { state: 'ready', why: '' };
export const OPTIONS: OptionsAnswer = {
  options: [
    { option: cloud({ id: 'cloudflare-whisper', kind: 'transcriber', name: 'Whisper on Cloudflare', service: 'cloudflare' }), status: READY }, { option: cloud({ id: 'groq-whisper', kind: 'transcriber', name: 'Whisper on Groq', service: 'groq' }), status: READY },
    { option: cloud({ id: 'sarvam-saaras', kind: 'transcriber', name: 'Saaras by Sarvam', service: 'sarvam', cost: 'Paid after a small free credit', mostSeconds: 30 }), status: { state: 'needs-key', why: 'There is no key for Sarvam on our server.' } },
    { option: cloud({ id: 'cloudflare-feedback', kind: 'feedback', name: 'Text model on Cloudflare', service: 'cloudflare' }), status: READY }, { option: cloud({ id: 'groq-feedback', kind: 'feedback', name: 'Text model on Groq', service: 'groq' }), status: READY },
  ],
  left: { cloudflare: 20, groq: 20, sarvam: 20 }, day: '2026-12-30', original: 'Write feedback. Use only what the coach said.',
};
