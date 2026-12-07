import {open,BASE,PW,D,txt,shot,waitToday} from './lib.mjs'; import {addStudent} from './h.mjs'; import {mkClass} from './h3.mjs'; import fs from 'node:fs';
const {browser,ctx,page}=await open();
await page.goto(BASE+'/',{waitUntil:'networkidle'});
await page.getByRole('button',{name:'Create an account',exact:true}).click(); await page.waitForTimeout(500);
await page.getByLabel('Email address',{exact:true}).fill('qa-r3-q62-review-coach@example.test'); await page.getByLabel('Password',{exact:true}).fill(PW); await page.getByLabel('Confirm password',{exact:true}).fill(PW);
await page.getByRole('button',{name:'Create account',exact:true}).click(); await page.waitForTimeout(6000);
await page.getByLabel('Your name',{exact:true}).fill('Meera Q62rev Test'); await page.getByLabel('Academy name',{exact:true}).fill('Fictional R3 Q62-review Studio'); await page.getByRole('button',{name:'Create my workspace',exact:true}).click(); await waitToday(page);
console.log('onboarded',(await txt(page,200)));
await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1500);
await page.getByRole('button',{name:'Batches',exact:true}).click().catch(()=>{}); await page.waitForTimeout(3000);
await page.getByRole('button',{name:'Create a batch',exact:true}).click(); await page.waitForTimeout(1500);
await page.getByLabel('Batch name',{exact:true}).fill('Weekday U14'); await page.getByLabel('Room or location',{exact:true}).fill('Studio A'); await page.getByLabel('Monthly fee (₹)',{exact:true}).fill('2500');
await page.getByRole('button',{name:'Save batch',exact:true}).click({timeout:20000}); await page.waitForTimeout(3000);
let i=0; for(const n of ['Ria Test','Aarav Test','Kiara Test']){ i++; await addStudent(page,n,{phone:'+91 90000 620'+String(10+i)}); console.log(n,(await txt(page,200)).slice(0,100)); }
for(const [d,s,e] of [['2026-12-08','16:00','17:00'],['2026-12-09','16:00','17:00'],['2026-12-10','16:00','17:00'],['2026-12-11','16:00','17:00'],['2026-12-12','16:00','17:00'],['2026-12-13','16:00','17:00']]) console.log(d,await mkClass(page,d,s,e));
await ctx.storageState({path:D+'coach-state.json'}); await shot(page,'setup','done'); await browser.close();
