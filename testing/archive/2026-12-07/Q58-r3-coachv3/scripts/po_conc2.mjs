import * as H from './h5.mjs'; import {cloneCtx} from './lib2.mjs';
export default async function({coach:A,browser,L,log,q}){
  const {ctx,page:B}=await cloneCtx(browser,A,{});
  const go=async(p)=>{ await p.goto(L.BASE,{waitUntil:'networkidle'}); for(let i=0;i<3;i++){ if(await p.getByRole('tab',{name:'Today',exact:true}).count()) break; await p.getByRole('button',{name:'Retry',exact:true}).click({timeout:2000}).catch(()=>{}); await p.waitForTimeout(5000); } await H.tab(p,'Post'); await p.getByRole('button',{name:'Open recorded observation'}).first().click(); await p.waitForTimeout(1500); };
  await go(A); await go(B); log('B buttons: '+JSON.stringify((await H.btns(B)).filter(b=>/save|edit|cancel|update|text/i.test(b))));
  await A.getByLabel(/Observation text|Edit/).first().fill('Q58 edit from device A2').catch(e=>log('fillA '+String(e).slice(0,80)));
  await B.getByLabel(/Observation text|Edit/).first().fill('Q58 edit from device B2').catch(e=>log('fillB '+String(e).slice(0,80)));
  const sv=p=>p.getByRole('button',{name:/Save feedback changes/i}).first();
  await sv(A).click().catch(e=>log('saveA '+String(e).slice(0,100))); await A.waitForTimeout(3000); log('A: '+await H.flash(A)); await H.shot(A,'coach-w5-tutor-extras-Q7-012','01-device-A-saved');
  await sv(B).click().catch(e=>log('saveB '+String(e).slice(0,100))); for(const w of [500,1500,3000,6000]){ await B.waitForTimeout(w); log('B +'+w+': '+(await H.text(B,15000)).split('\n').filter(l=>/attention|conflict|changed|newer|another|Recorded|could not|Reference/i.test(l)).slice(0,3).join(' | ')); } await H.shot(B,'coach-w5-tutor-extras-Q7-012','02-device-B-after-save'); await H.shot(B,'coach-v3-schedule-post-Q7-012','01-device-B-after-save');
  await ctx.close();
}
