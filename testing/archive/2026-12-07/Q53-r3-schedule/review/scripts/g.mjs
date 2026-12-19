export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.parent.page;
 await page.getByRole('tab',{name:/Parent Home/}).click().catch(()=>{}); 
 const r=page.getByRole('button',{name:/Refresh/}); if(await r.count()) await r.first().click().catch(()=>{}); await page.waitForTimeout(3500);
 const t=(await L.text(page,6000)); log(t.split('\n').filter(l=>/cancel|Class update|unwell|From|coach/i.test(l)).join(' | '));
 await page.locator('text=Class update').first().scrollIntoViewIfNeeded().catch(()=>{});
 await H.shots(page,['cancel-reason-X-010'],'R03-parent-notice');
}
