// Coach screens use the Coach Plus name. The Parent app keeps "Parent Plus".
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

describe('Coach Plus display name', () => {
  const app = readFileSync('src/earlier/EarlierApp.tsx', 'utf8');
  it('NM-01 the coach diagnostic report and data download use the new name', () => {
    expect(app).toContain("title: 'Coach Plus diagnostic report'");
    expect(readFileSync('src/account/AccountDataCard.tsx', 'utf8')).not.toContain('Parent Plus');
  });
  it('NM-02 the loading screen names the app being opened', () => {
    expect(readFileSync('App.tsx', 'utf8')).toContain("parentRoute ? 'Loading Parent Plus…' : 'Loading Coach Plus…'");
  });
});
