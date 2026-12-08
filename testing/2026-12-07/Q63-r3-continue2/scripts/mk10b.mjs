export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 // own academy: classes 46 and 44/45 days ago (today 2026-12-07 IST): 46d=2026-10-22, 45d=2026-10-23
 for(const [d,st,en] of [['2026-10-23','23:00','23:30'],['2026-10-24','16:00','17:00']]){ log('add '+d+': '+await H.addClass(page,{date:d,start:st,end:en,room:'Studio A'}));
  await H.jump(page,d); await page.getByRole('button',{name:'Cancel class Sunrise Under-10 at '+st+''}).click(); await page.waitForTimeout(600);
  await page.getByLabel('Reason for cancelling (families will see it)').fill('Boundary test (fictional Q63)'); await page.getByRole('button',{name:'Confirm cancel class'}).click(); await page.waitForTimeout(3000); log('cancelled '+d+': '+(await L.lines(page,/cancelled|Cancelled/i)).slice(0,2).join('|')); }
 await H.openBatch(page,'Sunrise Under-10'); const t=await L.text(page,20000); const i=t.indexOf('Make-up classes'); const seg=t.slice(i,i+1800).split('\n'); log('CANDIDATES: '+seg.filter(l=>/class cancelled|excused|Offered|Family|Done/.test(l)).join(' | '));
 log('2026-10-22 listed: '+/2026-10-22/.test(seg.join(' '))+' ; 2026-10-23 listed: '+/2026-10-23/.test(seg.join(' ')));
 await page.getByText('Make-up classes',{exact:true}).first().scrollIntoViewIfNeeded(); await H.shots(page,['makeup-classes-SC-010'],'01-45-day-window');
}
