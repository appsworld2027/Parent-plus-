export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.parent.page;
 let alerted=false; page.on('dialog',d=>{alerted=true; d.dismiss();});
 const r=page.getByRole('button',{name:/Refresh/}); if(await r.count()) await r.first().click().catch(()=>{}); await page.waitForTimeout(3500);
 const t=(await L.text(page,8000)); const i=t.indexOf('How your coach teaches'); log(t.slice(i,i+500).replace(/\n/g,' | ')); log('dialog fired: '+alerted);
 await page.locator('text=How your coach teaches').first().scrollIntoViewIfNeeded().catch(()=>{});
 await H.shots(page,['teaching-path-X-019','teaching-path-X-029'],'R01-parent');
}
