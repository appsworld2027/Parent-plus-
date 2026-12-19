import {open,signin} from './lib.mjs';import fs from 'fs';
const res=[];
const lum=(c)=>{const m=c.match(/\d+(\.\d+)?/g);if(!m)return null;const [r,g,b]=m.slice(0,3).map(Number).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b;};
const contrast=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
async function run(tag,{scheme,w=390,h=844,rem}){
 const {p,b}=await open({w,h,scheme});await signin(p,'qa-q94-small@example.test');await p.getByText(/Good (morning|afternoon|evening)/).first().waitFor({timeout:45000}).catch(()=>{});await p.waitForTimeout(3000);
 if(rem)await p.addStyleTag({content:`html{font-size:${rem}px !important}`});
 const shots={};
 for(const [n,t] of [['today',null],['fees','Fees'],['students','Students']]){if(t){await p.getByText(t,{exact:true}).last().click();await p.waitForTimeout(2500);}
  await p.screenshot({path:`../evidence/NF17-${tag}-${n}.png`});
  const a=await p.evaluate(()=>{const bg=getComputedStyle(document.body).backgroundColor;const out=[];let worst=99,wt='';const walk=[...document.querySelectorAll('*')].filter(e=>e.children.length===0&&e.innerText&&e.innerText.trim());
   function effBg(e){while(e){const c=getComputedStyle(e).backgroundColor;if(c&&!/rgba\(0, 0, 0, 0\)|transparent/.test(c))return c;e=e.parentElement;}return 'rgb(255,255,255)';}
   return {bg,items:walk.slice(0,300).map(e=>({t:e.innerText.slice(0,25),c:getComputedStyle(e).color,b:effBg(e),fs:parseFloat(getComputedStyle(e).fontSize)}))};});
  let worst=99,wt='';for(const i of a.items){const c=contrast(i.c,i.b);if(c<worst){worst=c;wt=i.t;}}
  const fsz=a.items.length?Math.round(a.items.reduce((s,i)=>s+i.fs,0)/a.items.length*10)/10:0;
  const doc=await p.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+1);
  const o={tag,screen:n,bodyBg:a.bg,worstContrast:Math.round(worst*100)/100,worstText:wt,avgFont:fsz,hscroll:doc};res.push(o);console.log(JSON.stringify(o));}
 await b.close();}
await run('zoom150',{scheme:'dark',w:260,h:563});await run('zoom200',{scheme:'dark',w:195,h:422});
fs.writeFileSync('../evidence/NF17b.json',JSON.stringify(res,null,1));
