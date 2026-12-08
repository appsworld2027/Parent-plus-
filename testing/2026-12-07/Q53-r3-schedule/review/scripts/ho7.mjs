export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\//);
 const m=page.locator('[role=button]').filter({hasText:'Mark this day as a holiday'}); log('n='+await m.count());
 await m.last().click({force:true}); await page.waitForTimeout(5000);
 log('body: '+(await L.text(page,6000)).split('\n').filter(l=>/Holiday set|cancelled|notice|Cancelled/i.test(l)).slice(0,8).join(' | ')); log(ev.map(e=>e.slice(0,150)).join('\n'));
 await H.shots(page,['schedule-changes-X-006'],'R02-holiday-10dec-e');
}
