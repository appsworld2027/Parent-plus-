export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const pp=S.parent.page; await pp.reload({waitUntil:'networkidle'}); await pp.waitForTimeout(4000); const t=await L.text(pp,30000);
 log('Class update count: '+(t.match(/Class update: Sunrise Under-10 moved/g)||[]).length); const lines=t.split('\n').filter(l=>/Class update|moved from|venue|Hall|rent|Studio A|Rent/i.test(l)); log(lines.join(' | ').slice(0,700));
 const n=pp.getByText(/Class update/).first(); if(await n.count()) await n.scrollIntoViewIfNeeded(); await H.shots(pp,['venue-reschedule-history-Q7-003'],'01-parent-class-update'); log('venue text in parent: '+/Hall B|Rent paid|Community hall/.test(t));
}
