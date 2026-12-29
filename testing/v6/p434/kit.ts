// P434: what the walks share. Fictional data only.
import { expect, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { SUBJECTS, at, button, openToday, type Data } from '../w6-support';
export const OUT = `${process.env.OUT ?? 'test-results/p434'}/shots`; mkdirSync(OUT, { recursive: true });
export const shot = (page: Page, name: string) => page.screenshot({ path: `${OUT}/${name}.png` });
export const say = (row: string, what: string, got: unknown = '') => console.log(`SAY|${row}|${what}|${typeof got === 'string' ? got : JSON.stringify(got)}`);
export const check = (page: Page) => page.getByTestId('v6-check'), sheet = (page: Page) => page.getByTestId('v6-record-sheet'), recording = (page: Page) => page.getByText('● Recording on this device');
export const SAVED = { id: 'x', revision: 1, state: 'saved', review: null };
/** Monday 21 December, 16:20: Beginners is running. */
export const inClass = (page: Page, more: Data = {}) => openToday(page, SUBJECTS[0], { now: at('2026-12-21', '16:20'), ...more, rpcs: { save_capture: SAVED, set_activity_done: true, ...more.rpcs } });
export const settled = (page: Page) => expect(page.getByTestId('v6-sheet-settling')).toHaveCount(0);
export const camera = (page: Page) => expect.poll(() => page.locator('[data-testid=v6-camera] video').evaluate(v => (v as HTMLVideoElement).videoWidth).catch(() => 0)).toBeGreaterThan(0);
export const errors = (page: Page) => { const e: string[] = []; page.on('pageerror', x => e.push(x.message)); return e; };
export { SUBJECTS, at, button, openToday };
