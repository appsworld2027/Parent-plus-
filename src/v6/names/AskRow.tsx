// V6's own row for something unclear (V6-R-27, V6-ACT-48): the question, and one small button for each answer.
import React from 'react';
import { Platform, View } from 'react-native';
import { T, Tap } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';

export function AskRow({ question, answers, top = 8, calm = false }: { /** Nothing is wrong and nothing waits for it. */ calm?: boolean; question: string; answers: { id: string; title: string; onPress: () => void }[]; top?: number }) {
  const { c } = useLook();
  return <View accessibilityRole={calm ? undefined : 'alert'} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: calm ? 8 : 3, marginTop: top, marginBottom: 8, paddingVertical: 9, paddingHorizontal: 12, borderRadius: 14, borderWidth: 1, borderColor: calm ? c.line : c.warn, backgroundColor: calm ? c.card : c.warnSoft }}>
    <T size={12.5} weight={600} color={calm ? c.ink : c.warn} style={{ ...(calm ? { width: '100%', textAlign: 'center', marginBottom: 4 } : { flexShrink: 1, maxWidth: '100%' }), ...(Platform.OS === 'web' && ({ overflowWrap: 'anywhere' } as object)) }}>{question}</T>
    {/* They may go under each other: the reach of each lies under its neighbours (QA-DEF-13799). */}{answers.map(a => <Tap key={a.id} under reach={{ top: 12, right: 2, bottom: 12, left: 2 }} onPress={a.onPress} style={{ paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: c.line, backgroundColor: c.raised, marginLeft: calm ? 0 : 3.2 }}><T size={12.5} weight={700} color={c.ink}>{a.title}</T></Tap>)}</View>;
}
