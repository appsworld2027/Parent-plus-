import * as H from './h5.mjs'; import {cloneCtx} from './lib2.mjs';
export default async function({coach:page,browser,L,log,q}){
  // open the same recorded observation for edit on two devices
  const open=async(p)=>{ await p.goto(L.BASE,{waitUntil:'networkidle'}); for(let i=0;i<3;i++){ if(await p.getByRole('tab',{name:'Today',exact:true}).count()) break; await p.getByRole('button',{name:'Retry',exact:true}).click({timeout:2000}).catch(()=>{}); await p.waitForTimeout(5000); } await H.tab(p,'Post'); const d=p.getByRole('button',{name:'Discard device observation draft'}); if(await d.count()){ await d.click(); await p.getByRole('button',{name:'Remove device draft'}).click(); await p.waitForTimeout(600);} 
     await p.getByRole('button',{name:'Open recorded observation'}).first().click({timeout:5000}).catch(async()=>{ log('buttons: '+JSON.stringify((await H.btns(p)).filter(b=>/open|edit/i.test(b)))); }); await p.waitForTimeout(1500); };
  const A=page; const {ctx,page:B}=await cloneCtx(browser,page,{});
  await open(A); await open(B); log('A buttons: '+JSON.stringify((await H.btns(A)).filter(b=>/edit|recorded/i.test(b)))); await H.shot(A,'coach-w5-tutor-extras-Q7-012','00-open-recorded');
  await ctx.close();
}
