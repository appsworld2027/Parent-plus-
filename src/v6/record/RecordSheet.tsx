// Record anything (V6.6-CHG-33): Capture, Review, Keep. Opened with `useShell().record(ask)`; the bottom bar's button opens it with nothing filled in.
// So far its first page is drawn. Recording, the camera, files, writing and checking follow in lane D's next pull requests; until then its ways in are off.
import React from 'react';
import { Pressable, View } from 'react-native';
import { Btn, T } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Quiet } from '../../ui/v6/parts';
import type { RecordSheetProps } from '../shell/sheets';
import { CaptureSheet } from './parts';

const WAYS = [['audio', '🎙'], ['video', '🎥'], ['photo', '📷'], ['file', '📄']] as const;
export function RecordSheet({ ask, onClose }: RecordSheetProps) {
  const { t, c } = useLook(), close = () => { onClose(); ask.back?.(null); };
  return <CaptureSheet size="half" step={0} onClose={close} testID="v6-record-sheet"><Quiet>{t('rec.about')}</Quiet><T size={12.5} weight={600} style={{ marginTop: 4, marginBottom: 8 }}>{t('rec.promise')}</T>
    <View style={{ gap: 9, marginBottom: 9 }}>{[WAYS.slice(0, 2), WAYS.slice(2)].map((row, i) => <View key={i} style={{ flexDirection: 'row', gap: 9 }}>{row.map(([way, icon]) => <Pressable key={way} accessibilityRole="button" disabled accessibilityState={{ disabled: true }} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9, padding: 10, borderRadius: 16, borderWidth: 1, borderColor: c.line, backgroundColor: c.field }}>
      <View aria-hidden style={{ width: 36, height: 36, borderRadius: 13, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}><T size={18}>{icon}</T></View><View style={{ flex: 1, gap: 1 }}><T size={13.5} weight={700}>{t(`rec.${way}`)}</T><T size={11.5} line={1.3} color={c.muted}>{t(`rec.${way}-sub`)}</T></View></Pressable>)}</View>)}</View>
    <Btn title={t('rec.write')} disabled onPress={() => undefined} /></CaptureSheet>;
}
