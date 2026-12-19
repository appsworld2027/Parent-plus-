const L=require('./lib');(async()=>{
for(const [w,h,tag] of [[195,422,'390x200'],[512,384,'1024x200']]){const {b,p}=await L.ctx(w,h,{deviceScaleFactor:2});
await p.goto(L.BASE,{waitUntil:'networkidle'});await p.waitForTimeout(1500);
const chk=async(id)=>{const r=await p.evaluate(()=>{const clip=[];for(const e of document.querySelectorAll('*')){const cs=getComputedStyle(e);const t=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());if(!t)continue;const r=e.getBoundingClientRect();if(r.width===0)continue;if((e.scrollWidth>e.clientWidth+2&&(cs.overflow!=='visible'||cs.textOverflow==='ellipsis'))||r.right>innerWidth+1||r.left<-1)clip.push((e.innerText||'').slice(0,28).replace(/\n/g,' ')+' w'+Math.round(r.width)+' sw'+e.scrollWidth+' cw'+e.clientWidth)}
// tab label overlap
const tabs=[...document.querySelectorAll('[role=tab]')].map(e=>e.getBoundingClientRect());let ov=0;for(let i=0;i<tabs.length-1;i++)if(tabs[i].right>tabs[i+1].left+1)ov++;
return{hscroll:document.documentElement.scrollWidth>innerWidth+1,sw:document.documentElement.scrollWidth,clip:clip.slice(0,8),tabOverlap:ov,tabs:tabs.length,hdr:(document.body.innerText||'').slice(0,60).replace(/\n/g,'|')}});
await p.screenshot({path:L.EV+'NF06-'+tag+'-'+id+'.png'});console.log(tag,id,JSON.stringify(r));};
await chk('signin');
await L.login(p,'qa-q93-coach@example.test',7000);await chk('today');
for(const t of ['Schedule','Students','Fees']){await p.getByRole('tab',{name:t}).click();await p.waitForTimeout(3500);await chk(t.toLowerCase());}
await p.getByRole('button',{name:'Menu',exact:true}).click();await p.waitForTimeout(800);await chk('menu');
await b.close()}})()
