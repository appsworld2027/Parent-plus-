export default async function({page,L,log}){
  const id='core-fees-X-042'; const cf=page.getByRole('button',{name:'Confirm fee save',exact:true}); await cf.scrollIntoViewIfNeeded();
  const reqs=[]; page.on('request',r=>{ if(/rest\/v1\/rpc\/(create|generate)|rpc\/.*invoice/i.test(r.url())&&r.method()==='POST') reqs.push(r.url().replace(/^.*rpc\//,'')); });
  await cf.dblclick(); await page.waitForTimeout(7000); const t=await L.text(page,3500);
  log('AFTER dblclick: '+t.split('\n').filter(l=>/created|invoice|Created|could|₹/i.test(l)).slice(0,8).join(' | ')); log('invoice rpc POSTs: '+JSON.stringify(reqs)); await L.shot(page,id,'04-after-double-click');
}
