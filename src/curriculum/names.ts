// Public entry without the courses themselves: which subjects there are, what they are called, and which one a text is about. Screens that open before a course is needed (sign-in, the coach's look)
// import this and not the index, which holds the bundled lessons and their checks (QA-DEF-1101).
import { classifyWith } from './classify';
import { ALL_PACK_CODES, PACK_MANIFESTS } from './packs/manifests';
import type { Classification } from './types';

export { ALL_PACK_CODES, PACK_MANIFESTS };
// Classifies over the manifest of every subject whose course is ready (order matters only for ties: earlier wins, launch packs first).
// Pure, so results are remembered per text (P204 perf: derivePersona classifies every batch name several times in one Today load).
// Bounded: when full the oldest entry goes. Results are frozen because they are shared.
const READY = ALL_PACK_CODES.map(c => PACK_MANIFESTS[c]);
const CLASSIFY_MEMO_MAX = 1000;
const classifyMemo = new Map<string, Classification>();
export function classifyExpertise(text: string): Classification {
  const hit = classifyMemo.get(text);
  if (hit) return hit;
  const result = Object.freeze(classifyWith(READY, text));
  if (classifyMemo.size >= CLASSIFY_MEMO_MAX) classifyMemo.delete(classifyMemo.keys().next().value as string);
  classifyMemo.set(text, result);
  return result;
}
