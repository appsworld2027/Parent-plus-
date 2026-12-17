const L=require('./lib');const fs=require('fs');
const audit=p=>p.evaluate(()=>{const vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'};
 const sm=[...document.querySelectorAll('button,[role=button],[role=tab],a[href],input,textarea')].filter(vis).filter(e=>{const r=e.getBoundingClientRect();return r.height<44||r.width<44}).map(e=>(e.getAttribute('aria-label')||e.innerText||e.placeholder||e.tagName).slice(0,30)+' '+Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height));
 const unl=[...document.querySelectorAll('button,[role=button],input')].filter(vis).filter(e=>!(e.getAttribute('aria-label')||e.innerText||e.getAttribute('placeholder')||'').trim()).length;
 return {overflowX:document.documentElement.scrollWidth>window.innerWidth+1,sw:document.documentElement.scrollWidth,iw:window.innerWidth,small:sm.slice(0,12),smallCount:sm.length,unlabelled:unl};});
(async()=>{const b=await L.launch();const res={};
for(const [vw,vh] of [[360,740],[1280,800]]){
 const c=await L.ctx(b,{viewport:{width:vw,height:vh}});const p=await c.newPage();
 await p.goto(L.BASE+'/c/brightmaths-rs-1217');await p.getByText('Ask about classes').waitFor({timeout:60000}).catch(()=>{});await p.waitForTimeout(1500);res['guest@'+vw]=await audit(p);await L.shot(p,'Q110-layout','guest-'+vw);
 await L.signin(p,'qa-q110-ownera@example.test');await p.getByRole('button',{name:/A little look/}).waitFor({timeout:60000}).catch(()=>{});await p.waitForTimeout(1500);res['coachToday@'+vw]=await audit(p);await L.shot(p,'Q110-layout','coach-today-'+vw);
 await c.close();}
console.log(JSON.stringify(res,null,1));fs.writeFileSync('../evidence/Q110-layout-audit.json',JSON.stringify(res,null,1));await b.close();})().catch(e=>console.log('ERR',e.message.slice(0,300)));
