export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\//);
 await H.day(page,'Thu, 10 Dec');
 log('before: '+(await H.controls(page)).filter(x=>/Mark|Holidays|Cancel/.test(x)).join(','));
 await page.getByRole('button',{name:'Holidays',exact:true}).click(); await page.waitForTimeout(1200);
 log('after: '+(await H.controls(page)).filter(x=>/Mark|Holidays|Cancel|holiday/.test(x)).join(','));
 await page.getByRole('button',{name:'Mark this day as a holiday'}).click(); await page.waitForTimeout(4500);
 log('body: '+(await L.text(page,6000)).split('\n').filter(l=>/Holiday set|cancelled|notice|Cancelled|Holiday/i.test(l)).slice(0,8).join(' | ')); log(ev.map(e=>e.slice(0,150)).join('\n'));
 await H.shots(page,['schedule-changes-X-006'],'R02-holiday-10dec-c');
}
