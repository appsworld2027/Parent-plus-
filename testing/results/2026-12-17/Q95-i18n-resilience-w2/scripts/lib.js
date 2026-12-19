const {chromium}=require('/tmp/claude-0/s/934626150196/scratchpad/qa-wt/node_modules/playwright');const fs=require('fs');
const BASE='https://parent-plus-varcel-o2jl6n2bj-appsworld2027.vercel.app';
const SB='https://zcgcnycnanqkbdlwojln.supabase.co',KEY='sb_publishable_d0oW2BYcoiVac4-HOe4otQ_xpkLubU5';
const PW=fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/secrets/qa_pool.pw','utf8').trim();
const EV='/tmp/claude-0/s/934626150196/scratchpad/qa-wt/testing/2026-12-17/Q95-i18n-resilience-w2/evidence/';
async function ctx(w=390,h=844,extra={}){const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,...extra});const p=await c.newPage();return{b,c,p};}
async function login(p,email,wait=3500){for(let k=0;k<3;k++){await p.goto(BASE,{waitUntil:'networkidle'});await p.getByLabel('Email address').fill(email);await p.getByLabel('Password',{exact:true}).fill(PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();const ok=await p.getByRole('button',{name:'Menu',exact:true}).waitFor({timeout:45000}).then(()=>true).catch(()=>false);if(ok)break;console.log('LOGIN RETRY',k+1);}await p.waitForTimeout(wait);}
async function txt(p,n=1800){return p.evaluate(n=>document.body.innerText.slice(0,n),n);}
async function api(path,opts={}){const r=await fetch(SB+path,{...opts,headers:{apikey:KEY,'content-type':'application/json',...(opts.headers||{})}});const t=await r.text();return{s:r.status,t};}
async function token(email){const r=await api('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email,password:PW})});try{return JSON.parse(r.t).access_token}catch{return null}}
module.exports={chromium,BASE,SB,KEY,PW,EV,ctx,login,txt,api,token,fs};
const O='/tmp/claude-0/s/934626150196/scratchpad/qa-wt/testing/2026-12-17/Q95-i18n-resilience-w2/';
const q=s=>'"'+String(s==null?'':s).replace(/"/g,'""').replace(/\r?\n/g,' | ')+'"';
if(!fs.existsSync(O+'RESULTS.csv'))fs.writeFileSync(O+'RESULTS.csv','row_id,plan_ref,persona,phase,surface,expected_before_run,steps,actual,status,reason_if_not_pass,evidence,severity_guess,build_sha\n');
function row(r){const a=[r.id,r.ref,r.persona||'Home tutor',r.phase||'8 Account lifecycle',r.surface||'V4+ hosted preview 390px',r.exp,r.steps,r.actual,r.status,r.reason||'',r.ev||'',r.sev||'','cfd8cd03'];fs.appendFileSync(O+'RESULTS.csv',a.map(q).join(',')+'\n');console.log(r.id,r.status,String(r.actual).slice(0,160));}
async function menu(p,item){await p.getByRole('button',{name:'Menu',exact:true}).click();await p.waitForTimeout(1200);await p.getByText(item,{exact:true}).first().click();await p.waitForTimeout(2500);}
async function shot(p,name,full=false){const f=EV+name+'.png';await p.screenshot({path:f,fullPage:full});return 'evidence/'+name+'.png';}
Object.assign(module.exports,{row,menu,shot,O});
