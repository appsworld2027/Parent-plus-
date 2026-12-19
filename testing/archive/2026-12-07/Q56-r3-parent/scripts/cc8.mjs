import {cloneCtx} from './lib5b.mjs';
export default async function({coach,browser,L,log}){
  const mk=async()=>{ const {ctx,page}=await cloneCtx(browser,coach,{}); await page.goto(L.BASE,{waitUntil:'domcontentloaded'}); await page.getByRole('tab',{name:'Students'}).waitFor({timeout:40000}); await page.getByRole('tab',{name:'Students'}).click(); await page.waitForTimeout(1500); await page.getByRole('button',{name:'View profile for Ria Q56 Test',exact:true}).click(); await page.waitForTimeout(3500); await page.getByRole('button',{name:/^Prepare December 2026 report/}).click(); await page.waitForTimeout(4000); return {ctx,page}; };
  const A=await mk(), B=await mk();
  const t=await L.text(A.page,14000); const a=t.indexOf('Fictional R3 Q56 Studio —'); log('CARD TEXT: '+t.slice(a,t.indexOf('Archive Ria')).replace(/\n+/g,' / ')); await L.shot(A.page,'coach-plus-child-card-X-027','01-card-with-attendance');
  const ev=[]; for(const [n,x] of [['A',A],['B',B]]) x.page.on('response',async r=>{ if(/\/rpc\/|\/rest\/v1\/(child_cards|monthly)/.test(r.url())&&r.request().method()==='POST') ev.push(n+' '+r.url().split('/v1/')[1].slice(0,40)+' '+r.status()+' '+(await r.text().catch(()=>'')).slice(0,120)); });
  const send=n=>n.page.getByRole('button',{name:/Send (report )?in app/}).first(); log('send buttons '+await send(A).count()+' '+await send(B).count());
  await Promise.all([send(A).click(),send(B).click()]); await A.page.waitForTimeout(5000);
  log('A: '+(await L.lines(A.page,/sent|saved|already|could not|family/i,16000)).slice(0,3).join(' | ')); log('B: '+(await L.lines(B.page,/sent|saved|already|could not|family/i,16000)).slice(0,3).join(' | ')); log(ev.join('\n'));
  await L.shot(A.page,'coach-plus-child-card-X-029','01-tab-A'); await L.shot(B.page,'coach-plus-child-card-X-029','02-tab-B'); await A.ctx.close(); await B.ctx.close();
}
