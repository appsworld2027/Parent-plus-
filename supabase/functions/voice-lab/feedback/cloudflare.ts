// Google's open model at Cloudflare: the live app's first choice for sorting notes.
import { think } from '../../_shared/review/services.ts';
import type { Thinker } from './list.ts';
export const cloudflare: Thinker = {
  option: { id: 'cloudflare-feedback', kind: 'feedback', name: 'Gemma 4 on Cloudflare', place: 'cloud', service: 'cloudflare', sound: 'stays', cost: 'Free', limit: '20 a day in this lab, shared with speech on Cloudflare', maker: 'https://developers.cloudflare.com/workers-ai/models/', licence: 'Apache-2.0', scoreTrusted: false, live: false },
  think: (q, a) => think(a.env, ['cloudflare'], q, [], a.signal, a.ms, a.ask),
};
