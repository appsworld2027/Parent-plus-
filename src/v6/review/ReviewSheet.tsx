// The class review (V6.6-CHG-36), opened with `useShell().review(ask)`: talk or write, listen back, prepare, check, save. Nothing leaves the phone before "Prepare my review", nothing is saved before Save, and nothing goes to a parent.
import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { staleCode } from '../../auth/requestBudget';
import { classTime } from '../today/model';
import type { WordsPart } from '../../contracts/reviewAi';
import { Btn, Chip, FieldBox, NO_REACH, T, Tap } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Label, ListRow, Mark, Quiet } from '../../ui/v6/parts';
import { ErrorCard, Loading } from '../../ui/v6/states';
import { MAX_VOICE_SECONDS } from '../../voice/service';
import { createWebEngine, type RecorderEngine } from '../../voice/Recorder';
import { memoryChanged, newAcross, ownRow, type News } from '../memory';
import { countNotes, dayName } from '../memory/parts';
import { classDays } from '../memory/rules';
import { loadClasses, withWaiting } from '../memory/service';
import { dropReview, keepReview, queuedReview } from '../outbox';
import type { ReviewData } from '../outbox/review';
import { CaptureSheet, Head, Middle, RoundControl, SoundBar, clock } from '../record/parts';
import { useShell } from '../shell/context';
import type { ReviewSheetProps } from '../shell/sheets';
import { newId } from '../students/newId';
import { CheckLines } from './CheckLines';
import { countKept, newDraft, onSaved, questions, secondsOf, toSave, waitingLines, type ReviewDraft } from './draft';
import { drafts } from './drafts';
import { prepare, sorted, type Problem } from './prepare';
import { reviewServices } from './services';
import { safetyOfText } from './sort';
import { useReview } from './useReview';

type Page = 'work' | 'record' | 'read' | 'leave' | 'draft' | 'kept' | 'trouble';
const TROUBLE = { blocked: ['🔒', 'rev.blocked', 'rev.blocked-message'], offline: ['📡', 'rev.offline', 'rev.offline-message'], error: ['⚠️', 'rev.error', 'rev.error-message'], empty: ['🔎', 'rev.empty', 'rev.empty-message'], busy: ['⚠️', 'rev.busy', 'rev.error-message'], long: ['⚠️', 'rev.long', 'rev.long-message'] } as const satisfies Record<Problem | 'blocked', readonly [string, string, string]>;

export function ReviewSheet({ ask, onClose }: ReviewSheetProps) {
  const { c, t, coach } = useLook(), shell = useShell(), [started] = useState(() => ask.class), world = useReview(started), { about, facts, memory, timeZone, academy, owner } = world;
  const [d, setD] = useState<ReviewDraft | null>(null), [page, setPage] = useState<Page>('work'), [trouble, setTrouble] = useState<Problem | 'blocked'>('error'), [editing, setEditing] = useState(''), [saving, setSaving] = useState(false), [message, setMessage] = useState(''), [asking, setAsking] = useState(false), [allowed, setAllowed] = useState(false);
  const [running, setRunning] = useState(false), [elapsed, setElapsed] = useState(0), [done, setDone] = useState<{ data: ReviewData; news: News[]; had: boolean; keep: boolean } | null>(null);
  const sounds = useRef(new Map<string, Blob>()), parts = useRef<WordsPart[]>([]), engine = useRef<RecorderEngine | null>(null), turn = useRef(0), lock = useRef(false), live = useRef(true), before = useRef(0), since = useRef(0), latest = useRef(d); latest.current = d;
  useEffect(() => { live.current = true; return () => { live.current = false; turn.current++; engine.current?.cancel(); }; }, []);

  // Opened once its class is known: an unfinished review first, then what the outbox gave back, else a new one.
  useEffect(() => {
    if (d || !about || !memory.days || !world.ready) return; let mine = true;
    void queuedReview(owner, academy, about.session).then(back => {
      if (!mine || !live.current) return; const old = drafts.of(owner, academy); if (old) { sounds.current = old.sounds; setD(old.draft); setPage('draft'); return; }
      const row = ownRow(memory.rows, about.session); let fresh: ReviewDraft = { ...onSaved(newDraft(about), row), lines: waitingLines(row) };
      if (back?.state === 'refused') fresh = { ...fresh, step: 'review', mode: back.review.mode, aim: back.review.aim ?? null, pace: back.review.pace ?? null, lines: [...fresh.lines, ...back.lines.map(l => ({ id: l.id, section: l.section, student: l.student ?? null, text: l.body, quote: l.quote ?? null, from: null, at: l.at_seconds ?? null, source: l.source, on: true, edited: !!l.edited, guess: false, ask: [], unknown: false, said: null, key: null, activity: l.activity_key ? { key: l.activity_key, name: l.activity_name ?? '' } : null, worked: l.worked ?? null, skills: back.skills.filter(s => s.note === l.id).map(s => ({ skill: s.skill, value: s.value })), theme: null, safety: l.safety ?? null })), ...back.reflections.map(l => ({ id: l.id, section: 'you' as const, student: null, text: l.body, quote: l.quote ?? null, from: null, at: l.at_seconds ?? null, source: l.source, on: true, edited: false, guess: false, ask: [], unknown: false, said: null, key: null, activity: null, worked: null, skills: [], theme: l.theme ?? null, safety: null }))] };
      else if (ask.start === 'taps') fresh = { ...fresh, step: 'review', mode: 'taps' }; else if (ask.start === 'write') fresh = { ...fresh, step: 'write', mode: 'write' };
      else if (ask.start === 'prepare') { ask.sounds?.forEach(s => sounds.current.set(s.id, s.sound)); fresh = { ...fresh, mode: ask.sounds?.length ? (ask.sounds.some(s => s.fromFile) ? 'file' : 'voice') : 'write', step: ask.sounds?.length ? 'hear' : 'write', words: ask.words ?? '', sounds: (ask.sounds ?? []).map(({ id, seconds, fromFile }) => ({ id, seconds, fromFile })) }; }
      setD(fresh); if (back?.state === 'refused') setMessage(t('rev.changed')); if (ask.start === 'talk') void record(fresh); if (ask.start === 'prepare') void ready(fresh);
    });
    return () => { mine = false; };
  }, [d, about?.session, memory.days, world.ready]); // eslint-disable-line react-hooks/exhaustive-deps -- once, when the class is known

  const go = (next: ReviewDraft, to: Page = 'work') => { setD(next); setPage(to); setMessage(''); }, fail = (why: Problem | 'blocked') => { setTrouble(why); setPage('trouble'); };
  /* ---------- the microphone: each stretch between pauses is a sound of its own, so a pause never counts ---------- */
  const time = () => before.current + (since.current ? (Date.now() - since.current) / 1000 : 0);
  async function record(from: ReviewDraft, more = false) {
    if (asking) return; const mine = ++turn.current, e = engine.current = createWebEngine(); if (!e) return fail('blocked');
    if (!more) { from.sounds.forEach(s => sounds.current.delete(s.id)); from = { ...from, sounds: [], words: '', lines: from.lines.filter(l => l.waiting) }; }
    before.current = secondsOf(from); since.current = 0; setAsking(true);
    try { await e.start(() => { void halt(); }); } catch { if (live.current && mine === turn.current) { setAsking(false); setD(from); fail('blocked'); } return; }
    if (!live.current || mine !== turn.current) { e.cancel(); return; }
    since.current = Date.now(); setAsking(false); setElapsed(time()); setRunning(true); go({ ...from, mode: 'voice', step: 'hear' }, 'record');
  }
  /** Pause, stop, a call, or the three minutes: what was said so far is a sound on this phone. */
  async function halt(): Promise<ReviewDraft | null> {
    const e = engine.current, now = latest.current; if (!e || !now) return now; engine.current = null; setRunning(false); const length = Math.max(1, time() - before.current); since.current = 0;
    try { const a = await e.stop(), id = newId(); sounds.current.set(id, a.blob); const next = { ...now, sounds: [...now.sounds, { id, seconds: length, fromFile: false }] }; before.current = secondsOf(next); if (live.current) setD(next); latest.current = next; return next; } catch { before.current = secondsOf(now); return now; }
  }
  const stop = async () => { const next = await halt(); if (!live.current || !next) return; if (!next.sounds.length) { setD({ ...next, step: 'choose' }); fail('empty'); } else go(next); };
  useEffect(() => { if (!running) return; const timer = setInterval(() => { const s = time(); setElapsed(s); if (s >= MAX_VOICE_SECONDS) void stop(); }, 250); return () => clearInterval(timer); }, [running]); // eslint-disable-line react-hooks/exhaustive-deps -- the clock of one stretch

  const pick = () => {
    if (!d || typeof document === 'undefined') return; const box = document.createElement('input'); box.type = 'file'; box.accept = 'audio/*';
    box.onchange = () => { const f = box.files?.[0]; if (!f || !live.current) return; const id = newId(), uri = URL.createObjectURL(f), a = new Audio(uri), put = (seconds: number) => { URL.revokeObjectURL(uri); if (!live.current) return; sounds.current = new Map([[id, f]]); setAllowed(false); go({ ...d, mode: 'file', step: 'hear', words: '', lines: d.lines.filter(l => l.waiting), sounds: [{ id, seconds, fromFile: true }] }); }; a.onloadedmetadata = () => put(Number.isFinite(a.duration) ? Math.max(1, a.duration) : 1); a.onerror = () => put(1); };
    box.click();
  };
  /* ---------- prepare ---------- */
  const others = (from: ReviewDraft) => from.lines.filter(l => l.waiting || l.source === 'tapped' || l.source === 'added');
  async function ready(from: ReviewDraft) {
    const mine = ++turn.current, way = from.mode === 'write' ? 'wrote' as const : 'said' as const; setD(from); setPage('read');
    const r = await prepare({ academy, way, typed: from.words, facts, coach: coach.name, sounds: way === 'said' ? from.sounds.flatMap(s => { const sound = sounds.current.get(s.id); return sound ? [{ ...s, sound }] : []; }) : [] }, reviewServices);
    if (!live.current || mine !== turn.current) return; if ('problem' in r) return fail(r.problem);
    parts.current = []; go({ ...from, words: r.words, lines: [...r.lines, ...others(from)], offered: r.offered, ideas: {}, step: 'review' });
  }
  const again = async (words: string) => { if (!d) return; const mine = ++turn.current, from = d; setPage('read'); const r = await sorted({ academy, way: from.mode === 'write' ? 'wrote' : 'said', facts, coach: coach.name }, words, parts.current, reviewServices); if (live.current && mine === turn.current) go({ ...from, words, lines: [...r.lines, ...others(from)], offered: r.offered, ideas: {} }); };

  /* ---------- save ---------- */
  async function save() {
    if (!d || lock.current || questions(d) || !countKept(d, facts, t)) return; lock.current = true; setSaving(true); setMessage('');
    const data = toSave(d, facts, t), was = memory.days ?? [];
    try {
      await keepReview({ owner, academy, ...data }); await dropReview(owner, d.class.session).catch(() => undefined);
      const news = newAcross(was, classDays(withWaiting(memory.rows, [{ ...data, state: 'waiting' }], owner)), t);
      // The sound goes with the save. Kept only where the coach said so: that needs the phone's own store.
      sounds.current = new Map(); drafts.discard(); memoryChanged(); if (live.current) { setDone({ data, news, had: d.sounds.length > 0, keep: false }); setPage('kept'); }
    } catch (e) {
      const { code, hint } = e as { code?: string; hint?: string };
      if (staleCode(code) && (hint === 'changed' || hint === 'deleted')) {
        const row = hint === 'changed' ? ownRow(await loadClasses(academy, d.class.batch).catch(() => []), d.class.session) : null; if (!live.current) return;
        if (row?.review || hint === 'deleted') { setD(row?.review ? onSaved(d, row) : { ...d, id: newId(), base: 0, before: null }); setMessage(t('rev.changed')); memoryChanged(); } else setMessage(t('rev.not-saved'));
      } else if (live.current) setMessage(t('rev.not-saved'));
    } finally { lock.current = false; if (live.current) setSaving(false); }
  }

  /* ---------- leaving ---------- */
  const worth = !!d && (d.sounds.length > 0 || !!d.words.trim() || d.step === 'review'), later = () => { if (d) drafts.keep(owner, academy, d, sounds.current); onClose(); }, discard = () => { drafts.discard(); sounds.current = new Map(); void dropReview(owner, d?.class.session ?? '').catch(() => undefined); onClose(); };
  const close = () => {
    if (page === 'kept' || page === 'draft' || !d) return onClose(); if (page === 'leave') return setPage(d.step === 'hear' && engine.current ? 'record' : 'work'); if (page === 'read') { turn.current++; return setPage('work'); }
    if (page === 'record') { void halt().then(() => { if (live.current) setPage('leave'); }); return; } if (asking) { turn.current++; engine.current?.cancel(); setAsking(false); }
    if (!worth) return d.step === 'write' ? go({ ...d, step: 'choose' }) : onClose(); setPage('leave');
  };
  const goTo = (route: 'chist' | 'student' | 'teach' | 'plan' | 'feedback', params: Record<string, string> = {}) => { onClose(); shell.go(route, params); };

  if (about === null && !world.failed) return <CaptureSheet size="half" title={t('rev.review-class')} testID="v6-review-sheet" onClose={onClose}><Middle><Head>{t('rev.no-class')}</Head></Middle></CaptureSheet>;
  if (!d || !about) return <CaptureSheet size="half" title={t('rev.review-class')} step={0} testID="v6-review-sheet" onClose={onClose}>{world.failed || memory.failed ? <ErrorCard part onRetry={world.again} /> : <Loading />}</CaptureSheet>;
  const day = dayName(d.class.startsAt, timeZone), line = t('rev.class-day', { name: d.class.name, date: day }), sheet = { testID: 'v6-review-sheet', onClose: close, at: `${page} ${d.step}` }, wide = { stays: true, wide: true } as const;

  if (page === 'draft') return <CaptureSheet {...sheet} size="half" title={t('rev.unfinished')} foot={<><Btn {...wide} kind="main" title={t('rev.continue-draft')} onPress={() => setPage('work')} /><Btn wide kind="ghost" title={t('rev.discard-start-again')} onPress={() => { drafts.discard(); sounds.current = new Map(); setD(null); setPage('work'); }} /></>}><Middle><T size={40}>📝</T><Head>{t('review.class-date', { name: d.class.name, date: day })}</Head><Quiet center>{t('rev.draft-line')}</Quiet></Middle></CaptureSheet>;
  if (page === 'leave') { const rec = d.step === 'hear' && d.mode === 'voice'; return <CaptureSheet {...sheet} size="full" title={t(rec ? 'rev.stop-recording' : 'rev.keep-draft')} foot={<>{rec ? <><Btn {...wide} kind="main" title={t('rev.keep-recording')} onPress={() => { void record(d, true); }} /><Btn wide title={t('rev.stop-and-listen')} onPress={() => setPage('work')} /></> : <><Btn {...wide} kind="main" title={t('rev.finish-later')} onPress={later} /><Btn wide title={t('rev.keep-reviewing')} onPress={() => setPage('work')} /></>}<Btn wide kind="ghost" title={t('rev.discard')} onPress={discard} /></>}><Middle><T size={40}>{rec ? '⏸' : '📝'}</T><Head>{t(rec ? 'rev.recording-paused' : 'rev.nothing-saved')}</Head><Quiet center>{t(rec ? 'rev.only-on-phone' : 'rev.finish-later-line')}</Quiet></Middle></CaptureSheet>; }
  const write = () => go({ ...d, mode: 'write', step: 'write' }), taps = () => go({ ...d, mode: 'taps', step: 'review' });
  if (page === 'trouble') { const [icon, head, words] = TROUBLE[trouble], mic = trouble === 'blocked'; return <CaptureSheet {...sheet} size="full" title={t('rev.review-class')} step={0} foot={<><Btn {...wide} kind="main" title={t(mic ? 'rev.try-microphone' : 'rev.try-again')} onPress={() => { void (mic || !d.sounds.length && d.mode !== 'write' ? record(d) : ready(d)); }} /><Btn wide title={t('rev.write-instead')} onPress={write} />{mic ? <Btn wide title={t('rev.use-taps')} onPress={taps} /> : <Btn wide kind="ghost" title={t('rev.back-to-words')} onPress={() => setPage('work')} />}</>}><View role="alert" style={{ flexGrow: 1 }}><Middle><T size={44}>{icon}</T><Head>{t(head)}</Head><Quiet center>{t(words)}</Quiet></Middle></View></CaptureSheet>; }
  if (page === 'record') return <CaptureSheet {...sheet} size="half" title={t('rev.how-did-it-go')} step={0} controls foot={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><Btn title={t(running ? 'rev.pause' : 'rev.resume')} onPress={() => { void (running ? halt() : record(d, true)); }} style={{ flex: 1 }} /><RoundControl kind="stop" turning={running ? 'fast' : 'off'} label={t('rev.stop-and-listen')} onPress={() => { void stop(); }} /><Btn kind="ghost" title={t('rev.start-again')} onPress={() => { engine.current?.cancel(); setRunning(false); void record(d); }} style={{ flex: 1 }} /></View>}>
    <Middle><View role="status" style={{ borderRadius: 99, paddingVertical: 6, paddingHorizontal: 13, backgroundColor: running ? c.bad : c.aim }}><T size={12.5} weight={700} color={running ? c.stop : c.muted}>{t(running ? 'rev.recording-on-phone' : 'rev.paused')}</T></View><T role="timer" size={44} weight={800} line={1.2} track={-0.03} style={{ fontVariant: ['tabular-nums'] }}>{clock(Math.min(elapsed, MAX_VOICE_SECONDS))}</T>
      <View aria-hidden style={{ width: '100%', maxWidth: 260, height: 6, borderRadius: 6, backgroundColor: c.source }}><View style={{ width: `${Math.min(100, elapsed / MAX_VOICE_SECONDS * 100)}%`, height: '100%', borderRadius: 6, backgroundColor: c.main }} /></View><Quiet center>{t('rev.stops-at')}</Quiet>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>{(['rev.hint-class', 'rev.hint-child', 'rev.hint-you'] as const).map(k => <View key={k} style={{ borderWidth: 1, borderColor: c.line, borderRadius: 99, paddingVertical: 5, paddingHorizontal: 11 }}><T size={12.5} color={c.muted}>{t(k)}</T></View>)}</View></Middle></CaptureSheet>;
  if (page === 'read') return <CaptureSheet {...sheet} size="full" title={t('rev.preparing')} step={1}><View role="status" style={{ flexGrow: 1 }}><Middle><T size={44}>✨</T>{([d.mode === 'write' ? 'rev.step-read' : 'rev.step-hear', 'rev.step-names', 'rev.step-sort'] as const).map(k => <Quiet key={k}>{t(k)}</Quiet>)}</Middle></View></CaptureSheet>;
  if (page === 'kept' && done) {
    const { data } = done, by = new Map<string, number>(); data.lines.forEach(l => { if (l.student) by.set(l.student, (by.get(l.student) ?? 0) + 1); }); const cls = data.lines.filter(l => l.section === 'class').length, nx = data.lines.filter(l => l.section === 'next').length, y = data.reflections.length, aim = data.review.aim, first = [...by.keys()].find(id => data.lines.some(l => l.student === id && !l.safety));
    const to = (icon: string, title: string, sub: string, onPress: () => void) => <ListRow key={title} lead={<Mark tone="number">{icon}</Mark>} title={title} sub={sub} right="›" onPress={onPress} />;
    return <CaptureSheet {...sheet} size="full" title={t('rev.saved')} step={2} foot={<><Btn {...wide} kind="main" title={t('rev.done')} onPress={onClose} />{!!first && <Btn wide kind="ghost" title={t('rev.write-to-parent')} onPress={() => goTo('feedback', { student: first, review: d.class.session })} />}</>}>
      <View style={{ alignItems: 'center', paddingTop: 12, paddingBottom: 6 }}><View aria-hidden style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: c.good, alignItems: 'center', justifyContent: 'center' }}><T size={30} weight={800} color={c.onGood}>✓</T></View><View style={{ marginTop: 10 }}><Head>{t('rev.done-coach', { name: coach.name })}</Head></View><Quiet>{line}</Quiet></View>
      {done.news.length > 0 && <View style={{ borderRadius: 18, backgroundColor: c.field, paddingVertical: 12, paddingHorizontal: 14 }}><Label>{t('rev.new-across')}</Label>{done.news.map(n => <T key={n.about + n.line} size={13.5} line={1.5} style={{ marginTop: 4 }}>{t('rev.news', { about: n.about, line: n.line })}</T>)}</View>}
      {to('📅', t('rev.went-class'), aim ? t('rev.went-aim', { notes: countNotes(cls, t), aim: t(aim === 'yes' ? 'rev.aim-reached' : aim === 'part' ? 'rev.aim-part' : 'rev.aim-no') }) : countNotes(cls, t), () => goTo('chist', { batch: d.class.batch }))}
      {[...by].map(([id, n]) => { const name = data.shown.children[id] ?? ''; return to([...name][0] ?? '', name, t('rev.added-to-page', { count: n, name: name.split(' ')[0] }), () => goTo('student', { student: id })); })}
      {y > 0 && to('🌱', t('rev.went-teach'), y === 1 ? t('rev.reflection') : t('rev.reflections', { count: y }), () => goTo('teach'))}{nx > 0 && to('🗓', t('rev.went-plan'), nx === 1 ? t('rev.idea-added') : t('rev.ideas-added', { count: nx }), () => goTo('plan'))}
      <Quiet style={{ marginTop: 10 }}>{t(done.had ? 'rev.recording-deleted' : 'rev.nothing-else')}</Quiet></CaptureSheet>;
  }
  if (d.step === 'write') { const some = !!d.words.trim(); return <CaptureSheet {...sheet} size="full" title={t('rev.write-a-few-words')} step={0} foot={<><Btn {...wide} kind="main" title={t('rev.prepare')} disabled={!some} onPress={() => { void ready(d); }} /><Btn wide kind="ghost" title={t('rev.save-as-they-are')} disabled={!some} onPress={() => { const text = d.words.trim(), bits = text.match(/[\s\S]{1,480}(?:\s|$)|[\s\S]{1,480}/g) ?? [text]; go({ ...d, words: '', step: 'review', lines: [...bits.map(b => ({ id: newId(), section: 'class' as const, student: null, text: b.trim(), quote: null, from: null, at: null, source: 'added' as const, on: true, edited: false, guess: false, ask: [], unknown: false, said: null, key: null, activity: null, worked: null, skills: [], theme: null, safety: safetyOfText(b) })), ...others(d)] }); }} /></>}>
    <Quiet>{line}</Quiet><View style={{ marginVertical: 10 }}><FieldBox multiline numberOfLines={8} label={t('rev.your-words')} placeholder={t('rev.placeholder')} maxLength={2000} value={d.words} onChangeText={words => setD({ ...d, words })} /></View><Told words={t('rev.words-go')} /></CaptureSheet>; }
  if (d.step === 'hear') { const file = d.mode === 'file'; return <CaptureSheet {...sheet} size="full" title={t('rev.listen-back')} step={0} foot={<><Btn {...wide} kind="main" title={t('rev.prepare')} disabled={(file && !allowed) || !d.sounds.length} onPress={() => { void ready(d); }} /><Btn wide kind="ghost" title={t('rev.write-myself')} onPress={write} /></>}>
    <Middle><Head>{file ? t('rev.your-recording') : t('rev.recorded', { time: clock(secondsOf(d)) })}</Head>{d.sounds.map(s => <SoundBar key={s.id} sound={sounds.current.get(s.id) ?? null} seconds={s.seconds} />)}
      {file ? <Tap role="checkbox" aria-checked={allowed} reach={NO_REACH} onPress={() => setAllowed(!allowed)} style={{ flexDirection: 'row', gap: 10, minHeight: 44 }}><View aria-hidden style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: allowed ? c.main : c.muted, backgroundColor: allowed ? c.main : 'transparent', alignItems: 'center', justifyContent: 'center' }}><T size={13} weight={800} color={c.onMain}>{allowed ? '✓' : ''}</T></View><T size={13} style={{ flex: 1 }}>{t('rev.permission')}</T></Tap>
        : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>{secondsOf(d) < MAX_VOICE_SECONDS && <Btn small title={t('rev.add-more')} onPress={() => { void record(d, true); }} />}<Btn small kind="ghost" title={t('rev.record-again')} onPress={() => { void record(d); }} /></View>}</Middle><Told words={t('rev.sound-goes')} /></CaptureSheet>; }
  if (d.step === 'review') { const q = questions(d), n = countKept(d, facts, t); return <CaptureSheet {...sheet} size="full" title={t('rev.check')} step={1} message={message || undefined} foot={<>
    {/* "Keep on phone" comes with the phone's own store (lane D): until then a sound is always deleted. */}{d.sounds.length > 0 && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Quiet style={{ flex: 1 }}>{t('rev.recording')}</Quiet><Chip title={t('rev.delete-on-save')} on /></View>}
    {editing ? <Quiet center>{t('rev.tap-done')}</Quiet> : <><Btn {...wide} kind="main" disabled={saving || !!q || !n} title={q ? (q === 1 ? t('rev.answer-one') : t('rev.answer-many', { count: q })) : !n ? t('rev.nothing-yet') : n === 1 ? t('rev.save-one') : t('rev.save-many', { count: n })} onPress={() => { void save(); }} /><Quiet center>{t('rev.only-ticked')}</Quiet></>}</>}>
    <CheckLines draft={d} facts={facts} away={world.away} editing={editing} onEditing={setEditing} onChange={setD} onSortAgain={words => { void again(words); }} /></CaptureSheet>; }
  const waits = ownRow(memory.rows, d.class.session), moments = waits && !waits.review ? waits.notes : [];
  return <CaptureSheet {...sheet} size="half" title={t('rev.how-did-it-go')} step={0} foot={<Quiet center>{t('rev.stays-here')}</Quiet>}>
    <Quiet>{t('rev.class-line', { name: d.class.name, date: day, time: classTime(d.class.startsAt, d.class.endsAt, timeZone) })}</Quiet><Middle><RoundControl kind="record" size={104} label={t('rev.start-recording')} disabled={asking} onPress={() => { void record(d); }} /><Head>{t(asking ? 'rev.waiting-microphone' : 'rev.tap-and-talk')}</Head><Quiet center>{`${t('rev.plenty')}\n${t('rev.plenty-about')}`}</Quiet></Middle>
    {moments.length > 0 && <View style={{ borderRadius: 18, backgroundColor: c.field, paddingVertical: 12, paddingHorizontal: 14, marginBottom: 10 }}><Label>{t('rev.kept-during-class')}</Label>{moments.map(m => <Quiet key={m.id} style={{ marginTop: 4 }}>{m.body}</Quiet>)}</View>}
    <View style={{ flexDirection: 'row', gap: 7 }}>{([['⌨', 'rev.write', write], ['👆', 'rev.taps', taps], ['📷', 'rev.photo', () => shell.record({ way: 'photo', class: { sessionId: d.class.session, batchId: d.class.batch }, back: () => shell.review({ class: { sessionId: d.class.session, batchId: d.class.batch } }) })], ['⤴', 'rev.upload', pick]] as const).map(([icon, name, onPress]) => <Tap key={name} reach={NO_REACH} accessibilityLabel={t(name)} onPress={onPress} style={{ flex: 1, alignItems: 'center', gap: 5, paddingVertical: 11, paddingHorizontal: 3, borderRadius: 16, backgroundColor: c.field }}><T size={20} line={1.2}>{icon}</T><T size={12} weight={600} line={1.2}>{t(name)}</T></Tap>)}</View></CaptureSheet>;
}
/** What happens with it, said before the tap (V6-R-79). */
function Told({ words }: { words: string }) { const { c, t } = useLook(); return <View style={{ borderRadius: 18, backgroundColor: c.field, paddingVertical: 12, paddingHorizontal: 14 }}><T weight={700}>{t('rev.if-prepare')}</T><Quiet size={12.5} style={{ marginTop: 4 }}>{words}</Quiet></View>; }
