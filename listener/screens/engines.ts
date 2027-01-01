// Start class: how each engine of this phone is shown, and its languages in plain words. No screen in here, so it is tested by itself.
import type { Ability, EngineId, Hearing, Language } from '../core/types.ts';
import { LANGUAGES } from '../report/words.ts';

/** The same words as the engine's own refusal (IndicAble.language in core/Indic.kt). */
const HINDI_ONLY = 'IndicConformer hears Hindi only. Choose Hindi or mixed, or another engine.';
/** can: it can be chosen. get: it only needs a download. off: it cannot run here, grey with the reason. */
export type Row = { a: Ability; at: 'can' | 'get' | 'off'; line: string | null; /** What helps to choose; nothing is chosen for the coach. */ hint: string | null };
export const HINTS = {
  near: 'Keep the phone near the coach. In a hall that echoes, every engine gets many more words wrong.',
  english: `English is only for a class without any Hindi. Otherwise choose “${LANGUAGES.hinglish}” or “${LANGUAGES.auto}”.`,
  /** Measured on real recordings of adults: listener/modules/hear/README.md. */ hindi: 'It made fewer mistakes than Shruti with Hindi in our tests.',
};
/** Engines that exist only on the other kind of phone, or only on a computer. */
const ELSEWHERE: Record<'iphone' | 'android', readonly EngineId[]> = { iphone: ['android', 'indic', 'stand-in'], android: ['apple-speech', 'apple-dictation'] };
export const noEnglish = (id: EngineId | null, language: Language) => id === 'indic' && language === 'en';

const rowOf = (a: Ability, language: Language): Row => { const r = stands(a, language); return { ...r, hint: a.id === 'indic' && language === 'hi' && r.at !== 'off' ? HINTS.hindi : null }; };
function stands(a: Ability, language: Language): Omit<Row, 'hint'> {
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
/** null: one is chosen. What can run or be got is looked at whatever the language, so that English never makes it look as if nothing can. */
export function lacking(rows: readonly Row[], picked: EngineId | null): string | null {
  if (picked) return null; const has = (at: Row['at']) => rows.some(r => r.at === at);
  return has('can') ? 'Choose an engine. Without one a class cannot be written down.' : has('get') ? 'Get an engine first. Without one a class cannot be written down.'
    : rows.some(r => r.a.stays === 'phone' && (r.a.ready || r.a.needs === 'download')) ? 'No engine here can write down English. Choose another language.' : 'No engine can run on this phone, so a class cannot be written down.';
}
/** The one download that runs. It lives above the screen: who leaves and comes back finds it as it is. */
export class Downloads {
  at: { engine: EngineId; part: number | null } | null = null; failed: EngineId | null = null;
  /** What the last one brought, until the screen has taken it. `use`: nobody chose another engine since the tap. */ done: { a: Ability; use: boolean } | null = null;
  private use = true; private turn = 0; private ears = new Set<() => void>(); private readonly hearing: Hearing;
  constructor(hearing: Hearing) { this.hearing = hearing; }
  listen = (f: () => void) => { this.ears.add(f); return () => { this.ears.delete(f); }; };
  now = () => this.turn;
  private tell() { this.turn++; for (const f of this.ears) f(); }
  other() { this.use = false; }
  async get(engine: EngineId): Promise<void> {
    if (this.at) return; this.at = { engine, part: null }; this.failed = null; this.done = null; this.use = true; this.tell();
    try { const a = await this.hearing.download(engine, part => { if (this.at) { this.at = { engine, part }; this.tell(); } }); if (a.needs) this.failed = engine; /* Android answers so when it failed */ else this.done = { a, use: this.use }; } catch { this.failed = engine; }
    this.at = null; this.tell();
  }
}
export const getIt = (a: Ability) => `Get it and use it${a.mb ? ` (${a.mb} MB)` : ''}`;

/** A phone lists dozens of codes (cmn-Hans-CN). Only the languages of a class are named; '': none of them. */
export function spoken(codes: readonly string[]): string {
  const have = codes.map(c => c.toLowerCase().split(/[-_]/)), india = (c: string[]) => c.includes('in');
  return [have.some(c => c[0] === 'hi') && 'Hindi', have.some(c => c[0] === 'en' && india(c)) && 'English (India)', have.some(c => c[0] === 'en' && !india(c)) && 'English'].filter(Boolean).join(', ');
}
