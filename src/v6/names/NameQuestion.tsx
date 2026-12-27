// "Is “Rohanbhai” a child’s name?" Asked before a text for families can be approved, one word at a time, with the word the coach wrote (V6-R-24, V6-R-26, V6-R-27).
import React, { useState } from 'react';
import { forgetNames, type Names } from '../../shared/childNames';
import { seen } from '../shell/seen';
import { about, judge, nothingSaid, saidOf, type Judged } from '../../shared/nameAnswers';
import { useLook } from '../../ui/v6/look';
import { AskRow } from './AskRow';

seen.onForget(forgetNames);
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
/** Where the coach is still writing nothing is asked until the button is pressed: then once, for the finished text. An answer is for that sentence only: "दिया" is "gave" in one and a child in the next (P280, QA-DEF-13733). */
export function useAskOnPress(text: string, names: Judged) {
  const [pressed, setPressed] = useState<string | null>(null), asking = pressed === text;
  return { /** The question may be shown. */ asking, /** The button waits for the answer. */ waits: asking && !names.ready, /** true: the text may go now. */ press: () => { if (names.ready) return true; setPressed(text); return false; }, ask: () => setPressed(text) };
}
/** A refusal, with the coach's own word in front when it is known. */
export function useRefusal() { const { t } = useLook(); return (line: string, word?: string) => (word ? t('names.which-word', { word, line }) : line); }
