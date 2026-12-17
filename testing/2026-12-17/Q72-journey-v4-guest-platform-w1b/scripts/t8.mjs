import {chromium} from './mock.mjs';import {PREVIEW} from './lib.mjs';
const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();
await p.goto(PREVIEW+'/?devtools=1');await p.waitForTimeout(2500);await p.getByText('Explore interface preview').first().click();await p.waitForTimeout(1500);await p.getByText('☰').click();await p.waitForTimeout(800);await p.getByText('Support and safety').first().click();await p.waitForTimeout(1500);
await p.getByText('Run safe error check').click();await p.waitForTimeout(1500);
console.log(await p.evaluate(()=>Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k).slice(0,200)]))));
await b.close();
