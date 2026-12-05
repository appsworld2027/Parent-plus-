// S-28 Home practice suggestions come only from ticked skills. Sources: 05-scenarios.md S-28, 09-ai-privacy-safeguarding.md (home idea:
// "ticked skills only", coach approves), wave-5 W5-T3 (rule-based, up to three, tutor picks or edits), prototype v4 V.card "One idea for home".
// Contract proposed by the test author (the builder may rename in agreement with the reviewer): src/observations/postForm.ts exports
//   homeIdeas(ticked: string[]): { skill: string; text: string }[]   (0 to 3 items, every item.skill is one of `ticked`).
import { describe, expect, it, vi } from 'vitest';
import { blocked } from '../../helpers';

vi.mock('../../../../src/auth/client', () => ({ supabase: null }));
import { SKILLS, finalizeNote, readSkills, toggleSkill } from '../../../../src/observations/postForm';
import { flagged } from '../../../../src/reports/monthlyReport';

// Fixture mapping (the pack's "coil" and "glaze" are template skills; the app today has fixed tags): coil = "Fine motor", glaze = "Colour mixing".
const COIL = 'Fine motor', GLAZE = 'Colour mixing';
type Idea = { skill: string; text: string };
async function ideasFor(ticked: string[]): Promise<Idea[]> {
  const mod = (await import('../../../../src/observations/postForm')) as unknown as { homeIdeas?: (t: string[]) => Idea[] };
  if (typeof mod.homeIdeas !== 'function') expect.fail('src/observations/postForm.ts does not export homeIdeas(ticked) yet');
  return mod.homeIdeas(ticked);
}

describe('S-28 home practice from ticked skills', () => {
  it('S-28 T1 ticking skills never writes a "Try at home" line by itself: the coach must approve or type the idea', () => {
    let note = toggleSkill('', COIL); note = toggleSkill(note, 'Focus');
    expect(readSkills(note)).toEqual([COIL, 'Focus']);
    expect(finalizeNote(note)).toBe(`Skills: ${COIL}, Focus`);
    expect(finalizeNote(note)).not.toContain('Try at home');
  });
  it('S-28 T2 unticking a skill takes it out of the skills that an idea may use', () => {
    let note = toggleSkill('', COIL); note = toggleSkill(note, GLAZE);
    note = toggleSkill(note, COIL);
    expect(readSkills(note)).toEqual([GLAZE]);
    note = toggleSkill(note, GLAZE);
    expect(readSkills(note)).toEqual([]);
    expect(finalizeNote(note)).toBe('');
  });
  it('S-28 T3 the skill tags offered are the fixed list, so an idea can never come from a skill that is not on it', () => {
    expect(SKILLS).toContain(COIL); expect(SKILLS).toContain(GLAZE);
    expect(new Set(SKILLS).size).toBe(SKILLS.length);
  });
  blocked('P44', 'S-28 T4 with "Fine motor" ticked and "Colour mixing" unticked, suggestions come from Fine motor only (1 to 3 ideas)', async () => {
    const ideas = await ideasFor([COIL]);
    expect(ideas.length).toBeGreaterThanOrEqual(1); expect(ideas.length).toBeLessThanOrEqual(3);
    for (const i of ideas) { expect(i.skill).toBe(COIL); expect(i.text.trim().length).toBeGreaterThan(0); }
    expect(ideas.some(i => i.skill === GLAZE)).toBe(false);
  }, 'V7');
  blocked('P44', 'S-28 T5 with no skills ticked there is no suggestion at all', async () => {
    expect(await ideasFor([])).toEqual([]);
  }, 'V7');
  blocked('P44', 'S-28 T6 a skill that is not on the list is never turned into an idea', async () => {
    expect(await ideasFor(['Telepathy'])).toEqual([]);
    const mixed = await ideasFor([COIL, 'Telepathy']);
    expect(mixed.every(i => i.skill === COIL)).toBe(true);
  }, 'V7');
  blocked('P44', 'S-28 T7 no idea reads as a promise, rank, comparison or diagnosis (same guard as the card text)', async () => {
    const ideas = await ideasFor([...SKILLS]);
    expect(ideas.length).toBeGreaterThan(0);
    for (const i of ideas) expect(flagged(i.text), i.text).toBe(false);
  }, 'V7');
});
