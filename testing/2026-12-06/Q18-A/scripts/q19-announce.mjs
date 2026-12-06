// Q19 write journey S-39: announcement audience counts, empty text refused, unfilled {template} refused, send once (real backend).
import { open, shot, text, signIn, emailFor } from './lib.mjs';
const RUN = process.env.RUN || 'b1'; const ID = 'class-announcements-V4-S-39';
const { browser, page, log } = await open({ width: 390, height: 1400 });
const calls = []; page.on('response', r => { if (/functions\/v1|rest\/v1\/rpc/.test(r.url())) calls.push(`${r.status()} ${r.url().split('/v1/')[1].replace(/\?.*/, '')}`); });
await signIn(page, emailFor(RUN));
const body = async () => { const b = (await text(page)); const i = b.indexOf('Announce to a batch'); return b.slice(i, i + 700); };
const msg = page.getByLabel('Announcement message');
await msg.scrollIntoViewIfNeeded();
const post = page.getByRole('button', { name: 'Post announcement' });
console.log('AUDIENCE', await body()); console.log('empty: post disabled', await post.isDisabled());
await shot(page, ID, '01-audience');
let n = calls.length; if (!(await post.isDisabled())) { await post.click(); await page.waitForTimeout(2000); console.log('EMPTY', await body(), calls.slice(n)); }
await shot(page, ID, '02-empty');
await msg.fill('Hello {name}, class moves to {time}.'); n = calls.length; if (!(await post.isDisabled())) { await post.click(); await page.waitForTimeout(2500); } else console.log('template: disabled');
console.log('TEMPLATE', await body(), calls.slice(n)); await shot(page, ID, '03-template');
const T = 'Q19 test notice: bring an apron on Sunday.';
await msg.fill(T); n = calls.length; await post.dblclick(); await page.waitForTimeout(3500);
console.log('SENT', await body(), calls.slice(n)); await shot(page, ID, '04-sent');
await msg.fill(T); n = calls.length; if (!(await post.isDisabled())) { await post.click(); await page.waitForTimeout(3000); }
console.log('AGAIN', await body(), calls.slice(n)); await shot(page, ID, '05-same-text-again');
console.log(JSON.stringify(log.failed), JSON.stringify(log.pageerror));
await browser.close();
