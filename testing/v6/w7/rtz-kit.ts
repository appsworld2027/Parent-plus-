// Lane RTZ: accounts from rtz_seed.py, helpers of rtw-all.ts, one steps() with its own picture folder. Local only.
import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { say, sheetFor, type Seed } from './rtz-door';
export * from './rtz-door';
export const D = '/tmp/claude-0/s/088294314898/scratchpad/', Z = D + 'shots/rtz/';
export const mine = (n: string): Seed => JSON.parse(readFileSync(`${D}rtz/${n}.json`, 'utf8'));
export const shot = async (p: Page, n: string) => { await p.waitForTimeout(250); await p.screenshot({ path: `${Z}${n}.png` }); };
/** "Is … a child's name?" only: the word asked about, or '-' . */
export const q = async (p: Page) => { const a = await p.locator('[role=alert]').allInnerTexts(); return a.filter(x => /child’s name|another child/.test(x)).map(x => x.match(/“(.+?)”/)?.[1] ?? x).join('+') || '-'; };
void say; void sheetFor;
