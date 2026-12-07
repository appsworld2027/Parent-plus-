export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\//);
 await H.day(page,'Thu, 10 Dec');
 await page.getByRole('button',{name:'Holidays',exact:true}).click().catch(()=>{}); await page.waitForTimeout(800);
 await page.getByRole('button',{name:'Mark this day as a holiday'}).click(); await page.waitForTimeout(4000);
 log('toast/body: '+(await L.text(page,4000)).split('\n').filter(l=>/Holiday set|cancelled|notice|Cancelled/i.test(l)).slice(0,6).join(' | ')); log(ev.map(e=>e.slice(0,150)).join('\n'));
 await H.shots(page,['schedule-changes-X-006'],'R02-holiday-10dec-b');
}
