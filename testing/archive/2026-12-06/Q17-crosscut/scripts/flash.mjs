import {launch,BASE,PW} from './lib.mjs'; import fs from 'node:fs';
const S='/home/claude/qa-q17/testing/2026-12-06/Q17-crosscut/screenshots/';
const b=await launch(); const res=[];
for(let run=0;run<3;run++){ const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage(); await p.goto(BASE+'/parent');
 await p.getByLabel('Email address',{exact:true}).fill('qa-q17-parent-mxb9avgu@example.test'); await p.getByLabel('Password',{exact:true}).fill(PW);
 const t0=Date.now(); await p.getByRole('button',{name:'Sign in',exact:true}).click();
 const seen=[]; let shot=false;
 for(let i=0;i<60;i++){ const st=await p.evaluate(()=>({setup:!!document.querySelector('input[aria-label="Your parent name"]')&&document.querySelector('input[aria-label="Your parent name"]').getBoundingClientRect().height>0,btnEnabled:(()=>{const e=[...document.querySelectorAll('[role=button]')].find(x=>x.textContent.trim()==='Create my family workspace');return e?e.getAttribute('aria-disabled')!=='true':null})(),child:document.body.innerText.includes('Ria QA')}));
   seen.push({ms:Date.now()-t0,...st}); if(st.setup&&!shot&&run===0){ await p.screenshot({path:S+'QA-DEF-1707--parent-setup-form-flash.png'}); shot=true;} if(st.child) break; await p.waitForTimeout(100);}
 const setupFrames=seen.filter(s=>s.setup); res.push({run,setupVisibleMs:setupFrames.length?setupFrames[setupFrames.length-1].ms-setupFrames[0].ms:0,firstSetupAt:setupFrames[0]?.ms??null,buttonEnabledDuringFlash:setupFrames.map(s=>s.btnEnabled),childShownAt:seen.find(s=>s.child)?.ms});
 await p.context().close(); }
console.log(JSON.stringify(res,null,1)); fs.writeFileSync('/tmp/q17/QA-DEF-1707.json',JSON.stringify(res,null,1)); await b.close();
