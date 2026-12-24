// V6-SCR-06 Your week: one row per class (V6-R-12). V6-ACT-27 (Remove).
import React from 'react';
import { Btn } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Banner, Card, Quiet, Title } from '../../ui/v6/parts';
import { ClassLine } from './ClassLine';
import { Page } from '../shell/Frame';
import { dayText, heardText } from './text';
import { classRows, rowKey, timeLabel, type Missed, type Sitting } from './week';

export function ReviewScreen({ week, missed = [], onRemove, onAdd, onConfirm }: { week: Sitting[]; /** What the coach named without a time (QA-DEF-13487) or without a day (QA-DEF-14402). */ missed?: Missed[]; onRemove: (next: Sitting[]) => void; onAdd: () => void; onConfirm: () => void }) {
  const { lib } = useLook(), rows = classRows(week), untimed = missed.filter(m => !m.time), dayless = missed.filter(m => m.time);
  return <Page title={lib.text('common.your-week')}>
    {untimed.length > 0 && <Banner>{lib.text('b_review.no-time-given', { classes: untimed.map(m => m.name || m.days.map(d => dayText(lib, d)).join(' · ')).join(', ') })}</Banner>}
    {dayless.length > 0 && <Banner>{lib.text('b_review.no-day-given', { classes: dayless.map(m => m.name || timeLabel(m.time!)).join(', ') })}</Banner>}
    {rows.map(r => <ClassLine key={r.key} name={r.name} when={heardText(lib, r)}
      side={<Btn small kind="ghost" title={lib.text('b_review.remove')} label={`${lib.text('b_review.remove')} ${r.name}`} onPress={() => onRemove(week.filter(s => rowKey(s) !== r.key))} />} />)}
    {!rows.length && <Card><Title>{lib.text('b_review.no-classes-yet')}</Title><Quiet>{lib.text('b_review.add-your-week-again')}</Quiet></Card>}
    <Btn small kind="ghost" title={lib.text('b_review.add-a-class')} onPress={onAdd} style={{ alignSelf: 'flex-start', marginVertical: 10 }} />
    <Btn kind="main" title={lib.text('b_review.confirm-my-week')} disabled={!rows.length} onPress={onConfirm} />
  </Page>;
}
