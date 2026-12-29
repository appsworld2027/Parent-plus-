// The kept lines of a class review that are not in the message, because a word in them may be another child's name (P438, 29 Dec 2026): each with that word and one small button. The coach decides; nothing is left out without a word. A line about a child's safety stands apart, only for the coach, with nothing to add it by (P445), and is seen in Voice too; there one sentence says that the others wait under Type (P454).
import React from 'react';
import { View } from 'react-native';
import { T, Tap } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import type { KeptLine } from './fromReview';

export function HeldLines({ name, voice, lines, onAdd }: { name: string; voice: boolean; lines: readonly KeptLine[]; onAdd: (line: KeptLine) => void }) {
  const { t, c } = useLook(), ask = lines.filter(l => !l.harm), harm = lines.filter(l => l.harm), box = { marginTop: 12, paddingVertical: 10, paddingHorizontal: 13, borderRadius: 14, borderWidth: 1, borderColor: c.line, backgroundColor: c.card };
  return <>{harm.length > 0 && <View style={box}>
    <T size={12.5} weight={700} color={c.ink}>{t('review.only-for-you')}</T>
    {harm.map(l => <T key={l.id} size={13} color={c.ink} style={{ marginTop: 8 }}>{l.line}</T>)}
    <T size={12.5} weight={600} color={c.warn} style={{ marginTop: 8 }}>{t('review.never-sent')}</T>
  </View>}{ask.length > 0 && voice && <T size={12.5} weight={600} color={c.ink} style={{ marginTop: 12 }}>{t('feedback.lines-under-type')}</T>}{ask.length > 0 && !voice && <View style={box}>
    <T size={12.5} weight={700} color={c.ink}>{t('feedback.not-in-message', { name })}</T>
    {ask.map(l => <View key={l.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 }}>
      <View style={{ flex: 1, minWidth: 0 }}><T size={13} color={c.ink}>{l.line}</T><T size={12} color={c.muted} style={{ marginTop: 2 }}>{l.word ? t('feedback.may-be-a-name', { word: l.word }) : t('feedback.may-be-another')}</T></View>
      <Tap reach={{ top: 8, right: 8, bottom: 8, left: 8 }} accessibilityRole="button" accessibilityLabel={t('feedback.add-this-line', { line: l.line })} onPress={() => onAdd(l)} style={{ paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: c.line, backgroundColor: c.raised }}><T size={12.5} weight={700} color={c.ink}>{t('rev.add')}</T></Tap>
    </View>)}
  </View>}</>;
}
