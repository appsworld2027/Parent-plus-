import {chromium} from 'playwright';
import fs from 'fs';
import {load,PW,OUT,get,http} from './lib.mjs';
const s=load();const F=s.flagCoach;const BASE='https://parent-plus-varcel-2vilf55gz-appsworld2027.vercel.app';
const ids=(await get('growth_scenarios?select=id&limit=10',F.token)).body;for(const r of ids)await http('/rest/v1/growth_scenarios?id=eq.'+r.id,{method:'DELETE',token:F.token});
const snap=async()=>JSON.stringify({i:(await get('fee_invoices?select=*&academy_id=eq.'+F.academy+'&order=id',F.token)).body,b:(await get('batches?select=id,monthly_fee_paise&academy_id=eq.'+F.academy,F.token)).body});
const before=await snap();
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
const txt=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');const out={};
try{
const ctx=await b.newContext({deviceScaleFactor:1,viewport:{width:430,height:900}});const page=await ctx.newPage();
await page.goto(BASE+'/',{waitUntil:'networkidle'});
await page.getByLabel(/email/i).first().fill(F.email);await page.getByLabel(/password/i).first().fill(PW);
await page.getByRole('button',{name:/^sign in$/i}).first().click();await page.waitForTimeout(9000);
await page.getByText('A little look at your coaching world').first().click();await page.waitForTimeout(2500);
await page.getByText('Explore possibilities').first().click();await page.waitForTimeout(2500);
await page.getByText('Explore a simple scenario').first().click();await page.waitForTimeout(3000);
out.sim=(await txt(page)).slice(0,1800);out.buttons=(await page.getByRole('button').allInnerTexts()).join(' / ').slice(0,700);out.inputs=await page.locator('input').count();
await page.screenshot({path:OUT+'/evidence/Q80-ADV14-ui-04-scenario.png',fullPage:true});
const save=page.getByRole('button',{name:/save/i}).first();
if(await save.count()){ const name=page.locator('input').first(); await name.fill('QA Q80 UI what-if').catch(()=>{}); await save.click();await page.waitForTimeout(3000);out.afterSave=(await txt(page)).slice(0,800);await page.screenshot({path:OUT+'/evidence/Q80-ADV14-ui-05-saved.png',fullPage:true});}
}catch(e){out.err=e.message.slice(0,200);}finally{await b.close();}
out.unchanged=(await snap())===before;out.scenarios=(await get('growth_scenarios?select=name',F.token)).body.length;
fs.writeFileSync(OUT+'/evidence/ui14d_result.json',JSON.stringify(out,null,1));console.log(JSON.stringify(out,null,1));
