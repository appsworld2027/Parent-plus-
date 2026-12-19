const L=require('./lib');
const audit=(p)=>p.evaluate(()=>{const vis=e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'};
const out={clipped:[],offscreen:[],small24:[],small44:[],hscroll:document.documentElement.scrollWidth>innerWidth+1,sw:document.documentElement.scrollWidth};
for(const e of document.querySelectorAll('*')){if(!vis(e))continue;const s=getComputedStyle(e);const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());
 if(own&&(e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+2)&&(s.overflow!=='visible'||s.textOverflow==='ellipsis'))out.clipped.push((e.innerText||'').slice(0,40)+' sw='+e.scrollWidth+' cw='+e.clientWidth+' sh='+e.scrollHeight+' ch='+e.clientHeight);
 const r=e.getBoundingClientRect();if(own&&(r.right>innerWidth+1||r.left<-1))out.offscreen.push((e.innerText||'').slice(0,30)+' L'+Math.round(r.left)+' R'+Math.round(r.right));}
for(const e of document.querySelectorAll('button,a[href],[role=button],[role=radio],[role=tab],input,select,textarea')){if(!vis(e))continue;const r=e.getBoundingClientRect();const d=(e.getAttribute('aria-label')||e.innerText||e.placeholder||e.tagName).slice(0,28).replace(/\n/g,' ');if(r.width<24||r.height<24)out.small24.push(Math.round(r.width)+'x'+Math.round(r.height)+' '+d);if(r.width<44||r.height<44)out.small44.push(Math.round(r.width)+'x'+Math.round(r.height)+' '+d);}
return out;});
module.exports.audit=audit;
if(require.main===module)(async()=>{for(const w of [320,390]){const {b,p}=await L.ctx(w,760);await L.login(p,'qa-q95-coach@example.test',4000);
 const surf={};
 await p.waitForTimeout(8000);surf.today=await audit(p);await L.shot(p,'nf28-today-'+w,true);
 await L.menu(p,'Settings and account');await p.getByRole('button',{name:'Your personal style',exact:true}).click();await p.waitForTimeout(3500);surf.persona=await audit(p);await L.shot(p,'nf28-persona-'+w,true);
 await p.goBack().catch(()=>{});
 await p.goto(L.BASE,{waitUntil:'networkidle'});await p.waitForTimeout(4000);
 await L.menu(p,'Settings and account');await p.getByText('Made for you to share',{exact:true}).first().click();await p.waitForTimeout(8000);surf.share=await audit(p);await L.shot(p,'nf28-share-'+w,true);
 for(const [k,v] of Object.entries(surf))console.log(w,k,'hscroll',v.hscroll,v.sw,'clipped',JSON.stringify(v.clipped.slice(0,8)),'offscreen',JSON.stringify(v.offscreen.slice(0,5)),'<24:',v.small24.length,JSON.stringify(v.small24.slice(0,6)),'<44:',v.small44.length);
 await b.close();}})()
