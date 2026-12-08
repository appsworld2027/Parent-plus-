// QA-PC-011 T1: signed-out parent opens the invite link, signs up, creates family + child; Connect must open with the code filled.
// q.r = parent role (email), q.tag = invite file, q.who = display name
import fs from 'node:fs';
export default async function({browser,L,log,q}){
  const id='QA-PC-011'; const r=q.get('r'); const inv=JSON.parse(fs.readFileSync(`/tmp/claude-0/s/934626150196/scratchpad/r3/creds/Q61-review/invite-${q.get('tag')}.json`,'utf8'));
  const ctx=await L.newCtx(browser); const page=await ctx.newPage(); const urls=[]; page.on('framenavigated',f=>{ if(f===page.mainFrame()) urls.push(f.url().replace(/invite=[0-9a-f]+/,'invite=<CODE>')); });
  await page.goto(L.BASE+'/parent#invite='+inv.code,{waitUntil:'networkidle'}); await page.waitForTimeout(1500);
  const after=await page.evaluate(()=>({href:location.href,hash:location.hash,hist:history.length,ss:Object.keys(sessionStorage),ls:Object.keys(localStorage)}));
  log('T1 after load: hash="'+after.hash+'" href='+after.href+' historyLen='+after.hist+' sessionStorage keys='+after.ss.join(',')+' localStorage keys='+after.ls.join(','));
  log('T1 code in URL/history? '+(JSON.stringify(urls).includes(inv.code))+' urls='+JSON.stringify(urls)); await L.shot(page,id,'02-link-opened-signed-out');
  await page.getByRole('button',{name:'Create an account',exact:true}).click(); await page.waitForTimeout(800);
  await page.getByLabel('Email address',{exact:true}).fill(L.emailFor(r)); await page.getByLabel('Password',{exact:true}).fill(L.PW); await page.getByLabel('Confirm password',{exact:true}).fill(L.PW);
  await page.getByRole('button',{name:'Create account',exact:true}).click(); await page.getByLabel('Your parent name',{exact:true}).waitFor({timeout:90000});
  await page.getByLabel('Your parent name',{exact:true}).fill(q.get('who')||'Priya Test'); await page.getByLabel('Family name',{exact:true}).fill('Q61 Test family '+r);
  await page.getByRole('button',{name:'Create my family workspace',exact:true}).click(); await page.getByLabel('Coach invitation code',{exact:true}).waitFor({timeout:90000}).catch(()=>{}); await page.waitForTimeout(2000);
  log('T1 after family: URL='+page.url().replace(inv.code,'<CODE>')+' pending key still stored='+await page.evaluate(()=>!!sessionStorage.getItem('parentplus.invite-link.v1')));
  let t=await L.text(page,3500); log('T1 screen after family: '+t.split('\n').filter(l=>/invitation|Connect|code|Choose your child|Review coach|Add my first child/i.test(l)).join(' | '));
  await L.shot(page,id,'03a-after-family-'+r);
  const val0=await page.getByLabel('Coach invitation code',{exact:true}).inputValue().catch(()=>null); log('T1 Connect already open with code filled right after family creation: '+(val0===inv.code));
  const val=val0; log('T1 code field filled with full code: '+(val===inv.code)+' (len '+(val||'').length+')');
  await L.shot(page,id,'03-connect-prefilled-'+r);
  log('URL now '+page.url().replace(inv.code,'<CODE>')); 
  if(q.get('claim')){ await page.getByLabel('Child receiving this feedback',{exact:true}).selectOption({label:q.get('child')}).catch(e=>log('select err '+e.message.slice(0,60)));
    await page.getByRole('button',{name:'Review coach invitation',exact:true}).click(); await page.waitForTimeout(6000); log('review: '+(await L.text(page,3000)).split('\n').filter(l=>/Coach student|Fictional|right coach|could|not|email/i.test(l)).join(' | ')); await L.shot(page,id,'04-review-'+r);
    const cb=page.getByRole('checkbox',{name:'This is the right coach and child',exact:true}); if(await cb.count()){ await cb.click(); await page.getByRole('button',{name:'Request coach approval',exact:true}).click(); await page.waitForTimeout(6000); log('claim: '+(await L.text(page,3000)).split('\n').filter(l=>/Connection request sent|could not|approval|Waiting/i.test(l)).join(' | ')); await L.shot(page,id,'05-requested-'+r); } }
  await ctx.close();
}
