const {chromium}=require('/tmp/claude-0/s/934626150196/scratchpad/qa-wt/node_modules/playwright');const fs=require('fs');
const BASE='https://parent-plus-varcel-o2jl6n2bj-appsworld2027.vercel.app';
const PW=fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/secrets/qa_pool.pw','utf8').trim();
const EV='/tmp/claude-0/s/934626150196/scratchpad/qa-wt/testing/2026-12-17/Q118-verify/evidence/';
const AXE=fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/qa-wt/node_modules/axe-core/axe.min.js','utf8');
async function ctx(w=390,h=844,extra={}){const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,...extra});const p=await c.newPage();return{b,c,p};}
const body=async(p,n=1500)=>(await p.evaluate(()=>document.body.innerText)).slice(0,n);
async function axe(p){await p.evaluate(AXE);return p.evaluate(async()=>{const r=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','best-practice']}});return r.violations.map(v=>v.id+'('+v.impact+','+v.nodes.length+')');});}
async function login(p,email){for(let k=0;k<3;k++){await p.goto(BASE,{waitUntil:'networkidle'});await p.getByLabel('Email address').fill(email);await p.getByLabel('Password',{exact:true}).fill(PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();const ok=await p.getByRole('button',{name:'Menu',exact:true}).waitFor({timeout:45000}).then(()=>true).catch(()=>false);if(ok)break;console.log('LOGIN RETRY',k+1);}await p.waitForTimeout(3000);}
module.exports={chromium,BASE,PW,EV,ctx,body,axe,login,fs};
