// P326: Verify (V6-SCR-11), the 56th screen for L8-01, 02, 03, 06. The app keeps it out of the live path; a switch in the page shows it.
import { test } from '@playwright/test';
import { button, invited, shown } from '../invitedBackend';
import { say, see } from './kit';
test('how to reach Verify', async ({ page: p }) => { await p.addInitScript(() => { (window as any).__PP_VERIFY_PREVIEW = true; }); await invited(p, { saved: [], subject: 'drawing' } as never); await shown(p, 'v6-invite'); await see(p, 'invite', 1500); say('buttons', await p.getByRole('button').allInnerTexts()); await button(p, 'Accept and verify my number').click({ timeout: 3000 }).catch(e => say('click', String(e).slice(0, 900))); await see(p, 'after'); });
