import { LAB } from '../../_shared/voice-lab/contract.ts';
import { whisper } from './groq.ts';
import type { CloudEar } from './list.ts';
export const cloudflare: CloudEar = {
  option: { id: 'cloudflare-whisper', kind: 'transcriber', name: 'Whisper on Cloudflare', place: 'cloud', service: 'cloudflare', sound: 'leaves', cost: 'Free', limit: `${LAB.usesPerDay} requests a day in this lab, together with AI feedback on Cloudflare`, maker: 'https://developers.cloudflare.com/workers-ai/models/whisper-large-v3-turbo/', licence: 'MIT (Whisper, by OpenAI)', scoreTrusted: false, live: false },
  hear: r => whisper('cloudflare', r),
};
