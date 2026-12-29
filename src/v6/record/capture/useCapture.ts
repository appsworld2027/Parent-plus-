// What happens in the first step of Record anything (V6.6-CHG-33, 4.2): the prototype's crOpen, crMode, crGo, crStop, crDisc and crclose with a real microphone, camera and file. Nothing here saves; what was captured goes to Check and choose in memory (`Taken`).
// The microphone and the camera are given back after Stop, Discard, Close, a file, and when the app goes to the background.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { useAuth } from '../../../auth/AuthProvider';
import type { AppTextKey } from '../../../library';
import { createWebEngine, whyNot, type CaptureEngine, type Facing } from '../../../voice/Recorder';
import type { RecordAsk } from '../../shell/sheets';
import { newId } from '../../students/newId';
import type { CheckValues, Taken } from '../check/types';
import { canWriteAlong, recordPrefs, setRecordPrefs, tryWriteAlong, useRecordPrefs, type RecordPrefs } from '../prefs';
import { ACCEPT, chooseFile, openFile, soundOf } from './files';
import { joinWords, writeDownNow, type Listening } from './spoken';
import { unfinished, type Unfinished } from './unfinished';

export const LIMIT_S = { audio: 180, video: 120 } as const, UNDO_MS = 6000, SAY_MS = 3500;
const PHOTO_SIDE = 1280, KEEP_MS = 800, /** As often a recording under way is written on this phone, as the class review does it. */ PIECE_MS = 5000, WEB = Platform.OS === 'web';
export type Way = 'audio' | 'video' | 'photo';
export type Fail = 'off' | 'none' | 'empty' | 'cannot';
export type CaptureState = {
  page: 'look' | 'draft' | 'choose' | 'pick' | 'shoot' | 'check'; way: Way;
  /** away: the camera is off because the app went to the background. */ step: 'ready' | 'wait' | 'live' | 'rec' | 'hold' | 'end' | 'away';
  fail: Fail | null; /** The question before work is lost. */ asking: boolean; taken: Taken | null; values: CheckValues | null; ask: RecordAsk; draft: Unfinished | null;
  gone: { taken: Taken; values: CheckValues | null } | null; stream: MediaStream | null; say: AppTextKey | null; opening: boolean; /** It ended by itself: said over the check. */ early: boolean;
};
const START: Omit<CaptureState, 'ask'> = { page: 'look', way: 'audio', step: 'ready', fail: null, asking: false, taken: null, values: null, draft: null, gone: null, stream: null, say: null, opening: false, early: false };
const free = (t: Taken | null | undefined) => { if (t?.uri) URL.revokeObjectURL(t.uri); };
const about = ({ class: c, activity, studentIds, purpose }: RecordAsk): Unfinished['ask'] => ({ ...(c !== undefined && { class: c }), ...(activity && { activity }), ...(studentIds && { studentIds }), ...(purpose && { purpose }) });

export function useCapture(ask: RecordAsk, onClose: () => void) {
  const auth = useAuth(), owner = auth.session?.user.id ?? '', academy = auth.academy?.id ?? '', whose = useMemo(() => ({ owner, academy }), [owner, academy]);
  const [state, setState] = useState<CaptureState>(() => ({ ...START, ask })), now = useRef(state), [seconds, setSeconds] = useState(0), pref = useRecordPrefs(owner);
  const engine = useRef<CaptureEngine | null>(null), turn = useRef(0), live = useRef(true), facing = useRef<Facing>('environment'), listening = useRef<Listening | null>(null), film = useRef<HTMLVideoElement | null>(null), undo = useRef<ReturnType<typeof setTimeout>>(undefined), told = useRef<ReturnType<typeof setTimeout>>(undefined), unpick = useRef<(() => void) | null>(null);
  /** The words of a discarded recording go along to the next one, as in V6. */ const carried = useRef({ words: '', title: '' }); const className = useRef<string | undefined>(undefined), closed = useRef(false), saved = useRef(false), leaving = useRef(false), /** The recording under way: its pieces and the whole of it are one, the later in the place of the earlier. */ recordingId = useRef(''), warned = useRef(false);

  const do_ = useMemo(() => {
    const set = (more: Partial<CaptureState>) => { now.current = { ...now.current, ...more }; if (live.current) setState(now.current); };
    const say = (key: AppTextKey) => { clearTimeout(told.current); set({ say: key }); told.current = setTimeout(() => set({ say: null }), SAY_MS); };
    /** Everything that listens or sees is switched off; whatever is still on its way is not wanted any more. */
    const off = () => { turn.current++; engine.current?.cancel(); engine.current = null; void listening.current?.end(); listening.current = null; if (now.current.stream || now.current.opening) set({ stream: null, opening: false }); };
    /** The coach went another way: a file still being looked for is not wanted. Not in `off`: a phone hides the app while its files are open. */
    const noFile = () => { unpick.current?.(); unpick.current = null; };
    const fail = (why: Fail) => { leaving.current = false; off(); set({ fail: why, step: 'ready', asking: false }); };
    const background = () => WEB && typeof document !== 'undefined' && document.hidden;
    const goneNow = () => { clearTimeout(undo.current); const g = now.current.gone; if (g) { free(g.taken); set({ gone: null }); } };
    const check = (taken: Taken, early = false) => {
      saved.current = warned.current = false; void unfinished.begin(whose, taken.id); const ask_ = leaving.current; leaving.current = false; const w = carried.current.words, own = taken.words?.trim();
      goneNow(); set({ page: 'check', taken: w ? { ...taken, words: own ? joinWords(w, own) : w } : taken, values: null, step: 'end', asking: ask_, fail: null, say: null, opening: false, early }); if (background()) write(); // the phone may close the page now
    };

    async function camera() {
      off(); const { way } = now.current, mine = turn.current; if (background()) { set({ step: 'away', fail: null }); return; }
      const e = createWebEngine(way); if (!e) { fail('cannot'); return; } engine.current = e; set({ step: 'wait', fail: null });
      try { const stream = await e.open(facing.current, () => { if (mine === turn.current) fail('off'); }); if (mine !== turn.current) return; if (background()) { off(); set({ step: 'away' }); return; } set({ stream, step: 'live' }); } catch (x) { if (mine === turn.current) fail(whyNot(x)); }
    }
    async function go() {
      const { way, step } = now.current; if (way === 'photo' || step === 'wait' || step === 'rec' || step === 'hold') return; if (way === 'video' && step !== 'live') { void camera(); return; } recordingId.current = newId(); void unfinished.begin(whose, recordingId.current);
      if (way === 'audio') { off(); engine.current = createWebEngine(); if (!engine.current) { fail('cannot'); return; } } set({ step: 'wait', fail: null }); setSeconds(0); const e = engine.current!, mine = turn.current;
      try { await e.start(() => { if (mine === turn.current) void stop(false, true); }); } catch (x) { if (mine === turn.current) fail(whyNot(x)); return; }
      if (mine !== turn.current) return; if (background()) { off(); set({ step: way === 'audio' ? 'ready' : 'away' }); return; }
      if (recordPrefs(owner).words) listening.current = writeDownNow(() => { listening.current = null; if (mine === turn.current) { setRecordPrefs(owner, { words: false }); say('rec.write-down-off'); } });
      set({ step: 'rec' });
    }
    async function stop(discarding = false, early = false) {
      const e = engine.current, { way, step } = now.current; if (!e || way === 'photo' || (step !== 'rec' && step !== 'hold')) return; const mine = turn.current; set({ step: 'end', asking: false }); const hears = listening.current?.end(); listening.current = null;
      try {
        const got = await e.stop(), heard = (await hears)?.trim() ?? ''; if (mine !== turn.current) return; engine.current = null; turn.current++;
        const taken: Taken = { id: recordingId.current, mode: way, blob: got.blob, uri: way === 'video' ? URL.createObjectURL(got.blob) : null, sound: way === 'video' ? got.sound ?? null : got.blob, seconds: Math.max(1, Math.round(Math.min(got.seconds, LIMIT_S[way]))), fromFile: false, ...(heard && (way === 'video' ? { said: heard } : { words: heard })) };
        set({ stream: null }); if (discarding) { leaving.current = false; discard(taken, null); } else check(taken, early);
      } catch { if (mine === turn.current) { void unfinished.drop(whose, recordingId.current); fail('empty'); } }
    }
    /** What was said up to now goes on this phone, so that a page that is lost loses seconds and not everything (QA-DEF-15101). Of a video nothing does: neither it nor, before Save, its sound. */
    async function piece() {
      const e = engine.current, mine = turn.current, id = recordingId.current, { way, step, ask: a } = now.current; if (way !== 'audio' || !e || (step !== 'rec' && step !== 'hold')) return;
      const s = await e.soFar().catch(() => null); if (!s || mine !== turn.current || id !== recordingId.current) return; const words = joinWords(carried.current.words, listening.current?.words() ?? '');
      await unfinished.write(whose, { taken: { id, mode: 'audio', blob: s.blob, uri: null, sound: s.blob, seconds: Math.max(1, Math.round(Math.min(s.seconds, LIMIT_S.audio))), fromFile: false, ...(words && { words }) }, values: null, ask: about(a) });
    }
    const hold = () => { if (now.current.step !== 'rec') return; engine.current?.pause(); listening.current?.pause(); void piece(); setSeconds(engine.current?.seconds() ?? 0); set({ step: 'hold' }); };
    const go_on = () => { if (now.current.step !== 'hold') return; engine.current?.resume(); listening.current?.resume(); set({ step: 'rec', asking: false }); };
    /** A video or photo can be brought back for 6 seconds. A sound is gone. */
    function discard(taken: Taken, values: CheckValues | null) {
      off(); goneNow(); void unfinished.drop(whose, taken.id); const back = (taken.mode === 'video' || taken.mode === 'photo') && !!taken.uri; carried.current = { words: values?.words ?? taken.words ?? '', title: values?.title ?? '' };
      set({ page: 'choose', step: 'ready', taken: null, values: null, asking: false, early: false, gone: back ? { taken, values } : null }); if (back) undo.current = setTimeout(goneNow, UNDO_MS); else free(taken);
    }
    async function shoot() {
      const v = film.current, mine = turn.current; if (now.current.step !== 'live') return; if (!v?.videoWidth) { say('rec.camera-starting'); return; }
      const k = Math.min(1, PHOTO_SIDE / Math.max(v.videoWidth, v.videoHeight)), canvas = document.createElement('canvas'); canvas.width = Math.round(v.videoWidth * k); canvas.height = Math.round(v.videoHeight * k); canvas.getContext('2d')!.drawImage(v, 0, 0, canvas.width, canvas.height); set({ step: 'end' });
      const blob = await new Promise<Blob | null>(done => canvas.toBlob(done, 'image/jpeg', 0.86)); canvas.width = canvas.height = 0; if (mine !== turn.current) return; off(); if (!blob) { fail('empty'); return; }
      check({ id: newId(), mode: 'photo', blob, uri: URL.createObjectURL(blob), sound: null, seconds: null, fromFile: false });
    }
    function pick(kind: keyof typeof ACCEPT) {
      if (!WEB || now.current.opening) return; unpick.current?.(); unpick.current = chooseFile(ACCEPT[kind], file => {
        unpick.current = null; if (!file || !live.current) return; off(); const mine = turn.current; if (now.current.page === 'shoot' && now.current.way !== 'audio') set({ step: 'end' }); set({ opening: true });
        void openFile(file, newId()).then(got => {
          if (mine !== turn.current || !live.current) { if ('taken' in got) free(got.taken); return; } set({ opening: false });
          if ('problem' in got) { say(got.problem); if (now.current.page === 'shoot' && now.current.way !== 'audio' && !now.current.fail) void camera(); return; } check(got.taken);
          if (got.taken.mode === 'video') void soundOf(got.taken.blob!, got.taken.seconds).then(sound => { if (!sound) return; const { id } = got.taken, { taken: t, gone: g } = now.current; if (t?.id === id && t.uri) set({ taken: { ...t, sound } }); else if (g?.taken.id === id) set({ gone: { ...g, taken: { ...g.taken, sound } } }); else unfinished.addSound(id, sound); });
        });
      });
    }
    function choose(way: Way | 'file' | 'text', now_ = false) {
      off(); noFile(); set({ fail: null, step: 'ready', say: null, opening: false }); goneNow();
      if (way === 'text') { check({ id: newId(), mode: 'text', blob: null, uri: null, sound: null, seconds: null, fromFile: false }); return; } if (way === 'file') { set({ page: 'pick' }); return; }
      set({ page: 'shoot', way }); setSeconds(0); if (way !== 'audio') void camera(); else if (now_) void go();
    }
    /** On the first page: what is chosen here is how Record starts next time, when the coach wants that. */
    const start = (way: Way | 'file' | 'text', remember: boolean, scope: RecordPrefs['scope']) => { if (way === 'audio' || way === 'video' || way === 'photo') setRecordPrefs(owner, remember ? { mode: way, scope } : { mode: '', scope: 'button' }); choose(way); };
    const change = () => { const { taken, values } = now.current; off(); free(taken); if (taken) void unfinished.drop(whose, taken.id); carried.current = { words: values?.words ?? carried.current.words, title: values?.title ?? carried.current.title }; set({ page: 'choose', step: 'ready', fail: null, taken: null, values: null, asking: false, early: false, opening: false }); };
    const again = () => { const t = now.current.taken; change(); if (t && t.mode !== 'text') { if (t.fromFile || t.mode === 'file') choose('file'); else choose(t.mode); } };
    /** The sheet goes. `id`: what was kept, for whoever opened it. */
    const finish = (id: string | null = null) => { if (closed.current) return; closed.current = true; off(); noFile(); goneNow(); onClose(); now.current.ask.back?.(id); };
    /** What is there to come back to: after "Keep only my words" the words, without the picture that is gone. */
    function left(): Unfinished | null { const { page, taken, values, ask: a } = now.current; if (page !== 'check' || !taken || saved.current || (taken.mode === 'text' && !values?.words.trim())) return null; return { taken, values, ask: about(a), className: className.current }; }
    function write() { const l = left(); if (l) void unfinished.write(whose, l); }
    return {
      set, off, camera, go, stop, piece, hold, resume: go_on, shoot, pick, choose, start, change, again, finish, left, write, goneNow,
      tryAgain() { const { way } = now.current; set({ fail: null }); if (way === 'audio') void go(); else void camera(); },
      flip() { facing.current = facing.current === 'user' ? 'environment' : 'user'; void camera(); },
      begin(draft: Unfinished | null) { if (draft) { set({ page: 'draft', draft }); return; } const p = recordPrefs(owner), want = ask.way ?? p.mode; if (want) choose(want, want === 'audio' && p.mode === 'audio'); else set({ page: 'choose' }); },
      takeUp() { const d = now.current.draft; if (!d) return; unfinished.take(); void unfinished.begin(whose, d.taken.id); saved.current = warned.current = false; const back = ask.back, other = !!ask.class && ask.class.sessionId !== d.ask.class?.sessionId; set({ page: 'check', step: 'end', draft: null, taken: d.taken, values: d.values, ask: { ...d.ask, ...(back && { back: other ? () => back(null) /* it belongs to another class than the one that asked */ : back }) } }); },
      dropDraft() { void unfinished.drop(whose, now.current.draft?.taken.id); set({ draft: null }); const want = ask.way ?? recordPrefs(owner).mode; if (want) choose(want); else set({ page: 'choose' }); },
      discardFilm() { if (now.current.page === 'check' && now.current.taken) discard(now.current.taken, now.current.values); else void stop(true); },
      bringBack() { const g = now.current.gone; if (!g) return; clearTimeout(undo.current); carried.current = { words: '', title: '' }; set({ page: 'check', step: 'end', gone: null, taken: g.taken, values: g.values, fail: null }); },
      /** The first answer of the check brings the title of the discarded one along. */
      values(v: CheckValues) { const first = !now.current.values, { title } = carried.current; set({ values: first && title && !v.title ? { ...v, title } : v }); if (first) carried.current = { words: '', title: '' }; },
      /** The original goes. Before a save ("Keep only my words") what stays is a note. A late answer about another recording changes nothing here. */
      forget(id: string) { const t = now.current.taken; if (t?.id !== id) return; free(t); if (!saved.current) set({ taken: { ...t, mode: 'text', blob: null, uri: null, sound: null, seconds: null, fromFile: false, fileName: undefined } }); },
      saved(id: string) { void unfinished.drop(whose, id); if (closed.current || now.current.taken?.id !== id) return; saved.current = true; if (now.current.asking) finish(id); /* it arrived behind the question */ },
      /** To the class review. The draft stays on the phone until the review says that it has it. */
      handOver() { write(); now.current = { ...now.current, taken: null }; finish(); },
      knowClass(c: (NonNullable<RecordAsk['class']> & { name?: string }) | null) { if (!c) { set({ ask: { ...now.current.ask, class: null } }); return; } className.current = c.name; set({ ask: { ...now.current.ask, class: { sessionId: c.sessionId, batchId: c.batchId } } }); },
      close() {
        const { page, step, way, asking, opening, taken, values } = now.current;
        if (asking) { set({ asking: false }); go_on(); return; }
        if (page === 'shoot' && (step === 'rec' || step === 'hold')) { hold(); set({ asking: true }); return; }
        if (page === 'shoot' && step === 'end' && way !== 'photo' && !opening) { leaving.current = true; return; } // it is just being put together: asked as soon as it is there
        if (page === 'check' && taken && !saved.current && (taken.mode !== 'text' || values?.words.trim())) { set({ asking: true }); return; }
        if (page === 'check') void unfinished.drop(whose, taken?.id); finish();
      },
      stay() { unfinished.take(); set({ asking: false, say: null }); },
      /** Said before the sheet goes when this phone did not keep it: then it is here only as long as the page is. A second tap leaves. */
      async later() { const l = left(); if (l) { const kept = await unfinished.hold(whose, l); if (closed.current || !now.current.asking) return; if (!kept && !warned.current && l.taken.mode !== 'photo' && l.taken.mode !== 'video') { warned.current = true; clearTimeout(told.current); set({ say: 'rec.not-kept' }); return; } } now.current = { ...now.current, taken: null }; finish(); },
      /** Discard under the question: nothing stays. */
      drop() { const id = now.current.taken?.id ?? recordingId.current; off(); free(now.current.taken); now.current = { ...now.current, taken: null }; void unfinished.drop(whose, id); finish(); },
      /** The browser asks for the microphone as soon as it is switched on; where it says no, the switch goes back and the coach is told. */
      writeDown(on: boolean) { setRecordPrefs(owner, { words: on }); if (on) void tryWriteAlong().then(yes => { if (!yes) { setRecordPrefs(owner, { words: false }); say('rec.write-down-off'); } }); },
      startWith(p: Pick<RecordPrefs, 'mode' | 'scope'>) { setRecordPrefs(owner, p); },
      out() { live.current = false; clearTimeout(undo.current); clearTimeout(told.current); off(); noFile(); free(now.current.gone?.taken); if (!closed.current) free(now.current.taken); void unfinished.release(whose); },
    };
  }, [whose]); // eslint-disable-line react-hooks/exhaustive-deps -- one opening of the sheet: what it was asked never changes

  useEffect(() => { live.current = true; let on = true; /* waited for, or a new recording would take the place of the old draft; the store gives up by itself */ void unfinished.read(whose).catch(() => null).then(d => { if (on) do_.begin(d); }); return () => { on = false; do_.out(); }; }, [do_, whose]);
  // The clock, and the end of the 3 or 2 minutes. The engine counts, so a pause or a slow phone changes nothing.
  useEffect(() => { if (state.step !== 'rec' || state.way === 'photo') return; const max = LIMIT_S[state.way], timer = setInterval(() => { const s = engine.current?.seconds() ?? 0; setSeconds(Math.min(s, max)); if (s >= max) void do_.stop(); }, 250); return () => clearInterval(timer); }, [state.step, state.way, do_]);
  // Work under way is written on the phone, words and sound only, so a page that is closed loses as little as possible.
  // The wait begins with the first change and is not begun again by the next one: a coach who types without a pause is kept too (QA-DEF-15102).
  const waits = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => { if (state.page !== 'check' || waits.current) return; waits.current = setTimeout(() => { waits.current = undefined; do_.write(); }, KEEP_MS); }, [state.page, state.taken, state.values, do_]);
  useEffect(() => () => { clearTimeout(waits.current); waits.current = undefined; }, [do_]);
  useEffect(() => { if (state.step !== 'rec' || state.way !== 'audio') return; const timer = setInterval(() => { void do_.piece(); }, PIECE_MS); return () => clearInterval(timer); }, [state.step, state.way, do_]);
  useEffect(() => {
    if (!WEB || typeof document === 'undefined') return;
    const hidden = () => { const { page, step, way } = now.current; do_.write(); if (page !== 'shoot') return; if (step === 'rec' || step === 'hold') { void do_.piece(); void do_.stop(false, true); } else if (step === 'live' && way !== 'audio') { do_.off(); do_.set({ step: 'away' }); } };
    const look = () => { if (document.hidden) hidden(); else if (now.current.page === 'shoot' && now.current.step === 'away' && !now.current.fail) void do_.camera(); };
    document.addEventListener('visibilitychange', look); window.addEventListener('pagehide', hidden); return () => { document.removeEventListener('visibilitychange', look); window.removeEventListener('pagehide', hidden); };
  }, [do_]);
  const attach = useCallback((v: HTMLVideoElement | null) => { film.current = v; if (v && state.stream && v.srcObject !== state.stream) { v.srcObject = state.stream; void v.play?.()?.catch(() => undefined); } }, [state.stream]);
  return { ...state, seconds, pref, words: canWriteAlong() ? pref.words : null, owner, attach, do: do_ };
}
export type Capture = ReturnType<typeof useCapture>;
