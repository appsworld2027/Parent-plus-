// The listeners in the cloud, the only ones that get a piece of sound.
import { LAB } from '../../supabase/functions/_shared/voice-lab/contract.ts';
import type { EngineId } from '../core/types';

export const CLOUD_EARS = ['cloudflare-whisper', 'groq-whisper', 'sarvam-saaras'] as const satisfies readonly EngineId[];
export type CloudEar = (typeof CLOUD_EARS)[number];
export const isCloudEar = (e: EngineId): e is CloudEar => (CLOUD_EARS as readonly EngineId[]).includes(e);
/** Whose daily count an engine uses. */
export const SERVICE_OF = { 'cloudflare-whisper': 'cloudflare', 'groq-whisper': 'groq', 'sarvam-saaras': 'sarvam' } as const satisfies Record<CloudEar, string>;
/** Longest piece an engine takes, in seconds. */
export const mostSeconds = (e: EngineId): number => (e === 'sarvam-saaras' ? 30 : LAB.seconds);
