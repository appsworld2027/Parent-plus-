// Lane RTZ, round 18: what Today says when a waiting update names another child for certain. Uses the update left by rtz-lost.
import { test } from '@playwright/test';
import { b, into, mine, phone, say, shot, text } from './rtz-kit';
test('toast', async ({ browser }) => { const p = await phone(browser); await into(p, mine('n4').owner); await p.waitForTimeout(1500); await b(p, /Approve and send all/).click(); await p.waitForTimeout(500); await shot(p, 'l-today-toast'); say((await text(p)).slice(0, 260), '…', (await text(p)).slice(-200)); });
