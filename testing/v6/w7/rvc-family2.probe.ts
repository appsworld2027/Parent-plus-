// Lane RVC: Rohan's own page after his feedback was approved. EXPECTED (written first): it stands under Updates.
import { test } from '@playwright/test';
import { b, family, my, pic, say, text } from './rvc-kit';
test('rohan', async ({ browser }) => { const f = await family(browser, my('g').pr); await b(f, /Rohan$/).or(f.getByRole('tab', { name: /Rohan$/ })).first().click(); await f.waitForTimeout(2500); await f.getByText(/pencil well/).first().scrollIntoViewIfNeeded().catch(() => 0); await pic(f, 'd-rohan'); say(/pencil well/.test(await text(f)), /present/i.test(await text(f))); });
