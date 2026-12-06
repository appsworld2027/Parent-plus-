import {launch,BASE,PW} from './lib.mjs';
import fs from 'node:fs';
const S='/home/claude/qa-q17/testing/2026-12-06/Q17-crosscut/screenshots/'; const out={};
const b=await launch();
const act=p=>p.evaluate(()=>{const e=document.activeElement;const s=getComputedStyle(e);return {n:`${e.getAttribute('role')||e.tagName}:${(e.getAttribute('aria-label')||e.getAttribute('placeholder')||e.textContent||'').trim().slice(0,30)}`,ring:s.outlineStyle!=='none'&&s.outlineWidth!=='0px'||s.boxShadow!=='none'}});
// Coach keyboard sign-in + 1102 toast
{ const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage(); await p.goto(BASE+'/'); await p.getByLabel('Email address',{exact:true}).waitFor();
  const order=[]; for(let i=0;i<9;i++){await p.keyboard.press('Tab'); order.push(await act(p));} out.coachSigninOrder=order;
  await p.getByLabel('Email address',{exact:true}).focus(); await p.keyboard.type('qa-q17-coach-mxb99a2o@example.test'); await p.keyboard.press('Tab'); await p.keyboard.type(PW); await p.keyboard.press('Enter'); out.coachEnterSubmits=await p.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:6000}).then(()=>true,()=>false);
  await p.keyboard.press('Tab'); await p.keyboard.press('Tab'); out.coachFocusBeforeSubmit=(await act(p)).n; await p.keyboard.press('Enter');
  const t0=Date.now(); await p.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:30000}); out.coachSigninMs=Date.now()-t0;
  const toast={}; for(const at of [1000,3000,6000,10000]){ await p.waitForTimeout(at-(toast.last||0)); toast.last=at;
    toast[at]=await p.evaluate(()=>{const t=[...document.querySelectorAll('*')].find(e=>e.children.length===0&&/Signed in|Opening your workspace/.test(e.textContent));const menu=[...document.querySelectorAll('[role=button]')].find(e=>e.getAttribute('aria-label')==='Open support and diagnostics');if(!menu)return{toast:!!t,menu:false};const r=menu.getBoundingClientRect();const top=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return {toast:!!t,toastText:t?t.textContent.trim():null,menuCovered:!(top===menu||menu.contains(top))}});
    if(at===1000) await p.screenshot({path:S+'QA-DEF-1102--coach-1s-after-signin.png'}); }
  delete toast.last; out.toast1102=toast; await p.screenshot({path:S+'QA-DEF-1102--coach-10s-after-signin.png'});
  // tabs by keyboard
  await p.getByRole('tab',{name:'Today',exact:true}).focus(); await p.keyboard.press('Tab'); const nxt=await act(p); await p.keyboard.press('Enter'); await p.waitForTimeout(1500);
  out.coachTabKeyboard={next:nxt,scheduleSelected:await p.getByRole('tab',{name:'Schedule',exact:true}).getAttribute('aria-selected')};
  // menu open via keyboard and Escape
  await p.getByRole('button',{name:'Open support and diagnostics'}).focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(1200); const menuOpen=await p.getByRole('button',{name:'Families',exact:true}).isVisible();
  await p.keyboard.press('Escape'); await p.waitForTimeout(800); out.coachMenu={openedByEnter:menuOpen,closedByEscape:!(await p.getByRole('button',{name:'Families',exact:true}).isVisible().catch(()=>false)),focusAfter:(await act(p)).n};
  await p.screenshot({path:S+'Q17-KB-01--coach-menu-after-escape.png'});
}
// Parent keyboard sign-in + add-child dialog focus containment
{ const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage(); await p.goto(BASE+'/parent'); await p.getByLabel('Email address',{exact:true}).fill('qa-q17-parent-mxb9avgu@example.test'); await p.getByLabel('Password',{exact:true}).fill(PW); await p.getByLabel('Password',{exact:true}).press('Enter');
  out.parentEnterSubmits=await p.getByRole('tab',{name:'Parent Home',exact:true}).waitFor({timeout:6000}).then(()=>true,()=>false);
  await p.keyboard.press('Tab'); await p.keyboard.press('Tab'); out.parentFocusBeforeSubmit=(await act(p)).n; await p.keyboard.press('Enter'); out.parentKeyboardButtonSignin=await p.getByRole('tab',{name:'Parent Home',exact:true}).waitFor({timeout:30000}).then(()=>true,()=>false); await p.waitForTimeout(2500);
  await p.getByRole('button',{name:'Add a child'}).first().focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(1500);
  const dlg=await p.evaluate(()=>{const d=document.querySelector('[role=dialog],[aria-modal]');return d?{role:d.getAttribute('role'),modal:d.getAttribute('aria-modal'),label:d.getAttribute('aria-label')}:null}); 
  const focusOnOpen=(await act(p)).n; const seq=[]; for(let i=0;i<14;i++){await p.keyboard.press('Tab'); seq.push((await act(p)).n);}
  await p.keyboard.press('Escape'); await p.waitForTimeout(800); const stillOpen=await p.getByLabel('Child name',{exact:true}).isVisible().catch(()=>false);
  out.parentAddChildDialog={dialogNode:dlg,focusOnOpen,tabSequence:seq,escapeCloses:!stillOpen};
  await p.screenshot({path:S+'Q17-KB-02--parent-add-child-after-escape.png'});
}
fs.writeFileSync('/tmp/q17/keyboard.json',JSON.stringify(out,null,1)); console.log(JSON.stringify(out,null,1)); await b.close();
