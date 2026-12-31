// Stand-ins for the parts of the phone. Invented names and words only.
import { vi } from 'vitest';
import type { Ability, ClassInfo, EngineId, Hearing, Transcript } from '../../../listener/core/types';

export const INFO: ClassInfo = { id: 'k1', name: 'Little Stars', plan: 'Rolls', skills: ['forward roll'], children: ['Mira', 'Kabir'], engine: 'shruti', ai: 'rules', language: 'hinglish', startedAt: '2026-12-31T10:00:00Z' };
export function heard(engine: EngineId, text: string, from = 0, more: Partial<Transcript> = {}, doubtful: number[] = []): Transcript {
  const words = text.split(' ').filter(Boolean).map((t, i) => ({ text: t, from: from + i, to: from + i + 0.8, score: null, doubtful: doubtful.includes(i) }));
  return { classId: 'k1', engine, runsAs: `${engine} 1.0`, stays: 'phone', from, to: from + 60, utterances: words.length ? [{ id: `${engine}-0`, from, to: from + words.length, words, voice: null }] : [], ms: 1200, gaps: [], ...more };
}
export const can = (id: EngineId, more: Partial<Ability> = {}): Ability => ({ id, ready: true, why: null, runsAs: null, stays: 'phone', cost: 'free', languages: ['en', 'hi'], ...more });
export function fakeHearing(says: Partial<Record<EngineId, string | Error | 'hang'>>, abilities: Ability[] = (Object.keys(says) as EngineId[]).map(id => can(id))) {
  const ran: { engine: EngineId; from: number; to: number; names: string[] }[] = [], cancel = vi.fn(async () => undefined);
  const hearing = { abilities: async () => abilities, cancel, run: async (_c: string, engine: EngineId, from: number, to: number, names: string[]) => { ran.push({ engine, from, to, names }); const t = says[engine]; if (t === 'hang') return new Promise<never>(() => undefined); if (t instanceof Error) throw t; return heard(engine, t ?? '', from); } } as unknown as Hearing;
  return { hearing, ran, cancel };
}
