import {launch,signIn,BASE,PW,net} from './lib.mjs'; import {audit,SIZES} from './audit.mjs';
import fs from 'node:fs';
const log=m=>fs.appendFileSync('/tmp/q17/parent-console.log',m+'\n');
const b=await launch(); const EMAIL='qa-q17-parent-mxb9avgu@example.test';
const tab=async(p,n)=>{await p.getByRole('tab',{name:n,exact:true}).click(); await p.waitForTimeout(2500)};
for(const s of SIZES){ const ctx=await b.newContext({viewport:{width:s[0],height:s[1]}}); const p=await ctx.newPage(); net(p,m=>log(`${s} ${m}`));
  const t=Date.now(); await signIn(p,EMAIL,'/parent'); await p.getByRole('tab',{name:'Parent Home',exact:true}).waitFor({timeout:30000}); const ms=Date.now()-t; await p.waitForTimeout(2500);
  await audit(p,'parent-home',s,{reachMs:ms});
  for(const n of ['Week','Together','Explore']){ await tab(p,`Parent ${n}`); await audit(p,`parent-${n.toLowerCase()}`,s); }
  await tab(p,'Parent Home');
  try{ await p.getByRole('button',{name:'Log a family moment'}).click(); await p.waitForTimeout(1500); await audit(p,'parent-moment',s); await p.keyboard.press('Escape'); const c=p.getByRole('button',{name:/^Close/}); if(await c.count()) await c.first().click().catch(()=>{}); await p.waitForTimeout(800);}catch(e){log('moment '+e.message.slice(0,120))}
  try{ await p.goto(BASE+'/parent'); await p.getByRole('tab',{name:'Parent Home',exact:true}).waitFor({timeout:30000}); await p.waitForTimeout(2000); await p.getByRole('button',{name:'My family setup'}).click(); await p.waitForTimeout(1500); await audit(p,'parent-family-setup',s);}catch(e){log('setup '+e.message.slice(0,120))}
  try{ await p.goto(BASE+'/parent'); await p.getByRole('tab',{name:'Parent Home',exact:true}).waitFor({timeout:30000}); await p.waitForTimeout(2000); await p.getByRole('button',{name:'Connect a coach'}).click(); await p.waitForTimeout(1500); await audit(p,'parent-connect-coach',s);}catch(e){log('connect '+e.message.slice(0,120))}
  await ctx.close(); }
// fresh parent: workspace + add-child at each size (QA-DEF-502 re-check)
const ctx=await b.newContext({viewport:{width:390,height:844}}); const p=await ctx.newPage();
await p.goto(BASE+'/parent'); await p.getByRole('button',{name:'Create an account'}).click();
const em=`qa-q17-parent2-${Date.now().toString(36)}@example.test`; fs.appendFileSync('/tmp/q17/accounts.txt',em+'\n');
await p.getByLabel('Email address',{exact:true}).fill(em); await p.getByLabel('Password',{exact:true}).fill(PW); await p.getByLabel('Confirm password').fill(PW);
await p.getByRole('button',{name:'Create account',exact:true}).click(); await p.getByLabel('Your parent name').waitFor({timeout:20000});
for(const s of SIZES){ await p.setViewportSize({width:s[0],height:s[1]}); await audit(p,'parent-workspace-setup',s); }
await p.getByLabel('Your parent name').fill('Anil QA-Q17'); await p.getByLabel('Family name').fill('QA-q17 Second Family');
await p.getByRole('button',{name:'Create my family workspace'}).click(); await p.getByRole('button',{name:'Add my first child'}).waitFor({timeout:20000});
await p.getByRole('button',{name:'Add my first child'}).click(); await p.waitForTimeout(1200);
const save={};
for(const s of SIZES){ await p.setViewportSize({width:s[0],height:s[1]}); await p.waitForTimeout(500);
  const r=await audit(p,'parent-add-child',s);
  save[s.join('x')]=await p.evaluate(()=>{const e=[...document.querySelectorAll('button,[role=button]')].find(x=>(x.textContent||'').trim()==='Save child'); if(!e) return 'missing'; const r=e.getBoundingClientRect(); const t=document.elementFromPoint(r.left+r.width/2,Math.min(r.top+r.height/2,innerHeight-1)); return {top:Math.round(r.top),bottom:Math.round(r.bottom),inner:innerHeight,inViewport:r.bottom<=innerHeight&&r.top>=0,topmostIsSave:!!t&&(t===e||e.contains(t))};});
}
fs.writeFileSync('/tmp/q17/QA-DEF-502.json',JSON.stringify(save,null,1)); console.log('502',JSON.stringify(save));
// actually try to save at 1280x800 by real mouse click (no scroll by script)
await p.setViewportSize({width:1280,height:800}); await p.waitForTimeout(800); await p.getByLabel('Child name',{exact:true}).fill('Veer QA');
let ok=true; try{ await p.getByRole('button',{name:'Save child'}).click({timeout:8000}); await p.getByRole('tab',{name:/Choose child Veer/}).waitFor({timeout:15000}); }catch(e){ok=false; log('502 save '+e.message.slice(0,200))}
await p.screenshot({path:'/home/claude/qa-q17/testing/2026-12-06/Q17-crosscut/screenshots/QA-DEF-502--1280x800-after-save.png'}); console.log('502 save ok',ok);
await b.close();
