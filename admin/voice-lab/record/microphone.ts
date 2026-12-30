// The microphone of our three recorders: they differ only in what they ask of the phone. Sound comes from the tap (tap.ts) and never from a MediaRecorder file (CONTRACT.md section 8).
import { LAB, type LabError, type Processing, type Recording, type Result } from '../../../supabase/functions/_shared/voice-lab/contract.ts';
import { loudness } from './quality.ts';
import type { TakeInput } from './take.ts';
import type { ToTap } from './tap.ts';

const TAP = '/admin/voice/tap.js', PIECE = LAB.pieceSeconds * LAB.rate, /** Without sound this long: a call, a pulled headset or a locked phone. */ GONE = 2000, /** Late messages are no hole. */ JITTER = 0.25;
let context: AudioContext | null = null, loading: Promise<LabError | null> | null = null;

export const hasMicrophone = (): boolean => typeof AudioContext === 'function' && typeof AudioWorkletNode === 'function' && typeof navigator.mediaDevices?.getUserMedia === 'function';
/** Loads the tap once; called when the tab opens, so that recording works without a connection afterwards. One AudioContext for the life of the page: phones allow only a few. */
export function prepare(): Promise<LabError | null> {
  if (!hasMicrophone()) return Promise.resolve('NOT_HERE');
  return loading ??= (async () => { context ??= new AudioContext(); await context.audioWorklet.addModule(TAP); return null; })().catch(e => { console.warn(e); loading = null; return navigator.onLine === false ? 'OFFLINE' as const : 'NOT_HERE' as const; });
}
const NONE = ['NotFoundError', 'DevicesNotFoundError', 'OverconstrainedError'], /** Allowed, but another app or a call holds it. */ BUSY = ['NotReadableError', 'TrackStartError', 'AbortError'];
type Lock = { release(): Promise<void> };

/** `want`: what is asked of the phone, exactly as given. */
export async function openMicrophone(want: MediaTrackConstraints | true, asked: Processing, input: TakeInput, signal: AbortSignal): Promise<Result<{ recording: Recording }>> {
  // resume() in the same moment as the tap on the button: a phone does not allow it later.
  const loaded = prepare(), ctx = context; void ctx?.resume().catch(() => undefined); const fault = await loaded; if (fault || !ctx) return { ok: false, code: fault ?? 'NOT_HERE' };
  const rest = () => { void ctx.suspend().catch(() => undefined); }; let stream: MediaStream;
  try { if (signal.aborted) throw new Error('left'); stream = await navigator.mediaDevices.getUserMedia({ audio: want }); } catch (e) { rest(); return { ok: false, code: signal.aborted ? 'STOPPED' : NONE.includes((e as Error).name) ? 'MIC_NONE' : BUSY.includes((e as Error).name) ? 'MIC_BUSY' : 'MIC_REFUSED' }; }
  const track = stream.getAudioTracks()[0], back = () => { stream.getTracks().forEach(t => t.stop()); rest(); }; if (signal.aborted || !track) { back(); return { ok: false, code: signal.aborted ? 'STOPPED' : 'MIC_NONE' }; }
  let source: MediaStreamAudioSourceNode, tap: AudioWorkletNode;
  try { source = ctx.createMediaStreamSource(stream); tap = new AudioWorkletNode(ctx, 'voice-lab-tap', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1, channelCountMode: 'explicit', channelInterpretation: 'speakers' }); } catch (e) { console.error(e); back(); return { ok: false, code: 'NOT_HERE' }; }

  /** Samples heard; `written`: handed over as pieces. */ let heard = 0, written = 0, row: Int16Array[] = [], /** The clock, without pauses. */ since: number | null = null, ran = 0, paused = false;
  let last = Date.now(), tried: number | null = null, mutedAt: number | null = null, ending: Promise<{ seconds: number; missing: number }> | null = null, drained!: () => void, lock: Lock | null = null, thrown = false;
  const empty = new Promise<void>(r => { drained = r; });
  /** Writes what is open at once, however short. */
  const flush = () => { const n = heard - written; if (!n) return; const all = new Int16Array(n); let i = 0; for (const b of row) { all.set(b, i); i += b.length; } const at = written / LAB.rate; row = []; written = heard; input.piece({ at, samples: all }); };
  tap.port.onmessage = (e: MessageEvent<Int16Array | null>) => {
    if (!e.data) return drained(); if (thrown) return; const block = e.data, at = heard / LAB.rate; last = Date.now(); tried = null; if (!paused && !ending) since ??= last - block.length / LAB.rate * 1000;
    heard += block.length; row.push(block); input.hear?.({ at, samples: block }); if (!ending) input.level(loudness(block)); if (heard - written >= PIECE) flush();
  };
  const tell = (what: ToTap) => tap.port.postMessage(what), halt = () => { if (since !== null) ran += Date.now() - since; since = null; };
  const awake = async () => { if (ending || document.hidden || lock) return; try { const l = await (navigator as { wakeLock?: { request(kind: 'screen'): Promise<Lock> } }).wakeLock?.request('screen') ?? null; if (ending) void l?.release(); else lock = l; } catch { /* refused: the phone may lock itself, no more than that */ } };
  const wake = () => { tried = Date.now(); void ctx.resume().catch(() => undefined); };
  const gone = () => { if (!ending) void finish().then(() => { if (!thrown) input.ended(); }); };
  const seen = () => { mutedAt = null; if (document.hidden) { void lock?.release().catch(() => undefined); lock = null; flush(); return; } void awake(); last = Date.now(); if (ctx.state !== 'running') wake(); };
  const watch = setInterval(() => {
    if (document.hidden) { mutedAt = null; return; } const now = Date.now();
    if (track.muted) { mutedAt ??= now; if (now - mutedAt >= GONE) return gone(); } else mutedAt = null;
    if (paused) return; if (tried !== null) { if (now - tried >= GONE) gone(); } else if (now - last >= GONE) { flush(); wake(); }
  }, 250);
  const state = () => { if (ctx.state !== 'running') flush(); };
  const let_go = () => { clearInterval(watch); document.removeEventListener('visibilitychange', seen); window.removeEventListener('pagehide', flush); ctx.removeEventListener('statechange', state); track.removeEventListener('ended', gone); source.disconnect(); tap.disconnect(); tap.port.onmessage = null; back(); void lock?.release().catch(() => undefined); lock = null; };
  function finish(): Promise<{ seconds: number; missing: number }> {
    return ending ??= (async () => {
      halt(); flush(); tell('end'); await Promise.race([empty, new Promise(r => setTimeout(r, 500))]); /* a sleeping sound thread does not answer */ flush(); let_go();
      const seconds = heard / LAB.rate, hole = ran / 1000 - seconds; return { seconds, missing: hole > JITTER ? hole : 0 };
    })();
  }
  document.addEventListener('visibilitychange', seen); window.addEventListener('pagehide', flush); ctx.addEventListener('statechange', state); track.addEventListener('ended', gone);
  source.connect(tap); tap.connect(ctx.destination); /* it gives silence; without a way out some browsers do not run it */ void ctx.resume().catch(() => undefined); void awake();
  const is = track.getSettings() as Partial<Record<keyof Processing, unknown>>, says = (k: keyof Processing) => (typeof is[k] === 'boolean' ? is[k] as boolean : null);
  return { ok: true, recording: {
    asked, on: { voiceIsolation: says('voiceIsolation'), noiseSuppression: says('noiseSuppression'), autoGainControl: says('autoGainControl'), echoCancellation: says('echoCancellation') },
    pause() { if (paused || ending) return; paused = true; halt(); tell('pause'); },
    resume() { if (!paused || ending) return; paused = false; last = Date.now(); tried = null; since = last; tell('resume'); if (ctx.state !== 'running') wake(); },
    seconds: () => heard / LAB.rate, stop: finish, cancel() { thrown = true; if (!ending) void finish(); },
  } };
}
