import {launch,signIn} from './lib.mjs';
const S='/home/claude/qa-q17/testing/2026-12-06/Q17-crosscut/screenshots/';
const b=await launch(); const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage();
await signIn(p,'qa-q17-parent-mxb9avgu@example.test','/parent'); await p.waitForTimeout(3000);
const hx=()=>p.evaluate(()=>{const e=[...document.querySelectorAll('div,span')].find(x=>x.children.length===0&&x.textContent.trim()==='Parent Plus'&&x.getBoundingClientRect().width>0);return e?Math.round(e.getBoundingClientRect().left):null});
console.log('home header x',await hx());
await p.getByRole('tab',{name:'Parent Week',exact:true}).click(); 
for(const t of [300,1000,3000,6000]){ await p.waitForTimeout(t); console.log('week after',t,'header x',await hx()); }
await p.screenshot({path:S+'Q17-PAR-HDR--week-no-scroll-390.png'});
await p.getByRole('tab',{name:'Parent Home',exact:true}).click(); await p.waitForTimeout(3000); console.log('home again',await hx());
// 502 re-check at 1280
await p.setViewportSize({width:1280,height:800}); await p.waitForTimeout(1000);
await p.getByRole('button',{name:'Add a child'}).first().click(); await p.waitForTimeout(1500);
await p.screenshot({path:S+'QA-DEF-502--1280x800-add-child-open.png'});
await p.getByLabel('Child name',{exact:true}).fill('Veer QA');
const st=await p.evaluate(()=>{const e=[...document.querySelectorAll('[role=button]')].find(x=>x.textContent.trim()==='Save child');const r=e.getBoundingClientRect();return {top:Math.round(r.top),bottom:Math.round(r.bottom),inner:innerHeight}}); console.log('save rect',st);
try{ await p.getByRole('button',{name:'Save child'}).click({timeout:6000}); console.log('clicked'); }catch(e){ console.log('CLICK FAIL', e.message.split('\n').slice(0,12).join(' | ')); }
await p.waitForTimeout(3000); await p.screenshot({path:S+'QA-DEF-502--1280x800-after-click.png'});
console.log('veer tab?', await p.getByRole('tab',{name:/Veer/}).count());
await b.close();
