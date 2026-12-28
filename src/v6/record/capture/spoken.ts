// "Write down my words as I talk" (V6-GAP-28, OPEN-6): the browser's own speech service, only while the coach records and only after they turned it on, because the voice may leave the phone there.
type Service = { lang: string; continuous: boolean; interimResults: boolean; start(): void; stop(): void; abort(): void; onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null };
const make = (): (new () => Service) | null => { const g = globalThis as unknown as Record<string, (new () => Service) | undefined>; return g.SpeechRecognition ?? g.webkitSpeechRecognition ?? null; };
const sentence = (s: string) => { const t = s.trim(); return t && t[0].toUpperCase() + t.slice(1) + (/[.!?।]$/.test(t) ? '' : '.'); };
export const joinWords = (a: string, b: string) => [a.trim(), sentence(b)].filter(Boolean).join(' ');
const LAST_MS = 800;
export type Listening = { pause(): void; resume(): void; /** Heard up to now. */ words(): string; /** What was heard; the last words come a moment after it was told to stop. */ end(): Promise<string> };
/** `refused`: the browser will not do it; recording goes on without. */
export function writeDownNow(refused: () => void): Listening | null {
  const Made = make(); if (!Made) return null;
  let words = '', on = true, now: Service | null = null;
  const stop = () => { const s = now; now = null; if (s) { s.onend = null; try { s.stop(); } catch { /* it has ended */ } } };
  const go = () => { try { const s = now = new Made(); s.lang = 'en-IN'; s.continuous = true; s.interimResults = false;
    s.onresult = e => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) words = joinWords(words, e.results[i][0].transcript); };
    s.onerror = e => { if (/not-allowed/.test(e.error)) { on = false; stop(); refused(); } }; s.onend = () => { if (on && now === s) go(); /* it stops by itself after a silence */ }; s.start(); } catch { now = null; } };
  go(); return { words: () => words, pause() { on = false; stop(); }, resume() { if (!on) { on = true; go(); } }, end() {
    on = false; const s = now; now = null; if (!s) return Promise.resolve(words);
    return new Promise(done => { const late = setTimeout(() => done(words), LAST_MS); s.onend = () => { clearTimeout(late); done(words); }; try { s.stop(); } catch { clearTimeout(late); done(words); } });
  } };
}
