// new update for q.child (One child), type text, do NOT save, leave via q.leave (tab name), come back to Post and read history
export default async function({page,L,log,q}){
  const id='FIX-404'; await page.getByRole('tab',{name:'Post',exact:true}).click(); await page.waitForTimeout(1500);
  const s=page.getByRole('button',{name:'Start a new update',exact:true}); if(await s.count()) await s.click().catch(()=>{}); await page.waitForTimeout(1000);
  await page.getByLabel('Feedback batch',{exact:true}).selectOption({label:'Q65 Clay A'}); await page.waitForTimeout(1200);
  await page.getByRole('button',{name:'One child',exact:true}).click(); await page.waitForTimeout(1000); await page.getByRole('button',{name:q.get('child'),exact:true}).click(); await page.waitForTimeout(500);
  await page.getByLabel('Observation text',{exact:true}).fill(q.get('text')); await page.waitForTimeout(1500);
  const leave=q.get('leave'); if(leave==='Go back') await page.getByRole('button',{name:'Go back',exact:true}).first().click(); else await page.getByRole('tab',{name:leave,exact:true}).click(); await page.waitForTimeout(3000);
  log('left via tab '+leave+': '+(await L.text(page,600)).replace(/\n/g,' | ').slice(0,300));
  await page.getByRole('tab',{name:'Post',exact:true}).click(); await page.waitForTimeout(4000);
  const t=await L.text(page,7000); log('Post after return: '+t.split('\n').filter(l=>/draft|Draft|Workspace history|observ|Q65|Rolled|Ria|Dev|saved|Resume/i.test(l)).slice(0,14).join(' | '));
  await page.getByText('Workspace history',{exact:true}).first().scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(page,id,q.get('tag')+'-history');
}
