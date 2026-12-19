import {open,signin} from './lib.mjs';import fs from 'fs';
const VPS=[[320,568],[390,844],[768,1024],[1024,768],[1280,800],[1500,900]];
const screens=[['today',null],['schedule','Schedule'],['students','Students'],['fees','Fees'],['post','Post']];
const out=[];
const audit=()=>{const vw=window.innerWidth;const bad=[];let small=0,total=0;const els=[...document.querySelectorAll('[role=button],button,a,input,select,textarea,[tabindex="0"]')];
 for(const e of els){const r=e.getBoundingClientRect();if(r.width===0||r.height===0)continue;const cs=getComputedStyle(e);if(cs.visibility==='hidden')continue;total++;if(r.height<44||r.width<44){small++;}
  if(r.right>vw+1||r.left<-1)bad.push((e.getAttribute('aria-label')||e.innerText||e.tagName).slice(0,30)+'@'+Math.round(r.left)+'-'+Math.round(r.right));}
 // text clipping: elements with scrollWidth>clientWidth and overflow hidden
 const clipped=[];for(const e of document.querySelectorAll('*')){if(e.children.length)continue;const cs=getComputedStyle(e);if((cs.overflow==='hidden'||cs.textOverflow==='ellipsis')&&e.scrollWidth>e.clientWidth+2&&e.innerText)clipped.push(e.innerText.slice(0,30));}
 const sc=[...document.querySelectorAll('*')].filter(e=>e.scrollWidth>e.clientWidth+2&&['auto','scroll'].includes(getComputedStyle(e).overflowX)).length;
 return {docScroll:document.documentElement.scrollWidth>vw+1||document.body.scrollWidth>vw+1,offscreen:bad.slice(0,6),total,small,clipped:clipped.slice(0,5),hscrollers:sc};};
for(const [w,h] of VPS){
 const {p,b}=await open({w,h});await signin(p,'qa-q94-small@example.test');await p.waitForTimeout(8000);
 for(const [n,t] of screens){ if(t){await p.getByText(t,{exact:true}).last().click().catch(()=>{});await p.waitForTimeout(2500);} 
  const a=await p.evaluate(audit);const o={vp:w+'x'+h,screen:n,...a};out.push(o);console.log(JSON.stringify(o));await p.screenshot({path:`../evidence/NF15-${w}x${h}-${n}.png`});}
 await b.close();}
fs.writeFileSync('../evidence/NF15.json',JSON.stringify(out,null,1));
