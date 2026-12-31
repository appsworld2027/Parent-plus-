// The one way out of the phone. What may leave: the sign-in, picked passages with hidden names, and one piece of sound for one press.
// Sound and words are two functions that share no value: `words` never sees the recorder, and `sound` gets its bytes only from a press.
import { createSession, type Keep, type Session } from '../../admin/voice-lab/session.ts';
import { LAB, LAB_ERRORS, LAB_PATH, SERVICES, type LabService, type Left, type Option, type OptionsAnswer, type Transcript as LabTranscript } from '../../supabase/functions/_shared/voice-lab/contract.ts';
import { lookAtSound } from '../../supabase/functions/_shared/review/sound.ts';
import type { Ability, AiId, ClassSummaryAnswer, ClassSummaryRequest, EngineId, Failure, Gate, Language, Tap, Transcript, Utterance } from '../core/types';
import { soundForm, type Bytes } from './form';
import { CLOUD_EARS, mostSeconds, SERVICE_OF } from './ears';
import { use } from './tap';
import { say, WORDS } from './words';

export type Store = { getItem(key: string): Promise<string | null>; setItem(key: string, value: string): Promise<void>; removeItem(key: string): Promise<void> };
export type Outside = { url: string; key: string; fetch: typeof fetch; /** The safe store of the phone. */ store: Store; now?: () => number };

const KEY = 'listener.signin', JSON_LETTERS = 100_000, LANGUAGES = ['en', 'hi', 'hinglish'];
const SERVICE = { ...SERVICE_OF, 'cloudflare-feedback': 'cloudflare', 'groq-feedback': 'groq' } as const satisfies Record<string, LabService>;
const AIS = ['cloudflare-feedback', 'groq-feedback'] as const;
const no = (code: string, left?: number): Failure => ({ ok: false, code, ...(left !== undefined && { left }) });
/** What had left before it failed: the text itself, or the lab's list of calls. */
const promptOf = (v: unknown): { sent?: string } => { const all = typeof v === 'string' ? v : Array.isArray(v) ? v.map(x => (x as { body?: unknown } | null)?.body).filter(b => typeof b === 'string').join('\n\n') : ''; return all ? { sent: all } : {}; };
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v), str = (v: unknown): v is string => typeof v === 'string';
const isLeft = (v: unknown): v is Left => !!v && typeof v === 'object' && SERVICES.every(s => num((v as Left)[s]));
const known = (code: unknown): code is string => str(code) && (Object.hasOwn(LAB_ERRORS, code) || Object.hasOwn(WORDS, code));

/** The words with the seconds of the class, one utterance for each piece the service made. Null: not in the form that was asked. */
function transcriptOf(t: Partial<LabTranscript>, engine: EngineId, tap: Tap, ms: number): Transcript | null {
  const { pieces, words } = t; if (!Array.isArray(pieces) || !Array.isArray(words) || ![...pieces, ...words].every(x => x && num(x.from) && num(x.to) && str(x.text))) return null;
  const clock = (s: number) => Math.min(tap.to, Math.max(tap.from, tap.from + s)), utterances: Utterance[] = []; let at = 0;
  pieces.forEach((p, i) => {
    const own: typeof words = [], next = pieces[i + 1]; while (at < words.length && (!next || words[at].from < next.from)) own.push(words[at++]);
    if (own.length) utterances.push({ id: `${engine}-${tap.from}-${i}`, from: clock(own[0].from), to: clock(own[own.length - 1].to), voice: null, words: own.map(w => ({ text: w.text, from: clock(w.from), to: clock(w.to), score: num(w.score) ? w.score : null, doubtful: false })) });
  });
  return utterances.length ? { classId: tap.classId, engine, runsAs: str(t.engine) ? t.engine : engine, stays: 'leaves', from: tap.from, to: tap.to, utterances, ms, gaps: [] } : null;
}

export function createGate(d: Outside): Gate {
  let left: Left | null = null, saving: Promise<unknown> = Promise.resolve(), opened: Promise<Session> | null = null, stuck = false;
  // The session of the Admin pages wants a store that answers at once; the safe store does not. So it is read once and written behind.
  function session(): Promise<Session> {
    return (opened ??= (async () => {
      let value = await d.store.getItem(KEY).catch(() => null); const later = (job: () => Promise<void>) => { saving = saving.then(job).catch(() => undefined); };
      const keep: Keep = { getItem: () => value, setItem: (_k, v) => { value = v; later(() => d.store.setItem(KEY, v)); }, removeItem: () => { value = null; later(async () => { stuck = true; await d.store.removeItem(KEY); stuck = false; }); } };
      return createSession({ url: d.url, key: d.key, fetch: d.fetch, keep, now: d.now });
    })());
  }
  /** False: the sign-in is still in the safe store and would be there again when the app is opened. */
  const end = async () => { (await session()).signOut(); await saving; return !stuck; };

  /** One request, one clock for the whole answer. Nothing is sent a second time by itself. */
  async function post(door: string, service: LabService | null, body: string | Bytes, ms: number): Promise<({ ok: true } & Record<string, unknown>) | Failure> {
    const s = await session(), t = await s.token(); if (!t.ok) return no(t.code);
    const stop = new AbortController(), late = setTimeout(() => stop.abort(), ms), json = typeof body === 'string';
    try {
      const r = await d.fetch(d.url + LAB_PATH + door, { method: 'POST', signal: stop.signal, redirect: 'error', credentials: 'omit', headers: { apikey: d.key, Authorization: `Bearer ${t.token}`, 'Content-Type': json ? 'application/json' : body.type }, body: json ? body : body.bytes as BodyInit });
      const j = await r.json().catch(() => { if (stop.signal.aborted) throw new Error('late'); return null; }) as Record<string, unknown> | null;
      if (isLeft(j?.left)) left = j.left; else if (num(j?.left) && service && left) left = { ...left, [service]: j.left };
      if (r.ok && j?.ok === true) return j as { ok: true };
      const code = j?.ok === false && known(j.code) ? j.code : r.ok ? 'BAD_ANSWER' : r.status === 401 ? 'SIGN_IN' : r.status === 504 || r.status === 546 ? 'SLOW' : 'PROVIDER';
      if (code === 'SIGN_IN') { s.refused(t.token); await saving; }
      // Without a sign-in nothing leaves (above). Refused by the server, the request had left: `sent` tells the two apart.
      return { ...no(code, service && isLeft(j?.left) ? j.left[service] : num(j?.left) ? j.left : undefined), ...(door === 'class-summary' && promptOf(j?.sent || (code === 'SIGN_IN' && body))) };
    } catch { return no(stop.signal.aborted ? 'SLOW' : 'OFFLINE'); } finally { clearTimeout(late); }
  }

  return {
    left: () => left,
    async signIn(email, password) {
      const s = await session();
      try { await s.signIn(email.trim(), password); } catch (e) { const m = e instanceof Error ? e.message : ''; return no(m === WORDS.WRONG_PASSWORD ? 'WRONG_PASSWORD' : m === WORDS.TOO_MANY_TRIES ? 'TOO_MANY_TRIES' : m.startsWith('No connection') ? 'OFFLINE' : 'SIGN_IN_DOWN'); }
      const admin = await s.admin(); await saving; if (admin === 'yes') return { ok: true, admin: true };
      if (!await end()) return no('NOT_SIGNED_OUT'); return admin === 'no' ? { ok: true, admin: false } : no('UNAVAILABLE');
    },
    async signOut() { const gone = await end(); left = null; if (!gone) throw new Error(WORDS.NOT_SIGNED_OUT); },

    async cloud() {
      const r = await post('options', null, '{}', LAB.pageMs.other); if (!r.ok) return r; const list = (r as Partial<OptionsAnswer>).options;
      if (!Array.isArray(list) || !list.every(o => str(o?.option?.id) && str(o.option.name) && str(o.option.cost) && str(o.status?.state))) return no('BAD_ANSWER');
      const look = <Id extends keyof typeof SERVICE>(id: Id, kind: Option['kind']): Ability<Id> => {
        const o = list.find(x => x.option.id === id && x.option.kind === kind), none = left?.[SERVICE[id]] === 0, ready = o?.status.state === 'ready' && !none;
        return { id, ready, why: ready ? null : !o ? 'Our server does not offer this one.' : o.status.state !== 'ready' ? o.status.why || say('NEEDS_KEY') : say('LIMIT'), runsAs: o?.option.name ?? null, stays: 'leaves', cost: SERVICE[id] === 'sarvam' ? 'paid' : 'free', languages: LANGUAGES };
      };
      return { engines: CLOUD_EARS.map(id => look(id, 'transcriber')), ais: AIS.map((id): Ability<AiId> => look(id, 'feedback')) };
    },

    async words(r: ClassSummaryRequest): Promise<ClassSummaryAnswer> {
      const { engine, language, subject, plan, skills, children, passages, instruction } = r; if (!AIS.includes(engine)) return no('INVALID');
      if (!children.every(c => /^Child [A-Z]{1,2}$/.test(c))) return no('NAMES_NOT_HIDDEN');
      // Field by field, so that nothing else a caller put into the request can leave.
      const body = JSON.stringify({ engine, language, subject, plan, skills, children, passages: passages.map(({ n, text }) => ({ n, text })), instruction }); if (body.length > JSON_LETTERS) return no('TOO_LARGE');
      const a = await post('class-summary', SERVICE[engine], body, LAB.pageMs.feedback);
      // The function that is live before the new door answers so.
      if (!a.ok) return a.code === 'INVALID' ? { ...a, code: 'NOT_THERE_YET' } : a;
      const rest = isLeft(a.left) ? a.left[SERVICE[engine]] : a.left, s = a as unknown as Extract<ClassSummaryAnswer, { ok: true }>;
      if (!Array.isArray(s.lines) || !s.lines.every(l => l && str(l.part) && str(l.text) && str(l.quote) && num(l.n) && (l.child === null || str(l.child))) || !Array.isArray(s.dropped) || !str(s.sent)) return { ...no('BAD_ANSWER'), ...promptOf(a.sent) };
      return { ok: true, engine: str(s.engine) ? s.engine : engine, lines: s.lines, dropped: s.dropped, sent: s.sent, ms: num(s.ms) ? s.ms : 0, left: num(rest) ? rest : left?.[SERVICE[engine]] ?? 0 };
    },

    async sound(tap: Tap, engine: EngineId, language: Language): Promise<Transcript | Failure> {
      const get = use(tap, engine); if (!get) return no('NO_TAP'); const long = tap.to - tap.from; if (long > mostSeconds(engine)) return no('TOO_LONG');
      const wav = await get().catch(() => null), look = wav && lookAtSound(wav), v = wav && look?.kind === 'wav' ? new DataView(wav.buffer, wav.byteOffset, wav.byteLength) : null;
      // Never more than was pressed for, and only what recorder.cut() makes: 16 bit, one channel, 16 kHz.
      if (!wav || !v || !look?.seconds || look.seconds > long + 0.5 || wav.length > 44 + (long + 0.5) * LAB.rate * 2 || v.getUint16(20, true) !== 1 || v.getUint16(22, true) !== 1 || v.getUint32(24, true) !== LAB.rate || v.getUint16(34, true) !== 16) return no('NO_PIECE');
      const began = Date.now(), a = await post('transcribe', SERVICE[engine as keyof typeof SERVICE], soundForm(engine, language, wav), LAB.pageMs.transcribe); if (!a.ok) return a;
      return transcriptOf(a as Partial<LabTranscript>, engine, tap, Date.now() - began) ?? no('BAD_ANSWER');
    },
  };
}
