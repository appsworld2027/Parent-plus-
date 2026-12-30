// OpenAI's smaller open model at Groq: faster, with a free day of its own at Groq. Only the lab asks it.
import { think } from '../../_shared/review/services.ts';
import type { Thinker } from './list.ts';
export const groqSmall: Thinker = {
  option: { id: 'groq-small-feedback', kind: 'feedback', name: 'GPT-OSS 20B on Groq', place: 'cloud', service: 'groq', sound: 'stays', cost: 'Free', limit: '20 a day in this lab, shared with everything on Groq', maker: 'https://console.groq.com/docs/model/openai/gpt-oss-20b', licence: 'Apache-2.0', scoreTrusted: false, live: false },
  think: (q, a) => think(a.env, ['groq'], q, [], a.signal, a.ms, a.ask, { model: 'openai/gpt-oss-20b' }),
};
