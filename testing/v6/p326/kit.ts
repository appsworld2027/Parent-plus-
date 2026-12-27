import { appendFileSync, mkdirSync } from 'node:fs';
import type { Page } from '@playwright/test';
export const OUT = process.env.P326_OUT!; mkdirSync(`${OUT}/shots`, { recursive: true });
export const words = async (p: Page) => (await p.locator('body').innerText()).replace(/\s*\n\s*/g, ' | ');
export const say = (id: string, x: unknown) => { const l = `${id}: ${typeof x === 'string' ? x : JSON.stringify(x)}`; console.log(l.slice(0, 2600)); appendFileSync(`${OUT}/said.log`, l + '\n'); };
export async function see(p: Page, id: string, wait = 900) { await p.waitForTimeout(wait); await p.screenshot({ path: `${OUT}/shots/${id}.png` }); say(id, await words(p)); }
