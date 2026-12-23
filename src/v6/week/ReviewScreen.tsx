// V6-SCR-06 Your week: one row per class (V6-R-12). V6-ACT-27 (Remove).
import React from 'react';
import { View } from 'react-native';
import { Btn } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Card, Quiet, Title } from '../../ui/v6/parts';
import { ClassLine } from './ClassLine';
import { Page } from '../shell/Frame';
import { heardText } from './text';
import { classRows, rowKey, type Sitting } from './week';

export function ReviewScreen({ week, onRemove, onAdd, onConfirm }: { week: Sitting[]; onRemove: (next: Sitting[]) => void; onAdd: () => void; onConfirm: () => void }) {
  const { lib } = useLook(), rows = classRows(week);
  return <Page title={lib.text('common.your-week')}>
    {rows.map(r => <ClassLine key={r.key} name={r.name} when={heardText(lib, r)}
      side={<Btn small kind="ghost" title={lib.text('b_review.remove')} label={`${lib.text('b_review.remove')} ${r.name}`} onPress={() => onRemove(week.filter(s => rowKey(s) !== r.key))} />} />)}
    {!rows.length && <Card><Title>{lib.text('b_review.no-classes-yet')}</Title><Quiet>{lib.text('b_review.add-your-week-again')}</Quiet></Card>}
    <View style={{ height: 10 }} />
    <Btn small kind="ghost" title={lib.text('b_review.add-a-class')} onPress={onAdd} style={{ alignSelf: 'flex-start' }} />
    <View style={{ height: 10 }} />
    <Btn kind="main" title={lib.text('b_review.confirm-my-week')} disabled={!rows.length} onPress={onConfirm} />
  </Page>;
}
