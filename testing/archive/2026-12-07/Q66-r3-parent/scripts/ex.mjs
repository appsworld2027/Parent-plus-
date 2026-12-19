// generic explorer: q.tab, q.click (button names, | separated), prints text+buttons
export default async function({page,L,log,q}){
  const tab=q.get('tab'); if(tab){ await page.getByRole('tab',{name:tab,exact:true}).click({timeout:15000}).catch(async()=>{ await page.getByRole('button',{name:'Back to classes'}).click().catch(()=>{}); await page.getByRole('tab',{name:tab,exact:true}).click(); }); await page.waitForTimeout(2500); }
  for(const c of (q.get('click')||'').split('|').filter(Boolean)){ await page.getByRole('button',{name:c}).first().click({timeout:15000}); await page.waitForTimeout(1800); }
  log(await L.text(page,+q.get('n')||3500)); log(JSON.stringify(await L.buttons(page)));
}
