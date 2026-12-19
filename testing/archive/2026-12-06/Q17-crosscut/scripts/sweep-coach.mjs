import {launch,signIn,BASE,PW,net} from './lib.mjs'; import {audit,SIZES} from './audit.mjs';
import fs from 'node:fs';
const log=m=>fs.appendFileSync('/tmp/q17/coach-console.log',m+'\n');
const b=await launch(); const EMAIL='qa-q17-coach-mxb99a2o@example.test';
const tab=async(p,n)=>{await p.getByRole('tab',{name:n,exact:true}).click(); await p.waitForTimeout(2500)};
const menu=async(p,item)=>{await tab(p,'Today'); await p.getByRole('button',{name:'Open support and diagnostics'}).click(); await p.waitForTimeout(1200); if(item){await p.getByRole('button',{name:item,exact:true}).click(); await p.waitForTimeout(2500);}};
for(const s of SIZES){ const ctx=await b.newContext({viewport:{width:s[0],height:s[1]}}); const p=await ctx.newPage(); net(p,m=>log(`${s} ${m}`));
  const t=Date.now(); await signIn(p,EMAIL); await p.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:30000}); const ms=Date.now()-t;
  await p.waitForTimeout(3000);
  await audit(p,'coach-today',s,{reachMs:ms});
  for(const n of ['Schedule','Post','Students','Fees']){ const t0=Date.now(); await tab(p,n); await audit(p,`coach-${n.toLowerCase()}`,s); }
  try{ await tab(p,'Schedule'); await p.getByText('QA-q17 Maths Grade 5').first().click(); await p.waitForTimeout(2500); await audit(p,'coach-class',s);}catch(e){log('class nav fail '+e.message.slice(0,100))}
  await menu(p); await audit(p,'coach-menu',s);
  for(const [id,item] of [['coach-families','Families'],['coach-reports','Reports'],['coach-settings','Settings and account'],['coach-path','My Teaching Path'],['coach-trials','Trials']]){ try{ await menu(p,item); await audit(p,id,s);}catch(e){log(`${id} nav fail `+e.message.slice(0,100))} }
  try{ await tab(p,'Today'); await p.waitForTimeout(3000); await p.getByRole('button',{name:/need/i}).first().click(); await p.waitForTimeout(2000); await audit(p,'coach-bell',s);}catch(e){log('bell fail '+e.message.slice(0,100))}
  await ctx.close(); }
// onboarding with a fresh account, audited at all sizes before submit
const ctx=await b.newContext({viewport:{width:390,height:844}}); const p=await ctx.newPage();
await p.goto(BASE+'/'); await p.getByRole('button',{name:'Create an account'}).click();
const em=`qa-q17-coach2-${Date.now().toString(36)}@example.test`; fs.appendFileSync('/tmp/q17/accounts.txt',em+'\n');
await p.getByLabel('Email address',{exact:true}).fill(em); await p.getByLabel('Password',{exact:true}).fill(PW); await p.getByLabel('Confirm password').fill(PW);
await p.getByRole('button',{name:'Create account',exact:true}).click(); await p.getByLabel('Your name').waitFor({timeout:20000});
for(const s of SIZES){ await p.setViewportSize({width:s[0],height:s[1]}); await audit(p,'coach-onboarding',s); }
await b.close();
