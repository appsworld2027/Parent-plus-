// OpenAI's larger open model at Groq: the live app's second choice.
import { think } from '../../_shared/review/services.ts';
import type { Thinker } from './list.ts';
export const groq: Thinker = {
  option: { id: 'groq-feedback', kind: 'feedback', name: 'GPT-OSS 120B on Groq', place: 'cloud', service: 'groq', sound: 'stays', cost: 'Free', limit: '20 a day in this lab, shared with speech on Groq', maker: 'https://console.groq.com/docs/model/openai/gpt-oss-120b', licence: 'Apache-2.0', scoreTrusted: false, live: false },
  think: (q, a) => think(a.env, ['groq'], q, [], a.signal, a.ms, a.ask),
};
