// "Is “Rohanbhai” a child’s name?" Asked before a text for families can be approved, one word at a time, with the word the coach wrote (V6-R-24, V6-R-26, V6-R-27).
import React, { useEffect, useState } from 'react';
import type { Names } from '../../shared/childNames';
import { about, judge, nothingSaid, saidOf, type Judged } from '../../shared/nameAnswers';
import { useLook } from '../../ui/v6/look';
import { AskRow } from './AskRow';

/** The answers of one screen, by text and by whom it goes to (`to`; the class when left out): anything else is asked afresh. `add`: words the server asks about. */
export function useNameAnswers() {
  const [said, setSaid] = useState(nothingSaid);
  return { of: (text: string, found: Names, to?: string | null): Judged => judge(said, about(to, text), found), answer: (text: string, word: string, isName: boolean, to?: string | null) => setSaid(all => saidOf(all, about(to, text), { [word]: isName })), add: (text: string, words: string[], to?: string | null) => setSaid(all => saidOf(all, about(to, text), Object.fromEntries(words.map(w => [w, null])))) };
}
export type NameAnswers = ReturnType<typeof useNameAnswers>;
/** Nothing when there is nothing to ask. After "Yes" it stays, so that a slip can be put right. */
export function NameQuestion({ text, to, one = !!to, names, answers, top }: { text: string; to?: string | null; /** It goes to one child's family: then the word may be that child's own. */ one?: boolean; names: Judged; answers: NameAnswers; top?: number }) {
  const { t } = useLook(), word = names.next ?? names.undo; if (!word) return null;
  return <AskRow key={word} top={top} question={t(one ? 'names.is-it-another-child' : 'names.is-it-a-child', { word })} answers={[...(names.undo ? [] : [{ id: 'yes', title: t('names.yes'), onPress: () => answers.answer(text, word, true, to) }]), { id: 'no', title: t(one ? 'names.no-other' : 'names.no'), onPress: () => answers.answer(text, word, false, to) }]} />;
}
/** true once `text` has stood still: a question, read aloud too, does not come at every letter typed. */
export function useSettled(text: string, ms = 600): boolean {
  const [still, setStill] = useState(text); useEffect(() => { const wait = setTimeout(() => setStill(text), ms); return () => clearTimeout(wait); }, [text, ms]);
  return still === text;
}
/** A refusal, with the coach's own word in front when it is known. */
export function useRefusal() { const { t } = useLook(); return (line: string, word?: string) => (word ? t('names.which-word', { word, line }) : line); }
