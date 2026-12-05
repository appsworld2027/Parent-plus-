// S-39 announcement text rules and the coach screen copy. Oracle: 05-scenarios.md S-39 and prototype v4 `announce` / `sendan`. Fictional data.
import { describe, expect, it } from 'vitest';
import { blocked, readText } from '../../helpers';
import { announcementLimit, announcementProblem } from '../../../../src/today/announcementRules';

describe('S-39 announcement text', () => {
  it('S-39 U1 empty and whitespace-only are refused; 500 characters accepted; 501 refused', () => {
    expect(announcementProblem('')).not.toBeNull(); expect(announcementProblem('   \n ')).not.toBeNull();
    expect(announcementLimit).toBe(500); expect(announcementProblem('a'.repeat(500))).toBeNull(); expect(announcementProblem('a'.repeat(501))).not.toBeNull();
  });
  it('S-39 U2 a normal text with a time and no placeholders is accepted', () => { expect(announcementProblem('Class moves to 5:30 pm this Saturday. See you there.')).toBeNull(); });
  blocked('P42', 'S-39 U3 a text with an unfilled {template} value is refused: "Fill in the missing template value before sending."', () => {
    for (const t of ['Hello {child_name}, class is at {time}', 'Class on {date}', 'Bring {}']) expect(announcementProblem(t), t).toBe('Fill in the missing template value before sending.');
  }, 'V4');
  blocked('P42', 'S-39 U4 the coach screen shows the count and who will not receive it: "<n> connected guardians" and "<m> children have no connected parent and will not receive it."', () => {
    const src = readText('src/today/CoachAnnounce.tsx');
    expect(src, 'CoachAnnounce.tsx never shows a recipient count').toContain('connected guardians');
    expect(src).toContain('have no connected parent and will not receive it');
  }, 'V4');
  blocked('P42', 'S-39 U5 a failed delivery offers "Retry failed only" and the screen says how many failed', () => {
    const src = readText('src/today/CoachAnnounce.tsx');
    expect(src, 'no retry-failed-only action').toContain('Retry failed only');
  }, 'V4');
  it('S-39 U6 the push for an announcement carries no coach text (checked on the sender)', () => {
    const src = readText('src/today/pushNotify.ts');
    expect(src).toMatch(/batch_id/); expect(src).not.toMatch(/body\s*:\s*\{[^}]*(message|text|body)/);
  });
});
