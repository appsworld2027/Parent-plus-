export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const pp=S.parent.page; await pp.reload({waitUntil:'networkidle'}); await pp.waitForTimeout(3500);
 const el=pp.getByText(/DROP TABLE/).first(); await el.scrollIntoViewIfNeeded().catch(()=>{}); await H.shots(pp,['teaching-path-X-029','teaching-path-SC-037'],'01-parent-view-approved-only');
 log((await L.lines(pp,/DROP|script|Stage|path/i,12000)).slice(0,6).join(' | ')); }
