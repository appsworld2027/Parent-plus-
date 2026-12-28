// Check and choose (V6.6-CHG-34, V6-SHT-13 to 19): what a recording is for, who can be seen, what happened, and Save. Nothing is saved before Save, and Save says what is missing.
// It reads and sends nothing by itself: CheckStep.tsx gives it the class, the parents' answers and the services.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, TextInput, View } from 'react-native';
import type { AppTextKey, Words as Say } from '../../../library';
import { v6Date } from '../../../ui/v6/dates';
import { Btn, Chip, FieldBox, T } from '../../../ui/v6/kit';
import { useLook } from '../../../ui/v6/look';
import { Chips, Quiet } from '../../../ui/v6/parts';
import { firstName, type KnownChild } from '../../memory/names';
import type { CaptureData } from '../../outbox/capture';
import type { ReviewAsk } from '../../shell/sheets';
import { newId } from '../../students/newId';
import { CaptureSheet, FilmBox, SoundBar, SwitchRow } from '../parts';
import { SavedView } from './SavedView';
import { download } from './download';
import { asksHeard, canReview, choosePurpose, keepsSound, missing, nameOf, purposesFor, refusedFor, saveRequest, showsSkills, tapSkill, toggleNone, toggleWho, useSaid, visible, wordsAlone } from './model';
import { showGuess, useLookFirst, useSeen } from '../../review/inSight';
import { wakeServices } from '../../review/quiet';
import { changePoint, cyclePointSkill, notThisChild, putNotes, writeNotes, type NotesIO } from './notes';
import { AiButton, AiCard, Box, ChoiceRow, Confirm, Heading, LinkProgress, Points, SkillChips, Warn, Words, type AiState } from './parts';
import type { Later, Problem, Saved } from './save';
import type { Agreement, Around, CheckValues, Taken } from './types';

/** Lane G's part of this step: the box "Share a picture with parents", what it still asks for, and its line under Saved. `film`: the video as it stands on the screen. */
export type SharePart = {
  Box: React.ComponentType<{ taken: Taken; values: CheckValues; around: Around; film: () => HTMLVideoElement | null; onChange: (share: unknown) => void }>;
  missing: (share: unknown, values: CheckValues, around: Around) => AppTextKey | null; /** After the words were saved. */ send: (capture: string, share: unknown, values: CheckValues, around: Around) => Promise<void>; Line: React.ComponentType<{ share: unknown; values: CheckValues; around: Around }>;
  /** Who gets it: "Aarav’s parent". */ to: (values: CheckValues, around: Around, t: Say) => string;
};
export type CheckViewProps = {
  taken: Taken; around: Around; values: CheckValues; onValues: (v: CheckValues) => void;
  agreement: (student: string) => Agreement; /** The parent agreed to AI notes. */ aiAgreed: (student: string) => boolean; /** The class is still being read behind the page: Save waits for it. */ settling?: boolean; everyone: readonly KnownChild[]; academy: string; timezone: string; course: { subject: string; theme: string; coach: string };
  save: (data: CaptureData, sound: Blob | null, name?: string) => Promise<Saved | Problem>; /** null: there is no AI here. */ notes: NotesIO | null; share?: SharePart | null; /** The picture of this recording is with the parent now. */ pictureShared?: 'shared' | 'unknown'; /** The words waited, and this became of them. */ later?: Later | null; /** What the memory says of this child and these skills now, after the save. */ progress?: (child: string, skills: string[]) => React.ReactNode;
  /** The words are saved, or wait on this phone: the unfinished draft can go. Before the page Saved. */ onSaved?: () => void; /** Why the recording ended by itself, said once at the start. */ notice?: string;
  /** Lets go of the video, photo and sound in memory. */ onForget: () => void; onDiscard: () => void; onAgain: () => void; onChangeWay: () => void; onClose: () => void; onReview: (ask: ReviewAsk) => void; onDone: (capture: string) => void; onSee: (capture: string) => void;
};
/** Only of one child, and only when a skill was noted with this very recording. */
const progressOf = (d: CaptureData, show: CheckViewProps['progress']) => { const of = [...new Set(d.lines.filter(l => l.student && d.skills.some(s => s.note === l.id)).map(l => l.student!))]; return show && of.length === 1 && (d.capture.students ?? []).length === 1 ? show(of[0], d.skills.map(s => s.skill)) : undefined; };
const WEB = Platform.OS === 'web', SAY_MS = 6000;
export function CheckView(p: CheckViewProps) {
  const { t, c } = useLook(), { around, values: v, onValues } = p, [denied, setDenied] = /* What the server said at Save counts more than what was read before. */ useState<Record<string, Agreement>>({}), agreement = (id: string) => denied[id] ?? p.agreement(id), [onlyWords, setOnlyWords] = useState(false), saving = useRef(false);
  const taken = useMemo<Taken>(() => (onlyWords ? { ...p.taken, mode: 'text', blob: null, uri: null, sound: null, seconds: null, fromFile: false, fileName: undefined } : p.taken), [p.taken, onlyWords]);
  const now = useRef(v); now.current = v; const put = (change: (v: CheckValues) => CheckValues) => { if (saving.current) return; now.current = change(now.current); onValues(now.current); }, set = (more: Partial<CheckValues>) => put(x => ({ ...x, ...more }));
  const [ai, setAi] = useState<AiState>(v.aiWords ? { at: 'done' } : { at: 'ask' }), [seen, setSeen] = useState(false), [ended, setEnded] = useState(false), [changing, setChanging] = useState<string | null>(null), [seek, setSeek] = useState<{ at: number } | null>(null);
  const [busy, setBusy] = useState(false), [problem, setProblem] = useState<AppTextKey | null>(null), [note, setNote] = useState(p.notice ?? ''), [done, setDone] = useState<{ data: CaptureData; saved: Saved; ai: boolean; sent: { part: SharePart; share: unknown; values: CheckValues } | null } | null>(null), asking = useRef<AbortController | null>(null), live = useRef(true), box = useRef<React.ComponentRef<typeof View>>(null), all = useRef<React.ComponentRef<typeof View>>(null), wordsBox = useRef<React.ComponentRef<typeof TextInput>>(null);
  useEffect(() => { live.current = true; return () => { live.current = false; asking.current?.abort(); }; }, []);
  useEffect(() => { if (!problem) return; const timer = setTimeout(() => setProblem(null), SAY_MS); return () => clearTimeout(timer); }, [problem]);
  useEffect(() => { if (!note) return; const timer = setTimeout(() => setNote(''), SAY_MS); return () => clearTimeout(timer); }, [note]);
  // While it saves nothing else works: what goes is what the coach sees, and the recording is not thrown away or taken again under it.
  useEffect(() => { if (WEB) (all.current as unknown as HTMLElement | null)?.toggleAttribute('inert', busy); }, [busy]);
  // Playing again takes the button off the video, as in V6.
  const film = () => (WEB ? (box.current as unknown as HTMLElement | null)?.querySelector('video') ?? null : null);
  useEffect(() => { const e = WEB ? box.current as unknown as HTMLElement | null : null, play = () => setEnded(false); e?.addEventListener?.('play', play, true); return () => e?.removeEventListener?.('play', play, true); }, [taken.uri]);

  const sees = visible(taken), video = taken.mode === 'video' && sees, review = v.purpose === 'review', refused = refusedFor(v, taken, agreement), stays = keepsSound(v, taken), names = (ids: readonly string[]) => ids.map(id => around.kids.find(k => k.id === id)?.shown ?? '').filter(Boolean).join(', ');
  const share = p.share && sees && !refused.length ? p.share : null, why = missing(v, taken, around, { writing: ai.at === 'run', changing: !!changing && v.points.some(x => x.id === changing), agreement, share: share && v.share ? share.missing(v.share, v, around) : null }) ?? (p.settling ? 'check.finding-class' as const : null), /** A tap on Save brings the empty box, which may be out of sight above. */ asksWords = why === 'check.why-words', unsaid = refused.some(id => agreement(id) === 'asking');

  async function fill() {
    if (!p.notes || !taken.uri || asking.current) return; if (ai.at === 'fail') wakeServices(); /* the coach tries again */ const stop = asking.current = new AbortController(), a = around, at = now.current; film()?.pause(); setEnded(false); setAi({ at: 'run', step: 0 });
    const end = await writeNotes({ video: taken.uri, sound: taken.sound, seconds: taken.seconds ?? 0, academy: p.academy, who: at.who.map(id => ({ id, agreed: p.aiAgreed(id) })), none: at.none, said: at.said, wrote: at.words, subject: p.course.subject, theme: p.course.theme, activity: at.activity, skills: a.skills, children: a.kids.map(k => ({ id: k.id, names: [k.name] })), others: p.course.coach ? [p.course.coach] : [] },
      p.notes, stop.signal, step => { if (live.current && asking.current === stop) setAi({ at: 'run', step }); });
    if (!live.current || asking.current !== stop) return; asking.current = null; if (!end) { setAi({ at: 'ask' }); return; }
    if (end.said) put(x => ({ ...x, said: x.said.trim() || end.said! }));
    if ('problem' in end) { setAi({ at: 'fail', problem: end.problem, names: names(end.ids ?? now.current.who) }); return; }
    put(x => putNotes(x, end.answer, taken.seconds ?? 0, newId)); setAi({ at: 'done' });
  }
  const stop = () => { asking.current?.abort(); asking.current = null; setAi({ at: 'ask' }); };
  const leave = (then: () => void) => () => { if (saving.current) return; stop(); then(); };
  /** A child is chosen or taken away while AI writes: what it was asked is no longer true. */
  const about = (change: (v: CheckValues) => CheckValues) => { if (asking.current) stop(); put(change); };
  const wordsOnly = () => { if (saving.current) return; stop(); setOnlyWords(true); put(wordsAlone); p.onForget(); };
  // A point on a guessed child is saved only when its mark was in sight, as in the class review. "Keep" and "My teaching" name no child.
  const guesses = v.purpose === 'keep' || v.purpose === 'me' || review ? [] : v.points.filter(q => q.guess && q.on && !!q.student), lookFirst = useLookFirst(), sawGuess = (ids: ReadonlySet<string>) => put(x => ({ ...x, points: x.points.map(q => (ids.has(q.id) ? { ...q, seen: true } : q)) })); useSeen(guesses, sawGuess);
  const toWords = () => { const e = wordsBox.current as unknown as HTMLElement | null; if (WEB) { e?.focus({ preventScroll: true }); e?.scrollIntoView?.({ block: 'center' }); } else wordsBox.current?.focus(); };
  const press = () => { if (!saving.current && asksWords) { toWords(); return; } if (saving.current || why) return; if (lookFirst(guesses, id => { sawGuess(new Set([id])); showGuess(id, `v6-point-${id}`); })) void save(); };
  async function save() {
    if (saving.current || why) return;
    if (review) { stop(); p.onReview({ ...(around.class && { class: { sessionId: around.class.sessionId, batchId: around.class.batchId } }), start: 'prepare', words: v.words.trim(), sounds: taken.sound ? [{ id: taken.id, sound: taken.sound, seconds: Math.floor(taken.seconds ?? 0), fromFile: taken.fromFile }] : [] }); return; }
    saving.current = true; setBusy(true); setProblem(null); const alone = sees ? wordsAlone(v) : null, data: CaptureData = { ...saveRequest(v, taken, around, { academy: p.academy, t, everyone: p.everyone, newId }), shown: { ...(alone && { mine: { id: newId(), words: alone.words.trim(), title: nameOf(alone, { ...taken, mode: 'text' }, around, t) } }), batch: v.purpose === 'keep' ? null : around.class?.batchId ?? null, className: v.purpose === 'keep' ? null : around.class?.name ?? null, startsAt: v.purpose === 'keep' ? null : around.class?.startsAt ?? null, children: Object.fromEntries(around.kids.filter(k => v.who.includes(k.id)).map(k => [k.id, k.name])), at: new Date().toISOString() } };
    const end = await p.save(data, stays ? taken.sound : null, taken.fileName).catch((): Problem => ({ problem: 'check.not-saved' }));
    if ('problem' in end) { saving.current = false; if (live.current) { setBusy(false); setProblem(end.problem); if (sees && end.problem === 'check.not-saved-agreement') setDenied(was => ({ ...was, ...Object.fromEntries(end.who ? [[end.who, 'no']] : v.who.map(id => [id, 'unknown'])) })); } return; }
    // What goes is what Saved speaks of, whatever the box lets go of meanwhile.
    const sent = share && v.share ? { part: share, share: v.share, values: v } : null; if (sent) await sent.part.send(taken.id, sent.share, v, around).catch(() => undefined);
    saving.current = false; p.onSaved?.(); if (sees) p.onForget(); if (live.current) { setBusy(false); setDone({ data, saved: end, ai: !!data.capture.with_ai, sent }); }
  }
  const original = (taken.mode === 'audio' || taken.mode === 'file') && taken.blob ? () => download(taken.blob!, taken.fileName ?? nameOf(v, taken, around, t)) : undefined;
  if (done) { const finish = (then: (id: string) => void) => () => { if (!sees) p.onForget(); then(taken.id); }; return <SavedView data={done.data} saved={(done.saved.how === 'kept' && p.later) || done.saved} ai={done.ai} timezone={p.timezone} names={v.who.map(id => around.kids.find(k => k.id === id)?.shown ?? '').filter(Boolean)} onDownload={original} onDone={finish(p.onDone)} onSee={finish(p.onSee)} shared={done.sent ? <done.sent.part.Line share={done.sent.share} values={done.sent.values} around={around} /> : undefined} pictureShared={p.pictureShared} progress={progressOf(done.data, p.progress)} />; }

  const again = t(taken.fromFile ? 'check.choose-another' : taken.mode === 'photo' ? 'check.take-again' : 'check.record-again'), one = v.who.length === 1 ? around.kids.find(k => k.id === v.who[0]) : null, gallery = taken.fromFile ? ` ${t('check.gallery')}` : '';
  const purposes = purposesFor(around).map(id => ({ id, name: t(`check.${id}`) })), chosen = (id: string) => v.purpose === id || (id === 'class' && review);
  return <CaptureSheet size="full" title={t('check.title')} step={1} testID="v6-check" onClose={leave(p.onClose)} message={problem ? t(problem) : note || undefined}
    foot={<><View accessibilityLiveRegion="polite"><Btn kind="main" wide stays disabled={(!!why && !asksWords) || busy} style={asksWords && !busy && { opacity: 0.4 } /* as V6 draws it: it cannot save yet */} title={t(busy ? 'check.saving' : why ?? (review ? 'check.prepare' : share && v.share ? 'picture.save-and-share' : 'check.save'))} onPress={press} /></View><Quiet center>{share && v.share ? t('picture.only-these-go-to', { who: share.to(v, around, t) }) : t('check.nothing-to-parents')}</Quiet></>}>
    <View ref={all} pointerEvents={busy ? 'none' : 'auto'}>{taken.lost ? <Warn>{t('check.lost')}</Warn> : sees && taken.uri ? <View ref={box}><FilmBox kind={video ? 'video' : 'photo'} uri={taken.uri} seconds={taken.seconds ?? 0} onDiscard={leave(p.onDiscard)} again={again} onAgain={leave(p.onAgain)} seek={seek} onEnded={() => { setSeen(true); setEnded(true); }}>{video && ended && !!p.notes && !p.settling && !refused.length && ai.at !== 'done' && ai.at !== 'run' && <AiButton onPress={() => { void fill(); }} />}</FilmBox></View>
      : taken.mode === 'audio' ? <SoundBar sound={taken.blob} seconds={taken.seconds ?? 0} /> : taken.mode === 'file' ? <FileBox name={taken.fileName ?? t('check.your-file')} /> : null}
    {taken.fromFile && !!taken.fileName && taken.mode !== 'file' && <Quiet size={12} style={{ marginTop: 4 }}>{taken.fileName}</Quiet>}
    <Heading>{t('check.what-for')}</Heading>
    <ChoiceRow items={purposes} label={t('check.what-for')} on={chosen} onPick={id => put(x => choosePurpose(x, id, taken, around))} />
    {around.unread && <Quiet style={{ marginTop: 6 }}>{t('check.class-unread')}</Quiet>}
    {around.class && (chosen('class') || v.purpose === 'student') ? <Quiet style={{ marginTop: 6 }}>{`${around.class.name}, ${v6Date(around.class.startsAt, { timeZone: p.timezone, year: false })}`}</Quiet> : v.purpose === 'keep' && <Quiet style={{ marginTop: 6 }}>{t('check.others-line')}</Quiet>}
    {chosen('class') && canReview(taken, around) && <Box><SwitchRow title={t('check.make-review')} sub={t('check.make-review-sub')} on={review} onChange={on => set({ purpose: on ? 'review' : 'class' })} /></Box>}
    {(v.purpose === 'class' || v.purpose === 'student') && around.class && around.activities.length > 0 && <><Quiet style={{ marginTop: 14 }}>{t('check.which-activity')}</Quiet><ChoiceRow items={around.activities.map(a => ({ id: a.key, name: a.name }))} label={t('check.which-activity')} on={id => v.activity?.key === id} onPick={id => set({ activity: v.activity?.key === id ? null : around.activities.find(a => a.key === id) ?? null })} /></>}
    {(v.purpose === 'student' || sees) && <><Quiet style={{ marginTop: 14 }}>{t(!sees ? 'check.who-about' : v.purpose === 'student' ? 'check.who-seen-or-about' : 'check.who-seen')}</Quiet><Chips>{around.kids.map(k => <Chip key={k.id} title={k.shown} on={v.who.includes(k.id)} onPress={() => about(x => toggleWho(x, k.id))} />)}{sees && v.purpose !== 'student' && <Chip title={t('check.no-child')} on={v.none} onPress={() => about(toggleNone)} />}</Chips></>}
    {refused.length > 0 && !unsaid && <Warn alert action={t('check.only-my-words')} onPress={wordsOnly}>{t(refused.some(id => agreement(id) === 'no') ? 'check.not-agreed-photo' : 'check.not-known-photo', { names: names(refused.some(id => agreement(id) === 'no') ? refused.filter(id => agreement(id) === 'no') : refused) })}</Warn>}
    {video && !!p.notes && !refused.length && ((seen && !p.settling) || ai.at !== 'ask') && <AiCard state={ai} onStart={() => { void fill(); }} onStop={stop} />}
    {taken.mode === 'video' && <><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 14 }}><Quiet style={{ flex: 1 }}>{t('check.what-said')}</Quiet>{!!v.said.trim() && <Btn small kind="ghost" title={t('check.use-as-notes')} onPress={() => put(useSaid)} />}</View><View style={{ marginTop: 4 }}><Words label={t('check.what-said')} lines={3} maxLength={3000} placeholder={t('check.what-said-hint')} value={v.said} onChangeText={said => set({ said })} /></View></>}
    <Quiet style={{ marginTop: 14 }}>{t(review ? 'check.your-words' : v.purpose === 'keep' && stays ? 'check.what-happened-optional' : 'check.what-happened')}</Quiet>
    <View style={{ marginTop: 4 }}><Words label={t(review ? 'check.your-words' : 'check.what-happened')} ref={wordsBox} lines={v.aiWords ? 6 : review || taken.mode === 'text' ? 5 : 3} maxLength={3000} placeholder={t(v.purpose === 'student' ? 'check.words-hint-student' : 'check.words-hint')} value={v.words} onChangeText={words => set({ words })} /></View>
    <Points points={v.points} kids={around.kids} onNotThem={id => put(x => ({ ...x, points: notThisChild(x.points, id) }))} changing={changing} onChanging={setChanging} onKeep={id => put(x => ({ ...x, points: x.points.map(q => (q.id === id ? { ...q, on: !q.on } : q)) }))} onText={(id, body) => { put(x => ({ ...x, points: changePoint(x.points, id, body) })); setChanging(null); }} onRemove={id => { put(x => ({ ...x, points: x.points.filter(q => q.id !== id) })); setChanging(null); }} onSkill={(id, skill) => put(x => ({ ...x, points: cyclePointSkill(x.points, id, skill) }))}
      onShow={at => { setSeek({ at }); (box.current as unknown as HTMLElement | null)?.scrollIntoView?.({ block: 'start' }); }} />
    <LinkProgress v={v} kids={around.kids} onChange={progress => set({ progress })} />
    {!review && one && showsSkills(v, around) && <><Quiet style={{ marginTop: 14 }}>{t('check.showed', { name: firstName(one.name) })}</Quiet><SkillChips skills={around.skills} chosen={v.skills} onTap={s => put(x => ({ ...x, skills: tapSkill(x.skills, s) }))} /><Quiet size={12} style={{ marginTop: 4 }}>{t('check.showed-help')}</Quiet></>}
    {share && <share.Box taken={taken} values={v} around={around} film={film} onChange={s => { now.current = { ...now.current, share: s }; onValues(now.current); }} />}
    {review ? <Box><T weight={700}>{t('check.review-if')}</T><T size={12.5} line={1.45} color={c.muted} style={{ marginTop: 4 }}>{t(taken.sound ? 'check.review-what' : 'check.review-what-words')}</T></Box> : <>
      <Quiet style={{ marginTop: 12 }}>{t('check.title-optional')}</Quiet><View style={{ marginTop: 4 }}><FieldBox label={t('check.title-optional')} showLabel={false} maxLength={80} placeholder={nameOf({ ...v, title: '' }, taken, around, t)} value={v.title} onChangeText={title => set({ title })} /></View>
      {taken.mode !== 'text' && !taken.lost && !refused.length && <Box top={12}>{taken.mode === 'photo' ? <Quiet size={12}>{t(v.share ? 'check.photo-goes-shared' : 'check.photo-goes') + gallery}</Quiet> : !taken.sound ? <Quiet size={12}>{t(video ? 'check.video-goes' : 'check.no-original-line') + gallery}</Quiet> : <SwitchRow title={t(video ? 'check.keep-sound' : 'check.keep-original')} sub={t(video ? 'check.keep-sound-sub' : 'check.keep-original-sub') + (video ? gallery : '')} on={stays} onChange={keep => set({ keep })} />}
        {asksHeard(v, taken) && <Confirm on={v.agreed} onChange={agreed => set({ agreed })}>{t('check.agreed')}</Confirm>}</Box>}</>}
    {sees ? <View pointerEvents="none" style={{ height: 12 }} /> : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>{original && <Btn small kind="ghost" title={t('check.download')} onPress={original} />}<Btn small kind="ghost" title={taken.mode === 'text' || taken.lost ? t('check.record-instead') : again} onPress={leave(p.onChangeWay)} /></View>}</View>
  </CaptureSheet>;
}
function FileBox({ name }: { name: string }) { const { c } = useLook(); return <View style={{ width: '100%', minHeight: 72, borderRadius: 12, padding: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: c.fileBox }}><T size={12} line={1.3} style={{ textAlign: 'center' }}>{`📄 ${name}`}</T></View>; }
