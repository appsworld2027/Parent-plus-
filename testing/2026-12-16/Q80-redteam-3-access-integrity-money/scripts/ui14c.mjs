import {chromium} from 'playwright';
import fs from 'fs';
import {load,PW,OUT,get,rpc} from './lib.mjs';
const s=load();const F=s.flagCoach;const BASE='https://parent-plus-varcel-2vilf55gz-appsworld2027.vercel.app';
const snap=async()=>JSON.stringify({i:(await get('fee_invoices?select=*&academy_id=eq.'+F.academy+'&order=id',F.token)).body,b:(await get('batches?select=id,monthly_fee_paise&academy_id=eq.'+F.academy,F.token)).body});
const before=await snap();const sc0=(await get('growth_scenarios?select=id',F.token)).body.length;
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
const txt=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');const out={};
try{
const ctx=await b.newContext({deviceScaleFactor:1,viewport:{width:430,height:900}});const page=await ctx.newPage();
await page.goto(BASE+'/',{waitUntil:'networkidle'});
await page.getByLabel(/email/i).first().fill(F.email);await page.getByLabel(/password/i).first().fill(PW);
await page.getByRole('button',{name:/^sign in$/i}).first().click();await page.waitForTimeout(9000);
await page.getByText('A little look at your coaching world').first().click();await page.waitForTimeout(2500);
await page.getByText('Explore possibilities').first().click();await page.waitForTimeout(3000);
out.sim=(await txt(page)).slice(0,1500);out.buttons=(await page.getByRole('button').allInnerTexts()).join(' / ').slice(0,500);out.inputs=await page.locator('input').count();
await page.screenshot({path:OUT+'/evidence/Q80-ADV14-ui-03-simulator.png',fullPage:true});
}catch(e){out.err=e.message.slice(0,200);}finally{await b.close();}
out.unchanged=(await snap())===before;out.scenarios=[sc0,(await get('growth_scenarios?select=id',F.token)).body.length];
fs.writeFileSync(OUT+'/evidence/ui14c_result.json',JSON.stringify(out,null,1));console.log(JSON.stringify(out,null,1));
