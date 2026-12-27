// Lane DOR (round 2): shared helper of the dor-* probes.
import type { Page } from '@playwright/test';
import { SHOTS } from './real';
/** Picture, words above the bottom bar, controls. */
export const door = async (p: Page, name: string, wait = 1200) => { await p.waitForTimeout(wait); await p.screenshot({ path: `${SHOTS}door-${name}.png` });
  const words = (await p.locator('body').innerText()).replace(/\s*\n\s*/g, ' | ').slice(0, 330), v6 = await p.evaluate(() => [...document.querySelectorAll('[data-testid^=v6-]')].map(e => e.getAttribute('data-testid'))[0] ?? '-'); console.log(`## ${name} [${v6}] ${words}`); };
