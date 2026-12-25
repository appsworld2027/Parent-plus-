// The parent's bottom bar with the phone's text at 200 percent: no word lies over another; without room for the words the pictures stand alone and keep their names (QA-DEF-13745).
import { expect, test } from '@playwright/test';
import { parentHome } from './parentHome';

for (const width of [320, 390, 430]) test(`200 percent text at ${width}`, async ({ page }, info) => {
  await page.setViewportSize({ width, height: 812 }); await parentHome(page); const tabs = page.getByRole('tab', { name: /^Parent / }); await expect(tabs).toHaveCount(4); await expect(tabs.filter({ hasText: 'Together' })).toHaveCount(1);
  await page.evaluate(() => { for (const e of document.querySelectorAll<HTMLElement>('[role=tab] *')) if ([...e.childNodes].some(n => n.nodeType === 3)) { e.style.setProperty('font-size', `${parseFloat(getComputedStyle(e).fontSize) * 2}px`, 'important'); e.style.setProperty('line-height', '28px', 'important'); } });
  const over = () => page.evaluate(() => { const words = [...document.querySelectorAll('[role=tab][aria-label^="Parent "]')].flatMap(t => { const w = document.createTreeWalker(t, NodeFilter.SHOW_TEXT), out: DOMRect[] = []; while (w.nextNode()) { const r = document.createRange(); r.selectNodeContents(w.currentNode); out.push(r.getBoundingClientRect()); } return out; }); return words.filter((a, i) => words.some((b, j) => j > i && a.right > b.left && b.right > a.left)).length; });
  await expect.poll(over).toBe(0); await expect(tabs).toHaveCount(4); await page.screenshot({ path: info.outputPath('bar.png') });
  await page.getByRole('tab', { name: 'Parent Explore' }).click(); await expect(page.getByRole('tab', { name: 'Parent Explore' })).toHaveAttribute('aria-selected', 'true');
});
