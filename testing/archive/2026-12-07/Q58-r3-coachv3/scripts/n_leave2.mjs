import * as H from './h3.mjs';
export default async function({coach:page,L,log,q}){
  const f=page.getByLabel(/Last class date in Q58 Clay Juniors/); const go=page.getByRole('button',{name:'Confirm leaving Q58 Clay Juniors'});
  for(const v of ['','abc','2026-13-45','2026-12-06']){
    await f.fill(v); await go.click(); await page.waitForTimeout(2500);
    const t=await H.text(page,9000); log(`leave "${v}": `+t.split('\n').filter(l=>/valid|date|could not|left|required|Saved|before|enrol/i.test(l)&&!/Last class date in|stays in all|Dates and times/.test(l)).slice(0,4).join(' | '));
    await H.shot(page,'coach-needs-you-SC-008','x-leave-'+(v||'empty')); if(v==='2026-12-06') break;
  }
}
