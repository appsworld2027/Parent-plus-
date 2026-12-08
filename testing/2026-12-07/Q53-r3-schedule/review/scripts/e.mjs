export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 log(JSON.stringify((await H.controls(page)).filter(x=>/path|draft|words|question|Back|Skip|stage|Approve/i.test(x))));
 const t=(await L.text(page,16000)).split('\n'); const i=t.findIndex(l=>/^Teaching path$/.test(l)); log(t.slice(i,i+40).join(' | '));
}
