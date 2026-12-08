import fs from 'node:fs'; import {BASE,openCP,fill,lines} from './cpl.mjs';
export default async function({page,L,log}){
  const P='coach-plus-coach-page-'; const calls=[]; page.on('request',r=>{ if(/rpc\/(publish|unpublish|save)_coach_page/.test(r.url())) calls.push(r.url().split('rpc/')[1]); });
  await page.reload({waitUntil:'networkidle'}); await L.waitToday(page); await openCP(page,L);
  await fill(page,{...BASE,activity:'q60 Pottery',about:'q60 weekend clay classes for young kids in a small group',area:'Koramangala, Bengaluru'});
  await page.getByRole('button',{name:/^(Save draft|Save changes)$/}).click(); await page.waitForTimeout(3500);
  log('status '+await page.getByTestId('coach-page-status').innerText()+' msg '+await page.getByTestId('coach-page-message').innerText());
  // preview with no publish call
  calls.length=0; await page.getByRole('button',{name:'Preview what parents see'}).click(); await page.waitForTimeout(800); log('CP-14 preview calls='+JSON.stringify(calls)+' shown='+await page.getByTestId('coach-page-preview').count());
  await page.getByTestId('coach-page-preview').scrollIntoViewIfNeeded(); for(const id of ['CP-14','X-036','X-044']) await L.shot(page,P+id,'01-preview-nothing-public');
  await page.getByRole('button',{name:'Hide preview'}).click();
  // share
  await page.getByRole('button',{name:'Share page by link'}).click(); await page.waitForTimeout(4000);
  const link1=(await page.getByTestId('coach-page-link').innerText()).trim(); log('shared msg='+await page.getByTestId('coach-page-message').innerText()+' status='+await page.getByTestId('coach-page-status').innerText()+' tokenlen='+link1.split('/c/')[1]?.length);
  await page.getByTestId('coach-page-link').scrollIntoViewIfNeeded(); for(const id of ['CP-06','X-055']) await L.shot(page,P+id,'01-shared-link');
  fs.writeFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/creds/Q60/link1.txt',link1,{mode:0o600});
  // signed-out visitor
  const pub=async(link,tag,size=[390,844],ids=[])=>{ const o=await L.open({size}); const rs=[]; o.page.on('response',async r=>{ if(/rpc\/get_shared_coach_page/.test(r.url())) rs.push(r.status()+' '+(await r.text().catch(()=>'')).slice(0,400)); });
    await o.page.goto(link,{waitUntil:'networkidle'}); await o.page.waitForTimeout(3500); const t=(await L.text(o.page,2500)).replace(/\n+/g,' | ');
    log(`PUBLIC ${tag}: ${t.slice(0,420)}`); log('  rpc: '+rs.join(' || ').replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g,'<uuid>')); for(const id of ids) await L.shot(o.page,P+id,tag); const hs=await o.page.content(); log('  html has token='+hs.includes(link.split('/c/')[1])+' email='+/@example/.test(hs)); await o.browser.close(); return rs; };
  await pub(link1,'02-public-390',[390,844],['CP-07','CP-07-V2','X-047','X-047-V2','X-035','X-043']);
  await pub(link1,'03-public-1280',[1280,800],['X-060']); await pub(link1,'04-public-320',[320,640],['X-060','CP-H3','X-060']);
  // stop sharing
  await page.getByRole('button',{name:'Stop sharing'}).click(); await page.waitForTimeout(3500); log('stop msg='+await page.getByTestId('coach-page-message').innerText()+' status='+await page.getByTestId('coach-page-status').innerText()+' values kept='+await page.getByLabel('Activity',{exact:true}).inputValue());
  await page.getByTestId('coach-page-message').scrollIntoViewIfNeeded(); for(const id of ['CP-09','X-055','X-048']) await L.shot(page,P+id,'02-stopped');
  await pub(link1,'05-old-link-dead',[390,844],['CP-09','X-048','X-055']);
  // unknown token for comparison
  await pub(link1.replace(/\/c\/.{64}/,'/c/'+'a'.repeat(64)),'06-unknown-token',[390,844],['X-048']);
  await page.getByRole('button',{name:'Share page by link'}).click(); await page.waitForTimeout(4000);
  const link2=(await page.getByTestId('coach-page-link').innerText()).trim(); log('relink different='+(link1!==link2)+' msg='+await page.getByTestId('coach-page-message').innerText()); fs.writeFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/creds/Q60/link2.txt',link2,{mode:0o600});
  await page.getByTestId('coach-page-link').scrollIntoViewIfNeeded(); for(const id of ['CP-09','X-055']) await L.shot(page,P+id,'03-reshared-new-link');
  await pub(link1,'07-old-link-after-reshare',[390,844],['X-055']); await pub(link2,'08-new-link',[390,844],['X-055','CP-09']);
  log('calls '+JSON.stringify(calls));
}
