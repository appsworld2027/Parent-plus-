import {chromium} from 'playwright';
import fs from 'fs';
import {load,OUT,get} from './lib.mjs';
const s=load();const F=s.flagCoach;const BASE='https://parent-plus-varcel-2vilf55gz-appsworld2027.vercel.app';
const rows=async()=>(await get('visitor_requests?select=id&coach_user_id=eq.'+F.uid,F.token)).body.length;
const out={before:await rows()};
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
const txt=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
try{const ctx=await b.newContext({deviceScaleFactor:1,viewport:{width:430,height:900}});const page=await ctx.newPage();
await page.goto(BASE+'/c/'+F.pageToken,{waitUntil:'networkidle'});await page.waitForTimeout(3000);
await page.getByText('Ask for a trial').first().click();await page.waitForTimeout(1500);
out.form=(await txt(page)).slice(0,900);out.inputs=await page.locator('input,textarea').count();
const labels=await page.locator('input,textarea').evaluateAll(els=>els.map(e=>(e.getAttribute('aria-label')||e.placeholder||e.name||e.type)));out.labels=labels;
await page.screenshot({path:OUT+'/evidence/Q80-ADV38-ui-02-form.png',fullPage:true});
const fill=async(re,v)=>{const el=page.getByLabel(re).first();if(await el.count())await el.fill(v);};
await fill(/^Child first name/i,'Spamkid');await fill(/^Child age/i,'9');await fill(/^Your first name/i,'Sunita');await fill(/^Your phone/i,'9833300001');await fill(/^Note for/i,'ui spam');
await page.screenshot({path:OUT+'/evidence/Q80-ADV38-ui-03-filled.png',fullPage:true});
out.sendButtons=(await page.getByRole('button').allInnerTexts()).join(' / ');
const send=page.getByRole('button',{name:/send|submit|request/i}).first();
for(let i=0;i<3;i++){if(await send.count()){await send.click().catch(()=>{});await page.waitForTimeout(2500);}}
out.after=(await txt(page)).slice(0,900);await page.screenshot({path:OUT+'/evidence/Q80-ADV38-ui-04-after.png',fullPage:true});
}catch(e){out.err=e.message.slice(0,200);}finally{await b.close();}
out.rowsAfter=await rows();
fs.writeFileSync(OUT+'/evidence/ui38d_result.json',JSON.stringify(out,null,1));console.log(JSON.stringify(out,null,1));
