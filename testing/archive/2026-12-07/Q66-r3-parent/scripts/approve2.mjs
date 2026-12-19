export default async function({page,L,log,q}){
  const child=q.get('child');
  { const b=page.getByRole('button',{name:'Back to students',exact:true}); if(await b.count()){ await b.click(); await page.waitForTimeout(1500);} }
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1500);
  const sb=page.getByRole('button',{name:'Students',exact:true}); if(await sb.count()) await sb.click(); await page.waitForTimeout(800);
  await page.getByRole('button',{name:'View profile for '+child,exact:true}).click(); await page.waitForTimeout(2500);
  const rf=page.getByRole('button',{name:'Refresh Parent requests'}); if(await rf.count()){ await rf.first().click(); await page.waitForTimeout(3000); }
  await page.getByRole('checkbox',{name:'I verified the guardian and child match for '+child,exact:true}).scrollIntoViewIfNeeded(); await L.shot(page,q.get('id')||'setup-approve','01-coach-sees-request-'+child.split(' ')[0]);
  await page.getByRole('checkbox',{name:'I verified the guardian and child match for '+child,exact:true}).click();
  await page.getByRole('button',{name:'Approve Parent connection for '+child,exact:true}).click();
  await page.getByText('Connection approved. Previously shared feedback is now available to this parent.',{exact:true}).waitFor({timeout:40000}); log('approved '+child); await L.shot(page,q.get('id')||'setup-approve','02-approved-'+child.split(' ')[0]);
}
