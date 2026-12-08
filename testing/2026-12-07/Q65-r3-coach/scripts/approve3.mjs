export default async function({page,L,log,q}){
  const child=q.get('child');
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1500);
  const sb=page.getByRole('button',{name:'Students',exact:true}); if(await sb.count()) await sb.click(); await page.waitForTimeout(800);
  await page.getByRole('button',{name:'View profile for '+child,exact:true}).click(); await page.waitForTimeout(2500);
  const rf=page.getByRole('button',{name:'Refresh Parent requests'}); if(await rf.count()){ await rf.first().click(); await page.waitForTimeout(3000); }
  await page.getByText('I verified this guardian and child match',{exact:false}).first().click();
  await page.getByRole('button',{name:/^Approve/}).first().click(); await page.waitForTimeout(6000);
  log((await L.text(page,6000)).split('\n').filter(l=>/approved|Approved|Connected|could/i.test(l)).slice(0,5).join(' | ')); await L.shot(page,'setup','02-approved-'+child.split(' ')[0]);
}
