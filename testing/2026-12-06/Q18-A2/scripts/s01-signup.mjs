import { open, shot, dump, buttons, BASE } from './lib.mjs';
const { ctx, page, log } = await open('coach');
const email = process.argv[2]; const pw = 'Fict-Q26-Strong#2026';
await page.goto(BASE); await page.waitForTimeout(4000);
await dump(page, 800); await buttons(page);
await page.getByRole('button', { name: /Create account/i }).first().click(); await page.waitForTimeout(1500);
await dump(page, 1500); await buttons(page);
await shot(page, 'Q26-setup--01-create-account');
await ctx.close();
