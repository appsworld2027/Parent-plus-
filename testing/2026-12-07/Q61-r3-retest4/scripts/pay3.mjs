export default async function({page,L,log,q}){
  const id='core-fees-X-042'; const posts=[]; page.on('request',r=>{ if(/record_manual_fee_payment|collect_student_fee/.test(r.url())&&r.method()==='POST') posts.push(r.url().replace(/^.*rpc\//,'')); });
  await page.getByLabel('Amount received (₹)',{exact:true}).fill('500');
  if(await page.getByRole('button',{name:'Review manual payment',exact:true}).count()){ await page.getByRole('button',{name:'Review manual payment',exact:true}).click(); await page.waitForTimeout(1500);} log(JSON.stringify((await L.buttons(page)).filter(b=>/Save|Confirm|Review|Cancel/.test(b))));
  const sv=page.getByRole('button',{name:'Confirm fee save',exact:true}); log('click target: '+await sv.innerText()); await sv.dblclick(); await page.waitForTimeout(7000);
  const t=await L.text(page,4000); log('AFTER: '+t.split('\n').filter(l=>/Recorded|Receipt|₹|received|saved/i.test(l)).slice(0,10).join(' | ')); log('POSTs: '+JSON.stringify(posts)); await L.shot(page,id,'05-record-payment-after-double-click');
}
