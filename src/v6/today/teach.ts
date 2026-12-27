// Two small ways a library line is coloured, and the step of a lesson Today peeks at.
import type { SessionPlan } from '../../teaching';

/** The step after the warm-up. */
export const peek = (plan: SessionPlan) => (plan.stages[1] ?? plan.stages[0]).title;
/** A greeting around the coach's name: before, name, after. */
export function splitName(text: string, name: string): [string, string, string] {
  const at = name ? text.indexOf(name) : -1;
  return at < 0 ? [text, '', ''] : [text.slice(0, at), name, text.slice(at + name.length)];
}
/** V6 colours the end of a headline: from a mark in it, from after its first sentence ('. '), or after its first `words`. */
export function splitAccent(text: string, at: string | number): [string, string] {
  if (typeof at === 'number') {
    const w = text.split(' ');
    return w.length > at ? [`${w.slice(0, at).join(' ')}\n`, w.slice(at).join(' ')] : [text, ''];
  }
  const i = text.indexOf(at);
  if (i < 0) return [text, ''];
  return at === '. ' ? [`${text.slice(0, i + 1)}\n`, text.slice(i + 2)] : [text.slice(0, i), text.slice(i)];
}
