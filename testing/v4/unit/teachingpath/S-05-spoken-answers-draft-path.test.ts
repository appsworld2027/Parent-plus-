// S-05 (CP-F10): four spoken answers become a draft path in the coach's own words; parents see nothing until approval.
// Oracle: 05-scenarios.md S-05; 08-rules-states-data.md ("Teaching path: Draft to Approved v(n); editing an Approved path creates a new Draft while parents keep seeing the last approved version");
// 09-ai-privacy-safeguarding.md; prototype v4 views talk / path (QS questions, REC answers).
import { describe, expect, it } from 'vitest';
import { blocked, readText } from '../../helpers';
import { approvePath, draftWithFallback, emptyPath, parentView, saveDraft, templateDrafter, type PathDrafter, type Stage } from '../../../../src/teachingpath/path';

const ANSWERS = [
  'Pehle mahine mein bachche ko mitti se dosti karne dete hain.',
  'Jab bachcha khud bole “main yeh banaunga”.',
  'They love painting. Joining two pieces is hard for them.',
  'They sit with the clay longer and make something they can name.',
];
const talk = ANSWERS.join('\n');
const allText = (stages: Stage[]) => stages.flatMap(s => [s.name, s.when, ...s.acts, ...s.signs]).join(' | ');
const NOW = new Date('2026-12-10T10:00:00Z');

describe('S-05 spoken answers to a draft path, hidden until approved', () => {
  blocked('P44', 'S-05 T1 the four prototype answers (they mention "clay") make a draft that quotes the coach own first-month answer, not a canned clay sample', async () => {
    const r = await templateDrafter.draft({ talk });
    expect(allText(r.stages), 'a keyword ("clay") swaps the coach words for the built-in sample').toContain('Pehle mahine mein bachche ko mitti se dosti karne dete hain.');
  }, 'V7');

  it('S-05 T1b without a sample keyword the draft is built from the coach words: up to 6 stages, the first answer quoted exactly, source says so', async () => {
    const plain = ['Pehle mahine mein bachche ko rang aur kagaz se dosti karne dete hain.', 'Jab bachcha khud bole “main yeh banaunga”.', 'Unhe kaam karna pasand hai.'];
    const r = await templateDrafter.draft({ talk: plain.join('\n') });
    expect(r.stages.length).toBeGreaterThanOrEqual(1); expect(r.stages.length).toBeLessThanOrEqual(6);
    expect(allText(r.stages)).toContain(plain[0]);
    expect(r.source).toBe('Template draft (built from your words)');
  });

  blocked('P44', 'S-05 T2 the answer to "What tells you a child is ready for the next thing?" becomes a sign: "Jab bachcha khud bole" appears under signs', async () => {
    const r = await templateDrafter.draft({ talk });
    const signs = r.stages.flatMap(s => s.signs).join(' | ');
    expect(signs, 'signs are fixed template text, not the coach words').toContain('Jab bachcha khud bole');
  }, 'V7');

  blocked('P44', 'S-05 T3 the four prototype questions exist in the app, one at a time, with "Speak in English, Hindi or a mix. You can also type."', () => {
    const src = ['src/teachingpath/TeachingPathCard.tsx', 'src/teachingpath/path.ts'].map(readText).join('\n');
    for (const q of ['What do you do with a new child in the first month?', 'What tells you a child is ready for the next thing?', 'What do your children usually enjoy or find hard?', 'What might a parent notice after three months of regular classes?'])
      expect(src, q).toContain(q);
    expect(src).toContain('Speak in English, Hindi or a mix. You can also type.');
  }, 'V7');

  it('S-05 T4 a draft is invisible to parents: parentView is null for an unapproved draft and for an empty path', () => {
    const p = saveDraft(emptyPath('batch-1'), [{ name: 'Getting started', when: 'First 1–3 months', acts: ['Pinch pots'], signs: ['Joins in'] }], 'Template draft');
    expect(parentView(p)).toBeNull(); expect(parentView(emptyPath('batch-1'))).toBeNull();
  });

  it('S-05 T5 approving makes version 1 visible; editing after approval makes a new draft while parents still see version 1; approving again makes version 2 and keeps 1', () => {
    const v1Stage: Stage = { name: 'Getting started', when: 'First 1–3 months', acts: ['Pinch pots'], signs: ['Joins in'] };
    let p = approvePath(saveDraft(emptyPath('b'), [v1Stage], 'Template draft'), NOW);
    expect(parentView(p)!.version).toBe(1);
    p = saveDraft(p, [{ ...v1Stage, name: 'Getting started (new)' }], 'Written by you');
    expect(p.draft).not.toBeNull(); expect(parentView(p)!.version).toBe(1); expect(parentView(p)!.stages[0].name).toBe('Getting started');
    p = approvePath(p, new Date('2026-12-11T10:00:00Z'));
    expect(p.versions.map(v => v.version)).toEqual([1, 2]); expect(parentView(p)!.stages[0].name).toBe('Getting started (new)'); expect(p.draft).toBeNull();
  });

  it('S-05 T6 nothing to approve: approving with no draft is refused and creates no version', () => {
    expect(() => approvePath(emptyPath('b'), NOW)).toThrow('There is no draft to approve.');
  });

  it('S-05 T7 zero answers (all empty or spaces) are refused: "Describe how you teach, in a few sentences." and the coach gets one blank stage to type into', async () => {
    await expect(templateDrafter.draft({ talk: '  \n  ' })).rejects.toThrow('Describe how you teach, in a few sentences.');
    const r = await draftWithFallback(templateDrafter, '');
    expect(r.failed).toBe(true); expect(r.stages).toEqual([{ name: '', when: '', acts: [], signs: [] }]); expect(r.source).toBe('Written by you');
  });

  it('S-05 T8 fewer than four answers still make a draft (one answered question is enough), never an empty path', async () => {
    const r = await templateDrafter.draft({ talk: ANSWERS[0] });
    expect(r.stages.length).toBeGreaterThanOrEqual(1);
    expect(r.stages.every(s => s.name.trim().length > 0)).toBe(true);
  });

  it('S-05 T9 when transcription or the AI draft fails the coach is not stuck: the fallback is a blank editable stage and the failure is flagged, not hidden', async () => {
    const broken: PathDrafter = { draft: async () => { throw new Error('transcription unavailable'); } };
    const r = await draftWithFallback(broken, talk);
    expect(r.failed).toBe(true); expect(r.stages).toHaveLength(1); expect(r.stages[0].name).toBe('');
    expect(parentView(saveDraft(emptyPath('b'), r.stages, r.source))).toBeNull();
  });
});
