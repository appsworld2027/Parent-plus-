import * as C from './common.mjs';
const b=await C.launch(); const ctx=await C.newCtx(b); const page=await ctx.newPage();
const ev=[]; page.on('response',async r=>{ if(/rpc\//.test(r.url())) ev.push(r.status()+' '+r.url().slice(-40)+' '+(await r.text().catch(()=>'')).slice(0,200)+' REQ '+(r.request().postData()||'').slice(0,300)); });
const mk=async(child,phone,n)=>{
 await page.goto(C.BASE+'/c/0251d1951d524f65adf4386bfe26c990c0dc21df4cf342a29bc14fd7f47f6ad5',{waitUntil:'networkidle'}); await page.waitForTimeout(3000);
 await page.getByRole('button',{name:'Ask for a trial in q59 Trials Batch'}).click(); await page.waitForTimeout(1000);
 await page.getByLabel('Child first name').fill(child); await page.getByLabel('Child age').fill('6'); await page.getByLabel('Your first name').fill('Q64 Parent Test'); await page.getByLabel('Your phone number').fill(phone); await page.getByLabel('Note for the coach').fill('q64 fictional page request '+n);
 await page.getByRole('button',{name:'Send request'}).click(); await page.waitForTimeout(3500);
 console.log((await C.text(page,800)).split('\n').join('|')); await C.shot(page,'trial-requests-X-001','01-visitor-sent-'+n);
};
await mk('Q64 Ria Test','9000064001','A');
console.log(ev.join('\n')); await b.close();
