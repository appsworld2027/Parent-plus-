export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const pp=S.parent.page; await pp.reload({waitUntil:'networkidle'}); await pp.waitForTimeout(3500); const t=await L.text(pp,20000);
 log('has 2026-12-14: '+/2026-12-14/.test(t)+' ; has 14 Dec: '+/14 Dec/.test(t)); log((t.split('\n').filter(l=>/12-14|14 Dec|new class|Class added|scheduled/i.test(l))).join(' | '));
 const n=pp.getByText(/2026-12-14|14 Dec/).first(); if(await n.count()) await n.scrollIntoViewIfNeeded(); await H.shots(pp,['repeating-classes-SC-011'],'03-parent-view'); await H.shots(pp,['repeating-classes-Q7-005'],'03-parent-view');
 const bell=S.coach.page; 
}
