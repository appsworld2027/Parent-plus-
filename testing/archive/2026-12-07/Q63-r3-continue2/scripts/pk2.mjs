export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; await H.openBatch(page,'Sunrise Under-10'); await page.waitForTimeout(3000);
 await page.getByRole('button',{name:/Describe changes to how you teach/}).first().click(); await page.waitForTimeout(1000); log('A '+JSON.stringify((await H.controls(page)).filter(x=>/words|Draft|Next|Skip|Create|Prefer|Back|Start|Record|Question/i.test(x))));
 await page.getByLabel('Your words (check and correct)',{exact:true}).fill('Fault test words (fictional Q63)'); await page.getByRole('button',{name:'Draft my path'}).click(); await page.waitForTimeout(1500); log('B '+JSON.stringify((await H.controls(page)).filter(x=>/words|Draft|Next|Skip|Create|Prefer|Back|Start|Record|Question|Stage/i.test(x))));
 const t=(await L.text(page,30000)).split('\n'); const i=t.findIndex(l=>/^Teaching path$/.test(l)); log(t.slice(i,i+10).join(' | '));
}
