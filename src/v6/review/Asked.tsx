// The two questions of the class review: go on with the unfinished one (V6-SHT-42), and what becomes of this one when the coach leaves (V6-SHT-43, 44).
import React from 'react';
import { Btn, T } from '../../ui/v6/kit';
import { Quiet } from '../../ui/v6/parts';
import { dayName } from '../memory/parts';
import { CaptureSheet, Head, Middle } from '../record/parts';
import type { ReviewDraft } from './draft';
import type { Work } from './work';

export type PageProps = { work: Work; d: ReviewDraft; sheet: { testID: string; onClose: () => void; at: string; enters: boolean; message?: string } };
/** A main button that stands where the sheet puts it. */
export const WIDE = { stays: true, wide: true } as const;

export function FoundDraft({ work: w, d, sheet }: PageProps) {
  const { t } = w, gone = w.world.about === null; /* deleted, or no longer this coach's: it can only go */ return <CaptureSheet {...sheet} size="half" title={t('rev.unfinished')} foot={<>{!gone && <Btn {...WIDE} kind="main" title={t('rev.continue-draft')} onPress={w.goOn} />}<Btn wide kind="ghost" title={t('rev.discard-start-again')} onPress={w.anew} /></>}>
    <Middle><T aria-hidden size={28} line={1.2}>📝</T><Head>{`${d.class.name}, ${dayName(d.class.startsAt, w.world.timeZone)}`}</Head><Quiet center>{t(gone ? 'rev.class-gone' : 'rev.draft-line')}</Quiet></Middle></CaptureSheet>;
}
export function Leaving({ work: w, sheet }: PageProps) {
  const { t, paused } = w;
  return <CaptureSheet {...sheet} size={paused ? 'half' : 'full'} title={t(paused ? 'rev.stop-recording' : 'rev.keep-draft')} foot={<>{paused ? <><Btn {...WIDE} kind="main" title={t('rev.keep-recording')} onPress={w.resume} /><Btn wide title={t('rev.stop-and-listen')} onPress={() => { void w.stop(); }} /></> : <><Btn {...WIDE} kind="main" title={t('rev.finish-later')} onPress={() => { void w.later(); }} /><Btn wide title={t('rev.keep-reviewing')} onPress={w.close} /></>}<Btn wide kind="ghost" title={t('rev.discard')} onPress={w.drop} /></>}>
    <Middle><T aria-hidden size={paused ? 28 : 40} line={paused ? 1.2 : 1.45}>{paused ? '⏸' : '📝'}</T><Head>{t(paused ? 'rev.recording-paused' : 'rev.nothing-saved')}</Head><Quiet center>{t(paused ? 'rev.only-on-phone' : 'rev.finish-later-line')}</Quiet></Middle></CaptureSheet>;
}
