export default async function({ctx,page,L,log}){
  const p=page; await p.getByRole('tab',{name:'Today',exact:true}).click(); await p.waitForTimeout(9000);
  const open=async()=>{ const b=p.getByRole('button',{name:'I cannot teach today'}); if(await b.count()){ await b.click(); await p.waitForTimeout(6000);} };
  const seg=async()=>{ const t=await L.text(p,5000); const i=t.indexOf('I cannot teach today'); const j=t.indexOf('Today’s classes',i+30); return t.slice(i,j>0?j:i+900).replace(/\n/g,' | '); };
  await open(); log('OPEN: '+await seg()); await L.shot(p,'coach-plus-week-fees-unwell-UN-02','01-preview');
  // A: server error on cancel
  await p.route('**/rest/v1/rpc/cancel_classes_for_day',r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"injected QA fault"}'}));
  await p.getByRole('button',{name:/Cancel today.s classes/}).click(); await p.waitForTimeout(4000); log('A server500: '+await seg()); await L.shot(p,'coach-plus-week-fees-unwell-UN-09','01-cancel-500');
  await p.unroute('**/rest/v1/rpc/cancel_classes_for_day');
  // B: offline
  await ctx.setOffline(true); await p.getByRole('button',{name:/Cancel today.s classes/}).click().catch(()=>log('btn gone')); await p.waitForTimeout(4000); log('B offline: '+await seg()); await L.shot(p,'coach-plus-week-fees-unwell-X-033','01-offline-cancel');
  await ctx.setOffline(false); await p.waitForTimeout(1500);
  const rows=await p.evaluate(()=>null);
  // D: real
  await p.getByRole('button',{name:/Cancel today.s classes/}).click(); await p.waitForTimeout(6000); log('D cancelled: '+(await L.text(p,5000)).split('Today is cancelled')[1]?.slice(0,900).replace(/\n/g,' | ')); await L.shot(p,'coach-plus-week-fees-unwell-UN-02','02-cancelled-notices');
  // send with failure
  await p.route('**/rest/v1/rpc/send_batch_announcement',r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"injected QA fault"}'}));
  await p.getByRole('button',{name:/Send notice to/}).first().click(); await p.waitForTimeout(3500); log('E send500: '+(await L.text(p,5000)).split('Today is cancelled')[1]?.slice(0,600).replace(/\n/g,' | ')); await L.shot(p,'coach-plus-week-fees-unwell-UN-07','01-send-failed');
  await p.unroute('**/rest/v1/rpc/send_batch_announcement');
  await p.getByRole('button',{name:/Try sending again|Send notice to/}).first().click(); await p.waitForTimeout(5000); log('F send ok: '+(await L.text(p,5000)).split('Today is cancelled')[1]?.slice(0,500).replace(/\n/g,' | ')); await L.shot(p,'coach-plus-week-fees-unwell-UN-H1','01-sent');
  await p.reload({waitUntil:'domcontentloaded'}); await p.waitForTimeout(10000); const t=await L.text(p,5000); const i=t.indexOf('Today’s classes'); log('AFTER RELOAD: '+t.slice(i,i+600).replace(/\n/g,' | ')); await L.shot(p,'coach-plus-week-fees-unwell-X-029','01-after-reload');
}
