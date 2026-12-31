// Stand-ins of Recorder, Hearing, Summarise and Gate, made only from listener/core/types.ts. Invented names and words only.
import type { Ability, AiId, ClassInfo, EngineId, Gate, Hearing, Line, Meter, Piece, Recorder, RecorderStatus, Summarise, Summary, Transcript, Utterance, Word } from '../../../listener/core/types.ts';

export const ID = 'c-20261231-101500';
export const info = (more: Partial<ClassInfo> = {}): ClassInfo => ({ id: ID, name: 'Tuesday 5 pm', plan: 'Warm up, then forward rolls', skills: ['Forward roll', 'Balance'], children: ['Mira', 'Kabir', 'Zoya'], engine: 'shruti', ai: 'rules', language: 'hinglish', startedAt: '2026-12-31T10:15:00.000Z', ...more });
const HINDI = 'मीरा बहुत अच्छा आगे देखो और हाथ सीधे रखो Kabir धीरे चलो well done अब फिर से करते हैं'.split(' ');
export const word = (text: string, from: number, more: Partial<Word> = {}): Word => ({ text, from, to: from + 0.35, score: 0.9, doubtful: false, ...more });
export function utterances(words: number, perLine = 12): Utterance[] {
  const out: Utterance[] = [];
  for (let n = 0; n < words; n += perLine) { const from = n * 0.4, list = Array.from({ length: Math.min(perLine, words - n) }, (_, i) => word(HINDI[(n + i) % HINDI.length], (n + i) * 0.4, { doubtful: (n + i) % 17 === 5 })); out.push({ id: `u${out.length}`, from, to: list.at(-1)!.to, words: list, voice: out.length % 5 === 4 ? 'other' : 'coach' }); }
  return out;
}
export const transcript = (words = 48, more: Partial<Transcript> = {}): Transcript => { const u = utterances(words); return { classId: ID, engine: 'shruti', runsAs: 'cactus 4.2.2', stays: 'phone', from: 0, to: u.at(-1)?.to ?? 0, utterances: u, ms: 900, gaps: [], ...more }; };
export const line = (id: string, more: Partial<Line> = {}): Line => ({ id, part: 'done', child: null, important: null, text: 'The class did forward rolls.', quote: 'अब फिर से करते हैं', utterances: ['u0'], from: 4, to: 6.5, by: 'rules', ...more });
export const LINES: Line[] = [
  line('1'), line('2', { part: 'worked', text: 'Slow walking on the beam worked.', quote: 'धीरे चलो well done', utterances: ['u1'], from: 8, to: 9 }), line('3', { part: 'hard', text: 'Straight arms were hard.', quote: 'हाथ सीधे रखो', from: 2, to: 3 }),
  line('4', { part: 'child', child: 'Mira', text: 'Mira rolled well.', quote: 'मीरा बहुत अच्छा', from: 0, to: 1.2 }), line('5', { part: 'important', child: 'Kabir', important: 'injury', text: 'Kabir hurt his knee.', quote: 'Kabir knee', utterances: ['u2'], from: 11, to: 12 }),
  line('6', { part: 'next', text: 'Try the roll again on Thursday.', from: 5, to: 6 }), line('7', { part: 'parent', child: 'Mira', text: 'Mira did a good forward roll today.', quote: 'मीरा बहुत अच्छा', from: 0, to: 1.2 }),
];
export const summary = (more: Partial<Summary> = {}): Summary => ({ classId: ID, engine: 'shruti', ai: 'rules', lines: LINES, nothingHeard: ['Zoya'], dropped: [], sent: [], ms: 300, note: null, ...more });
export const pieces = (seconds = 60, silenced: number[] = []): Piece[] => Array.from({ length: Math.ceil(seconds / 5) }, (_, i) => ({ file: `${String(i + 1).padStart(6, '0')}.aac`, from: i * 5, to: Math.min(seconds, i * 5 + 5), silenced: silenced.includes(i) }));
export const meter = (at: number, battery: number, more: Partial<Meter> = {}): Meter => ({ at, battery, charging: false, heat: 'none', memoryMb: 210, ...more });

export const ability = (id: EngineId, more: Partial<Ability> = {}): Ability => ({ id, ready: true, why: null, runsAs: null, stays: 'phone', cost: 'free', languages: ['hi', 'en'], ...more });
export const ABILITIES: Ability[] = [ability('shruti', { runsAs: 'cactus 4.2.2' }), ability('android', { runsAs: 'com.example.speech', stays: 'unknown', ready: false, why: 'This phone’s recogniser may use the internet.' }), ability('indic', { ready: false, why: 'This phone has too little memory for it.', languages: ['hi'] })];
const ai = (id: AiId, more: Partial<Ability<AiId>> = {}): Ability<AiId> => ({ id, ready: true, why: null, runsAs: null, stays: 'leaves', cost: 'free', languages: ['hi', 'en'], ...more });
export const AIS = [ai('cloudflare-feedback'), ai('groq-feedback', { ready: false, why: 'Its free requests of today are used up.' })];

const quiet: RecorderStatus = { state: 'idle', classId: null, seconds: 0, missing: 0, level: 0, reason: null };
/** `calls` holds what the screens asked for; `files` is the phone's folder, name `<class>/<file>`. */
export function phone(start: { files?: Record<string, string>; status?: Partial<RecorderStatus>; permission?: 'granted' | 'refused' | 'blocked'; asked?: 'granted' | 'refused' | 'blocked'; recovered?: string[]; pieces?: Piece[]; meters?: Meter[]; transcript?: Transcript | null; abilities?: Ability[]; signedIn?: boolean; admin?: boolean; summary?: Partial<Summary> } = {}) {
  const files = new Map(Object.entries(start.files ?? {})), calls: [string, ...unknown[]][] = [], did = (name: string, ...a: unknown[]) => { calls.push([name, ...a]); };
  let now: RecorderStatus = { ...quiet, ...start.status }, signed = start.signedIn ?? false; const onStatus = new Set<(s: RecorderStatus) => void>(), onPlay = new Set<(at: number, playing: boolean) => void>(), onWords = new Set<Parameters<Hearing['onUtterance']>[0]>();
  const say = (s: Partial<RecorderStatus>) => { now = { ...now, ...s }; for (const f of onStatus) f(now); };
  const recorder: Recorder = {
    permission: async () => start.permission ?? 'granted', ask: async () => { did('ask'); return start.asked ?? 'granted'; },
    start: async id => { did('start', id); say({ state: 'recording', classId: id, seconds: 0, missing: 0, reason: null }); }, stop: async () => { did('stop'); say({ state: 'stopped', reason: 'asked' }); },
    status: async () => now, onStatus: f => { onStatus.add(f); return () => onStatus.delete(f); }, recovered: async () => start.recovered ?? [], pieces: async () => start.pieces ?? pieces(), meters: async () => start.meters ?? [meter(0, 90), meter(3600, 80)],
    cut: async () => 'cut.wav', play: async (id, from, to) => { did('play', id, from, to); }, pause: async () => { did('pause'); }, onPlay: f => { onPlay.add(f); return () => onPlay.delete(f); },
    read: async (id, name) => files.get(`${id}/${name}`) ?? null, write: async (id, name, text) => { did('write', id, name); if (name !== 'class.json' && !files.has(`${id}/class.json`)) throw new Error('This class is not on the phone.'); files.set(`${id}/${name}`, text); }, bytes: async () => new Uint8Array(), drop: async (id, name) => { did('drop', id, name); },
    classes: async () => [...new Set([...files.keys()].map(k => k.split('/')[0]))], remove: async id => { did('remove', id); for (const k of [...files.keys()]) if (k.startsWith(`${id}/`)) files.delete(k); }, removeAll: async () => { did('removeAll'); files.clear(); },
  };
  const hearing: Hearing = {
    abilities: async () => start.abilities ?? ABILITIES, download: async (id, on) => { did('download', id); on(0.5); return ability(id, { languages: ['hi'] }); }, live: async (...a) => { did('live', ...a); }, stopLive: async () => { did('stopLive'); }, cancel: async () => { did('cancel'); },
    run: async (...a) => { did('run', ...a); return transcript(24); }, transcript: async (id, engine) => { const f = files.get(`${id}/words-${engine}.jsonl`), base = start.transcript === undefined ? transcript() : start.transcript; return f === undefined ? base : { ...(base ?? transcript(0, { runsAs: '' })), utterances: f.split('\n').filter(Boolean).map(l => JSON.parse(l) as Utterance) }; }, onUtterance: f => { onWords.add(f); return () => onWords.delete(f); },
  };
  const gate: Gate = {
    signIn: async (email, _password) => { did('signIn', email); if (start.admin === false) return { ok: true, admin: false }; signed = true; return { ok: true, admin: true }; }, signOut: async () => { did('signOut'); signed = false; },
    cloud: async () => { did('cloud'); return signed ? { engines: [], ais: AIS } : { ok: false, code: 'SIGN_IN' }; }, words: async () => ({ ok: false, code: 'OFFLINE' }), sound: async () => ({ ok: false, code: 'OFFLINE' }), left: () => null,
  };
  const summarise: Summarise = async (i, _w, by) => { did('summarise', i.id, by); return summary({ ai: by, ...start.summary }); };
  return { recorder, hearing, gate, summarise, files, calls, called: (name: string) => calls.filter(c => c[0] === name), say, plays: (at: number, playing: boolean) => { for (const f of onPlay) f(at, playing); }, hears: (u: Utterance, final = true) => { for (const f of onWords) f(now.classId ?? ID, 'shruti', u, final); } };
}
/** A class that is over, with its words; its summary only when given. */
export const kept = (more: Record<string, string> = {}, i = info()) => ({ [`${i.id}/class.json`]: JSON.stringify(i), ...Object.fromEntries(Object.entries(more).map(([k, v]) => [`${i.id}/${k}`, v])) });
