// The two functions the review asks. The sound goes in the request itself and is kept nowhere (V6-R-77, V6-R-79).
import { supabase } from '../../auth/client';
import { APP_WAITS_MS, LIMITS, REVIEW_FUNCTIONS, type SortAnswer, type WordsAnswer } from '../../contracts/reviewAi';
import { isOnline } from '../../ui/useOnline';
import { normalizeVoiceMime } from '../../voice/service';
import type { Services } from './prepare';
import { askService } from './quiet';

const client = () => { if (!supabase) throw new Error('Client unavailable'); return supabase; };
export const reviewServices: Services = {
  online: () => isOnline(typeof navigator === 'undefined' ? undefined : navigator),
  async words(academy, sound) {
    if (sound.size > LIMITS.audioBytes) throw Object.assign(new Error('Too large'), { code: 'TOO_LARGE' });
    const body = new FormData(), type = normalizeVoiceMime(sound.type); body.append('academy', academy); body.append('audio', type ? new Blob([sound], { type }) : sound, 'review');
    return askService<WordsAnswer>(REVIEW_FUNCTIONS.words, () => client().functions.invoke(REVIEW_FUNCTIONS.words, { body, timeout: APP_WAITS_MS.words }));
  },
  sort: request => askService<SortAnswer>(REVIEW_FUNCTIONS.sort, () => client().functions.invoke(REVIEW_FUNCTIONS.sort, { body: request, timeout: APP_WAITS_MS.sort })),
};
