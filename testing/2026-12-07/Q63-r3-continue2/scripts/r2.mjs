export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\/|class_sessions/);
 const f=async(l,v)=>page.getByLabel(l,{exact:true}).fill(v);
 const seg=async()=>{ const t=await L.text(page,20000); const i=t.indexOf('Preview dates'); return t.slice(i,i+420).split('\n').join(' | '); };
 for(const [tag,from,until] of [['0 weeks (until before from)','2026-12-14','2026-12-10'],['13 weeks (84 days)','2026-12-14','2027-03-08'],['12 weeks (83 days)','2026-12-14','2027-03-07']]){ await f('Starting from',from); await f('Generate up to',until); await page.getByRole('button',{name:'Preview dates'}).click(); await page.waitForTimeout(3000); log(tag+' => '+await seg()); }
 await page.getByText(/classes will be created/).first().scrollIntoViewIfNeeded().catch(()=>{}); await H.shots(page,['repeating-classes-SC-005'],'01-12-weeks-preview');
 await f('Generate up to','2027-03-08'); await page.getByRole('button',{name:'Preview dates'}).click(); await page.waitForTimeout(2500); await page.getByText(/within 12 weeks/).first().scrollIntoViewIfNeeded().catch(()=>{}); await H.shots(page,['repeating-classes-SC-004'],'02-13-weeks-refused');
 await f('Starting from','2026-12-14'); await f('Generate up to','2026-12-20'); await page.getByRole('button',{name:'Preview dates'}).click(); await page.waitForTimeout(2500); log('1 week => '+await seg()); await H.shots(page,['repeating-classes-SC-005'],'02-1-week-preview');
 log(ev.filter(e=>/REQ POST/.test(e)).map(e=>e.slice(0,120)).join('\n'));
}
