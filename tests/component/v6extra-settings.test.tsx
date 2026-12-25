// @vitest-environment happy-dom
// V6-XSC-39, 43 and 49: the V6 look over the same engine. Every behaviour test written for the earlier cards runs here again on the V6 ones, word for word:
// the earlier component is swapped for the V6 one, nothing else changes. The look itself is measured in testing/v6/x_settings.spec.ts.
import React from 'react';
import { expect, it, vi } from 'vitest';
const v6 = vi.hoisted(() => ({ drawn: {} as Record<string, number>, part: {} as Record<string, unknown> }));
vi.mock('../../src/auth/client', () => ({ supabase: null }));
// The part is looked up when it is drawn, so a module that also holds the engine can be swapped too. `drawn` proves that the V6 part was the one tested.
const swap = vi.hoisted(() => (name: string) => (props: object) => { v6.drawn[name] = (v6.drawn[name] ?? 0) + 1; return React.createElement(v6.part[name] as React.ComponentType, props); });
vi.mock('../../src/support/SupportCasesCard', () => ({ SupportCasesCard: swap('Support') }));
vi.mock('../../src/settings/DataRequestsCard', () => ({ DataRequestsCard: swap('DataRequests') }));
vi.mock('../../src/account/AccountDataCard', async actual => ({ ...await actual<object>(), AccountDataCard: swap('FullBackup') }));
vi.mock('../../src/space/mount/RemindersMount', async actual => ({ ...await actual<object>(), RemindersHost: swap('Reminders') }));
import { Reminders } from '../../src/v6/extra/Reminders';
import { Support } from '../../src/v6/extra/Support';
import { DataRequests, FullBackup } from '../../src/v6/extra/YourData';
Object.assign(v6.part, { Reminders, Support, DataRequests, FullBackup });
import './SupportCasesCard.interact.test';
import './SupportCasesCard.load.test';
import './SupportCasesCard.share-scrub.test';
import './DataRequestsCard.interact.test';
import './G6.interact.test';
import './v4plus-mount-reminders.test';
import '../../testing/v4/unit/hardening/S-43-problem-report-preview.test';
import '../../testing/v4/unit/hardening/S-44-urgent-safeguarding-call-now.test';
import '../../testing/v4/unit/hardening/S-45-data-export-closure-card.test';

it('the tests above drew the V6 parts', () => { for (const name of Object.keys(v6.part)) expect(v6.drawn[name], name).toBeGreaterThan(3); });
