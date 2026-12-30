// The browser's own speech service. It listens to the microphone itself and decides itself where the sound goes: on most phones to its maker's servers.
import type { LabError, Result, Transcriber, Transcript, Word } from '../../../supabase/functions/_shared/voice-lab/contract.ts';
import { liveClock } from './score.ts';
import { transcript } from './shruti.ts';

export type Speech = {
  lang: string; continuous: boolean; interimResults: boolean; maxAlternatives: number; start(): void; stop(): void; abort(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null; onspeechstart: (() => void) | null;
};
type Make = new () => Speech;
const CODES: Record<string, LabError> = { 'not-allowed': 'MIC_REFUSED', 'audio-capture': 'MIC_NONE', network: 'PROVIDER', 'service-not-allowed': 'NOT_HERE', 'language-not-supported': 'NOT_HERE' };
const own = { make: () => { const g = globalThis as { SpeechRecognition?: Make; webkitSpeechRecognition?: Make }; return g.SpeechRecognition ?? g.webkitSpeechRecognition ?? null; }, now: () => performance.now() };

export function browserSpeech(parts: Partial<{ make(): Make | null; now(): number }> = {}): Transcriber {
  const d = { ...own, ...parts }, id = 'browser-speech';
  return {
    option: { id, kind: 'transcriber', name: 'The browser’s speech service', place: 'browser', service: null, sound: 'may-leave', cost: 'Free', limit: 'Microphone only: it cannot hear a saved recording. It listens for one language, English unless you choose Hindi or both.', maker: 'https://developer.mozilla.org/docs/Web/API/SpeechRecognition', licence: 'Part of the browser', scoreTrusted: false, live: true, ownMicrophone: true },
    async status() { return d.make() ? { state: 'ready', why: '' } : { state: 'not-on-this-phone', why: 'This browser has no speech service of its own.' }; },
    async run() { return { ok: false, code: 'NOT_HERE' }; },
    async live(input, words, how) {
      const Make = d.make(); if (!Make) return { ok: false, code: 'NOT_HERE' }; if (how.signal.aborted) return { ok: false, code: 'STOPPED' };
      const begun = d.now(), clock = liveClock(d.now), done: Word[] = []; let speech: Speech, guess = '', since = begun, spoke: number | null = null, first: number | null = null, over: LabError | 'end' | null = null, ending = false, quick = 0, told = () => {};
      const ended = new Promise<void>(r => { told = r; }), at = () => (d.now() - begun) / 1000;
      // The service gives no times: the words of a phrase are laid evenly over the time in which it was said.
      const lay = (text: string): Word[] => { const w = text.trim().split(/\s+/).filter(Boolean), from = (since - begun) / 1000, step = (Math.max(from, at()) - from) / Math.max(1, w.length); return w.map((t, i) => ({ text: t, from: from + i * step, to: from + (i + 1) * step, timed: 'estimated', score: null })); };
      const finish = (why: LabError | 'end') => { if (over) return; over = why; if (why === 'STOPPED') try { speech.abort(); } catch { /* had not begun */ } how.signal.removeEventListener('abort', stop); told(); }, stop = () => finish('STOPPED');
      const listen = () => {
        const s = (speech = new Make()), begin = d.now(); s.lang = input.language === 'hi' || input.language === 'hinglish' ? 'hi-IN' : 'en-IN'; s.maxAlternatives = 1; s.interimResults = true;
        // One phrase at a time: with `continuous`, Chrome on Android gives earlier words again in every answer.
        s.continuous = false; s.onspeechstart = () => { spoke ??= d.now(); if (!guess) since = d.now(); };
        s.onresult = e => {
          if (over) return; quick = 0; guess = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const text = e.results[i][0].transcript; if (e.results[i].isFinal) { done.push(...lay(text)); since = d.now(); } else guess += ` ${text}`; }
          const all = [...done, ...lay(guess)], text = all.map(w => w.text).join(' '); if (text) { first ??= d.now(); clock.shown(text, null); words({ text, words: all, settled: done.length }); }
        };
        s.onerror = e => { const code = CODES[e.error]; if (code) finish(code); };
        s.onend = () => { if (over || speech !== s) return; if (guess.trim()) { done.push(...lay(guess)); guess = ''; } if (ending) return finish('end'); since = d.now(); if (d.now() - begin < 500 && ++quick > 5) return finish('PROVIDER'); listen(); };
        try { s.start(); } catch { finish('NOT_HERE'); }
      };
      how.signal.addEventListener('abort', stop, { once: true }); listen(); let result: Promise<Result<Transcript>> | null = null;
      return { ok: true, hearing: {
        feed: p => clock.sound(p), cancel: stop,
        finish: () => (result ??= (async () => {
          ending = true; const late = setTimeout(() => finish('end'), 3000); if (!over) try { speech.stop(); } catch { finish('end'); } await ended; clearTimeout(late); if (over !== 'end') return { ok: false, code: over as LabError };
          if (guess.trim()) { done.push(...lay(guess)); guess = ''; } return transcript(id, done, Math.round(d.now() - begun), { firstMs: clock.firstMs() ?? (first !== null && spoke !== null ? Math.max(0, Math.round(first - spoke)) : null), lagMs: null });
        })()),
      } };
    },
  };
}
