import * as H from './h5.mjs';
export default async function({coach:page,L,log,q}){ await page.reload({waitUntil:'networkidle'}); for(let i=0;i<3;i++){ if(await page.getByRole('tab',{name:'Today',exact:true}).count()) break; await page.getByRole('button',{name:'Retry',exact:true}).click({timeout:2000}).catch(()=>{}); await page.waitForTimeout(5000); }
  await H.waitNeeds(page); await page.waitForTimeout(2000); const t=await H.text(page,9000); const i=t.indexOf('Messages'); log(t.slice(i,i+300).replace(/\n/g,' | ')); log(JSON.stringify((await H.btns(page)).filter(b=>/message|unread|reply|Ria/i.test(b))));
  await H.shotAt(page,'coach-v3-nav-today-SC-016','01-messages-slot','Messages',{exact:true}); }
