// Every listener in the cloud. A new one is one file and one line here (docs/product/voice-lab/CONTRACT.md section 2).
import type { LabService, Language, Option } from '../../_shared/voice-lab/contract.ts';
import type { Env, Heard } from '../../_shared/review/services.ts';
import { cloudflare } from './cloudflare.ts';
import { groq, groqTurbo } from './groq.ts';
import { sarvam } from './sarvam.ts';

/** `ask` is the counted way out; `sound` a WAV without its long silences. Times are seconds in that sound. */
export type EarRun = { env: Env; sound: Uint8Array; language: Language; signal: AbortSignal; ms: number; ask: typeof fetch };
export type CloudEar = { option: Option & { service: LabService }; hear(r: EarRun): Promise<Heard[]> };
export const EARS: readonly CloudEar[] = [cloudflare, groq, groqTurbo, sarvam];
