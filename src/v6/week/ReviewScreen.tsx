// V6-SCR-06 Your week: one row per class (V6-R-12). V6-ACT-27 (Remove).
import React from 'react';
import { View } from 'react-native';
import { Btn, Stage, T, TitleBar } from '../../ui/v6/kit';
import { Body, Card, ClassLine, Quiet, Remove } from './parts';
import { rowText, type Look } from './look';
import { classRows, rowKey, type Sitting } from './week';

export function ReviewScreen({ look, week, onBack, onRemove, onAdd, onConfirm }: { look: Look; week: Sitting[]; onBack: () => void; onRemove: (next: Sitting[]) => void; onAdd: () => void; onConfirm: () => void }) {
  const { lib, main } = look, rows = classRows(week);
  return <Stage testID="v6-review" glow={lib.look.theme.colors.glow} base={lib.look.theme.colors.base}>
    <TitleBar title={lib.text('common.your-week')} onBack={onBack} main={main} />
    <Body>
      {rows.map(r => <ClassLine key={r.key} name={r.name} when={rowText(lib, r)}
        side={<Remove title={lib.text('b_review.remove')} label={`${lib.text('b_review.remove')} ${r.name}`} onPress={() => onRemove(week.filter(s => rowKey(s) !== r.key))} />} />)}
      {!rows.length && <Card><T weight={700}>{lib.text('b_review.no-classes-yet')}</T><Quiet>{lib.text('b_review.add-your-week-again')}</Quiet></Card>}
      <View style={{ height: 10 }} />
      <View style={{ flexDirection: 'row' }}><Btn small title={lib.text('b_review.add-a-class')} onPress={onAdd} style={{ backgroundColor: 'transparent' }} /></View>
      <View style={{ height: 10 }} />
      <Btn kind="main" title={lib.text('b_review.confirm-my-week')} disabled={!rows.length} onPress={onConfirm} style={{ backgroundColor: main }} />
    </Body>
  </Stage>;
}
