// The class review (V6.6-CHG-36), opened with `useShell().review(ask)`: Capture (Talk.tsx), Review (CheckLines.tsx) and Keep (Saved.tsx). What happens is in work.ts.
import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Btn, T, Tap } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Quiet } from '../../ui/v6/parts';
import { ErrorCard, Loading } from '../../ui/v6/states';
import { CaptureSheet, Head, Middle } from '../record/parts';
import type { ReviewSheetProps } from '../shell/sheets';
import { FoundDraft, Leaving, WIDE, type PageProps } from './Asked';
import { CheckLines } from './CheckLines';
import { countKept, questions } from './draft';
import { Saved } from './Saved';
import { Choose, Listening, Preparing, Recording, Trouble, Writing } from './Talk';
import { useWork } from './work';

const PAGES = { draft: FoundDraft, leave: Leaving, trouble: Trouble, record: Recording, read: Preparing, kept: Saved } as const, STEPS = { choose: Choose, hear: Listening, write: Writing, review: Check } as const;
export function ReviewSheet(props: ReviewSheetProps) {
  const work = useWork(props), first = useRef(true), enters = first.current /* the sheet slides up once; a page that follows stands in its place */, { t, world, d, page } = work, { about } = world, frame = { title: t('rev.review-class'), testID: 'v6-review-sheet', enters, onClose: props.onClose };
  useEffect(() => { const timer = setTimeout(() => { first.current = false; }, 350); return () => clearTimeout(timer); }, []);
  const found = !!d && page !== 'kept' && about === null && !world.failed; // the class of an unfinished review is gone
  if (about === null && !world.failed && !d) return <CaptureSheet {...frame} size="half"><Middle><Head>{t('rev.no-class')}</Head></Middle></CaptureSheet>;
  if (!d || (!found && page !== 'kept' && page !== 'draft' && (!about || !work.matches))) return <CaptureSheet {...frame} size="half" step={0}>{world.failed || world.memory.failed ? <ErrorCard part onRetry={world.again} /> : <Loading />}</CaptureSheet>;
  const Page = found ? FoundDraft : page === 'work' ? STEPS[d.step] : PAGES[page];
  return <Page work={work} d={d} sheet={{ testID: 'v6-review-sheet', onClose: work.close, enters, at: `${page} ${d.step}`, ...(work.message && { message: work.message }) }} />;
}
/** Delete or keep the recording: V6's chips of the foot, a little smaller than the others. */
function Keep({ title, on, onPress }: { title: string; on: boolean; onPress: () => void }) { const { c } = useLook(); return <Tap reach={{ top: 7, bottom: 7, left: 2, right: 2 }} aria-pressed={on} onPress={onPress} style={{ paddingVertical: 7, paddingHorizontal: 10, borderRadius: 999, borderWidth: 1, borderColor: on ? 'transparent' : c.line, backgroundColor: on ? c.accent : c.chip }}><T size={12} weight={600} color={on ? c.onAccent : c.ink}>{title}</T></Tap>; }
function Check({ work: w, d, sheet }: PageProps) {
  const { t, world: { facts, away } } = w, q = questions(d), n = countKept(d, facts, t), [look, setLook] = useState(0);
  return <CaptureSheet {...sheet} size="full" title={t('rev.check')} step={1} foot={<>
    {d.sounds.length > 0 && <View role="group" accessibilityLabel={t('rev.recording')} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 }}><Quiet size={12.5} style={{ flexGrow: 1 }}>{t('rev.recording')}</Quiet><Keep title={t('rev.delete-on-save')} on={!d.keep} onPress={() => w.setD({ ...d, keep: false })} /><Keep title={t('rev.keep-on-phone')} on={d.keep} onPress={() => w.setD({ ...d, keep: true })} /></View>}
    {w.editing ? <Quiet center>{t('rev.tap-done')}</Quiet> : <><Btn {...WIDE} kind="main" disabled={w.saving || (!q && !n)} title={q ? (q === 1 ? t('rev.answer-one') : t('rev.answer-many', { count: q })) : !n ? t('rev.nothing-yet') : n === 1 ? t('rev.save-one') : t('rev.save-many', { count: n })} onPress={() => { if (q) setLook(look + 1); else void w.save(); }} /><Quiet center>{t('rev.only-ticked')}</Quiet></>}</>}>
    <CheckLines draft={d} facts={facts} away={away} editing={w.editing} onEditing={w.setEditing} onChange={w.setD} onSortAgain={words => { void w.again(words); }} look={look} /></CaptureSheet>;
}
