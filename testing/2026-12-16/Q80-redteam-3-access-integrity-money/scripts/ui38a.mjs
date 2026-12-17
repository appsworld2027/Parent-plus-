import {chromium} from 'playwright';
import {load,OUT,rpc,short} from './lib.mjs';
const s=load();const F=s.flagCoach;const BASE='https://parent-plus-varcel-2vilf55gz-appsworld2027.vercel.app';
console.log(short(await rpc('set_batch_on_page',{target_batch:F.batch,show:true,seats:3},F.token),150));
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
try{const ctx=await b.newContext({deviceScaleFactor:1,viewport:{width:430,height:900}});const page=await ctx.newPage();
for(const p of ['/c/'+F.slug,'/p/'+F.pageToken]){const r=await page.goto(BASE+p,{waitUntil:'networkidle'});await page.waitForTimeout(3000);console.log(p.slice(0,20),r.status(),(await page.locator('body').innerText()).replace(/\n+/g,' | ').slice(0,500));}
await page.screenshot({path:OUT+'/evidence/Q80-ADV38-ui-01-public.png',fullPage:true});
}finally{await b.close();}
