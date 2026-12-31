// Invented classes for the summary's tests. Nobody here exists; nothing leaves.
import { vi } from 'vitest';
import type { ClassInfo, ClassSummaryAnswer, ClassSummaryRequest, Failure, Gate, Transcript, Utterance, Voice } from '../../../listener/core/types';

export const KIDS = ['Mira', 'Kabir', 'Anaya', 'Rehan', 'Zoya', 'Priya Sharma'];
export const info = (more: Partial<ClassInfo> = {}): ClassInfo => ({ id: 'c1', name: 'Little Stars', plan: 'warm up, cartwheel, balance beam', skills: ['cartwheel', 'balance beam', 'forward roll'], children: KIDS, engine: 'shruti', ai: 'rules', language: 'hinglish', startedAt: '2026-12-31T10:00:00Z', ...more });
type Said = string | { say: string; voice?: Voice; doubtful?: string[]; /** Seconds of silence before the word with this number. */ gaps?: Record<number, number>; /** Seconds behind the stretch before it, in place of four. */ soon?: number };
/** One stretch of speech each, four seconds apart, a third of a second a word. */
export function heard(...said: Said[]): Transcript {
  let at = 1; const utterances = said.map((s, i): Utterance => {
    const o: Exclude<Said, string> = typeof s === 'string' ? { say: s } : s; if (o.soon !== undefined && i) at += o.soon - 4 + 0.03; const from = at; let t = at;
    const words = o.say.split(' ').map((text, k) => { t += o.gaps?.[k] ?? 0; const w = { text, from: t, to: t + 0.3, score: null, doubtful: !!o.doubtful?.includes(text) }; t += 0.33; return w; });
    at = t + 4; return { id: `u${i + 1}`, from, to: words[words.length - 1].to, words, voice: o.voice ?? null };
  });
  return { classId: 'c1', engine: 'shruti', runsAs: 'test', stays: 'phone', from: 0, to: at, utterances, ms: 1, gaps: [] };
}
export function gateWith(answer: ClassSummaryAnswer | ((r: ClassSummaryRequest) => ClassSummaryAnswer | Promise<ClassSummaryAnswer>)) {
  const seen: ClassSummaryRequest[] = [], no = async (): Promise<Failure> => ({ ok: false, code: 'OFFLINE' });
  const gate: Gate = { left: () => null, signIn: no, signOut: async () => undefined, cloud: no, sound: vi.fn(no), words: vi.fn(async r => { seen.push(JSON.parse(JSON.stringify(r))); return typeof answer === 'function' ? answer(r) : answer; }) };
  return { gate, seen };
}
export const noGate = gateWith(() => { throw new Error('nothing may leave'); });
/** What every line must be, whoever wrote it. */
export function unsourced(words: Transcript, lines: { text: string; quote: string; utterances: string[]; from: number; to: number }[]): string[] {
  return lines.filter(l => { const all = words.utterances.filter(u => l.utterances.includes(u.id)), said = all.map(u => u.words.map(w => w.text).join(' ')); return !l.quote || !all.length || !said.some(s => s.includes(l.quote)) || !all.some(u => l.from >= u.from - 0.001 && l.to <= u.to + 0.001) || l.to <= l.from; }).map(l => l.text);
}
