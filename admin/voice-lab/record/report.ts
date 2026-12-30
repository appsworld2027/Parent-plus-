// The quality report in the founder's words (VL-A-11). Every judgement is a word, never a colour alone.
import type { Processing, Quality } from '../../../supabase/functions/_shared/voice-lab/contract.ts';
import { add, el } from '../ui.ts';

const share = (x: number) => (x <= 0 ? 'No' : `${Math.max(1, Math.round(x * 100))}% of the time`), PROCESSING: Record<keyof Processing, string> = { voiceIsolation: 'Voice isolation', noiseSuppression: 'Noise suppression', autoGainControl: 'Automatic level', echoCancellation: 'Echo cancellation' };
const onOff = (x: boolean | null, unknown: string) => (x === null ? unknown : x ? 'on' : 'off');
/** The first thing that is wrong, or that nothing is. */
export function verdict(q: Quality): string {
  if (q.seconds < 1) return '! Very short'; if (q.tooQuiet >= 0.25) return '! Too quiet: hold the phone nearer'; if (q.tooLoud >= 0.02) return '! Too loud: hold the phone further away'; if (q.loudAt.length >= Math.max(1, q.seconds * 0.25)) return '! Noisy around you'; if (q.missing >= 1) return '! Some seconds are missing'; return '✓ Good sound';
}
const noise = (db: number) => `${db <= -50 ? 'Quiet' : db <= -35 ? 'Some' : 'Loud'} (${Math.round(db)} dB)`;
/** `file`: it came from a file, so this phone switched nothing on. */
export function report(q: Quality, file: boolean): HTMLElement {
  const list = el('dl', null, 'report'), line = (name: string, text: string) => { add(list, add(el('div'), el('dt', name), el('dd', text))); };
  line('Length', `${q.seconds.toFixed(1)} seconds`); line('Seconds missing', q.missing > 0 ? `${q.missing.toFixed(1)} seconds` : 'None'); line('Too quiet', share(q.tooQuiet)); line('Too loud', share(q.tooLoud)); line('Background noise', noise(q.noise));
  if (file) line('Processing', 'Not known: it came from a file'); else for (const k of Object.keys(PROCESSING) as (keyof Processing)[]) line(PROCESSING[k], `${onOff(q.on[k], 'the phone does not say')} (${q.asked[k] === null ? 'left to the phone' : `asked: ${onOff(q.asked[k], '')}`})`);
  return list;
}
