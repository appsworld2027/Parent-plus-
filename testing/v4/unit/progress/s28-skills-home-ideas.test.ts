import { describe, expect, it } from 'vitest';
import { SKILL_TEMPLATES, homeIdeas, tickSkill, tickedSkills, skillsForSubject, type TickEvent } from '../../../../src/teachingpath/skills';
import { promiseIn } from '../../../../src/teachingpath/promise';
import { flagged } from '../../../../src/reports/monthlyReport';
describe('S-28 home practice from ticked skills only', () => {
  it('ideas come only from ticked skills (coil ticked, glaze not)', () => {
    const ideas = homeIdeas(['Rolls a coil']); expect(ideas.length).toBeGreaterThan(0); expect(ideas.join(' ')).toMatch(/coil|roll/i); expect(ideas.join(' ')).not.toMatch(/glaze/i);
  });
  it('none ticked gives no ideas', () => { expect(homeIdeas([])).toEqual([]); });
  it('unticking removes the idea; an unknown skill is ignored and never invents one', () => {
    let h: TickEvent[] = []; h = tickSkill(h, 'Rolls a coil', true, '2026-12-01T10:00:00Z'); expect(homeIdeas(tickedSkills(h)).length).toBeGreaterThan(0);
    h = tickSkill(h, 'Rolls a coil', false, '2026-12-02T10:00:00Z'); expect(homeIdeas(tickedSkills(h))).toEqual([]);
    expect(homeIdeas(['Quantum physics'])).toEqual([]); expect(tickSkill([], 'Quantum physics', true, 'x')).toEqual([]);
  });
  it('tick history is kept (both events), latest wins, at most 3 ideas', () => {
    let h: TickEvent[] = []; h = tickSkill(h, 'Rolls a coil', true, 'a'); h = tickSkill(h, 'Rolls a coil', false, 'b'); h = tickSkill(h, 'Rolls a coil', true, 'c');
    expect(h).toHaveLength(3); expect(tickedSkills(h)).toEqual(['Rolls a coil']);
    expect(homeIdeas(Object.values(skillsForSubject('clay')).flat()).length).toBeLessThanOrEqual(3);
  });
  it('every template skill and every idea passes the promise guard and the comparison guard', () => {
    for (const t of Object.values(SKILL_TEMPLATES)) for (const lv of Object.values(t)) for (const s of lv) { expect(promiseIn([s.skill, s.idea])).toBeNull(); expect(flagged(s.skill + ' ' + s.idea)).toBe(false); }
  });
  it('subject templates exist as data: phonics, art, craft, clay, dance', () => { for (const k of ['phonics', 'art', 'craft', 'clay', 'dance']) expect(Object.keys(SKILL_TEMPLATES)).toContain(k); });
});
