// The class review (V6.6-CHG-36), opened with `useShell().review(ask)`: Capture (Talk.tsx), Review (CheckLines.tsx) and Keep (Saved.tsx). What happens is in work.ts.
import React, { useState } from 'react';
import { View } from 'react-native';
import { Btn, T, Tap } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Label, Quiet } from '../../ui/v6/parts';
import { ErrorCard, Loading } from '../../ui/v6/states';
import type { ClassMemoryRow } from '../../contracts/classReview';
import { aimWords } from '../memory/parts';
import { CaptureSheet, Head, Middle, Opened, useOpened } from '../record/parts';
import type { ReviewSheetProps } from '../shell/sheets';
import { FoundDraft, Leaving, WIDE, type PageProps } from './Asked';
import { CheckLines, openGuesses } from './CheckLines';
import { countKept, questions } from './draft';
import { useLookFirst } from './inSight';
import { Saved } from './Saved';
import { Choose, Listening, Preparing, Recording, Trouble, Writing } from './Talk';
import { useWork } from './work';
import type { None } from './none';
import { useShell } from '../shell/context';

const PAGES = { draft: FoundDraft, leave: Leaving, trouble: Trouble, record: Recording, read: Preparing, kept: Saved } as const, STEPS = { choose: Choose, hear: Listening, write: Writing, review: Check } as const;
/** It comes up once: the pages after the first stand still. */
export function ReviewSheet(props: ReviewSheetProps) { return <Opened.Provider value={useOpened()}><Pages {...props} /></Opened.Provider>; }
function Pages(props: ReviewSheetProps) {
  const work = useWork(props), { t, world, d, page } = work, { about } = world, frame = { title: t('rev.review-class'), testID: 'v6-review-sheet', onClose: props.onClose };
  const found = !!d && page !== 'kept' && about === null && !world.failed; // the class of an unfinished review is gone
  if (about === null && !world.failed && !d) return <CaptureSheet {...frame} size="half"><Nothing none={world.none!} onClose={props.onClose} /></CaptureSheet>;
  if (!d || (!found && page !== 'kept' && page !== 'draft' && (!about || !work.matches))) return <CaptureSheet {...frame} size="half" step={0}>{world.failed || world.memory.failed ? <ErrorCard part onRetry={world.again} /> : <Loading />}</CaptureSheet>;
  const Page = found ? FoundDraft : page === 'work' ? STEPS[d.step] : PAGES[page];
  return <Page work={work} d={d} sheet={{ testID: 'v6-review-sheet', onClose: work.close, at: `${page} ${d.step}`, ...(work.message && { message: work.message }) }} />;
}
/** No class to review: why, and what can be written meanwhile. */
function Nothing({ none, onClose }: { none: None; onClose: () => void }) {
  const { t } = useLook(), shell = useShell();
  return <Middle><Head>{t(none.title)}</Head>{!!none.line && <Quiet center>{t(none.line)}</Quiet>}{none.write && <Btn title={t('rev.write-to-parent')} onPress={() => { onClose(); shell.go('feedback', { pane: 'msg' }); }} />}</Middle>;
}
/** Delete or keep the recording: V6's chips of the foot, a little smaller than the others. */
function Keep({ title, on, onPress }: { title: string; on: boolean; onPress: () => void }) { const { c } = useLook(); return <Tap reach={{ top: 7, bottom: 7, left: 2, right: 2 }} aria-pressed={on} onPress={onPress} style={{ paddingVertical: 7, paddingHorizontal: 10, borderRadius: 999, borderWidth: 1, borderColor: on ? 'transparent' : c.line, backgroundColor: on ? c.accent : c.chip }}><T size={12} weight={600} color={on ? c.onAccent : c.ink}>{title}</T></Tap>; }
function Check({ work: w, d, sheet }: PageProps) {
  const { t, world: { facts, away } } = w, q = questions(d), n = countKept(d, facts, t), [look, setLook] = useState(0), [show, setShow] = useState<{ id: string } | null>(null), look1st = useLookFirst();
  /** A guess is saved only when the coach has had it in sight: the first press goes there, as it does to a question. */
  const save = () => { if (look1st(openGuesses(d.lines), id => { setShow({ id }); w.setD({ ...d, lines: d.lines.map(x => (x.id === id ? { ...x, seen: true } : x)) }); })) void w.save(); };
  return <CaptureSheet {...sheet} size="full" title={t('rev.check')} step={1} foot={<>
    {d.sounds.length > 0 && <View role="group" accessibilityLabel={t('rev.recording')} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 }}><Quiet size={12.5} style={{ flexGrow: 1 }}>{t('rev.recording')}</Quiet><Keep title={t('rev.delete-on-save')} on={!d.keep} onPress={() => w.setD({ ...d, keep: false })} /><Keep title={t('rev.keep-on-phone')} on={d.keep} onPress={() => w.setD({ ...d, keep: true })} /></View>}
    {w.editing ? <Quiet center>{t('rev.tap-done')}</Quiet> : <><Btn {...WIDE} kind="main" disabled={w.saving || (!q && !n)} title={q ? (q === 1 ? t('rev.answer-one') : t('rev.answer-many', { count: q })) : !n ? t('rev.nothing-yet') : n === 1 ? t('rev.save-one') : t('rev.save-many', { count: n })} onPress={() => { if (q) setLook(look + 1); else save(); }} /><Quiet center>{t('rev.only-ticked')}</Quiet></>}</>}>
    {w.newer && <Newer row={w.newer} />}
    <CheckLines draft={d} facts={facts} away={away} editing={w.editing} onEditing={w.setEditing} onChange={w.setD} onSortAgain={words => { void w.again(words); }} look={look} show={show} /></CaptureSheet>;
}
/** What another phone saved for this class meanwhile, to read beside these lines (4.7). It is changed on its own page. */
function Newer({ row }: { row: ClassMemoryRow }) {
  const { c, t } = useLook(), lines = [...row.notes.map(n => ({ id: n.id, text: n.student_name ? `${n.student_name}: ${n.body}` : n.body })), ...row.reflections.map(r => ({ id: r.id, text: r.body }))];
  return <View testID="v6-review-newer" style={{ borderRadius: 18, backgroundColor: c.field, paddingVertical: 12, paddingHorizontal: 14, marginBottom: 10 }}><Label>{t('rev.saved-there')}</Label>{lines.length ? lines.map(l => <T key={l.id} size={13.5} line={1.45} style={{ marginTop: 4 }}>{l.text}</T>) : <Quiet style={{ marginTop: 4 }}>{aimWords(row.review?.aim ?? null, t)}</Quiet>}</View>;
}
