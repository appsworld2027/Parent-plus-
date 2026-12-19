import { shot } from './lib.mjs'; import { toBatch, sect } from './lib2.mjs';
const { browser, page } = await toBatch();
console.log('50', await sect(page, 'Trial requests |', 700)); await shot(page, 'Q24-TR', '50-expired');
await browser.close();
