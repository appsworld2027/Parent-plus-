// A file the coach chooses (V6.6 section 4.2): sound, video, picture or PDF up to 50 MB. It is only opened here, in memory; a wrong or broken one is said plainly.
import type { AppTextKey } from '../../../library';
import type { Taken } from '../check/types';

export const FILE_LIMIT = 50 * 1024 * 1024, ACCEPT = { any: 'audio/*,video/*,image/*,application/pdf', audio: 'audio/*', video: 'video/*', photo: 'image/*' } as const;
/** Longer than this, taking the sound out of a video would need more memory than a phone gives a page. */
export const SOUND_OF_VIDEO_LIMIT_S = 600;
const WAIT_MS = 8000;
const ENDINGS: Record<string, string> = { mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', ogg: 'audio/ogg', opus: 'audio/ogg', amr: 'audio/amr', mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm', '3gp': 'video/3gpp', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic', gif: 'image/gif', pdf: 'application/pdf' };
/** What it calls itself, else what its name ends with: some phones give no type, or only "a file". */
export const typeOf = (f: Pick<File, 'type' | 'name'>): string => f.type.split(';')[0].toLowerCase().replace('application/octet-stream', '') || ENDINGS[f.name.split('.').pop()?.toLowerCase() ?? ''] || '';
export const kindOf = (type: string): 'audio' | 'video' | 'photo' | 'file' | null => (/^audio\//.test(type) ? 'audio' : /^video\//.test(type) ? 'video' : type === 'image/svg+xml' ? null : /^image\//.test(type) ? 'photo' : type === 'application/pdf' ? 'file' : null);

/** Its length in seconds; null: the browser does not say. Rejects when it cannot play it. */
function lengthOf(kind: 'audio' | 'video', uri: string): Promise<number | null> {
  return new Promise((ok, no) => {
    const e = document.createElement(kind), end = (f: () => void) => { clearTimeout(late); e.onloadedmetadata = e.ondurationchange = e.onerror = null; e.removeAttribute('src'); e.load(); f(); }, late = setTimeout(() => end(() => ok(null)), WAIT_MS);
    const look = () => { if (Number.isFinite(e.duration)) { const s = e.duration; end(() => ok(s)); } };
    e.preload = 'metadata'; e.muted = true; e.onerror = () => end(() => no(new Error('broken'))); e.ondurationchange = look;
    e.onloadedmetadata = () => { if (Number.isFinite(e.duration)) look(); else e.currentTime = 1e7; /* a recording of a browser does not know its length until its end was looked for */ };
    e.src = uri;
  });
}
const opens = (uri: string) => new Promise<void>((ok, no) => { const i = new Image(); i.onload = () => (i.naturalWidth ? ok() : no(new Error('broken'))); i.onerror = () => no(new Error('broken')); i.src = uri; });

export type Chosen = { taken: Taken } | { problem: AppTextKey };
/** The address in `taken.uri` belongs to whoever called: they take it away again. */
export async function openFile(file: File, id: string): Promise<Chosen> {
  if (file.size > FILE_LIMIT) return { problem: 'rec.file-too-big' };
  const type = typeOf(file), mode = kindOf(type); if (!mode) return { problem: 'rec.file-wrong' }; if (!file.size) return { problem: 'rec.file-broken' };
  const blob: Blob = file.type.split(';')[0] === type ? file : new Blob([file], { type }), uri = mode === 'file' ? null : URL.createObjectURL(blob); let seconds: number | null = null;
  try {
    if (mode === 'file') { if (await blob.slice(0, 5).text() !== '%PDF-') throw new Error('broken'); }
    else if (mode === 'photo') await opens(uri!); else { const s = await lengthOf(mode, uri!); seconds = s === null ? null : Math.max(1, Math.round(s)); }
  } catch { if (uri) URL.revokeObjectURL(uri); return { problem: 'rec.file-broken' }; }
  if (uri && mode === 'audio') URL.revokeObjectURL(uri); // the player makes its own
  return { taken: { id, mode, blob, uri: mode === 'audio' ? null : uri, sound: mode === 'audio' || mode === 'file' ? blob : null, seconds, fromFile: true, fileName: file.name } };
}

/** One track of sound as WAV, 16,000 numbers a second. */
export function wavOf(samples: Float32Array, rate = 16_000): Blob {
  const v = new DataView(new ArrayBuffer(44 + samples.length * 2)), word = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  word(0, 'RIFF'); v.setUint32(4, 36 + samples.length * 2, true); word(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); word(36, 'data'); v.setUint32(40, samples.length * 2, true);
  samples.forEach((x, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 32_767, true)); return new Blob([v.buffer], { type: 'audio/wav' });
}
/** The sound of a chosen video, taken out on the phone. null: it has none, or this browser cannot. */
export async function soundOf(video: Blob, seconds: number | null): Promise<Blob | null> {
  if (seconds === null || seconds > SOUND_OF_VIDEO_LIMIT_S || typeof OfflineAudioContext === 'undefined') return null;
  try { const heard = await new OfflineAudioContext(1, Math.max(1, Math.ceil(seconds * 16_000)), 16_000).decodeAudioData(await video.arrayBuffer()), out = new OfflineAudioContext(1, Math.max(1, Math.ceil(heard.duration * 16_000)), 16_000), from = out.createBufferSource(); from.buffer = heard; from.connect(out.destination); from.start(); return wavOf((await out.startRendering()).getChannelData(0)); } catch { return null; }
}
/** The browser's own way to choose. Calls back once, with null when the coach chose nothing. */
export function chooseFile(accept: string, then: (file: File | null) => void) {
  const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.style.display = 'none'; i.setAttribute('data-testid', 'v6-file'); document.body.append(i); let told = false;
  const tell = (f: File | null) => { if (told) return; told = true; i.remove(); then(f); }; i.onchange = () => tell(i.files?.[0] ?? null); i.oncancel = () => tell(null); i.click(); return () => { told = true; i.remove(); };
}
