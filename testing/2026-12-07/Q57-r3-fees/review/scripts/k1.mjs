export default async function({page,L,log}){
  await page.getByRole('tab',{name:'Fees',exact:true}).click({force:true}); await page.waitForTimeout(2500);
  const bf=page.getByRole('button',{name:'Back to fees',exact:true}); if(await bf.count()) await bf.first().click().catch(()=>{}); await page.waitForTimeout(800);
  await page.getByRole('button',{name:'Fee plan',exact:true}).click(); await page.waitForTimeout(2500);
  // UPI SC-002
  const upi=page.getByPlaceholder(/UPI id/), nm=page.getByPlaceholder(/Name families see/);
  const sv=page.getByRole('button',{name:'Save payment details',exact:true});
  for(const v of ['abc','a@','@bank','name bank@x']){ await upi.fill(v); await nm.fill('Clay Studio Test'); await sv.click(); await page.waitForTimeout(1500); const c=page.getByRole('button',{name:/Confirm/}); if(await c.count()) {await c.first().click(); await page.waitForTimeout(2000);} log('UPI '+JSON.stringify(v)+': '+(await L.lines(page,/valid UPI|Saved|Enter|payee|name families/i,3500)).slice(0,3).join(' / ')); }
  await upi.fill('abc'); await nm.fill('Clay Studio Test'); await sv.click(); await page.waitForTimeout(1500); await L.shot(page,'coach-w3-money-SC-002','R15-01-bad-upi');
  await nm.fill(''); await upi.fill('qa57review@okbank'); await sv.click(); await page.waitForTimeout(1500); log('empty payee: '+(await L.lines(page,/Enter|name families|Saved/i,3500)).slice(0,3).join(' / '));
  // helper per class
  await page.getByRole('button',{name:'Per class',exact:true}).click(); await page.waitForTimeout(500);
  const rc=page.getByLabel('Rupees per class'), cn=page.getByLabel('Classes this month');
  for(const [r,c] of [['200','8'],['200','9'],['200','0'],['-5','8'],['abc','8'],['1e3','8'],['12.345','8']]){ await rc.fill(r); await cn.fill(c); await page.waitForTimeout(500); log('PC '+r+'x'+c+': '+(await L.lines(page,/child:|Enter|must|between|plain|1 to|valid/i,4500)).filter(l=>!/Sibling|Rupees per/.test(l)).slice(0,3).join(' / ')); if(r==='200'&&c==='9') await L.shot(page,'coach-plus-week-fees-unwell-FP-02','R16-01-200x9'); }
}
