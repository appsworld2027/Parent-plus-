import { promiseIn, PROMISE_MESSAGE } from './promise';
export { promiseIn };
// Coach Plus slice B1: teaching path. Pure rules, no network. AI only drafts; nothing reaches parents until the coach approves.
export type Stage = { name: string; when: string; acts: string[]; signs: string[] };
// curriculumVersion (W2.7): the pack version an approved roadmap was built from; kept until the coach accepts an update.
export type PathVersion = { version: number; stages: Stage[]; approvedAt: string; shared?: boolean; curriculumVersion?: number };
export type TeachingPath = { batchId: string; draft: { stages: Stage[]; source: string } | null; versions: PathVersion[] };
export type DraftResult = { stages: Stage[]; source: string };
// A real model is plugged in behind this interface (server function only, never a key in the app).
export interface PathDrafter { draft(input: { talk: string; answers?: string[] }): Promise<DraftResult> }
// The four prototype questions (v4 "talk" view), asked one at a time. Answers may be spoken (transcribed elsewhere) or typed.
export const TALK_QUESTIONS = ['What do you do with a new child in the first month?', 'What tells you a child is ready for the next thing?', 'What do your children usually enjoy or find hard?', 'What might a parent notice after three months of regular classes?'] as const;
export const TALK_HINT = 'Speak in English, Hindi or a mix. You can also type.';

export const MAX_STAGES = 6, MAX_ITEMS = 6, MAX_TEXT = 120, MAX_VERSIONS = 20;
const copy = (s: Stage[]): Stage[] => s.map(x => ({ name: x.name, when: x.when, acts: [...x.acts], signs: [...x.signs] }));
export function validateStages(stages: Stage[]): string | null {
  if (!stages.length) return 'Add at least one stage.';
  if (stages.length > MAX_STAGES) return `Use up to ${MAX_STAGES} stages.`;
  for (const [i, s] of stages.entries()) {
    const at = `Stage ${i + 1}: `;
    if (!s.name.trim()) return `${at}give it a name.`;
    if (s.acts.length > MAX_ITEMS || s.signs.length > MAX_ITEMS) return `${at}use up to ${MAX_ITEMS} activities and ${MAX_ITEMS} signs.`;
    for (const t of [s.name, s.when, ...s.acts, ...s.signs]) if (t.length > MAX_TEXT) return `${at}keep each line to ${MAX_TEXT} characters or fewer.`;
    const promised = promiseIn([s.name, s.when, ...s.acts, ...s.signs]);
    if (promised) return PROMISE_MESSAGE;
  }
  return null;
}
export const addStage = (st: Stage[]): Stage[] => st.length >= MAX_STAGES ? st : [...st, { name: '', when: '', acts: [], signs: [] }];
export const removeStage = (st: Stage[], i: number): Stage[] => st.length <= 1 ? st : st.filter((_, k) => k !== i);
export const emptyPath = (batchId: string): TeachingPath => ({ batchId, draft: null, versions: [] });
export const saveDraft = (p: TeachingPath, stages: Stage[], source: string): TeachingPath => ({ ...p, draft: { stages: copy(stages), source } });
export function approvePath(p: TeachingPath, now: Date): TeachingPath {
  if (!p.draft) throw new Error('There is no draft to approve.');
  const problem = validateStages(p.draft.stages); if (problem) throw new Error(problem);
  // A hand edit of a roadmap-based path keeps the curriculum version it was edited from (QA-452); only accepting an update changes it.
  const prev = p.versions[p.versions.length - 1];
  return { ...p, draft: null, versions: [...p.versions, { version: (prev?.version ?? 0) + 1, stages: copy(p.draft.stages), approvedAt: now.toISOString(), ...(prev?.curriculumVersion !== undefined ? { curriculumVersion: prev.curriculumVersion } : {}) }].slice(-MAX_VERSIONS) };
}
// B3: a version counts as shared only after the database accepted it; until then it is retried, never assumed.
export const markShared = (p: TeachingPath, version: number): TeachingPath => ({ ...p, versions: p.versions.map(v => v.version === version ? { ...v, shared: true } : v) });
export const latestUnshared = (p: TeachingPath): PathVersion | null => { const v = p.versions[p.versions.length - 1]; return v && !v.shared ? v : null; };
export const stageNames = (p: TeachingPath): string[] => (p.versions[p.versions.length - 1]?.stages ?? []).map(g => g.name).filter(Boolean);
// What a parent may see: only the latest approved version, never a draft.
export function parentView(p: TeachingPath): PathVersion | null { const v = p.versions[p.versions.length - 1]; return v ? { ...v, stages: copy(v.stages) } : null; }

const clip = (t: string) => t.length > MAX_TEXT ? t.slice(0, MAX_TEXT - 1) + '…' : t;
// Used when no AI key exists. Never swaps in canned sample text: stages, activities and signs quote the coach's own words (S-05).
// Positional answers follow TALK_QUESTIONS: 1 first month (activities), 2 ready for next (signs), 3 enjoy or find hard (later activities), 4 what a parent may notice (later signs).
export const templateDrafter: PathDrafter = {
  async draft({ talk, answers }) {
    const text = talk.trim(); if (!text) throw new Error('Describe how you teach, in a few sentences.');
    const lines = text.split(/(?<=[.!?])\s+|\n/).map(s => s.trim()).filter(Boolean);
    const pos = answers ? answers.map(a => a.trim()) : text.split('\n').map(a => a.trim());
    if (pos.filter(Boolean).length >= 2 && (answers || text.includes('\n'))) {
      const [a0 = '', a1 = '', a2 = '', a3 = ''] = pos; const one = (t: string) => t ? [clip(t)] : [];
      const stages: Stage[] = [{ name: 'Getting started', when: 'First 1–3 months of regular classes', acts: one(a0), signs: one(a1) }];
      if (a2 || a3) stages.push({ name: 'Building up', when: 'Often months 3–6', acts: one(a2), signs: one(a3) });
      return { stages, source: 'Template draft (built from your words)' };
    }
    const quote = (i: number) => clip(lines[Math.min(i, lines.length - 1)]);
    return { source: 'Template draft (built from your words)', stages: [
      { name: 'Getting started', when: 'First 1–3 months of regular classes', acts: [quote(0)], signs: ['Joins in with the group'] },
      { name: 'Building up', when: 'Often months 3–6', acts: [quote(1)], signs: ['Tries new things with a little help'] },
      { name: 'Showing it', when: 'Often from month 6', acts: [quote(2)], signs: ['Shares what they made or learned'] }] };
  },
};
// A failed draft must leave a manual path: one blank stage to type into.
export async function draftWithFallback(d: PathDrafter, talk: string, answers?: string[]): Promise<DraftResult & { failed: boolean }> {
  try { return { ...(await d.draft({ talk, answers })), failed: false }; }
  catch { return { stages: [{ name: '', when: '', acts: [], signs: [] }], source: 'Written by you', failed: true }; }
}

export const linesToList = (t: string): string[] => t.split('\n').map(x => x.trim()).filter(Boolean);
export const listToLines = (l: string[]): string => l.join('\n');

// Sample paths (v4 view `talk`, "I would rather start from a sample"). A sample is a starting point the coach CHOOSES; the talk drafter never swaps one in (S-05).
export const SAMPLE_NOTE = 'Samples are starting points. No expert has reviewed them. Cut and change anything.';
type Row = [string, string, string[], string[]];
const mk = (name: string, rows: Row[]) => ({ name, stages: rows.map(([n, w, a, s]): Stage => ({ name: n, when: w, acts: a, signs: s })) });
const W1 = 'First 1–3 months of regular classes', W2 = 'Often months 3–6', W3 = 'Often from month 6';
export const SAMPLE_PATHS: Record<string, { name: string; stages: Stage[] }> = {
  clay: mk('Clay and craft', [['Making friends with clay', W1, ['Roll, press and pinch freely', 'Clean-up routine'], ['Touches clay without hesitation', 'Rolls a coil or ball']], ['Shaping with a plan', W2, ['Pinch pots', 'Joining two pieces'], ['Says what they want to make', 'Joins pieces so they stay']], ['My own piece', W3, ['Plan, make and paint one piece'], ['Finishes a piece over two classes', 'Tells the story of their piece']]]),
  dance: mk('Dance', [['Finding the beat', W1, ['Clap and walk to a beat', 'Warm-up moves'], ['Claps with the music', 'Joins the warm-up']], ['Joining steps', W2, ['Short two or three step sequences'], ['Joins a short sequence', 'Remembers a step next class']], ['Showing a dance', W3, ['A short group piece'], ['Completes the piece with the group']]]),
  karate: mk('Karate', [['Safe and ready', W1, ['Listening signals', 'Falling and spacing safely'], ['Stops on the signal', 'Keeps a safe space']], ['Stance and basics', W2, ['Basic stance, block and punch'], ['Holds stance briefly', 'Copies a block']], ['First sequence', W3, ['A short kata'], ['Links moves in order']]]),
  phonics: mk('Early phonics', [['Listening for sounds', W1, ['Rhymes and sound games'], ['Hears a first sound', 'Enjoys a rhyme']], ['Sounds and letters', W2, ['Match sounds to letters'], ['Says the sound for some letters']], ['Blending', W3, ['Blend short words in play'], ['Blends two or three sounds']]]),
};
export function samplePath(key: string): DraftResult | null {
  const p = SAMPLE_PATHS[key]; if (!p) return null;
  return { stages: p.stages.map(g => ({ ...g, acts: [...g.acts], signs: [...g.signs] })), source: `Sample: ${p.name} (not reviewed by an expert)` };
}
