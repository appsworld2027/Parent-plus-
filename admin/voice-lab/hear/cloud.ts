// Every listening option our own server lists. The sound goes to our server and from there to the service; the names never go along.
import { LAB, TRANSCRIBE_FORM, type Failure, type Transcriber } from '../../../supabase/functions/_shared/voice-lab/contract.ts';
import type { Lab } from '../tab.ts';

export async function cloudTranscribers(lab: Lab): Promise<{ ok: true; list: Transcriber[] } | Failure> {
  if (!lab.online()) return { ok: false, code: 'OFFLINE' }; const r = await lab.ask('options', {}); if (!r.ok) return r;
  return { ok: true, list: r.options.filter(o => o.option.kind === 'transcriber').map(({ option, status }): Transcriber => ({
    option, status: async () => status,
    async run(input, how) {
      if (how.signal.aborted) return { ok: false, code: 'STOPPED' }; if (status.state !== 'ready') return { ok: false, code: status.state === 'needs-key' ? 'NEEDS_KEY' : 'NOT_HERE' }; if (!lab.online()) return { ok: false, code: 'OFFLINE' };
      if ((input.sound.length - 44) / 2 / LAB.rate > (option.mostSeconds ?? LAB.seconds)) return { ok: false, code: 'TOO_LONG' };
      const form = new FormData(); form.set(TRANSCRIBE_FORM.engine, option.id); form.set(TRANSCRIBE_FORM.language, input.language); form.set(TRANSCRIBE_FORM.sound, new Blob([input.sound as BlobPart], { type: 'audio/wav' }), 'sound.wav');
      const heard = await lab.ask('transcribe', form, how.signal); return how.signal.aborted ? { ok: false, code: 'STOPPED' } : heard;
    },
  })) };
}
