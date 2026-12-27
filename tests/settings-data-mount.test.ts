// S-45 (G8 P96, PROVISIONAL decision P28): account_requests is the one closure path. The settings screen mounts
// DataRequestsCard (verified-state model) and the backup card offers no closure. Source checks; fictional data none.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
const app = readFileSync('src/earlier/EarlierApp.tsx', 'utf8'), backup = readFileSync('src/account/AccountDataCard.tsx', 'utf8');
describe('S-45 one account-data implementation', () => {
  it('ST-06 the settings screen mounts DataRequestsCard for the signed-in academy', () => {
    expect(app).toMatch(/import \{ DataRequestsCard \} from '\.\.\/settings\/DataRequestsCard'/);
    const settings = app.slice(app.indexOf('<AccountSettings'), app.indexOf('</AccountSettings>'));
    expect(settings).toMatch(/<DataRequestsCard[^>]*academy=\{auth\.academy\.id\}/);
  });
  it('ST-07 the backup card no longer calls the retired closure functions', () => {
    expect(backup).not.toMatch(/requestClosure|cancelClosure|account_closure_requests/);
  });
});
