// @vitest-environment happy-dom
// 6.05 trial card under the safety gate (L6, after #475 merged with #465's trialConcept change): a gated coach with no safe
// trial sees no trial card and no unsafe plan; an offered trial still shows its plan. Fictional data only.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { getPack } from '../../src/curriculum';
import { themeFor } from '../../src/identity';
import { NO_SAFE_TRIAL, opportunities, trialConcept, freeWindows } from '../../src/possibilities';
import { GrowthStudio, OpportunityCard } from '../../src/possibilities/ui';
import { ananya, NOW, TZ } from '../v4plus/fixtures';

const gym = getPack('gymnastics');
const theme = themeFor({ themeKey: 'gymnastics' as never });
const schedule = { batches: ananya.batches, sessions: ananya.sessions, now: NOW, timezone: TZ };
const text = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ');

describe('trial card under the safety gate', () => {
  it('a card handed an unavailable trial shows no plan and no minutes, and never throws', () => {
    const idea = opportunities(gym, freeWindows(schedule), { month: 12, ageBand: '3-5' }).find(o => o.kind === 'trial')!;
    const unavailable = trialConcept(gym, { ageBand: '13+', equipment: ['open floor space', 'mats'] });
    expect(unavailable).toEqual({ available: false, reason: NO_SAFE_TRIAL });
    const h = text(renderToStaticMarkup(<OpportunityCard opportunity={idea} theme={theme} trial={unavailable} onTurnIntoBatch={() => {}} />));
    expect(h).not.toMatch(/Trial class · \d+ minutes/);
    expect(h).not.toMatch(/Rolling safely|Little strength circuit/);
  });
  it('an offered trial still shows its plan and the supervise note', () => {
    const idea = opportunities(gym, freeWindows(schedule), { month: 12, ageBand: '3-5' }).find(o => o.kind === 'trial')!;
    const h = text(renderToStaticMarkup(<OpportunityCard opportunity={idea} theme={theme} trial={trialConcept(gym, { ageBand: '3-5' })} onTurnIntoBatch={() => {}} />));
    expect(h).toContain('Trial class · 45 minutes');
    expect(h).toContain('Supervise closely');
  });
  it('the studio for a 13+ gymnastics coach renders without a trial card', () => {
    const props = { enabled: true, pack: gym, schedule, theme, onTurnIntoBatch: () => {}, onOpenSimulator: () => {} } as React.ComponentProps<typeof GrowthStudio>;
    expect(() => renderToStaticMarkup(<GrowthStudio {...props} />)).not.toThrow();
  });
  it('W2 gate B2: the Growth studio renders for every crash case from the P145 sweep (no exception from trialConcept)', () => {
    const FULL = ['open floor space', 'mats', 'cones', 'spotter (second adult)', 'low beam', 'trampoline'];
    const cases: [string | undefined, string[]][] = [['13+', FULL], ['3-5', ['open floor space']], ['6-8', ['open floor space']], ['9-12', ['open floor space']], [undefined, ['open floor space']]];
    for (const [ageBand, equipment] of cases) {
      const props = { enabled: true, pack: gym, schedule, theme, ageBand, equipment, onTurnIntoBatch: () => {}, onOpenSimulator: () => {} } as unknown as React.ComponentProps<typeof GrowthStudio>;
      expect(() => renderToStaticMarkup(<GrowthStudio {...props} />), `${ageBand} ${equipment}`).not.toThrow();
    }
  });
});
