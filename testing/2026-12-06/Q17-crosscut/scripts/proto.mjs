import {launch} from './lib.mjs';
import fs from 'node:fs';
const S='/home/claude/qa-q17/testing/2026-12-06/Q17-crosscut/screenshots/'; const R='/home/claude/qa-q17/';
const b=await launch(); const txt={};
{ const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage(); await p.goto('file://'+R+'docs/product/coach-plus-pm-pack/prototype/coach-plus-prototype-v4.html'); await p.waitForTimeout(1500);
  const views=[['coach-signin','welcome',''],['coach-signup','signup',''],['coach-forgot','forgot',''],['coach-onboarding','academy',''],['coach-today','today',''],['coach-schedule','schedule',''],['coach-post','post',''],['coach-students','students',''],['coach-fees','fees',''],['coach-menu','more',''],['coach-class','class','c1'],['coach-families','families',''],['coach-reports','reports',''],['coach-settings','settings',''],['coach-path','paths',''],['coach-trials','trials',''],['coach-bell','today','']];
  for(const [id,v,arg] of views){ const err=await p.evaluate(([v,arg])=>{try{ const el=document.createElement('span'); el.dataset.cov=arg?v+':'+arg:v; el.textContent='x'; document.body.appendChild(el); el.click(); el.remove(); return null;}catch(e){return e.message}},[v,arg]);
    await p.waitForTimeout(400); await p.evaluate(()=>{const m=document.querySelector('#main');if(m)m.scrollTop=0;});
    await p.locator('#phone').screenshot({path:S+`Q17-PAR-${id}--proto-v4.png`});
    txt[id]={err,text:(await p.locator('#phone').innerText().catch(()=>'')).slice(0,1500)}; }
}
{ const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage(); await p.goto('file://'+R+'founders/prototypes/Parent_Plus_Aurora.html'); await p.waitForTimeout(2500);
  await p.screenshot({path:S+'Q17-PAR-parent-home--proto-aurora.png'}); txt['parent-home']={text:(await p.locator('body').innerText()).slice(0,1500)};
  for(const [id,scr] of [['parent-week','progress'],['parent-together','together'],['parent-explore','explore']]){ const btn=p.locator(`.navbtn[data-screen="${scr}"]`); if(await btn.count()){await btn.first().click(); await p.waitForTimeout(1200);} await p.screenshot({path:S+`Q17-PAR-${id}--proto-aurora.png`}); txt[id]={found:await btn.count(),text:(await p.locator('body').innerText()).slice(0,1500)}; }
  await p.locator('.navbtn[data-screen="home"]').first().click().catch(()=>{}); await p.waitForTimeout(800);
  const plus=p.locator('nav.bottomnav button:not(.navbtn), .fab, [aria-label*="Log"]').first(); if(await plus.count()){ await plus.click().catch(()=>{}); await p.waitForTimeout(1200); await p.screenshot({path:S+'Q17-PAR-parent-moment--proto-aurora.png'}); txt['parent-moment']={text:(await p.locator('body').innerText()).slice(0,1200)}; }
}
fs.writeFileSync('/tmp/q17/proto.json',JSON.stringify(txt,null,1)); for(const [k,v] of Object.entries(txt)) console.log('=====',k,v.err||'',v.found??'','\n',v.text.slice(0,500)); await b.close();
