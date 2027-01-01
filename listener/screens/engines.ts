// Start class: how each engine of this phone is shown, and its languages in plain words. No screen in here, so it is tested by itself.
import type { Ability, EngineId, Language } from '../core/types.ts';

/** The same words as the engine's own refusal (IndicAble.language in core/Indic.kt). */
const HINDI_ONLY = 'IndicConformer hears Hindi only. Choose Hindi or mixed, or another engine.';
/** can: it can be chosen. get: it only needs a download. off: it cannot run here, grey with the reason. */
export type Row = { a: Ability; at: 'can' | 'get' | 'off'; line: string | null };
/** Engines that exist only on the other kind of phone, or only on a computer. */
const ELSEWHERE: Record<'iphone' | 'android', readonly EngineId[]> = { iphone: ['android', 'indic', 'stand-in'], android: ['apple-speech', 'apple-dictation'] };
export const noEnglish = (id: EngineId | null, language: Language) => id === 'indic' && language === 'en';

function rowOf(a: Ability, language: Language): Row {
  if (a.ready || a.needs === 'download') {
    if (a.stays !== 'phone') return { a, at: 'off', line: a.stays === 'leaves' ? 'Sound would leave the phone, so it is not used for a class.' : 'It is not known if its sound stays on the phone, so it is not used for a class.' };
    if (noEnglish(a.id, language)) return { a, at: 'off', line: HINDI_ONLY };
    return a.ready ? { a, at: 'can', line: null } : { a, at: 'get', line: `${(a.why ?? 'It must first be downloaded').replace(/\.$/, '')}. Use Wi-Fi.` };
  }
  return { a, at: 'off', line: a.why ?? 'It cannot run on this phone.' };
}
/** What cannot run stands below the others; else the order stays. `elsewhere` gets one small line instead of rows. */
export function placed(all: readonly Ability[], language: Language, iphone: boolean): { rows: Row[]; elsewhere: EngineId[] } {
  const far = (a: Ability) => !a.ready && !a.needs && ELSEWHERE[iphone ? 'iphone' : 'android'].includes(a.id), rows = all.filter(a => !far(a)).map(a => rowOf(a, language));
  return { rows: [...rows.filter(r => r.at !== 'off'), ...rows.filter(r => r.at === 'off')], elsewhere: all.filter(far).map(a => a.id) };
}
export const getIt = (a: Ability) => `Get it and use it${a.mb ? ` (${a.mb} MB)` : ''}`;

/** A phone lists dozens of codes (cmn-Hans-CN). Only the languages of a class are named; '': none of them. */
export function spoken(codes: readonly string[]): string {
  const have = codes.map(c => c.toLowerCase().split(/[-_]/)), india = (c: string[]) => c.includes('in');
  return [have.some(c => c[0] === 'hi') && 'Hindi', have.some(c => c[0] === 'en' && india(c)) && 'English (India)', have.some(c => c[0] === 'en' && !india(c)) && 'English'].filter(Boolean).join(', ');
}
