export default async function({page,L,log,q}){
  const child=q.get('child');
  { const b=page.getByRole('button',{name:'Back to students',exact:true}); if(await b.count()){ await b.click(); await page.waitForTimeout(1500);} }
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1500);
  const sb=page.getByRole('button',{name:'Students',exact:true}); if(await sb.count()) await sb.click(); await page.waitForTimeout(800);
  await page.getByRole('button',{name:'View profile for '+child,exact:true}).click(); await page.waitForTimeout(3000);
  const st=(await L.text(page,6000)).split('\n').filter(l=>/^Approved|Connected|Not connected|not connected yet|Waiting/.test(l)).join(' | '); log('status lines: '+st);
  await page.getByText('Parent connection',{exact:true}).first().scrollIntoViewIfNeeded(); await L.shot(page,q.get('id')||'cmsg','03-coach-status-'+child.split(' ')[0]);
  const box=page.getByLabel('Message',{exact:true}); if(await box.count()){ await box.fill(q.get('text')); await page.getByRole('button',{name:'Send message'}).click(); await page.waitForTimeout(4000); log('sent: '+(await L.text(page,6000)).split('\n').filter(l=>/sent|Sent|could/.test(l)).slice(0,3).join(' | ')); } else log('no message box');
}
