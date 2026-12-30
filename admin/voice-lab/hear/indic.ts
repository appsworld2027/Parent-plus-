// IndicConformer Hindi by AI4Bharat, on this device: better than Shruti in noise and in silence, but it needs much memory. So it is opened for one run and closed again; looking at it never opens it.
import type { Status } from '../../../supabase/functions/_shared/voice-lab/contract.ts';
import type { Model } from './model.ts';
import { NO_PROGRAM, browserParts, megabytes, onPhone, type PhoneParts, type PhoneTranscriber } from './phone.ts';
import { samplesOf } from './score.ts';
import { transcript } from './shruti.ts';

const REPACK = 'https://huggingface.co/daxpatel235/sherpa-onnx-indicconformer-hi-ctc-int8/resolve/a8ffc1367991f55519533c4f83f5bc383a7a35a4/';
/** The model, its signs, and the engine at our own address. */
export const INDIC: Model[] = [
  { url: `${REPACK}model.int8.onnx`, bytes: 137_507_239, sha256: '00da0b531b40ca5e85047d228be4737d3d2b2a7c3b02cb47b43c74a512a7db3e' },
  { url: `${REPACK}tokens.txt`, bytes: 2_700, sha256: '152e58dc9469feb8f74fb006245616ad7cd91b3f7a5ace72ec53f970db10c981' },
  { url: '/admin/voice/onnx/ort-wasm-simd-threaded.wasm', bytes: 14_848_852, sha256: '4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d' },
];
const BROKE: Status = { state: 'not-on-this-phone', why: 'The engine stopped before it was done, probably because this phone has too little free memory. Your recording is safe and the other engines still work. To try again, close other apps and reload the page.' };

export function indic(parts: Partial<PhoneParts> = {}): PhoneTranscriber {
  const d = { ...browserParts('indic'), files: INDIC, ...parts }, id = 'indic-hindi', phone = onPhone(d); let broke = false, /** Said to be ready: then nothing is fetched without a new tap on Download. */ ready = false;
  return {
    option: { id, kind: 'transcriber', name: 'IndicConformer Hindi', place: 'phone', service: null, sound: 'stays', cost: 'Free', limit: 'Hindi only: it writes English words in Hindi letters, often wrongly. Needs about 900 MB of memory while it listens: may not run on small or older phones or on iPhone.', maker: 'https://huggingface.co/ai4bharat/indicconformer_stt_hi_hybrid_ctc_rnnt_large', licence: 'MIT', scoreTrusted: false, live: false, download: phone.bytes },
    standBy: phone.prepare,
    async status() {
      const why = d.can(); if (why) return { state: 'not-on-this-phone', why }; if (broke) return BROKE;
      ready = await phone.kept(); if (!ready) return { state: 'needs-download', why: `${megabytes(phone.bytes)} come once and then stay on this phone.` }; await phone.standBy(); return !phone.up() ? NO_PROGRAM : { state: 'ready', why: '' };
    },
    async run(input, how) {
      if (d.can()) return { ok: false, code: 'NOT_HERE' }; const samples = samplesOf(input.sound); if (!samples) return { ok: false, code: 'NOT_SOUND' }; const free = await phone.turn();
      try {
        const had = await phone.kept(), bad = await phone.load(how, !had && !ready); if (bad) { broke ||= bad === 'NOT_HERE'; return { ok: false, code: had && bad === 'DOWNLOAD' ? 'WRONG_FILE' : bad }; }
        const r = await phone.ask({ id: phone.next(), do: 'hear', samples, language: null, keywords: null }, how); if (r.is === 'done') return transcript(id, r.words, r.ms); broke ||= r.code === 'NOT_HERE'; return { ok: false, code: r.code };
      } finally { phone.end('STOPPED'); free(); }
    },
  };
}
