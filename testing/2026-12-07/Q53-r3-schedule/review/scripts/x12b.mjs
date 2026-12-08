export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\//);
 await H.day(page,'Tue, 8 Dec');
 await page.route('**/rest/v1/rpc/**',r=>r.fulfill({status:401,contentType:'application/json',body:JSON.stringify({code:'PGRST301',message:'JWT expired'})}));
 await page.getByRole('button',{name:'Restore class Saturday U12 at 16:30'}).click();
 for(const t of [300,1200,3000]){ await page.waitForTimeout(t); log(t+': '+(await L.text(page,1500)).split('\n').slice(0,6).join(' | ')); }
 await H.shots(page,['schedule-changes-X-012'],'R02-restore-401-top');
 log(ev.join('\n').slice(0,400)); await page.unroute('**/rest/v1/rpc/**');
}
