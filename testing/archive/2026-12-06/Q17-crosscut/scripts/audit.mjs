import AxeBuilder from '/home/claude/qa-q17/node_modules/@axe-core/playwright/dist/index.mjs';
import fs from 'node:fs';
import {SHOTS} from './lib.mjs';
export const SIZES=[[360,640],[390,844],[768,1024],[1280,800]];
export async function audit(p,screen,size,extra={}){
  const tag=`Q17-${screen}--${size[0]}x${size[1]}`;
  await p.waitForTimeout(600);
  await p.screenshot({path:`${SHOTS}/${tag}.png`});
  let axe; try{ const r=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze(); axe=r.violations.map(v=>({id:v.id,impact:v.impact,n:v.nodes.length,targets:v.nodes.slice(0,4).map(n=>(n.target||[]).join(' ')+' :: '+(n.html||'').slice(0,90))})); }catch(e){axe=[{id:'axe-error',msg:e.message.slice(0,200)}]}
  const dom=await p.evaluate(()=>{
    const W=innerWidth,H=innerHeight; const sel='button,[role=button],[role=tab],a[href],input,textarea,select,[role=link],[role=switch],[role=checkbox],[role=radio]';
    const vis=e=>{const r=e.getBoundingClientRect(); const s=getComputedStyle(e); return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'};
    const name=e=>(e.getAttribute('aria-label')||e.getAttribute('placeholder')||e.textContent||'').trim().replace(/\s+/g,' ').slice(0,40);
    const ctl=[...document.querySelectorAll(sel)].filter(vis);
    const small=ctl.map(e=>({e,r:e.getBoundingClientRect()})).filter(({r})=>r.width<24||r.height<24).map(({e,r})=>`${name(e)} ${Math.round(r.width)}x${Math.round(r.height)}`);
    const unlabeled=ctl.filter(e=>!name(e)&&!e.getAttribute('aria-labelledby')&&!(e.id&&document.querySelector(`label[for="${e.id}"]`))).map(e=>e.outerHTML.slice(0,80));
    const over=[...document.querySelectorAll('body *')].filter(vis).filter(e=>{const r=e.getBoundingClientRect();return (r.right>W+1||r.left<-1)&&e.children.length===0&&(e.textContent||'').trim()}).map(e=>`${name(e)} L${Math.round(e.getBoundingClientRect().left)} R${Math.round(e.getBoundingClientRect().right)}`).slice(0,10);
    const docOverflow=document.documentElement.scrollWidth>W+1;
    // text clipped: elements with overflow hidden and scrollWidth>clientWidth having text
    const clipped=[...document.querySelectorAll('body *')].filter(vis).filter(e=>e.children.length===0&&(e.textContent||'').trim().length>2&&e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).overflow!=='visible').map(e=>name(e)).slice(0,10);
    return {W,H,controls:ctl.length,small,unlabeled,offscreenX:over,docOverflow,clipped};
  });
  // reachability: scroll each control into view and check it is the topmost element at its centre
  const reach=await p.evaluate(async()=>{
    const sel='button,[role=button],[role=tab],a[href],input,textarea,select,[role=link],[role=switch],[role=checkbox],[role=radio]';
    const name=e=>(e.getAttribute('aria-label')||e.getAttribute('placeholder')||e.textContent||'').trim().replace(/\s+/g,' ').slice(0,40);
    const ctl=[...document.querySelectorAll(sel)].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0});
    const bad=[];
    for(const e of ctl){ e.scrollIntoView({block:'center',inline:'center'}); await new Promise(r=>requestAnimationFrame(()=>r())); const r=e.getBoundingClientRect(); const x=r.left+r.width/2,y=r.top+r.height/2;
      if(x<0||y<0||x>innerWidth||y>innerHeight){bad.push(`${name(e)} unreachable at ${Math.round(x)},${Math.round(y)}`);continue}
      const t=document.elementFromPoint(x,y); if(t&&t!==e&&!e.contains(t)&&!t.contains(e)) bad.push(`${name(e)} covered by "${name(t.closest(sel)||t)||t.tagName}"`);}
    [...document.querySelectorAll('*')].forEach(e=>{if(e.scrollTop>0)e.scrollTop=0; if(e.scrollLeft!==0)e.scrollLeft=0;}); window.scrollTo(0,0);
    return bad;
  });
  const res={tag,screen,size:`${size[0]}x${size[1]}`,axe,...dom,obscured:reach,...extra};
  fs.appendFileSync('/tmp/q17/audit.jsonl',JSON.stringify(res)+'\n');
  console.log(tag,'axe',axe.map(a=>`${a.id}(${a.impact}):${a.n}`).join(','),'small',dom.small.length,'unl',dom.unlabeled.length,'offX',dom.offscreenX.length,'docOv',dom.docOverflow,'clip',dom.clipped.length,'obsc',reach.length);
  return res;
}
