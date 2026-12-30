// Shruti by Udgam Labs, on this device: Hindi, English and both mixed. The model comes once from the maker; the sound never leaves.
import type { How, Pcm, Result, Transcript, Word } from '../../../supabase/functions/_shared/voice-lab/contract.ts';
import type { Model } from './model.ts';
import { browserParts, megabytes, onPhone, type PhoneParts, type PhoneTranscriber } from './phone.ts';
import { liveClock, samplesOf } from './score.ts';

export const SHRUTI: Model = { url: 'https://huggingface.co/udgamlabs/Shruti/resolve/29e4af5a84e9cd9361f161f6ee7f1b137e2c1072/shruti.cact', bytes: 29_546_527, sha256: 'b189e954aaed4a9fd41acbad3ac05e486381e96325b22a4c695b9ea5153d7065' };
/** The maker's engine, at our own address. */
export const NEEDLE: Model = { url: '/admin/voice/needle/needle.wasm', bytes: 929_785, sha256: 'a6f87da3e7a9e83c13982979f115cf0afa4b1a63641e58f31aa87dec8afd13d2' };
/** The words of a run as the contract wants them; a new piece begins after a pause. */
export function transcript(engine: string, words: Word[], ms: number, live: { firstMs: number | null; lagMs: number | null } = { firstMs: null, lagMs: null }): Result<Transcript> {
  if (!words.length) return { ok: false, code: 'NO_SPEECH' }; const pieces: Transcript['pieces'] = [];
  for (const w of words) { const p = pieces.at(-1); if (p && w.from - p.to < 0.6) { p.text += ` ${w.text}`; p.to = Math.max(p.to, w.to); } else pieces.push({ from: w.from, to: w.to, text: w.text }); }
  return { ok: true, engine, text: words.map(w => w.text).join(' '), pieces, words, ms, ...live };
}

export function shruti(parts: Partial<PhoneParts> = {}): PhoneTranscriber {
  const d = { ...browserParts('needle'), files: [SHRUTI, NEEDLE], ...parts }, id = 'shruti', phone = onPhone(d), { ask, load, turn } = phone, size = megabytes(phone.bytes);
  const told = (i: { language: string; names: string[] }) => ({ language: i.language === 'en' || i.language === 'hi' ? i.language : null, keywords: i.names.map(n => n.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n') || null });
  return {
    option: { id, kind: 'transcriber', name: 'Shruti', place: 'phone', service: null, sound: 'stays', cost: 'Free', limit: 'No limit. It hears Hindi, English and both mixed; it writes no full stops and no capitals.', maker: 'https://huggingface.co/udgamlabs/Shruti', licence: 'Apache-2.0', scoreTrusted: true, live: true, download: phone.bytes },
    standBy: phone.prepare,
    status: () => phone.status(`${size} come once and then stay on this phone.`),
    async run(input, how) {
      if (d.can()) return { ok: false, code: 'NOT_HERE' }; const samples = samplesOf(input.sound); if (!samples) return { ok: false, code: 'NOT_SOUND' };
      const free = await turn(); try { const bad = await load(how); if (bad) return { ok: false, code: bad }; const r = await ask({ id: phone.next(), do: 'hear', samples, ...told(input) }, how); return r.is === 'failed' ? { ok: false, code: r.code } : transcript(id, r.words, r.ms); } finally { free(); }
    },
    async live(input, words, how) {
      if (d.can()) return { ok: false, code: 'NOT_HERE' }; const free = await turn(), bad = await load(how).catch(() => 'NOT_HERE' as const); if (bad) { free(); return { ok: false, code: bad }; }
      const n = phone.next(), clock = liveClock(d.now), begun = d.now(); let end_: Promise<Result<Transcript>> | null = null, over = false;
      const all = ask({ id: n, do: 'live', ...told(input) }, how, m => { if (m.is !== 'words' || over) return; const text = m.words.map(w => w.text).join(' '); if (text) words({ text, words: m.words, settled: m.settled }); clock.shown(text, m.covered); });
      void all.then(() => { over = true; free(); });
      const send = (p: Pcm) => { if (over || end_) return; clock.sound(p); phone.post({ id: n, do: 'feed', samples: Float32Array.from(p.samples, x => x / 32768) }); };
      return { ok: true, hearing: { feed: send, finish: () => (end_ ??= (async () => { if (!over) phone.post({ id: n, do: 'finish' }); const r = await all; return r.is === 'failed' ? { ok: false, code: r.code } : transcript(id, r.words, Math.round(d.now() - begun), { firstMs: clock.firstMs(), lagMs: clock.lagMs() }); })()), cancel: () => { if (!over) phone.end('STOPPED'); } } };
    },
  };
}
