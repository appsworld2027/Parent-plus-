import fs from 'node:fs'; import {cloneCtx} from './lib5b.mjs';
const AXE=fs.readFileSync('/home/user/Parent-plus-/node_modules/axe-core/axe.min.js','utf8');
export async function axe(page){ await page.evaluate(AXE); return page.evaluate(async()=>{ const r=await axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa']}); return r.violations.map(v=>({id:v.id,impact:v.impact,n:v.nodes.length,ex:v.nodes[0].target.join(' ').slice(0,80),help:v.help})); }); }
export default async function({parent,coach,browser,L,log,q}){
  await parent.reload({waitUntil:'networkidle'}); await parent.waitForTimeout(4000);
  log('PARENT HOME 390: '+JSON.stringify(await axe(parent)));
  const {ctx,page}=await cloneCtx(browser,parent,{size:[195,422]}); await page.goto(L.BASE+'/parent',{waitUntil:'networkidle'}); await page.waitForTimeout(4500);
  log('PARENT HOME 195x422 (200%): '+JSON.stringify(await axe(page)));
  const ov=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth})); log('overflow '+JSON.stringify(ov));
  const b=page.getByRole('button',{name:'Thank you'}).first(); await b.scrollIntoViewIfNeeded(); for(const id of ['parent-reactions-X-018','parent-quick-signals-X-020']) await L.shot(page,id,'01-200pct-home');
  await page.getByText('Today’s class').first().scrollIntoViewIfNeeded(); await L.shot(page,'parent-quick-signals-X-020','02-200pct-signals'); await ctx.close();
  // coach child card
  await coach.reload({waitUntil:'networkidle'}); await coach.getByRole('tab',{name:'Students'}).click(); await coach.waitForTimeout(1500); await coach.getByRole('button',{name:'View profile for Ria Q56 Test',exact:true}).click(); await coach.waitForTimeout(3500);
  await coach.getByRole('button',{name:/^Prepare December 2026 report/}).click(); await coach.waitForTimeout(3500);
  log('COACH CHILD CARD 390: '+JSON.stringify(await axe(coach)));
}
