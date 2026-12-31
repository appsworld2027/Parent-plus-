import type { EngineId, Failure, Gate, Transcript } from '../../../listener/core/types';
/** Only the answers of `sound`; the real gate is tested in ../gate. */
export const SOUND_OF_GATE = (says: Partial<Record<EngineId, Transcript | Failure | Error>>): Gate => ({ sound: async (_t: unknown, e: EngineId) => { const a = says[e]; if (a instanceof Error) throw a; return a; } }) as unknown as Gate;
