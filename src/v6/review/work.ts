// The class review while it is open: which page stands there, the microphone, "Prepare my review", Save and leaving. The pages (Talk, CheckLines, Saved, Asked) only draw it.
// Nothing leaves the phone before prepare(), nothing is saved before save(), and nothing goes to a parent.
import { useEffect, useRef, useState } from 'react';
import { staleCode } from '../../auth/requestBudget';
import type { ClassMemoryRow } from '../../contracts/classReview';
import type { WordsAnswer, WordsPart } from '../../contracts/reviewAi';
import { useLook } from '../../ui/v6/look';
import { MAX_VOICE_SECONDS } from '../../voice/service';
import { createWebEngine, type CaptureEngine } from '../../voice/Recorder';
import { memoryChanged, newAcross, ownRow, type News } from '../memory';
import { classDays } from '../memory/rules';
import { loadClasses, withWaiting } from '../memory/service';
import { dropReview, keepReview, queuedReview } from '../outbox';
import type { ReviewData } from '../outbox/review';
import { onThisPhone } from '../record/store';
import { writeDownNow, type Listening } from '../record/capture/spoken';
import { unfinished } from '../record/capture/unfinished';
import { canWriteAlong, recordPrefs, setRecordPrefs, tryWriteAlong, useRecordPrefs } from '../record/prefs';
import type { ReviewSheetProps } from '../shell/sheets';
import { newId } from '../students/newId';
import { countKept, newDraft, onDeleted, onNewer, onSaved, plainLine, questions, secondsOf, standing, toSave, waitingLines, withHanded, withMoments, withRefused, worthKeeping, type ReviewClass, type ReviewDraft } from './draft';
import { drafts } from './drafts';
import { keepSoundRows } from './keepSounds';
import { prepare, sorted, type Problem } from './prepare';
import { reviewServices } from './services';
import { safetyOfText } from './sort';
import { useReview } from './useReview';

export type Page = 'work' | 'record' | 'read' | 'leave' | 'draft' | 'kept' | 'trouble';
/** After Save. `sent` false: it waits on this phone. */
export type Done = { data: ReviewData; news: News[]; had: boolean; keep: boolean; /** The sound stays, but Recordings could not be told. */ lostSound: boolean; sent: boolean; cancelled: boolean };
export type Work = ReturnType<typeof useWork>;
/** A store that does not answer never holds the review back. */
const inTwoSeconds = <T,>(work: Promise<T>, late: (x: T) => void): Promise<T | null> => new Promise(done => { let over = false; const timer = setTimeout(() => { over = true; done(null); }, 2000); void work.then(x => { clearTimeout(timer); if (over) late(x); else done(x); }, () => { clearTimeout(timer); done(null); }); });
/** How much a page that is dropped may lose. */
const PIECE_MS = 5000;
const refTo = (c: ReviewClass) => ({ sessionId: c.session, batchId: c.batch });
const soundType = (f: File): string | null => (/^audio\//.test(f.type) ? f.type : !f.type && /\.(mp3|m4a|aac|wav|ogg|oga|opus|webm|flac)$/i.test(f.name) ? 'audio/mpeg' : null);

export function useWork({ ask, onClose }: ReviewSheetProps) {
  const { t, coach } = useLook(), [started] = useState(() => ask.class ?? (ask.start === 'resume' ? drafts.known()?.draft.class : undefined)), first = started && 'session' in started ? refTo(started) : started, [wanted, setWanted] = useState(first), world = useReview(wanted), { about, facts, memory, academy, owner } = world;
  const [d, setD] = useState<ReviewDraft | null>(null), [page, setPage] = useState<Page>('work'), [trouble, setTrouble] = useState<Problem | 'blocked'>('error'), [editing, setEditing] = useState(''), [saving, setSaving] = useState(false), [message, setMessage] = useState(''), [asking, setAsking] = useState(false), [allowed, setAllowed] = useState(false), [begun, setBegun] = useState(0);
  const [running, setRunning] = useState(false), [elapsed, setElapsed] = useState(0), [done, setDone] = useState<Done | null>(null);
  const sounds = useRef(new Map<string, Blob>()), heard = useRef(new Map<string, Promise<WordsAnswer>>()), parts = useRef<WordsPart[]>([]), engine = useRef<CaptureEngine | null>(null), turn = useRef(0), lock = useRef(false), busy = useRef(0), adding = useRef(false), begunWith = useRef<string[]>([]), halting = useRef<Promise<ReviewDraft | null> | null>(null), handed = useRef(ask.start === 'prepare'), settled = useRef(false), kept = useRef<(d: ReviewDraft) => void>(() => undefined), along = useRef<Listening | null>(null), from = useRef(ask.from ?? ask.sounds?.[0]?.id), live = useRef(true), before = useRef(0), latest = useRef(d), ended = useRef(false); latest.current = d;
  /** The newer review of another phone, shown beside these lines (4.7). */ const [newer, setNewer] = useState<ClassMemoryRow | null>(null);
  /** Kept here: only now Record lets go of the recording it handed over. */
  const holds = (ok: boolean) => { const id = from.current; if (ok && id && !handed.current) { from.current = undefined; void unfinished.drop({ owner, academy }, id); } return ok; };
  kept.current = x => { if (owner) void drafts.keep(owner, academy, x, sounds.current).then(holds); };
  // Taken away without the cross: the last words typed are kept too.
  useEffect(() => { live.current = true; return () => { live.current = false; turn.current++; engine.current?.cancel(); void along.current?.end(); const last = latest.current; if (last && !settled.current && worthKeeping(last)) kept.current(last); }; }, []);
  /** Words of a refused save beside an unfinished review: they join it when the coach goes on, and stay in the queue when it is discarded unseen. */
  const unseen = useRef<ReviewData | null>(null), takeUnseen = (x: ReviewDraft) => { const back = unseen.current; unseen.current = null; return back ? withRefused(x, back) : x; };
  /** What Record handed over, once: the sounds come into this sheet's hands. */
  const takeHanded = (x: ReviewDraft): ReviewDraft => { if (!handed.current) return x; handed.current = false; ask.sounds?.forEach(s => sounds.current.set(s.id, s.sound)); setAllowed(true); return withHanded(x, { words: ask.words, sounds: (ask.sounds ?? []).map(({ id, seconds, fromFile }) => ({ id, seconds, fromFile })) }, facts, t); };

  // Opened once its class is known: an unfinished review first, then what the outbox gave back, else a new one.
  useEffect(() => {
    if (d || !about || (!memory.days && !memory.failed) /* what was kept could not be read: the review goes on without it, and the server says if there is one */ || !world.ready) return; let mine = true;
    void Promise.all([queuedReview(owner, academy, about.session), inTwoSeconds(drafts.load(owner, academy), late => { if (late && mine && live.current && latest.current?.class.session === about.session && !worthKeeping(latest.current) && !engine.current) setD(null); /* it came after all, and nothing was begun: offered now */ })]).then(async ([here, old]) => {
      const back = old && old.draft.class.session !== about.session ? await queuedReview(owner, academy, old.draft.class.session) : here; if (!mine || !live.current) return; const row = ownRow(memory.rows, about.session), refused = back?.state === 'refused' ? back : null; settled.current = false;
      if (old) {
        if (old.draft.class.session !== about.session) setWanted(refTo(old.draft.class)); sounds.current = new Map(old.sounds); let was: ReviewDraft = { ...old.draft, sounds: old.draft.sounds.filter(s => old.sounds.has(s.id)) };
        if (memory.days) was = withMoments(was, ownRow(memory.rows, was.class.session)); /* not read: what was chosen about the moments stays */ const goesOn = ask.start === 'resume' && !begun; unseen.current = refused && !was.took ? refused : null; if (goesOn) was = takeUnseen(was); setD(was); setPage(goesOn ? 'work' : 'draft'); return;
      }
      if (!wanted) setWanted(refTo(about)); /* after Save another class may be the one to review */
      let fresh: ReviewDraft = { ...onSaved(newDraft(about), row), lines: waitingLines(row) };
      if (refused) fresh = withRefused(fresh, refused); else if (!begun && ask.start === 'taps') fresh = { ...fresh, step: 'review', mode: 'taps' }; else if (!begun && ask.start === 'write') fresh = { ...fresh, step: 'write', mode: 'write' };
      const prepares = handed.current && !begun && !refused; fresh = takeHanded(fresh); setD(fresh); if (refused && row?.review) setNewer(row); if (refused) setMessage(t(refused.why === 'deleted' ? 'rev.was-deleted' : refused.why === 'child' ? 'rev.not-saved-child' : row?.review ? 'rev.changed' : 'rev.not-saved'));
      else if (!begun && ask.start === 'talk') void record(fresh); else if (prepares && (fresh.sounds.length || fresh.words)) void ready(fresh);
    });
    return () => { mine = false; };
  }, [d, about?.session, memory.days, memory.failed, world.ready]); // eslint-disable-line react-hooks/exhaustive-deps -- once, when the class is known

  const worth = !!d && worthKeeping(d);
  // Kept on this phone as it grows, at the latest two seconds after a change however steadily the coach types, and at once when the page is hidden. While recording, the pieces below do it.
  const waits = useRef<number | null>(null), store = useRef<() => void>(() => undefined), keeps = !!d && worth && !!owner && page !== 'draft' && page !== 'kept' && page !== 'record' && !saving;
  store.current = () => { waits.current = null; const now = latest.current; if (keeps && now && !lock.current && !settled.current && !engine.current) void drafts.keep(owner, academy, now, sounds.current).then(holds); };
  useEffect(() => { if (!keeps) return; waits.current ??= performance.now(); const timer = setTimeout(() => store.current(), Math.max(0, Math.min(600, waits.current + 2000 - performance.now()))); return () => clearTimeout(timer); }, [d, keeps]);

  const go = (next: ReviewDraft, to: Page = 'work') => { setD(next); setPage(to); setMessage(''); }, fail = (why: Problem | 'blocked') => { setTrouble(why); setPage('trouble'); };
  /* ---------- the microphone ---------- */
  const time = () => before.current + (engine.current?.seconds() ?? 0);
  async function record(from: ReviewDraft, more = false, goesOn = false) {
    if (asking) return; const mine = ++turn.current; adding.current = more; if (!goesOn) begunWith.current = more ? from.sounds.map(s => s.id) : []; engine.current?.cancel(); const e = engine.current = createWebEngine(); if (!e) return fail('blocked');
    setAsking(true); ended.current = false; piece.current = newId();
    try { await e.start(() => { ended.current = true; void halt(); }); } catch { if (live.current && mine === turn.current) { engine.current = null; setAsking(false); setD(from); fail('blocked'); } return; }
    if (!live.current || mine !== turn.current) { e.cancel(); return; }
    // Only now the earlier recording goes: a microphone that is refused takes nothing away.
    if (!more) { from.sounds.forEach(s => sounds.current.delete(s.id)); from = { ...from, sounds: [], words: '', lines: from.lines.filter(standing) }; }
    if (recordPrefs(owner).words) along.current = writeDownNow(() => { along.current = null; setRecordPrefs(owner, { words: false }); setMessage(t('rec.write-down-off')); }); before.current = secondsOf(from); setAsking(false); setElapsed(before.current); setRunning(true); go({ ...from, mode: 'voice', step: 'hear' }, 'record');
  }
  // A page that is closed now would lose what is being said: the browser asks first.
  useEffect(() => { if (page !== 'record' && !(page === 'leave' && engine.current)) return; if (typeof window === 'undefined' || !window.addEventListener) return; const ask = (e: BeforeUnloadEvent) => e.preventDefault(); window.addEventListener('beforeunload', ask); return () => window.removeEventListener('beforeunload', ask); }, [page]);
  const pause = () => { engine.current?.pause(); along.current?.pause(); setRunning(false); void pieces.current(); setElapsed(time()); };
  /** After a call the recording has ended: the rest becomes a second sound. */
  const resume = () => { if (engine.current && !ended.current) { engine.current.resume(); along.current?.resume(); setRunning(true); setPage('record'); } else void (halting.current ?? Promise.resolve(latest.current)).then(() => { if (live.current && latest.current) void record(latest.current, latest.current.sounds.length > 0, true); }); };
  /** "Start again": this recording only; what was there before "Add more" stays. */
  const restart = () => { const now = latest.current; if (!now) return; engine.current?.cancel(); engine.current = null; void along.current?.end(); along.current = null; setRunning(false); const had = now.sounds.filter(s => begunWith.current.includes(s.id)); void record({ ...now, sounds: had }, had.length > 0); };
  /** "Try the microphone again": as it was asked, so that nothing recorded before goes. */
  const retry = () => { if (latest.current) void record(latest.current, adding.current && latest.current.sounds.length > 0); };
  /** Stop, a call, or the three minutes: what was said is a sound on this phone. */
  function halt(): Promise<ReviewDraft | null> { return halting.current ??= end().finally(() => { halting.current = null; }); }
  async function end(): Promise<ReviewDraft | null> {
    const e = engine.current, now = latest.current; if (!e || !now) return now; const length = Math.max(1, e.seconds()); engine.current = null; setRunning(false); const hears = along.current?.end(); along.current = null;
    try { const a = await e.stop(), own = (await hears)?.trim(), id = piece.current || newId(), next: ReviewDraft = { ...(latest.current ?? now), mode: 'voice', step: 'hear', sounds: [...now.sounds, { id, seconds: Math.min(length, MAX_VOICE_SECONDS), fromFile: false, ...(own && { own }) }] }; sounds.current.set(id, a.blob); before.current = secondsOf(next); latest.current = next; if (live.current) { setD(next); setElapsed(before.current); } return next; } catch { return now; }
  }
  const stop = async () => { const mine = turn.current, next = await halt(); if (!live.current || !next || mine !== turn.current) return; if (!next.sounds.length) { setD({ ...next, step: 'choose' }); fail('empty'); } else go(next); };
  useEffect(() => { if (!running) return; const timer = setInterval(() => { const s = time(); setElapsed(s); if (s >= MAX_VOICE_SECONDS) void stop(); }, 250); return () => clearInterval(timer); }, [running]); // eslint-disable-line react-hooks/exhaustive-deps -- the clock of one recording

  /** The recording under way, always under one id: written into the draft every few seconds, replaced by the whole one at Stop. */
  const piece = useRef(''), pieces = useRef<() => Promise<void>>(async () => undefined);
  pieces.current = async () => { const e = engine.current, mine = turn.current, id = piece.current, s = await e?.soFar().catch(() => null), now = latest.current; if (!s || !now || !owner || e !== engine.current || mine !== turn.current || settled.current) return; await drafts.keep(owner, academy, { ...now, mode: 'voice', step: 'hear', sounds: [...now.sounds, { id, seconds: Math.min(s.seconds, MAX_VOICE_SECONDS), fromFile: false }] }, new Map([...sounds.current, [id, s.blob]])).then(holds); };
  useEffect(() => { if (!running) return; const timer = setInterval(() => void pieces.current(), PIECE_MS); return () => clearInterval(timer); }, [running]);
  // Another app, or the phone locked: the phone may drop this page without a word. What was said becomes a sound and is written at once; the coach comes back to "Paused".
  useEffect(() => {
    if (typeof document === 'undefined' || !document.addEventListener) return; const hidden = () => { if (engine.current) { ended.current = true; void pieces.current(); void halt().then(next => { if (next && owner && !settled.current) void drafts.keep(owner, academy, next, sounds.current).then(holds); }); } else store.current(); }, look = () => { if (document.hidden) hidden(); };
    document.addEventListener('visibilitychange', look); window.addEventListener('pagehide', hidden); return () => { document.removeEventListener('visibilitychange', look); window.removeEventListener('pagehide', hidden); };
  }, [owner, academy]); // eslint-disable-line react-hooks/exhaustive-deps -- it reads what is newest through refs
  const pick = () => {
    if (!d || typeof document === 'undefined') return; const mine = ++turn.current, box = document.createElement('input'); box.type = 'file'; box.accept = 'audio/*';
    box.onchange = () => {
      const f = box.files?.[0]; if (!f || !live.current || mine !== turn.current) return; const type = soundType(f); if (!type) return setMessage(t('rev.not-a-sound'));
      const id = newId(), sound = f.type === type ? f : new Blob([f], { type }), uri = URL.createObjectURL(f), a = new Audio(uri);
      const put = (seconds: number) => { URL.revokeObjectURL(uri); if (!live.current || mine !== turn.current) return; if (seconds > MAX_VOICE_SECONDS + 5) return fail('long'); sounds.current = new Map([[id, sound]]); setAllowed(false); go({ ...(latest.current ?? d), mode: 'file', step: 'hear', words: '', lines: d.lines.filter(standing), sounds: [{ id, seconds: Math.max(1, seconds), fromFile: true }] }); };
      let told = false; const once = (seconds: number) => { if (!told) { told = true; put(seconds); } }; a.onloadedmetadata = () => once(Number.isFinite(a.duration) ? a.duration : 1); a.onerror = () => { if (!told) { told = true; URL.revokeObjectURL(uri); if (live.current) setMessage(t('rev.not-a-sound')); } }; setTimeout(() => once(1), 4000);
    };
    box.click();
  };
  /* ---------- prepare ---------- */
  const others = (from: ReviewDraft) => from.lines.filter(standing);
  /** One at a time: a second tap sends nothing. */
  const sending = () => busy.current > 0 && busy.current === turn.current;
  /** Heard, and still being sorted by the service: the coach need not wait for it. */
  const [sorting, setSorting] = useState<{ words: string; parts: WordsPart[] } | null>(null);
  /** The fixed rules, at once, on this phone. What the service still answers is not used. */
  const sortHere = async () => { const from = latest.current, now = sorting; if (!from || !now) return; turn.current++; busy.current = 0; setSorting(null); parts.current = now.parts; const r = await sorted({ academy, way: from.mode === 'write' ? 'wrote' : 'said', facts, coach: coach.name }, now.words, now.parts, { ...reviewServices, online: () => false }); if (live.current) go({ ...from, words: now.words, box: null, lines: [...r.lines, ...others(from)], offered: null, ideas: {}, step: 'review' }); };
  async function ready(from: ReviewDraft) {
    if (sending()) return; const mine = busy.current = ++turn.current, stopped = () => !live.current || mine !== turn.current, way = from.mode === 'write' ? 'wrote' as const : 'said' as const; setD(from); setSorting(null); setPage('read');
    const r = await prepare({ onWords: (words, heardParts) => { if (!stopped()) setSorting({ words, parts: heardParts }); }, academy, way, typed: from.words, facts, coach: coach.name, stopped, heard: heard.current, sounds: way === 'said' ? from.sounds.filter(s => !s.done).flatMap(s => { const sound = sounds.current.get(s.id); return sound ? [{ ...s, sound }] : []; }) : [] }, reviewServices);
    if (stopped()) return; busy.current = 0; if ('problem' in r) return fail(r.problem);
    parts.current = r.parts; go({ ...from, words: r.words, lines: [...r.lines, ...others(from)], offered: r.offered, ideas: {}, step: 'review' });
  }
  const again = async (words: string) => { if (!d || sending()) return; const mine = busy.current = ++turn.current, from = { ...d, box: words }; setD(from); setSorting({ words, parts: parts.current }); setPage('read'); /* the cross brings the coach back to these words */ const r = await sorted({ academy, way: from.mode === 'write' ? 'wrote' : 'said', facts, coach: coach.name, stopped: () => !live.current || mine !== turn.current }, words, parts.current, reviewServices); if (!live.current || mine !== turn.current) return; busy.current = 0; go({ ...from, words, box: null, lines: [...r.lines, ...others(from)], offered: r.offered, ideas: {} }); };
  /** Also while it is being prepared: then with the words that were heard already. */
  const write = () => { if (!d) return; const known = page === 'read' ? sorting?.words : undefined; if (page === 'read') { turn.current++; busy.current = 0; } go({ ...d, ...(known && { words: known, box: null, sounds: d.sounds.map(s => ({ ...s, done: true })) }), mode: 'write', step: 'write' }); }, taps = () => { if (d) go({ ...d, mode: 'taps', step: 'review' }); };
  /** "Save my words as they are": lines for the class, unsorted. */
  const plain = () => { if (!d) return; const text = d.words.trim(), bits = text.match(/[\s\S]{1,480}(?:\s|$)|[\s\S]{1,480}/g) ?? [text]; go({ ...d, words: '', step: 'review', lines: [...bits.map(b => plainLine({ section: 'class', text: b.trim(), source: 'added', safety: safetyOfText(b) })), ...others(d)] }); };

  /* ---------- save ---------- */
  async function save() {
    if (!d || lock.current || questions(d) || !countKept(d, facts, t)) return; lock.current = true; setSaving(true); setMessage('');
    const data = toSave(d, facts, t), was = memory.days ?? [], stay = d.keep ? d.sounds.filter(s => sounds.current.has(s.id)) : [], unkeep = () => Promise.all(stay.map(s => onThisPhone.remove(owner, s.id).catch(() => undefined)));
    try {
      // The sound first: it cannot be got back later. A phone that will not keep it says so, and nothing is saved without the coach knowing.
      try { for (const s of stay) await onThisPhone.keep(owner, s.id, sounds.current.get(s.id)!, s.seconds); } catch { await unkeep(); if (live.current) setMessage(t('rev.sound-not-kept')); return; }
      let how: 'saved' | 'kept'; try { how = await keepReview({ owner, academy, took: !!d.took, ...data }); } catch (e) { await unkeep(); throw e; } settled.current = true; holds(true);
      const listed = await keepSoundRows({ owner, academy, about: d.class, mode: d.mode === 'file' ? 'file' : 'audio', title: t('rev.sound-title', { name: d.class.name }), sounds: stay }), lostSound = stay.some(s => !listed.has(s.id)); for (const s of stay) if (!listed.has(s.id)) await onThisPhone.remove(owner, s.id).catch(() => undefined);
      await drafts.discard(owner, academy); await dropReview(owner, d.class.session).catch(() => undefined); sounds.current = new Map(); heard.current = new Map(); memoryChanged();
      const news = newAcross(was, classDays(withWaiting(memory.rows, [{ ...data, state: 'waiting' }], owner)), t);
      if (!live.current) return; setDone({ data, news, had: d.sounds.length > 0, keep: listed.size > 0, lostSound, sent: how === 'saved', cancelled: false }); setPage('kept');
      // Cancelled on another phone meanwhile: the notes stay with that date, and the coach is told (4.7).
      if (how === 'saved') void loadClasses(academy, d.class.batch).then(rows => { if (live.current && ownRow(rows, d.class.session)?.cancelled) setDone(x => x && { ...x, cancelled: true }); }, () => undefined);
    } catch (e) {
      const { code, hint, details } = e as { code?: string; hint?: string; details?: string }; if (!live.current) return;
      // What was refused may hold more than this screen: lines that waited here from an earlier save. They are shown too, so that nothing is saved unseen.
      const left = await queuedReview(owner, academy, d.class.session).catch(() => null), all = left?.state === 'refused' ? withRefused(d, left) : d; if (!live.current) return;
      if (staleCode(code) && hint === 'deleted') { setD(onDeleted(all)); setMessage(t('rev.was-deleted')); memoryChanged(); }
      else if (staleCode(code) && hint === 'changed') { const row = ownRow(await loadClasses(academy, d.class.batch).catch(() => []), d.class.session); if (!live.current) return; if (row?.review) { setNewer(row); setD(onNewer(all, row)); setMessage(t('rev.changed')); memoryChanged(); } else { setD(all); setMessage(t('rev.not-saved')); } }
      else { const who = hint === 'child' ? [...facts.children, ...facts.everyone].find(k => k.id === details) : undefined; setD(all); setMessage(who ? t('rev.not-saved-name', { name: who.name }) : t(hint === 'child' ? 'rev.not-saved-child' : 'rev.not-saved')); }
    } finally { lock.current = false; if (live.current) setSaving(false); }
  }

  /* ---------- leaving ---------- */
  /** A refused save goes with it only when its words were on this screen. */
  const discard = async () => { const session = d?.class.session ?? '', took = !!d?.took; settled.current = true; turn.current++; engine.current?.cancel(); engine.current = null; void along.current?.end(); along.current = null; holds(true); sounds.current = new Map(); heard.current = new Map(); await Promise.all([drafts.discard(owner, academy), took ? dropReview(owner, session).catch(() => undefined) : undefined]); };
  const later = async () => { if (!d) return onClose(); const ok = await drafts.keep(owner, academy, d, sounds.current); if (ok || message === t('rev.draft-not-kept')) { settled.current = true; onClose(); } else setMessage(t('rev.draft-not-kept')); };
  /** The recording waits while the coach is asked. */
  const paused = page === 'leave' && !!engine.current;
  const close = () => {
    if (saving) return; if (page === 'kept' || page === 'draft' || !d) return onClose(); setMessage(''); if (page === 'leave') return paused ? resume() : setPage('work'); if (page === 'read') { turn.current++; return setPage('work'); }
    if (page === 'record') { if (engine.current) pause(); setPage('leave'); return; } if (asking) { turn.current++; engine.current?.cancel(); engine.current = null; setAsking(false); }
    if (page === 'trouble' && !worth) return go({ ...d, step: 'choose' }); if (editing) setEditing(''); if (!worth) return d.step === 'choose' ? onClose() : go({ ...d, step: 'choose', mode: null }); setPage('leave');
  };
  const pref = useRecordPrefs(owner);
  return { t, world, newer, /** null: this browser cannot write along. */ writesAlong: canWriteAlong() ? pref.words : null,
    writeAlong: (on: boolean) => { setMessage(''); setRecordPrefs(owner, { words: on }); if (on) void tryWriteAlong().then(yes => { if (!yes) { setRecordPrefs(owner, { words: false }); if (live.current) setMessage(t('rec.write-down-off')); } }); }, /** The children and activities belong to the class of this review. */ matches: !d || about?.session === d.class.session, d, setD, page, setPage, trouble, editing, setEditing, saving, message, asking, allowed, setAllowed, running, elapsed, done, soundOf: (id: string) => sounds.current.get(id) ?? null, record, pause, resume, stop, pick, ready, again, write, taps, plain, save, close, later, paused,
retry, restart, sortHere: sorting ? sortHere : null, /** "Continue my draft". */ goOn: () => { if (d) { setD(takeHanded(takeUnseen(d))); setPage('work'); } },
    drop: () => { void discard(); onClose(); }, anew: () => { void discard().then(() => { if (!live.current) return; setBegun(n => n + 1); setWanted(first); setD(null); setPage('work'); }); }, onClose };
}
