// Q301 (P301), final acceptance of V6-SCR-01 to 27: opens the locked prototype and the app side by side. Independent of the builders' own comparison lists.
import { appendFileSync } from 'node:fs';
import type { Browser, Page } from '@playwright/test';
import { SCREENS, prepare, reached, type Opt } from './a11y-kit';
import { differences, measure, prototype } from '../compare';
export const OUT = process.env.Q301_OUT ?? '/tmp/claude-0/s/640307448195/scratchpad/';
export const SUBJECTS = ['drawing', 'phonetics', 'gymnastics', 'football'] as const;
export const PROTO: Record<string, string> = { drawing: 'drawing', phonetics: 'phonetics', gymnastics: 'gym', football: 'football' };
/** The app's test id against the prototype's own route name, and what the prototype has to know first. */
export const ROUTE: Record<number, [string, string]> = { 1: ['welcome', ''], 2: ['auth', ''], 3: ['b_profile', "S.teach=['drawing'];S.sessions=[]"], 4: ['b_academy', 'S.sessions=[]'], 5: ['b_schedule', 'S.sessions=[];S.f.b=false;S.f.s=false'], 6: ['b_review', ''], 7: ['build', ''], 8: ['profprev', ''], 9: ['personalise', ''],
  10: ['a_invite', "S.entry='A'"], 11: ['a_verify', "S.entry='A'"], 12: ['a_role', "S.entry='A'"], 13: ['a_profile', "S.entry='A'"], 14: ['a_assigned', "S.entry='A'"], 15: ['today', ''], 16: ['plan', ''], 17: ['prep', ''], 18: ['try', ''], 19: ['ideas', ''], 20: ['roadmap', ''], 21: ['classes', ''], 22: ['class', ''], 23: ['cancel', ''], 24: ['attendance', ''], 25: ['students', ''], 26: ['addstudents', ''], 27: ['student', ''] };
export const note = (file: string, o: object) => appendFileSync(`${OUT}${file}.jsonl`, JSON.stringify(o) + '\n');
export async function openApp(page: Page, n: number, o: Opt, mode = 'ok') { const [, id, go] = SCREENS.find(s => s[0] === n)!; await prepare(page, o, mode); await go(page, o); await reached(page, id); return id; }
export const v6 = (browser: Browser, n: number, subject: string, more = '', ms?: number) => prototype(browser, ROUTE[n][0], { ms, state: `S.exp='${PROTO[subject]}';S.theme=0;S.pal=0;S.teach=null;setStage(7);${ROUTE[n][1]};${more}` });
export { differences, measure };
