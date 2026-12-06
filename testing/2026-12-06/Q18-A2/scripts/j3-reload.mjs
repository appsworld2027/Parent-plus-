import { browser, session, shot, text, toClasses } from './jlib.mjs';
const b = await browser(); const A = await session(b, 'qa-q26-r1-coach@example.test'); const p = A.page;
console.log('storage keys', await p.evaluate(() => [Object.keys(localStorage), Object.keys(sessionStorage)]));
await p.reload(); await p.waitForTimeout(8000);
console.log('AFTER RELOAD', (await text(p)).slice(0, 300).replace(/\n/g, ' | '));
await shot(p, 'core-classes-attendance-X-021--01-after-reload');
await b.close();
