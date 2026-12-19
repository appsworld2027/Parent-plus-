import {chromium} from 'playwright';
import fs from 'fs';
import {load,OUT,rpc,get,short} from './lib.mjs';
const s=load();const F=s.flagCoach;const BASE='https://parent-plus-varcel-2vilf55gz-appsworld2027.vercel.app';
console.log('show',short(await rpc('set_batch_on_page',{p_batch:F.batch,p_show:true,p_seats:3},F.token),100));
// free hourly cap: delete 'new' junk rows not possible; count
const rows=async()=>(await get('visitor_requests?select=id,status&coach_user_id=eq.'+F.uid,F.token)).body;
const b0=(await rows()).length;
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});const out={before:b0};
const txt=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
try{const ctx=await b.newContext({deviceScaleFactor:1,viewport:{width:430,height:900}});const page=await ctx.newPage();
const r=await page.goto(BASE+'/c/'+F.pageToken,{waitUntil:'networkidle'});await page.waitForTimeout(3500);
out.status=r.status();out.text=(await txt(page)).slice(0,1400);out.buttons=(await page.getByRole('button').allInnerTexts()).join(' / ').slice(0,400);out.inputs=await page.locator('input').count();
await page.screenshot({path:OUT+'/evidence/Q80-ADV38-ui-01-public.png',fullPage:true});
}catch(e){out.err=e.message.slice(0,200);}finally{await b.close();}
fs.writeFileSync(OUT+'/evidence/ui38b_result.json',JSON.stringify(out,null,1));console.log(JSON.stringify(out,null,1));
