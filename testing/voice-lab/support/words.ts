// For the tabs Review and Doubtful words on the joined page: invented runs with half a second a word, and what a person would measure there.
import type { Page } from '@playwright/test';
import type { KeptTranscript, Tab } from '../../../admin/voice-lab/tab.ts';
import type { Quality, Word } from '../../../supabase/functions/_shared/voice-lab/contract.ts';
import { INPUTS, keptTranscript, recording, transcript } from './samples.ts';
import type { LabTest } from './lab.ts';
import { speechLike } from './sound.ts';

export type Told = { transcripts?: KeptTranscript[]; names?: string[]; quality?: Partial<Quality>; /** No sound at all is kept. */ noSound?: true };
export const heard = (id: string, engine: string, text: string, more: Partial<KeptTranscript> & { timed?: Word['timed']; score?: number } = {}): KeptTranscript => {
  const { timed = 'engine', score = null, ...rest } = more, t = transcript(text, { engine, seconds: text.split(' ').length / 2 });
  return keptTranscript({ id, engine, recording: 'r1', at: `2026-12-30T10:01:0${id.length}.000Z`, result: { ok: true, ...t, words: t.words.map(w => ({ ...w, timed, score })) }, ...rest });
};
const none = { voiceIsolation: null, noiseSuppression: null, autoGainControl: null, echoCancellation: null };
const QUALITY: Quality = { seconds: 20, missing: 0, tooQuiet: 0, tooLoud: 0, noise: -50, speech: -20, loudAt: [], asked: none, on: none };
export async function words(lab: LabTest, tab: Tab['id'], told: Told) {
  await lab.give({ inputs: { ...INPUTS, names: told.names ?? [] } }); let first = true;
  for (const transcript of told.transcripts ?? []) { await lab.give({ transcript, ...(first && { recording: recording({ id: 'r1', quality: { ...QUALITY, ...told.quality } }), sound: told.noSound ? new Int16Array(0) : speechLike(20) }) }); first = false; }
  return lab.open(tab);
}
export const kept = async (lab: LabTest, id = 't1') => (await lab.stored()).transcripts.find(t => t.id === id) as KeptTranscript & { work?: any };
export const player = (page: Page) => page.evaluate(() => { const a = document.querySelector('audio')!; return { at: a.currentTime, rate: a.playbackRate, paused: a.paused }; });
/** Nothing wider than the screen, and nothing to press smaller than 44 pixels. A tick box counts with its label. */
export const misfits = (page: Page) => page.evaluate(() => [
  ...(document.documentElement.scrollWidth > innerWidth ? [`page ${document.documentElement.scrollWidth} wide`] : []),
  ...[...document.querySelectorAll<HTMLElement>('#app *')].flatMap(e => {
    const r = e.getBoundingClientRect(), name = `${e.tagName} ${(e.getAttribute('aria-label') ?? e.textContent ?? '').slice(0, 30)}`; if (!r.width || e.closest('.rv-sr') || getComputedStyle(e).visibility === 'hidden') return [];
    const press = /^(BUTTON|INPUT|SELECT|TEXTAREA|SUMMARY)$/.test(e.tagName) || e.matches('a.btn'), tick = e.matches('input[type=checkbox],input[type=radio]') ? e.closest('label')?.getBoundingClientRect() : null, b = tick ?? r;
    return [...(r.right > innerWidth + 0.5 || r.left < -0.5 ? [`cut off: ${name}`] : []), ...(press && (b.height < 43.9 || b.width < 43.9) ? [`small: ${name} ${Math.round(b.width)}x${Math.round(b.height)}`] : [])];
  }),
]);
