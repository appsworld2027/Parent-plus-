// Every word of a page twice as big, as a phone's own text size at 200 percent makes it, and what then lies over something else.
import type { Page } from '@playwright/test';

export const twice = (page: Page) => bigger(page, 2);
export const bigger = (page: Page, by: number) => page.evaluate(by => { const all = [...document.querySelectorAll<HTMLElement>('body *')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent!.trim()) || /INPUT|TEXTAREA/.test(e.tagName)).map(e => { const s = getComputedStyle(e); return [e, parseFloat(s.fontSize), parseFloat(s.lineHeight)] as const; });
  for (const [e, f, l] of all) { e.style.setProperty('font-size', `${f * by}px`, 'important'); if (l) e.style.setProperty('line-height', `${l * by}px`, 'important'); } }, by);
export const over = (page: Page) => page.evaluate(() => {
  const words: { t: string; lines: DOMRect[]; host: Element | null }[] = [], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) { const e = n.parentElement!, t = n.textContent!.trim(); if (!t || e.closest('[aria-hidden=true],script,style,noscript') || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const r = document.createRange(); r.selectNodeContents(n); let host: Element | null = e; while (host && !/auto|scroll/.test(getComputedStyle(host).overflowY)) host = host.parentElement;
    words.push({ t, host, lines: [...r.getClientRects()].filter(q => q.width > 1 && q.height > 1) }); }
  const out: string[] = []; // half of a line's height or more: the tall letters of two close lines may touch
  words.forEach((a, i) => words.slice(i + 1).forEach(b => { if (a.host === b.host && a.lines.some(p => b.lines.some(q => Math.min(p.right, q.right) - Math.max(p.left, q.left) > 3 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > Math.min(p.height, q.height) / 2))) out.push(`OVER "${a.t.slice(0, 25)}" / "${b.t.slice(0, 25)}"`); }));
  return out;
});
