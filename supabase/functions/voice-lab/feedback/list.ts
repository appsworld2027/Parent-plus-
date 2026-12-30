// The AI services that can write feedback in the Voice lab. A new one is one new file and one line in ALL (docs/product/voice-lab/CONTRACT.md, section 2).
import { mayAsk, type Env } from '../../_shared/review/services.ts';
import type { Question } from '../../_shared/review/sort.ts';
import type { LabService, Option, Status } from '../../_shared/voice-lab/contract.ts';
import { cloudflare } from './cloudflare.ts';
import { groq } from './groq.ts';
import { groqSmall } from './groq-small.ts';
export { mayUsePrompt, ORIGINAL } from '../prompt.ts';

export type Asking = { env: Env; ask: typeof fetch; signal: AbortSignal; /** Time it may take. */ ms: number };
export type Thinker = { option: Option & { service: Exclude<LabService, 'sarvam'> }; /** One request, no second try. */ think(q: Question, a: Asking): Promise<unknown> };
export const ALL: readonly Thinker[] = [cloudflare, groq, groqSmall];

const KEYS = { cloudflare: ['CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_ACCOUNT_ID'], groq: ['GROQ_API_KEY'] } as const;
const statusOf = (env: Env, service: Thinker['option']['service']): Status => (mayAsk(env, service) ? { state: 'ready', why: '' } : { state: 'needs-key', why: KEYS[service].every(k => env[k]) ? 'The key is there, but the service’s no-storage promise is not confirmed.' : 'There is no key for this service on the server.' });
export const feedbackOptions = (env: Env): { option: Option; status: Status }[] => ALL.map(t => ({ option: t.option, status: statusOf(env, t.option.service) }));
