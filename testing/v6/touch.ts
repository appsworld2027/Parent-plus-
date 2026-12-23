// Touch areas of at least 44 by 44 points (review of #726), measured the way a browser answers a tap.
import { expect, type Locator, type Page } from '@playwright/test';

/** How far the control answers a tap, left to right and top to bottom through its middle. hitSlop does nothing in a browser, so only what the page really hits counts. */
const reach = (c: Locator) => c.evaluate(el => {
  el.scrollIntoView({ block: 'center' });
  const r = el.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
  const hit = (px: number, py: number) => el.contains(document.elementFromPoint(px, py));
  const run = (dx: number, dy: number) => { let n = 0; while (n < 200 && hit(x + dx * (n + 0.5), y + dy * (n + 0.5))) n += 0.5; return n; };
  return { w: run(-1, 0) + run(1, 0), h: run(0, -1) + run(0, 1) };
});
export async function big(page: Page, names: string[]) {
  for (const name of names) { const r = await reach(page.getByRole('button', { name, exact: true })); expect.soft(r.w, `${name} width`).toBeGreaterThanOrEqual(44); expect.soft(r.h, `${name} height`).toBeGreaterThanOrEqual(44); }
}
