import { promiseIn, PROMISE_REFUSAL } from './promise';
export { promiseIn };
// Coach Plus slice B1: teaching path. Pure rules, no network. AI only drafts; nothing reaches parents until the coach approves.
export type Stage = { name: string; when: string; acts: string[]; signs: string[] };
export type PathVersion = { version: number; stages: Stage[]; approvedAt: string; shared?: boolean };
export type TeachingPath = { batchId: string; draft: { stages: Stage[]; source: string } | null; versions: PathVersion[] };
export type DraftResult = { stages: Stage[]; source: string };
// A real model is plugged in behind this interface (server function only, never a key in the app).
export interface PathDrafter { draft(input: { talk: string }): Promise<DraftResult> }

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
    if (promised) return `${at}"${promised}" ${PROMISE_REFUSAL}. Say what the class does or what you see, not what will happen.`;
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
  return { ...p, draft: null, versions: [...p.versions, { version: (p.versions[p.versions.length - 1]?.version ?? 0) + 1, stages: copy(p.draft.stages), approvedAt: now.toISOString() }].slice(-MAX_VERSIONS) };
}
// B3: a version counts as shared only after the database accepted it; until then it is retried, never assumed.
export const markShared = (p: TeachingPath, version: number): TeachingPath => ({ ...p, versions: p.versions.map(v => v.version === version ? { ...v, shared: true } : v) });
export const latestUnshared = (p: TeachingPath): PathVersion | null => { const v = p.versions[p.versions.length - 1]; return v && !v.shared ? v : null; };
export const stageNames = (p: TeachingPath): string[] => (p.versions[p.versions.length - 1]?.stages ?? []).map(g => g.name).filter(Boolean);
// What a parent may see: only the latest approved version, never a draft.
export function parentView(p: TeachingPath): PathVersion | null { const v = p.versions[p.versions.length - 1]; return v ? { ...v, stages: copy(v.stages) } : null; }

const TEMPLATES: Record<string, Stage[]> = {
  clay: [
    { name: 'Making friends with clay', when: 'First 1–3 months of regular classes', acts: ['Roll, press and pinch freely', 'Clean-up routine'], signs: ['Touches clay without hesitation', 'Rolls a coil or ball'] },
    { name: 'Shaping with a plan', when: 'Often months 3–6', acts: ['Pinch pots', 'Joining two pieces'], signs: ['Says what they want to make', 'Joins pieces so they stay'] },
    { name: 'My own piece', when: 'Often from month 6', acts: ['Plan, make and paint one piece'], signs: ['Finishes a piece over two classes', 'Tells the story of their piece'] }],
  dance: [
    { name: 'Finding the beat', when: 'First 1–3 months of regular classes', acts: ['Clap and walk to a beat', 'Warm-up moves'], signs: ['Claps with the music', 'Joins the warm-up'] },
    { name: 'Joining steps', when: 'Often months 3–6', acts: ['Short two or three step sequences'], signs: ['Joins a short sequence', 'Remembers a step next class'] },
    { name: 'Showing a dance', when: 'Often from month 6', acts: ['A short group piece'], signs: ['Completes the piece with the group'] }],
};
const clip = (t: string) => t.length > MAX_TEXT ? t.slice(0, MAX_TEXT - 1) + '…' : t;
// Stand-in used when no AI key exists: picks a sample by keyword, else a generic path that quotes the coach's own words.
export const templateDrafter: PathDrafter = {
  async draft({ talk }) {
    const text = talk.trim(); if (!text) throw new Error('Describe how you teach, in a few sentences.');
    const key = Object.keys(TEMPLATES).find(k => new RegExp(`\\b${k}\\b`, 'i').test(text));
    if (key) return { stages: copy(TEMPLATES[key]), source: 'Template draft (sample for ' + key + ')' };
    const lines = text.split(/(?<=[.!?])\s+|\n/).map(s => s.trim()).filter(Boolean);
    const quote = (i: number) => clip(lines[Math.min(i, lines.length - 1)]);
    return { source: 'Template draft (built from your words)', stages: [
      { name: 'Getting started', when: 'First 1–3 months of regular classes', acts: [quote(0)], signs: ['Joins in with the group'] },
      { name: 'Building up', when: 'Often months 3–6', acts: [quote(1)], signs: ['Tries new things with a little help'] },
      { name: 'Showing it', when: 'Often from month 6', acts: [quote(2)], signs: ['Shares what they made or learned'] }] };
  },
};
// A failed draft must leave a manual path: one blank stage to type into.
export async function draftWithFallback(d: PathDrafter, talk: string): Promise<DraftResult & { failed: boolean }> {
  try { return { ...(await d.draft({ talk })), failed: false }; }
  catch { return { stages: [{ name: '', when: '', acts: [], signs: [] }], source: 'Written by you', failed: true }; }
}

export const linesToList = (t: string): string[] => t.split('\n').map(x => x.trim()).filter(Boolean);
export const listToLines = (l: string[]): string => l.join('\n');
