export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.big.page; const cdp=await S.big.ctx.newCDPSession(page); await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
 await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(1500);
 let t=Date.now(); await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.getByText(/Weekly rhythm/).waitFor(); await page.waitForFunction(()=>!/Loading…/.test(document.body.innerText),null,{timeout:60000}).catch(()=>{}); log('Schedule usable unthrottled: '+(Date.now()-t)+' ms');
 // past date with classes: find via jump scanning a few dates
 let found=''; for(const d of ['2026-12-03','2026-12-02','2026-12-01','2026-11-30','2026-11-25']){ await H.jump(page,d); const tx=await L.text(page,60000); const n=(tx.match(/ children/g)||[]).length; if(n){ found=d+': '+n+' class cards'; await H.shots(page,['cancel-reason-X-021'],'02-big-past-day'); break; } }
 log('past day with classes -> '+(found||'none among tried dates'));
 await page.getByRole('tab',{name:'Students',exact:true}).click(); t=Date.now(); await page.waitForTimeout(500); const sb=page.getByRole('button',{name:'Students',exact:true}); if(await sb.count()) await sb.click(); await page.waitForTimeout(5000);
 const tx=await L.text(page,200000); log('students list: "View profile" buttons='+ (await page.getByRole('button',{name:/^View profile for/}).count())+' ; summary line: '+(tx.match(/\d+ (students|children)[^\n]*/)||[''])[0]);
 await H.shots(page,['schedule-changes-X-019'],'02-big-students');
}
