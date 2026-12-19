export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\//);
 const m=page.getByRole('button',{name:'Mark this day as a holiday'}); if(!(await m.count())) await page.getByRole('button',{name:'Holidays',exact:true}).click(); await page.waitForTimeout(1000);
 await m.click(); await page.waitForTimeout(4500);
 log('body: '+(await L.text(page,6000)).split('\n').filter(l=>/Holiday set|cancelled|notice|Cancelled|Holiday/i.test(l)).slice(0,8).join(' | ')); log(ev.map(e=>e.slice(0,150)).join('\n'));
 await H.shots(page,['schedule-changes-X-006'],'R02-holiday-10dec-d');
}
