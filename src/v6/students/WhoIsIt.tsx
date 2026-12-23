// An unclear name is asked, never guessed (V6-R-27, V6-ACT-48).
import React from 'react';
import { View } from 'react-native';
import { T, Tap } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { whichOf } from './model';

/** V6's own row: the question and one small button for each child it could be. */
export function WhoIsIt({ text, kids, shown, onPick }: { text: string; kids: { id: string; name: string }[]; /** The name on the button, which tells two of one name apart. */ shown: (id: string) => string; onPick: (id: string) => void }) {
  const { t, c } = useLook(), which = whichOf(text, kids);
  return <View accessibilityRole="alert" style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 3, marginVertical: 8, paddingVertical: 9, paddingHorizontal: 12, borderRadius: 14, borderWidth: 1, borderColor: c.warn, backgroundColor: c.warnSoft }}>
    <T size={12.5} weight={600} color={c.warn}>{which.name ? t('feedback.which-name', { name: which.name }) : t('feedback.who-is-this-about')}</T>
    {which.kids.map(k => <Tap key={k.id} reach={{ top: 6, right: 2, bottom: 6, left: 2 }} onPress={() => onPick(k.id)} style={{ paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: c.line, backgroundColor: c.raised }}><T size={12.5} weight={700} color={c.warn}>{shown(k.id)}</T></Tap>)}</View>;
}
