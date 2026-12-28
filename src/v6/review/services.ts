// The two functions the review asks. The sound goes in the request itself and is kept nowhere (V6-R-77, V6-R-79).
import { supabase } from '../../auth/client';
import { APP_WAITS_MS, LIMITS, REVIEW_FUNCTIONS, sortWaitMs, type SortAnswer, type WordsAnswer } from '../../contracts/reviewAi';
import { isOnline } from '../../ui/useOnline';
import { normalizeVoiceMime } from '../../voice/service';
import type { Services } from './prepare';

const refused = async (error: { context?: unknown }): Promise<never> => { let code = ''; try { code = ((await (error.context as Response | undefined)?.json()) as { code?: string })?.code ?? ''; } catch { /* no answer at all */ } throw Object.assign(new Error('Refused'), { code }); };
const client = () => { if (!supabase) throw new Error('Client unavailable'); return supabase; };
export const reviewServices: Services = {
  online: () => isOnline(typeof navigator === 'undefined' ? undefined : navigator),
  async words(academy, sound) {
    if (sound.size > LIMITS.audioBytes) throw Object.assign(new Error('Too large'), { code: 'TOO_LARGE' });
    const body = new FormData(), type = normalizeVoiceMime(sound.type); body.append('academy', academy); body.append('audio', type ? new Blob([sound], { type }) : sound, 'review');
    const r = await client().functions.invoke(REVIEW_FUNCTIONS.words, { body, timeout: APP_WAITS_MS.words }); return r.error ? refused(r.error as { context?: unknown }) : r.data as WordsAnswer;
  },
  async sort(request) { const r = await client().functions.invoke(REVIEW_FUNCTIONS.sort, { body: request, timeout: sortWaitMs(request.words) }); return r.error ? refused(r.error as { context?: unknown }) : r.data as SortAnswer; },
};
