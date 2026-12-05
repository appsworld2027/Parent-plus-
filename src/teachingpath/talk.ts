// V7 Teaching Path "talk" step (S-05, CP-F10). The coach answers four questions (typed or spoken, transcribed elsewhere);
// stages and signs are built from those words only. Pure: no model, no network. The result is a DRAFT; parents see nothing before approvePath.
import { MAX_TEXT, type DraftResult, type Stage } from './path';
export const TALK_QUESTIONS = ['How does a new child start in your class?', 'What do they do after the first weeks?', 'What does a child do when they are further along?', 'How do you know a child is ready to move on?'] as const;
const clip = (t: string, n = MAX_TEXT) => { const c = [...t.trim().replace(/\s+/g, ' ')]; return c.length > n ? c.slice(0, n - 1).join('') + '…' : c.join(''); };
const sentences = (t: string) => t.split(/(?<=[.!?।])\s+|\n/).map(s => s.trim()).filter(Boolean);
const WHEN = ['First 1–3 months of regular classes', 'Often months 3–6', 'Often from month 6'];
export function draftFromAnswers(answers: string[]): DraftResult {
  if (answers.length < TALK_QUESTIONS.length) throw new Error('Answer all four questions so the path is in your words.');
  for (const [i, a] of answers.slice(0, 4).entries()) if (!a.trim()) throw new Error(`Answer question ${i + 1}: ${TALK_QUESTIONS[i]}`);
  const signs = sentences(answers[3]).slice(0, 3).map(s => clip(s));
  const stages: Stage[] = [0, 1, 2].map(i => ({ name: clip(sentences(answers[i])[0], 60), when: WHEN[i], acts: [clip(answers[i])], signs: [...signs] }));
  return { stages, source: 'Draft from your own words' };
}
