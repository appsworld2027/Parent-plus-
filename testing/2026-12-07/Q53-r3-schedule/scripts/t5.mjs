export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 log((await L.text(page,16000)).split('\n').filter(l=>/name|Name|approved|Approved|version|Share|device|Edit/i.test(l)).slice(0,14).join(' | ')); log(JSON.stringify((await H.controls(page)).filter(x=>/Share|Edit|Approve|path|Continue|version/i.test(x)))); }
