// FB18 B: App.tsx is not rendered by any browserless test, so this pins the wiring the reviewer asked for: the home greeting is
// imported and mounted on the Today screen (before the personalised feed), fed the coach name and the academy time zone.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const app = readFileSync('src/earlier/EarlierApp.tsx', 'utf8');
describe('Today mounts the FB18 home pieces', () => {
  it('HomeGreeting is imported and rendered with coachName and the academy timezone, before SpaceTodayTop', () => {
    expect(app).toMatch(/import \{ HomeGreeting \} from '\.\.\/today\/HomeGreeting'/);
    const at = app.indexOf('<HomeGreeting name={coachName} timezone={auth.academy?.timezone ?? \'Asia/Kolkata\'} />');
    expect(at).toBeGreaterThan(-1);
    expect(at).toBeLessThan(app.indexOf('<SpaceTodayTop'));
    expect(app.slice(0, at).lastIndexOf("screen === 'Today'")).toBeGreaterThan(-1);
  });
  it('the old always-on greeting heading and subtitle are gone', () => {
    expect(app).not.toContain('todayGreeting(');
  });
  it('the ribbon action reaches Students with the batch id', () => {
    expect(app).toContain("a.type === 'open:batch'");
    expect(app).toContain("setOpenBatchId(a.batchId)");
  });
});
