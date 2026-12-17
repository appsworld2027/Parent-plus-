import {chromium} from './mock.mjs';import {PREVIEW} from './lib.mjs';
const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();
await p.goto(PREVIEW+'/?devtools=1');await p.waitForTimeout(2500);await p.getByText('Explore interface preview').first().click();await p.waitForTimeout(1500);await p.getByText('☰').click();await p.waitForTimeout(800);await p.getByText('Support and safety').first().click();await p.waitForTimeout(1500);
await p.getByText('Test screen recovery').click();await p.waitForTimeout(1000);
for(let i=0;i<2;i++){await p.getByRole('button',{name:'Try again'}).click();await p.waitForTimeout(1500);console.log('after try',i,(await p.innerText('body')).replace(/\n/g,' | ').slice(0,120));}
await b.close();
