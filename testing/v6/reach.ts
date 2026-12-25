import type { Locator } from '@playwright/test';
/** How far the control answers a tap, left to right and top to bottom through its middle. hitSlop does nothing in a browser, so only what the page really hits counts; the label around a field gives its taps to the field. */
export const reach = (c: Locator) => c.evaluate(el => {
  el.scrollIntoView({ block: 'center' });
  const r = el.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
  const hit = (px: number, py: number) => { const at = document.elementFromPoint(px, py); return el.contains(at) || at?.closest('label')?.control === el; };
  const run = (dx: number, dy: number) => { let n = 0; while (n < 200 && hit(x + dx * (n + 0.5), y + dy * (n + 0.5))) n += 0.5; return n; };
  return { w: run(-1, 0) + run(1, 0), h: run(0, -1) + run(0, 1) };
});
