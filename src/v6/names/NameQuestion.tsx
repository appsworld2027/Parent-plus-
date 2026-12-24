// "Is “Rohanbhai” a child’s name?" Asked before a text for families can be approved, one word at a time, with the word the coach wrote (V6-R-24, V6-R-26, V6-R-27).
import React, { useState } from 'react';
import type { Names } from '../../shared/childNames';
import { judge, nothingSaid, saidOf, type Judged } from '../../shared/nameAnswers';
import { useLook } from '../../ui/v6/look';
import { AskRow } from './AskRow';

/** The answers of one screen, by text: other words are asked afresh. `add`: words the server asks about. */
export function useNameAnswers() {
  const [said, setSaid] = useState(nothingSaid);
  return { of: (text: string, found: Names): Judged => judge(said, text, found), answer: (text: string, word: string, isName: boolean) => setSaid(all => saidOf(all, text, { [word]: isName })), add: (text: string, words: string[]) => setSaid(all => saidOf(all, text, Object.fromEntries(words.map(w => [w, null])))) };
}
export type NameAnswers = ReturnType<typeof useNameAnswers>;
/** Nothing when there is nothing to ask. */
export function NameQuestion({ text, word, answers, top }: { text: string; word: string | undefined; answers: NameAnswers; top?: number }) {
  const { t } = useLook(); if (!word) return null;
  return <AskRow key={word} top={top} question={t('names.is-it-a-child', { word })} answers={[{ id: 'yes', title: t('names.yes'), onPress: () => answers.answer(text, word, true) }, { id: 'no', title: t('names.no'), onPress: () => answers.answer(text, word, false) }]} />;
}
/** A refusal, with the coach's own word in front when it is known. */
export function useRefusal() { const { t } = useLook(); return (line: string, word?: string) => (word ? t('names.which-word', { word, line }) : line); }
