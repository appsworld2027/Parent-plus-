// An unclear name is asked, never guessed (V6-R-27, V6-ACT-48).
import React from 'react';
import { useLook } from '../../ui/v6/look';
import { AskRow } from '../names/AskRow';
import { whichOf } from './model';

/** V6's own row: the question and one small button for each child it could be. */
export function WhoIsIt({ text, kids, shown, onPick }: { text: string; kids: { id: string; name: string }[]; /** The name on the button, which tells two of one name apart. */ shown: (id: string) => string; onPick: (id: string) => void }) {
  const { t } = useLook(), which = whichOf(text, kids);
  return <AskRow question={which.name ? t('feedback.which-name', { name: which.name }) : t('feedback.who-is-this-about')} answers={which.kids.map(k => ({ id: k.id, title: shown(k.id), onPress: () => onPick(k.id) }))} />;
}
