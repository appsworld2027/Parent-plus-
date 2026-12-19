// coach: create a Parent invitation for q.child with guardian email q.g (role email part); stores code+message in creds dir (not repo)
import fs from 'node:fs';
export default async function({page,L,log,q}){
  const child=q.get('child'); const gmail=L.emailFor(q.get('g'));
  { const b=page.getByRole('button',{name:'Back to students',exact:true}); if(await b.count()){ await b.click(); await page.waitForTimeout(1500);} }
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1500);
  const sb=page.getByRole('button',{name:'Students',exact:true}); if(await sb.count()) await sb.click(); await page.waitForTimeout(800);
  await page.getByRole('button',{name:'View profile for '+child,exact:true}).click(); await page.waitForTimeout(2500);
  await page.getByLabel('Invitation guardian email',{exact:true}).fill(gmail);
  await page.getByRole('checkbox',{name:'I checked the intended guardian email',exact:true}).click();
  await page.getByRole('button',{name:'Create Parent invitation',exact:true}).click();
  const code=page.getByLabel('Parent invitation code',{exact:true}); await code.waitFor({timeout:40000});
  const c=(await code.innerText()).trim(); await code.scrollIntoViewIfNeeded(); await L.shot(page,'QA-PC-011','01-coach-invite-'+child.split(' ')[0]);
  let msg=''; try{ await page.evaluate(()=>{ window.__clip=null; navigator.clipboard.writeText=async t=>{ window.__clip=t; }; }); await page.getByRole('button',{name:'Copy Parent invitation'}).click(); await page.waitForTimeout(800); msg=await page.evaluate(()=>window.__clip); }catch(e){ msg='clipboard error '+e.message.slice(0,80); }
  fs.writeFileSync(`/tmp/claude-0/s/934626150196/scratchpad/r3/creds/Q61-review/invite-${q.get('tag')}.json`,JSON.stringify({code:c,msg}),{mode:0o600});
  log('invite '+q.get('tag')+' created for '+child+' guardian '+gmail+'; code length '+c.length+'; message: '+msg.replace(c,'<CODE>')); log((await L.text(page,6000)).split('\n').filter(l=>/Invitation|copied|Single use/.test(l)).join(' | '));
}
