// Record anything (V6.6-CHG-33): Capture, Review, Keep. Opened with `useShell().record(ask)`; the bottom bar's button opens it with nothing filled in.
// The first step is in capture/, the check and Save in check/. Nothing is saved before the coach taps Save (V6-R-76); a video, a photo and a sound live in memory only until then.
import React from 'react';
import { useLook } from '../../ui/v6/look';
import { useShell } from '../shell/context';
import type { RecordSheetProps } from '../shell/sheets';
import { CheckStep } from './check';
import { Choose, Draft, Failed, LeaveCheck, LeaveRecording, Pick, Picture, Sound } from './capture/pages';
import { useCapture } from './capture/useCapture';
import { CaptureSheet } from './parts';

export function RecordSheet({ ask, onClose }: RecordSheetProps) {
  const of = useCapture(ask, onClose), shell = useShell(), { page, do: d } = of, { t } = useLook();
  if (page === 'look') return <CaptureSheet size="half" step={0} onClose={() => d.finish()} testID="v6-record-sheet" />;
  if (page === 'draft') return <Draft of={of} />;
  if (of.asking) return page === 'check' ? <LeaveCheck of={of} /> : <LeaveRecording of={of} />;
  if (of.fail) return <Failed of={of} />;
  if (page === 'choose') return <Choose of={of} />;
  if (page === 'pick') return <Pick of={of} />;
  if (page === 'shoot') return of.way === 'audio' ? <Sound of={of} /> : <Picture key={of.way} of={of} />;
  return <CheckStep key={of.taken!.id} taken={of.taken!} ask={of.ask} values={of.values} onValues={d.values} notice={of.early ? t('rec.ended-early') : undefined} onSaved={d.saved} onClass={d.knowClass} onForget={d.forget} onDiscard={d.discardFilm} onAgain={d.again} onChangeWay={d.change} onClose={d.close}
    onReview={review => { d.saved(); d.finish(); shell.review(review); }} onDone={id => d.finish(id)} onSee={id => { d.finish(id); shell.go('rec1', { id }); }} />;
}
