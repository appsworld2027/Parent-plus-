import { open, signIn } from './lib.mjs';
const { browser, page, log } = await open();
await signIn(page, 'qa-q24-1206a-coach@example.test'); console.log(JSON.stringify(log)); await browser.close();
