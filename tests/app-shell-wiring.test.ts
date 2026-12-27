// FB16 UX lane: App.tsx wiring that no component test reaches (the shell is too large to mount in jsdom).
// Source checks, plus e2e `coach-v3-menu` (MENU-01, MENU-06) in a browser. Each assertion names the founder rule it protects.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
const app = readFileSync('src/earlier/EarlierApp.tsx', 'utf8');
describe('App.tsx wiring', () => {
  it('both inbox cards get the session state, so a signed-out shell never calls the inbox (401 loop)', () => {
    const cards = app.match(/<CoachMessagesToday [^\n]*/g) ?? [];
    expect(cards).toHaveLength(2);
    for (const c of cards) { expect(c).toContain('signedIn={!!auth.session}'); expect(c).toContain('onSignIn={exitPreview ?? ('); expect(c).toContain('auth.logout({ keepDrafts: true })'); }
  });
  it('Sign out is pinned in a dock outside the scrolling list, on the menu root only, and nowhere else in the shell', () => {
    const scrollEnd = app.indexOf('</ScrollView>'), dock = app.indexOf('testID="menu-signout-dock"');
    expect(dock).toBeGreaterThan(scrollEnd);
    expect(app).toMatch(/screen === 'Support' && !settingsOpen && menuView === 'root' && <View testID="menu-signout-dock"/);
    expect(app.match(/<MenuSignOut/g)).toHaveLength(1);
    expect(app).not.toContain('<SignOutButton');
  });
  it('ONB-R17: no development banner or version on product screens (the version lives in Settings, About)', () => {
    expect(app).not.toContain('DEVELOPMENT PREVIEW');
    expect(app).not.toMatch(/\bv\{appVersion\}/);
    expect(app).not.toMatch(/more connected/i);
  });
});
