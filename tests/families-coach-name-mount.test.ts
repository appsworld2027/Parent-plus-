// P120 item 4 (#415 review leftover, QA-DEF-6101 follow-up): App mounts FamiliesMount WITH the signed-in coach's name, so the
// Invite screen says the real name instead of "Your coach". Source checks (App.tsx is not mounted in unit tests); fictional data none.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
const app = readFileSync('src/earlier/EarlierApp.tsx', 'utf8');
describe('Families invite carries the coach name', () => {
  it('FCN-01 App imports loadCoachName from src/roster/coachName', () => {
    expect(app).toMatch(/import \{ loadCoachName \} from '\.\.\/roster\/coachName'/);
  });
  it('FCN-02 FamiliesMount receives coachName', () => {
    expect(app).toMatch(/<FamiliesMount[^>]*coachName=\{coachName\}/);
  });
  it('FCN-03 the name is loaded per academy and a failure falls back to empty (the screen then says "Your coach")', () => {
    expect(app).toMatch(/loadCoachName\(\)\.then\(n => \{ if \(live\) setCoachName\(n\); \}, \(\) => \{ if \(live\) setCoachName\(''\); \}\)/);
  });
});
