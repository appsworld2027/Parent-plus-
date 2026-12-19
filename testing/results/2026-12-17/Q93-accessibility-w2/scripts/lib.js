const {chromium}=require('playwright');const fs=require('fs');
const BASE='https://parent-plus-varcel-o2jl6n2bj-appsworld2027.vercel.app';
const PW=fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/secrets/qa_pool.pw','utf8').trim();
const EV='/tmp/claude-0/s/934626150196/scratchpad/qa-wt/testing/2026-12-17/Q93-accessibility-w2/evidence/';
const AXE=fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/qa-wt/node_modules/axe-core/axe.min.js','utf8');
async function ctx(w=390,h=844,extra={}){const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,...extra});const p=await c.newPage();return{b,c,p};}
async function axe(p,tags=['wcag2a','wcag2aa','wcag21a','wcag21aa','best-practice']){await p.evaluate(AXE);return p.evaluate(async(tags)=>{const r=await axe.run(document,{runOnly:{type:'tag',values:tags}});return r.violations.map(v=>({id:v.id,impact:v.impact,n:v.nodes.length,help:v.help,nodes:v.nodes.slice(0,3).map(n=>n.target.join(' ')+' | '+(n.html||'').slice(0,120))}));},tags);}
module.exports={chromium,BASE,PW,EV,ctx,axe,fs};
async function dump(p){return p.evaluate(()=>({url:location.pathname,text:document.body.innerText.slice(0,1500),ctl:[...document.querySelectorAll('input,textarea,button,[role=button],[role=radio],[role=tab],[role=checkbox],a,[tabindex="0"]')].filter(e=>e.getBoundingClientRect().width>0).map(e=>(e.tagName+'|'+(e.getAttribute('role')||'')+'|'+(e.getAttribute('aria-label')||'')+'|'+(e.placeholder||'')+'|'+(e.innerText||'').replace(/\n/g,' ').slice(0,40)))}));}
module.exports.dump=dump;
async function login(p,email,wait=3500){for(let k=0;k<3;k++){await p.goto(BASE,{waitUntil:'networkidle'});await p.getByLabel('Email address').fill(email);await p.getByLabel('Password',{exact:true}).fill(PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();const ok=await p.getByRole('button',{name:'Menu',exact:true}).waitFor({timeout:45000}).then(()=>true).catch(()=>false);if(ok)break;console.log('LOGIN RETRY',k+1);}await p.waitForTimeout(wait);}
module.exports.login=login;
async function audit(p,id){const ax=await axe(p);
const x=await p.evaluate(()=>{const vis=e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'};
const sel='button,a[href],input,textarea,select,[role=button],[role=tab],[role=radio],[role=checkbox],[role=switch],[role=link],[role=menuitem],[tabindex="0"]';
const els=[...document.querySelectorAll(sel)].filter(vis);
const name=e=>(e.getAttribute('aria-label')||e.getAttribute('aria-labelledby')&&document.getElementById(e.getAttribute('aria-labelledby').split(' ')[0])?.innerText||(e.labels&&e.labels[0]&&e.labels[0].innerText)||e.innerText||e.getAttribute('placeholder')||e.getAttribute('title')||'').trim();
const small=els.filter(e=>{const r=e.getBoundingClientRect();return r.height<44||r.width<44}).map(e=>{const r=e.getBoundingClientRect();return Math.round(r.width)+'x'+Math.round(r.height)+' '+(name(e)||e.tagName).slice(0,30).replace(/\n/g,' ')});
const tiny=els.filter(e=>{const r=e.getBoundingClientRect();return r.height<24||r.width<24}).map(e=>{const r=e.getBoundingClientRect();return Math.round(r.width)+'x'+Math.round(r.height)+' '+(name(e)||e.tagName).slice(0,30).replace(/\n/g,' ')});
const noname=els.filter(e=>!name(e)).map(e=>e.tagName+'|'+(e.getAttribute('role')||'')+'|'+(e.outerHTML||'').slice(0,100));
const imgs=[...document.querySelectorAll('img')].filter(vis).filter(i=>!i.hasAttribute('alt')).length;
const ariaCheckedMissing=[...document.querySelectorAll('[role=radio],[role=checkbox],[role=switch]')].filter(vis).filter(e=>!e.hasAttribute('aria-checked')).map(e=>(e.getAttribute('role')+'|'+name(e)).slice(0,40));
const tabsNoSel=[...document.querySelectorAll('[role=tab]')].filter(vis).filter(e=>!e.hasAttribute('aria-selected')).length;
const fs=[...document.querySelectorAll('*')].filter(e=>e.childNodes.length&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&vis(e)).map(e=>parseFloat(getComputedStyle(e).fontSize));
return{url:location.pathname,els:els.length,small:small.length,smallList:small.slice(0,25),tiny:tiny,noname,imgsNoAlt:imgs,ariaCheckedMissing,tabsNoSel,minFont:Math.min(...fs),hscroll:document.documentElement.scrollWidth>innerWidth+1,sw:document.documentElement.scrollWidth,iw:innerWidth,lang:document.documentElement.lang,title:document.title,h:[...document.querySelectorAll('h1,h2,h3,h4,[role=heading]')].filter(vis).map(h=>(h.getAttribute('aria-level')||h.tagName)+':'+h.innerText.slice(0,25))};});
const o={id,ax,...x};const fsx=require('fs');fsx.writeFileSync(EV+'audit-'+id+'.json',JSON.stringify(o,null,1));await p.screenshot({path:EV+id+'.png'});return o;}
module.exports.audit=audit;
function sum(o){return `${o.id} url=${o.url} axe=${o.ax.map(v=>v.id+'('+v.impact+','+v.n+')').join(';')||'none'} small<44=${o.small} tiny<24=${o.tiny.length} noname=${o.noname.length} chkMissing=${o.ariaCheckedMissing.length} tabsNoSel=${o.tabsNoSel} minFont=${o.minFont} hscroll=${o.hscroll}`;}
module.exports.sum=sum;
async function mouseOnly(p){return p.evaluate(()=>{const foc=e=>e.matches('button,a[href],input,select,textarea,[tabindex]:not([tabindex="-1"])');const vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0};
return [...document.querySelectorAll('*')].filter(e=>vis(e)&&getComputedStyle(e).cursor==='pointer'&&!foc(e)&&!e.closest('button,a[href],[tabindex]:not([tabindex="-1"]),[role=button],[role=tab],[role=radio],[role=checkbox]')&&!e.querySelector('button,a[href],input,[tabindex]:not([tabindex="-1"])')).map(e=>e.tagName+'|'+(e.getAttribute('aria-label')||e.innerText||'').replace(/\n/g,' ').slice(0,40)+'|'+Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height)).slice(0,20)});}
module.exports.mouseOnly=mouseOnly;
async function focused(p){return p.evaluate(()=>{const e=document.activeElement;if(!e||e===document.body)return 'BODY';const cs=getComputedStyle(e);return e.tagName+'|'+(e.getAttribute('role')||'')+'|'+(e.getAttribute('aria-label')||e.innerText||'').replace(/\n/g,' ').slice(0,40)+'|chk='+e.getAttribute('aria-checked')+'|outline='+cs.outlineStyle+' '+cs.outlineWidth+'|shadow='+(cs.boxShadow!=='none'?'y':'n')});}
module.exports.focused=focused;
async function plogin(p,email,wait=3000){await p.goto(BASE+'/parent',{waitUntil:'networkidle'});await p.waitForTimeout(1500);if(await p.getByLabel('Email address').count()){await p.getByLabel('Email address').fill(email);await p.getByLabel('Password',{exact:true}).fill(PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();await p.getByLabel('Email address').waitFor({state:'detached',timeout:90000}).catch(()=>console.log('PLOGIN slow >90s'));}await p.waitForTimeout(wait);}
module.exports.plogin=plogin;
