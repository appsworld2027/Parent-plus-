import {launch,BASE,PW,signIn} from './lib.mjs';
import fs from 'node:fs';
const S='/home/claude/qa-q17/testing/2026-12-06/Q17-crosscut/screenshots/'; const out={};
const b=await launch();
async function cold(path,mode){ const ctx=await b.newContext({viewport:{width:390,height:844}}); const p=await ctx.newPage(); const cdp=await ctx.newCDPSession(p); await cdp.send('Network.enable');
  const res=[]; let bytes=0,reqs=0; cdp.on('Network.requestWillBeSent',()=>reqs++); const types={}; cdp.on('Network.responseReceived',e=>{types[e.requestId]={url:e.response.url,type:e.type}}); cdp.on('Network.loadingFinished',e=>{bytes+=e.encodedDataLength; if(types[e.requestId]) res.push({...types[e.requestId],kb:Math.round(e.encodedDataLength/1024)})});
  if(mode==='slow') await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:400,downloadThroughput:400*1024/8,uploadThroughput:400*1024/8});
  if(mode==='fast3g') await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:1.6*1024*1024/8,uploadThroughput:750*1024/8});
  const t=Date.now(); await p.goto(BASE+path,{timeout:180000}); await p.getByRole('button',{name:'Sign in',exact:true}).waitFor({timeout:180000}); const usable=Date.now()-t;
  const nav=await p.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0];const fcp=performance.getEntriesByName('first-contentful-paint')[0];return {ttfb:Math.round(n.responseStart),dcl:Math.round(n.domContentLoadedEventEnd),load:Math.round(n.loadEventEnd),fcp:fcp?Math.round(fcp.startTime):null}});
  await p.waitForTimeout(1500);
  await p.screenshot({path:S+`Q17-PERF-01--${path==='/'?'coach':'parent'}-${mode}.png`});
  const r={usableMs:usable,...nav,requests:reqs,transferKB:Math.round(bytes/1024),largest:res.sort((a,b)=>b.kb-a.kb).slice(0,5).map(x=>`${x.type} ${x.url.replace(BASE,'').slice(0,70)} ${x.kb}KB`)}; await ctx.close(); return r; }
for(const path of ['/','/parent']) for(const mode of ['normal','fast3g','slow']) { out[`cold ${path} ${mode}`]=await cold(path,mode); console.log(path,mode,JSON.stringify(out[`cold ${path} ${mode}`])); }
// signed-in coach: time to Today and tab switches
{ const ctx=await b.newContext({viewport:{width:390,height:844}}); const p=await ctx.newPage(); let n=0; p.on('request',()=>n++);
  await p.goto(BASE+'/'); await p.getByLabel('Email address',{exact:true}).fill('qa-q17-coach-mxb99a2o@example.test'); await p.getByLabel('Password',{exact:true}).fill(PW);
  n=0; const t=Date.now(); await p.getByRole('button',{name:'Sign in',exact:true}).click(); await p.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:30000}); const tToday=Date.now()-t;
  await p.getByText('Next class').first().waitFor({timeout:30000}).catch(()=>{}); const tData=Date.now()-t; await p.waitForLoadState('networkidle').catch(()=>{});
  out.coachSignin={toTodayMs:tToday,toDataMs:tData,requestsUntilIdle:n};
  const tabs={}; for(const tb of ['Schedule','Post','Students','Fees','Today']){ n=0; const t0=Date.now(); await p.getByRole('tab',{name:tb,exact:true}).click(); await p.waitForLoadState('networkidle').catch(()=>{}); tabs[tb]={ms:Date.now()-t0,requests:n}; }
  out.coachTabs=tabs; console.log(JSON.stringify(out.coachSignin),JSON.stringify(tabs));
  // network drop mid-action: add a follow-up while offline, then recover
  await p.getByLabel('Follow-up title').fill('QA-q17 offline follow-up'); await p.getByLabel('Follow-up title').scrollIntoViewIfNeeded();
  await ctx.setOffline(true); await p.getByRole('button',{name:'Add follow-up'}).click(); await p.waitForTimeout(5000);
  const offText=await p.locator('body').innerText(); await p.screenshot({path:S+'Q17-PERF-03--coach-followup-offline.png'});
  out.offlineAction={message:(offText.match(/[^\n]*(could not|offline|connection|network|try again|failed|Retry)[^\n]*/gi)||[]).slice(0,5),titleKept:await p.getByLabel('Follow-up title').inputValue().catch(()=>null),spinnerStuck:/Saving|Adding…/i.test(offText)};
  await ctx.setOffline(false); await p.waitForTimeout(1500);
  const btn=p.getByRole('button',{name:'Add follow-up'}); if(await p.getByLabel('Follow-up title').inputValue()==='') await p.getByLabel('Follow-up title').fill('QA-q17 offline follow-up');
  await btn.click(); await p.waitForTimeout(5000); const onText=await p.locator('body').innerText();
  out.offlineAction.recoveredAfterOnline=onText.includes('QA-q17 offline follow-up'); out.offlineAction.duplicates=(onText.match(/QA-q17 offline follow-up/g)||[]).length;
  await p.getByText('QA-q17 offline follow-up').first().scrollIntoViewIfNeeded().catch(()=>{}); await p.screenshot({path:S+'Q17-PERF-03--coach-followup-recovered.png'});
  console.log(JSON.stringify(out.offlineAction)); await ctx.close(); }
// parent offline refresh
{ const ctx=await b.newContext({viewport:{width:390,height:844}}); const p=await ctx.newPage(); await signIn(p,'qa-q17-parent-mxb9avgu@example.test','/parent'); await p.getByRole('tab',{name:'Parent Home',exact:true}).waitFor({timeout:30000}); await p.waitForTimeout(2000);
  await ctx.setOffline(true); await p.getByRole('button',{name:'Refresh family records'}).click(); await p.waitForTimeout(5000); const t1=await p.locator('body').innerText(); await p.screenshot({path:S+'Q17-PERF-04--parent-refresh-offline.png'});
  await ctx.setOffline(false); await p.getByRole('button',{name:'Refresh family records'}).click(); await p.waitForTimeout(5000); const t2=await p.locator('body').innerText(); await p.screenshot({path:S+'Q17-PERF-04--parent-refresh-recovered.png'});
  out.parentOffline={offlineMsg:(t1.match(/[^\n]*(could not|offline|connection|network|try again|failed|Retry)[^\n]*/gi)||[]).slice(0,5),childStillShown:t1.includes('Ria QA'),afterOnlineMsg:(t2.match(/[^\n]*(could not|offline|connection|network|try again|failed|Retry)[^\n]*/gi)||[]).slice(0,5),childAfter:t2.includes('Ria QA')};
  console.log(JSON.stringify(out.parentOffline)); await ctx.close(); }
fs.writeFileSync('/tmp/q17/perf.json',JSON.stringify(out,null,1)); await b.close();
