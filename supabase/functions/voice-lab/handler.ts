// voice-lab: the eight doors of the Voice lab in the Admin portal, and class-summary for the Class listener (docs/product/voice-lab/CONTRACT.md section 4). Founder admins only.
// Order inside, nothing skipped: method, sign-in, admin, form of the request, key and no-storage promise, our own checks, count, call. A check that cannot be made: UNAVAILABLE, and nothing leaves.
// Nothing is stored or logged here: not the sound, not a word, not a name, not a prompt, not what a service said. The database gets what section 6 lists, and never the names list.
import { DO, LAB, LAB_ERRORS, TRANSCRIBE_FORM, type Answers, type Choice, type Do, type Failure, type FeedbackRequest, type Inputs, type LabError, type LabService, type Language, type Left, type PromptVersion, type Sent } from '../_shared/voice-lab/contract.ts';
import { CLASS, CLASS_DOOR, CLASS_ENGINES, type ClassEngine, type ClassRequest } from '../_shared/voice-lab/class.ts';
import { isId, isList, isText, parse, readForm, Refusal } from '../_shared/review/http.ts';
import { ServiceFault } from '../_shared/review/services.ts';
import { lookAtSound, withoutSilence, withoutTags } from '../_shared/review/sound.ts';
import { runClass } from './class-run.ts';
import { counted, Refused, statusOf, type Counted } from './counted.ts';
import type { DbName, Deps } from './deps.ts';
import { ALL } from './feedback/list.ts';
import { EARS } from './hear/list.ts';
import { transcriptOf } from './hear/transcript.ts';
export type { Deps, FeedbackSeam } from './deps.ts';

const must = (ok: unknown, code: LabError = 'INVALID'): void => { if (!ok) throw new Refused(code); };
/** A text the database can hold: no zero letter, no half of a pair. Its refusal would write the text into its log. */
const whole = (t: string) => !/\u0000|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(t);
const text = (v: unknown, max: number, empty = false): v is string => isText(v, max, empty) && whole(v);
const isName = (v: unknown): v is string => text(v, LAB.nameLetters), isSkill = (v: unknown): v is string => text(v, LAB.inputLetters), isOption = (v: unknown): v is string => typeof v === 'string' && LAB.id.test(v);
const isLanguage = (v: unknown): v is Language => ['auto', 'en', 'hi', 'hinglish'].includes(v as string);
const isInputs = (v: unknown): v is Inputs => { const i = v as Inputs | null; return !!i && typeof i === 'object' && [i.subject, i.className, i.ages].every(t => text(t, LAB.inputLetters, true)) && isList(i.names, LAB.names, isName) && isList(i.skills, LAB.skills, isSkill) && isLanguage(i.language); };
const isLeft = (v: unknown): v is Left => { const l = v as Left | null; return !!l && typeof l === 'object' && [l.cloudflare, l.groq, l.sarvam].every(n => Number.isInteger(n) && n >= 0); };
const isVersion = (v: unknown): v is PromptVersion => { const p = v as PromptVersion | null; return !!p && typeof p === 'object' && isId(p.id) && [p.name, p.instruction, p.at].every(t => typeof t === 'string'); };
const isChoice = (v: unknown): v is Choice => { const c = v as Choice | null; return !!c && typeof c === 'object' && [c.recorder, c.transcriber, c.feedback].every(isOption) && (c.second === null || isOption(c.second)) && (c.prompt === null || isId(c.prompt)); };
const only = (v: object, ...keys: string[]) => Object.keys(v).sort().join() === keys.sort().join(), once = (all: unknown[]) => new Set(all).size === all.length;
const isLabel = (v: unknown): v is string => typeof v === 'string' && CLASS.label.test(v);
const isPassage = (v: unknown): v is ClassRequest['passages'][number] => { const p = v as ClassRequest['passages'][number] | null; return !!p && typeof p === 'object' && only(p, 'n', 'text') && Number.isSafeInteger(p.n) && p.n >= 0 && text(p.text, CLASS.passageLetters); };
/** Exactly these fields: one that nobody asked for could hold a name, so it is refused, not ignored. */
const isClass = (b: unknown): b is ClassRequest => { const c = b as ClassRequest; return only(c, 'engine', 'language', 'subject', 'plan', 'skills', 'children', 'passages', 'instruction') && CLASS_ENGINES.includes(c.engine as ClassEngine) && isLanguage(c.language) && text(c.subject, LAB.inputLetters, true) && text(c.plan, CLASS.planLetters, true) && isList(c.skills, LAB.skills, isSkill) && isList(c.children, LAB.names, isLabel) && once(c.children) && isList(c.passages, CLASS.passages, isPassage) && c.passages.length > 0 && once(c.passages.map(p => p.n)) && (c.instruction === null || text(c.instruction, LAB.instruction)); };
/** The longest JSON that can be right: 8000 letters of a prompt, each written as an escape. */
const JSON_LETTERS = 100_000;
/** The stop of a service comes this long before our own end, so that the page hears why. */
const SPARE_MS = 1000;
const HINTS: Record<string, LabError> = { limit: 'LIMIT', taken: 'TAKEN', 'in-use': 'IN_USE', many: 'MANY' };
const refusalOf = (code: string, hint: string): LabError => (code === 'P0409' && Object.hasOwn(HINTS, hint) ? HINTS[hint] : code === 'P0002' ? 'GONE' : code === '42501' && hint === 'admin' ? 'NOT_ADMIN' : code === '22023' ? 'INVALID' : 'UNAVAILABLE');

export function createVoiceLab(deps: Deps) {
  const ears = deps.ears ?? EARS;
  const reply = (status: number, data: unknown) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization,apikey,content-type,x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS' } });
  const db = async <T>(name: DbName, args: Record<string, unknown>, signal: AbortSignal, right: (v: unknown) => v is T): Promise<T> => { const r = await deps.db(name, args, signal); if (!r.ok) throw new Refused(refusalOf(r.code, r.hint)); must(right(r.body), 'UNAVAILABLE'); return r.body as T; };
  const state = (signal: AbortSignal) => db('voice_lab_state', {}, signal, (v): v is { left: Left; day: string } => { const s = v as { left: Left; day: string } | null; return !!s && isLeft(s.left) && /^\d{4}-\d\d-\d\d$/.test(s.day); });
  /** Names of the list in what would be sent or saved: refused with the words, never changed silently. */
  const noNames = (names: string[], ...texts: string[]) => { const words = [...new Set(texts.flatMap(t => deps.feedback.mayUsePrompt(t, names)))]; if (words.length) throw new Refused('NAME_IN_PROMPT', words); };

  return async (request: Request): Promise<Response> => {
    if (request.method === 'OPTIONS') return reply(200, {}); if (request.method !== 'POST') return reply(LAB_ERRORS.METHOD.status, { ok: false, code: 'METHOD' });
    const path = new URL(request.url).pathname.split('/'), door = path[path.length - 2] === 'voice-lab' ? DO.find(d => d === path[path.length - 1]) : undefined, summary = path[path.length - 2] === 'voice-lab' && path[path.length - 1] === CLASS_DOOR, all = LAB.serverMs[summary ? 'feedback' : door === 'transcribe' || door === 'feedback' ? door : 'other'], end = Date.now() + all - SPARE_MS;
    const stop = new AbortController(), { signal } = stop, soft = setTimeout(() => stop.abort(), all - SPARE_MS); let hard: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<never>((_ok, no) => { hard = setTimeout(() => no(new Error('late')), all); }), sent: Sent[] = []; let run: Counted | null = null, asked: LabService | null = null;
    /** The way out for this one request. */
    const out = (service: LabService, user: string, keep: boolean) => (run = counted({ env: deps.env, service, send: deps.fetch, use: s => db('voice_lab_use', { p_user: user, p_service: s }, signal, isLeft), sent: keep ? sent : undefined }));
    const body = async () => { must(Number(request.headers.get('Content-Length') ?? 0) <= JSON_LETTERS * 3); const t = await request.text(); must(t.length <= JSON_LETTERS); return parse(t); };

    const doors: { [D in Do]: (user: string) => Promise<Answers[D] & { left?: Left }> } = {
      async options() {
        await body(); const { left, day } = await state(signal);
        return { options: [...ears.map(e => ({ option: e.option, status: statusOf(deps.env, e.option.service) })), ...deps.feedback.options(deps.env)], left, day, original: deps.feedback.original };
      },
      async transcribe(user) {
        const form = await readForm(request, LAB.soundBytes + 65_536), file = form.get(TRANSCRIBE_FORM.sound), language = form.get(TRANSCRIBE_FORM.language), ear = ears.find(e => e.option.id === form.get(TRANSCRIBE_FORM.engine));
        // A field nobody asked for could hold a name: it is refused, not ignored.
        must(ear && isLanguage(language) && file instanceof Blob && [...form.keys()].sort().join() === Object.values(TRANSCRIBE_FORM).sort().join()); must((file as Blob).size <= LAB.soundBytes, 'TOO_LARGE');
        const { option } = ear!; must(statusOf(deps.env, option.service).state === 'ready', 'NEEDS_KEY');
        const bytes = new Uint8Array(await (file as Blob).arrayBuffer()), look = lookAtSound(bytes); must(look?.kind === 'wav' && look.seconds, 'NOT_SOUND');
        // From here on only what the engine gets counts: one head, one sound. A second head in the file changes nothing.
        const plain = withoutTags(bytes, 'wav'), seconds = lookAtSound(plain)?.seconds, v = new DataView(plain.buffer, plain.byteOffset, plain.length); must(seconds && v.getUint32(16, true) % 2 === 0 && v.getUint16(20, true) === 1 && v.getUint16(22, true) === 1 && v.getUint32(24, true) === LAB.rate && v.getUint16(34, true) === 16, 'NOT_SOUND');
        // The phone stops at the full second and may bring the piece it was in.
        must(seconds! <= (option.mostSeconds ?? LAB.seconds) + 0.5, 'TOO_LONG');
        const loud = withoutSilence(plain); if (loud.silent) throw new Refused('NO_SPEECH');
        const way = out(option.service, user, false), began = Date.now(), heard = await ear!.hear({ env: deps.env, sound: loud.bytes, language: language as Language, signal, ms: end - Date.now(), ask: way.ask });
        const said = transcriptOf(option.id, heard, lookAtSound(loud.bytes)?.seconds ?? seconds!, loud.at, Date.now() - began); if (!said) throw new Refused('NO_SPEECH');
        return { ...said, left: way.left ?? undefined };
      },
      async feedback(user) {
        const b = await body(), engine = deps.feedback.options(deps.env).find(o => o.option.id === b.engine); must(engine && text(b.words, LAB.words) && isInputs(b.inputs) && (b.instruction === null || text(b.instruction, LAB.instruction)));
        const { option, status } = engine!, r = b as unknown as FeedbackRequest; must(status.state === 'ready' && option.service && statusOf(deps.env, option.service).state === 'ready', 'NEEDS_KEY');
        if (r.instruction !== null) noNames(r.inputs.names, r.instruction);
        const way = out(option.service!, user, true), { subject, className, ages, names, skills, language } = r.inputs;
        const said = await deps.feedback.run({ engine: r.engine, words: r.words, instruction: r.instruction, inputs: { subject, className, ages, names, skills, language } }, { env: deps.env, ask: way.ask, sent, signal, code: way.code, promptChecked: true });
        // What it was not told: a refused count, or the end of the time. All else it knows better.
        if (!said.ok) { if (way.refused || said.code === 'PROVIDER' || said.code === 'UNAVAILABLE') throw new ServiceFault('fault'); throw new Refused(said.code, said.words); }
        const { ok: _ok, ...result } = said; return { ...result, sent, left: way.left ?? undefined };
      },
      async prompts() { await body(); return { versions: await db('voice_lab_prompt_list', {}, signal, (v): v is PromptVersion[] => isList(v, LAB.prompts, isVersion)) }; },
      async 'prompt-save'(user) {
        const b = await body(), name = typeof b.name === 'string' ? b.name.trim() : null; must(text(name, LAB.promptName) && !/\p{Cc}/u.test(name!) && text(b.instruction, LAB.instruction) && isList(b.names, LAB.names, isName));
        noNames(b.names as string[], b.instruction as string, name!); return { version: await db('voice_lab_prompt_save', { p_user: user, p_name: name, p_instruction: b.instruction }, signal, isVersion) };
      },
      async 'prompt-delete'() { const { id } = await body(); must(isId(id)); return { id: await db('voice_lab_prompt_delete', { p_id: id }, signal, isId) }; },
      async choice() { await body(); return { choice: await db('voice_lab_choice_read', {}, signal, (v): v is Answers['choice']['choice'] => v === null || isChoice(v)) }; },
      async 'choice-save'(user) { const b = await body(); must(isChoice(b)); const { recorder, transcriber, second, feedback, prompt } = b as Choice; return { choice: await db('voice_lab_choice_save', { p_user: user, p_recorder: recorder, p_transcriber: transcriber, p_second: second, p_feedback: feedback, p_prompt: prompt }, signal, (v): v is Choice & { at: string } => isChoice(v)) }; },
    };
    /** The ninth door. It is the phone's, not the Admin page's: `left` is one number and `sent` one text, also in a failure. */
    const classSummary = async (user: string) => {
      const b: unknown = await body(); must(isClass(b)); const r = b as ClassRequest, engine = ALL.find(t => t.option.id === r.engine)!; asked = engine.option.service; must(statusOf(deps.env, asked).state === 'ready', 'NEEDS_KEY');
      return runClass(r, { env: deps.env, engine, sent, signal, ms: end - Date.now(), way: s => out(s, user, true) });
    };
    const inTime = async () => {
      const token = /^Bearer (\S+)$/.exec(request.headers.get('Authorization') ?? '')?.[1], user = token ? await deps.verifyUser(token, signal) : null; if (!token || !user || !isId(user.id)) throw new Refused('SIGN_IN');
      const admin: unknown = await deps.admin(token, signal); must(typeof admin === 'boolean', 'UNAVAILABLE'); must(admin, 'NOT_ADMIN'); if (summary) return classSummary(user.id); must(door); return doors[door!](user.id);
    };
    /** Why it failed. A service's own words are never in it; they stand in `sent` only. */
    const why = (e: unknown): LabError => {
      if (e instanceof Refused) return e.code; if (e instanceof Refusal) return e.code as LabError /* readForm and parse know only INVALID and TOO_LARGE */; const way = run as Counted | null;
      return way?.calls && signal.aborted && !way.refused ? 'SLOW' : way?.code(e) ?? 'UNAVAILABLE';
    };
    try { return reply(200, { ok: true, ...await Promise.race([inTime(), late]) }); }
    catch (e) {
      const code = why(e), way = run as Counted | null; let left = way?.left ?? undefined; if (!left && code === 'LIMIT') left = await state(AbortSignal.timeout(SPARE_MS)).then(s => s.left, () => undefined);
      const service = asked as LabService | null; if (summary) return reply(LAB_ERRORS[code].status, { ok: false, code, ...(left && service && { left: left[service] }), ...(sent.length && { sent: sent[sent.length - 1].body }), ...(e instanceof Refused && e.words && { words: e.words }) });
      return reply(LAB_ERRORS[code].status, { ok: false, code, ...(left && { left }), ...(sent.length && { sent }), ...(e instanceof Refused && e.words && { words: e.words }) } satisfies Failure);
    } finally { stop.abort(); clearTimeout(soft); clearTimeout(hard); }
  };
}
