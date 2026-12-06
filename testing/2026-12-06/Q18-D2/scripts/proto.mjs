import {launch,DIR} from './lib.mjs';
const F='file:///home/claude/qa-q29/docs/product/coach-plus-pm-pack/prototype/coach-plus-prototype-v4.html';
// screen -> [view, arg, public?]
export const COACH=[['today','today'],['schedule','schedule'],['post','post'],['students','students'],['fees','fees'],['menu','more'],
['sign-in','welcome',1],['sign-up','signup',1],['forgot-password','forgot',1],['settings','settings'],['reports','reports'],['path','paths'],['trials','trials'],['staff','staff'],
['families','families'],['journeys','journeys'],['cards','cards'],['class-page','classpage'],['waitlist','waitlist'],['my-week','myweek'],['packs-terms-camps','feetypes'],['quick-start','quick'],
['messages','messages'],['updates','updates'],['batches','batches'],['profile','profile'],['listing','listing'],['support','support'],['activity','activity'],['speak','speak'],['followups','followups'],['unwell','unwell'],['attendance','attend','c1'],['stories','stories']];
const b=await launch(); const p=await (await b.newContext({viewport:{width:1200,height:1000}})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto(F); await p.waitForTimeout(800);
await p.evaluate(()=>document.body.classList.add('noids'));
const box=await p.locator('#phone').boundingBox(); console.log('phone box',box);
for(const [name,v,pub] of COACH){
  const arg=typeof pub==='string'?pub:'';
  const ok=await p.evaluate(([v,arg,pub])=>{ const bt=document.createElement('button'); bt.dataset.cov=v+(arg?':'+arg:''); document.body.appendChild(bt); bt.click(); bt.remove(); document.body.classList.add('noids'); return document.querySelector('#main').innerText.slice(0,80); },[v,arg,pub]);
  await p.waitForTimeout(200);
  await p.locator('#phone').screenshot({path:`${DIR}/screenshots/PARITY-${name}--proto.png`});
  console.log(name,'|',ok.replace(/\n/g,' / '));
}
console.log('pageerrors',errs);
await b.close();
