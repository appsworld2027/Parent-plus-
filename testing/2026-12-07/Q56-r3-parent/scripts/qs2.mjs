import {api} from './lib5.mjs';
export default async function({parent:page,coach,L,log,q}){
  const S='c2cddccd-622d-4d40-8f3e-42ff5c4258c2',T='02136fd5-ab7f-4f31-91e4-adc7fde7fcba',Z='00000000-0000-4000-8000-000000000001';
  const C=async(fn,b,opts,pg=page)=>{ const r=await api(pg,'POST','/rest/v1/rpc/'+fn,b,opts); return r.status+' '+r.body.slice(0,150); };
  log('wrong child: '+await C('send_parent_signal',{target_session:S,target_student:Z,signal:'running_late'}));
  log('wrong session: '+await C('send_parent_signal',{target_session:Z,target_student:T,signal:'running_late'}));
  log('coach calls valid: '+await C('send_parent_signal',{target_session:S,target_student:T,signal:'running_late'},{},coach));
  log('signed out valid: '+await C('send_parent_signal',{target_session:S,target_student:T,signal:'running_late'},{noauth:true}));
  // UI: send, change, undo
  await page.reload({waitUntil:'networkidle'}); await page.getByRole('tab',{name:/Home/}).first().waitFor({timeout:30000}); await page.waitForTimeout(3500);
  const ev=[]; page.on('request',r=>{ if(/\/rpc\/(send|withdraw)_parent_signal/.test(r.url())) ev.push(r.url().split('/rpc/')[1]+' '+(r.postData()||'').slice(0,120)); });
  const show=async(l,step)=>{ const t=await L.text(page,6000); const a=t.indexOf('Today’s class'); log(l+': '+t.slice(a,a+260).replace(/\n+/g,' / ')); await page.getByText('Today’s class').first().scrollIntoViewIfNeeded(); await L.shot(page,'parent-quick-signals-X-023',step); };
  await show('initial','00-initial');
  await page.getByRole('button',{name:'Running late'}).click(); await page.waitForTimeout(2500); await show('after Running late','01-sent');
  await page.getByRole('button',{name:/Missing today/}).click(); await page.waitForTimeout(2500); await show('changed to Missing today','02-changed');
  const undo=page.getByRole('button',{name:/Undo|Withdraw|Take back|Cancel/i}); log('undo buttons '+await undo.count()+' '+JSON.stringify((await L.buttons(page)).filter(b=>/undo|withdraw|take back|cancel|late|missing|dropped/i.test(b))));
  if(await undo.count()){ await undo.first().click(); await page.waitForTimeout(2500); await show('after undo','03-undo'); }
  log(ev.join(' | '));
}
