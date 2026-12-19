export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; await page.unroute('**/rest/v1/rpc/**').catch(()=>{});
 const res=[];
 for(const [w,h] of [[320,568],[390,844],[768,1024],[1440,900],[844,390]]){
   await page.setViewportSize({width:w,height:h}); await H.jump(page,'2026-12-08');
   const o={size:w+'x'+h}; const sw=()=>page.evaluate(()=>({sw:document.documentElement.scrollWidth,iw:window.innerWidth,bsw:document.body.scrollWidth}));
   o.schedule=await sw();
   await page.getByRole('button',{name:'Cancel class Saturday U12 at 18:00'}).count().then(async c=>{ if(c){ await page.getByRole('button',{name:'Cancel class Saturday U12 at 18:00'}).scrollIntoViewIfNeeded(); }});
   await H.shots(page,['cancel-reason-X-025','class-instructor-X-023','class-reminders-X-023'],'01-schedule-'+w+'x'+h);
   const rem=page.getByRole('button',{name:'Remind families about Sunrise Under-10 at 16:00'}); o.remindVisible=await rem.isVisible().catch(()=>false);
   await page.getByRole('button',{name:'Cancel class Sunrise Under-10 at 16:00'}).click(); await page.waitForTimeout(700); o.cancelDialog=await sw(); o.confirmVisible=await page.getByRole('button',{name:'Confirm cancel class'}).isVisible().catch(()=>false);
   await H.shots(page,['cancel-reason-X-025'],'02-cancel-dialog-'+w+'x'+h); await page.getByRole('button',{name:'Keep class'}).click().catch(()=>{}); await page.waitForTimeout(500);
   await page.getByRole('button',{name:'Edit class Sunrise Under-10 at 16:00'}).click(); await page.waitForTimeout(1200); o.editForm=await sw(); o.instrVisible=await page.getByLabel(/Instructor for this class/).isVisible().catch(()=>false); await H.shots(page,['class-instructor-X-023'],'02-edit-form-'+w+'x'+h);
   res.push(JSON.stringify(o)); }
 await page.setViewportSize({width:390,height:844}); log(res.join('\n'));
}
