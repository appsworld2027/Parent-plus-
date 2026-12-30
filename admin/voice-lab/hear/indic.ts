// IndicConformer Hindi (AI4Bharat). Tried once on 30 Dec 2026: it works in Chromium. It is not offered while its 15 MB of program files do not stand at our own address.
import type { Transcriber } from '../../../supabase/functions/_shared/voice-lab/contract.ts';
export const indic = (): Transcriber => ({
  option: { id: 'indic-hindi', kind: 'transcriber', name: 'IndicConformer Hindi', place: 'phone', service: null, sound: 'stays', cost: 'Free', limit: 'Hindi only: it writes English words in Hindi letters, often wrongly.', maker: 'https://huggingface.co/ai4bharat/indicconformer_stt_hi_hybrid_ctc_rnnt_large', licence: 'MIT', scoreTrusted: false, live: false },
  status: async () => ({ state: 'not-on-this-phone', why: 'Our trial on a computer worked, but it needs 15 MB of extra program files, a download of 138 MB and about 700 MB of memory. It is not built in yet.' }),
  run: async () => ({ ok: false, code: 'NOT_HERE' }),
});
