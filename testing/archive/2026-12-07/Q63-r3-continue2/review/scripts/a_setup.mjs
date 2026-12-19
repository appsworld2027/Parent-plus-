import * as L from './lib.mjs'; import fs from 'node:fs'; import crypto from 'node:crypto';
const CR='/tmp/claude-0/s/934626150196/scratchpad/r3/creds/Q63-review/'; const pw='Rv'+crypto.randomBytes(9).toString('hex')+'!a1'; fs.writeFileSync(CR+'coach.pw',pw,{mode:0o600});
const b=await L.launch(); const {ctx,page}=await L.newPage(b); const F='a_setup.log';
await page.goto(L.BASE,{waitUntil:'networkidle'}); await page.getByRole('button',{name:'Create an account',exact:true}).click(); await page.waitForTimeout(1000);
await page.getByLabel('Email address',{exact:true}).fill('qa-r3-q63-review-coach@example.test'); await page.getByLabel('Password',{exact:true}).fill(pw);
const conf=page.getByLabel(/Confirm password/i); if(await conf.count()) await conf.fill(pw);
await page.getByRole('button',{name:/Create (my )?account|Sign up/i}).first().click();
await page.getByLabel('Your name',{exact:true}).waitFor({timeout:45000}); await page.getByLabel('Your name',{exact:true}).fill('Nila Review Test'); await page.getByLabel('Academy name',{exact:true}).fill('Fictional R3 Q63-review Studio');
await page.getByRole('button',{name:'Create my workspace',exact:true}).click(); await page.getByRole('tab',{name:'Students',exact:true}).waitFor({timeout:45000}); L.log(F,'workspace ok');
async function batch(name,room,instr,fee){ await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1200); const bb=page.getByRole('button',{name:'Batches',exact:true}); if(await bb.count()) await bb.click(); await page.getByRole('button',{name:'Back to batches'}).click().catch(()=>{}); await page.getByRole('button',{name:'Create a batch',exact:true}).click(); await page.waitForTimeout(800);
 await page.getByLabel('Batch name',{exact:true}).fill(name); await page.getByLabel('Room or location',{exact:true}).fill(room); if(instr) await page.getByLabel('Instructor (optional)',{exact:true}).fill(instr); await page.getByLabel('Monthly fee (₹)',{exact:true}).fill(fee); await page.getByRole('button',{name:'Save batch',exact:true}).click(); await page.waitForTimeout(3500); L.log(F,'batch '+name+': '+(await L.lines(page,/saved|Instructor/i,2000)).slice(0,3).join('|')); }
await batch('Review Sunrise','Studio R','Anil Review Test','2500'); await batch('Review Saturday','Studio S','','3000');
await page.context().storageState({path:CR+'coach.state.json'}); fs.chmodSync(CR+'coach.state.json',0o600);
await b.close();
