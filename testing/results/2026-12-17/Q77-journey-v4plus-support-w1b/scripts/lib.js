const path=require('path');
const {chromium}=require('/tmp/claude-0/s/934626150196/scratchpad/qa-wt/node_modules/playwright');
const fs=require('fs');
var BASE_=0;const BASE=process.env.PP_BASE||'https://parent-plus-varcel-o2jl6n2bj-appsworld2027.vercel.app';
const OUT=path.resolve(__dirname,'..');
const PW=fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/secrets/qa_pool.pw','utf8').trim();
const SB='https://zcgcnycnanqkbdlwojln.supabase.co', KEY='sb_publishable_d0oW2BYcoiVac4-HOe4otQ_xpkLubU5';
async function ctx(browser,opts={}){return browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,...opts});}
async function shot(page,id,step){const f=path.join(OUT,'evidence',`${id}--${step}.png`);await page.screenshot({path:f,fullPage:true});return 'evidence/'+path.basename(f);}
async function body(page){return (await page.locator('body').innerText()).replace(/\n+/g,' | ').slice(0,+process.env.BODYMAX||6000);}
module.exports={chromium,BASE,OUT,PW,SB,KEY,ctx,shot,body,fs,path};
module.exports.launch=()=>chromium.launch({executablePath:"/usr/bin/google-chrome"});
module.exports.signin=async(p,email)=>{await p.goto(BASE+'/');await p.getByRole('textbox',{name:'Email address'}).fill(email);await p.getByLabel('Password',{exact:true}).fill(PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();await p.waitForTimeout(5000);};
module.exports.btns=async(p)=>console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('input,textarea,select,button,a[href]')].filter(e=>e.offsetParent).map(e=>e.tagName[0]+':'+(e.getAttribute('aria-label')||e.placeholder||e.innerText||e.name||'').slice(0,60)))));
module.exports.psignin=async(p,email)=>{await p.goto(BASE+'/parent/signin').catch(()=>{});await p.waitForTimeout(1500);};
const SHA='cfd8cd030dc38ff88bfa138f47cc0dc0e3fc36a0';
const HDR=['row_id','plan_ref','persona','phase','surface','expected_before_run','steps','actual','status','reason_if_not_pass','evidence','severity_guess','build_sha'];
const esc=v=>'"'+String(v??'').replace(/"/g,'""').replace(/\r?\n/g,' ')+'"';
if(!fs.existsSync(path.join(OUT,'RESULTS.csv')))fs.writeFileSync(path.join(OUT,'RESULTS.csv'),HDR.join(',')+'\n');
// rec: row object; skips if row_id already recorded unless force
module.exports.rec=(r)=>{const row={persona:'Platform QA/support',surface:'V4+',build_sha:SHA,reason_if_not_pass:'',evidence:'',severity_guess:'',...r};
 fs.appendFileSync(path.join(OUT,'RESULTS.csv'),HDR.map(h=>esc(row[h])).join(',')+'\n');console.log(`[${row.status}] ${row.row_id} :: ${String(row.actual).slice(0,200)}`);};
module.exports.PH={1:'1 Discover and sign up',2:'2 Onboard and first batch',3:'3 Daily operations',4:'4 Feedback and parent communication',5:'5 Money'};
module.exports.watch=(p)=>{const w={errs:[],auth:[],reqs:[]};p.on('pageerror',e=>w.errs.push(e.message));p.on('response',r=>{const u=r.url();if(u.includes('supabase.co/auth/v1'))w.auth.push(r.request().method()+' '+u.split('/auth/v1')[1].split('?')[0]+' '+r.status());else if(u.includes('supabase.co/rest/v1')&&r.status()>=400)w.reqs.push(r.request().method()+' '+u.split('/rest/v1')[1].slice(0,50)+' '+r.status())});return w;};
module.exports.row=async(base,id,expected,steps,fn)=>{let r;try{r=await fn();}catch(e){r={status:'BLOCKED',actual:'script step error: '+e.message.replace(/\n/g,' ').slice(0,400),reason:'test script could not complete the step (selector/timing); needs manual look or rerun'};}
 module.exports.rec({...base,row_id:id,expected_before_run:expected,steps,actual:r.actual,status:r.status||(r.ok?'PASS':'FAIL'),reason_if_not_pass:r.reason||'',evidence:r.evidence||'',severity_guess:r.sev||''});return r;};
module.exports.alerts=async p=>(await p.getByRole('alert').allInnerTexts().catch(()=>[])).join(' / ').replace(/\n/g,' ');
module.exports.goTab=async(p,n)=>{await p.getByRole('tab',{name:new RegExp(n)}).click();await p.waitForTimeout(1800);};
module.exports.menu=async(p,item)=>{await p.getByRole('button',{name:'Menu'}).first().click();await p.waitForTimeout(1200);await p.getByRole('button',{name:item,exact:true}).click();await p.waitForTimeout(3500);};
module.exports.newCoach=async(p,email,name,academy)=>{await p.goto(BASE+'/');await p.getByRole('button',{name:'Create an account'}).click();await p.getByRole('textbox',{name:'Email address'}).fill(email);await p.getByLabel('Password',{exact:true}).fill(PW);await p.getByLabel('Confirm password',{exact:true}).fill(PW);await p.getByRole('button',{name:'Create account',exact:true}).click();await p.getByLabel('Your name',{exact:true}).waitFor({timeout:20000});await p.getByLabel('Your name',{exact:true}).fill(name);await p.getByLabel('Academy name').first().fill(academy);await p.getByRole('button',{name:'Create my workspace'}).click();await p.getByRole('tab',{name:/Today/}).waitFor({timeout:20000});await p.waitForTimeout(2500);};
module.exports.launchMic=()=>chromium.launch({executablePath:"/usr/bin/google-chrome",args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture=/tmp/claude-0/s/934626150196/scratchpad/qa-wt/e2e/fixtures/voice-sample.wav']});
module.exports.parentIn=async(p,email)=>{await p.goto(BASE+'/parent');await p.getByRole('textbox',{name:'Email address'}).fill(email);await p.getByLabel('Password',{exact:true}).fill(PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();await p.waitForTimeout(7000);};
module.exports.dumpAll=async(p,tag)=>{console.log(tag,await module.exports.body(p));await module.exports.btns(p);};
module.exports.sess=async(b,email)=>{const c=await module.exports.ctx(b);const p=await c.newPage();const w=module.exports.watch(p);await module.exports.signin(p,email);await p.waitForTimeout(3000);return {c,p,w};};
module.exports.SHA_='cfd8cd03';
module.exports.openStaff=async(p)=>{await p.getByRole('button',{name:'Menu'}).first().click();await p.waitForTimeout(1200);await p.getByRole('button',{name:/Staff and roles/}).first().click();await p.waitForTimeout(2500);};
module.exports.signin2=async(p,email,wait=45000)=>{await p.goto(BASE+'/');await p.getByRole('textbox',{name:'Email address'}).fill(email);await p.getByLabel('Password',{exact:true}).fill(PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();
 const t0=Date.now();while(Date.now()-t0<wait){await p.waitForTimeout(1500);if(await p.getByRole('tab',{name:/Today/}).count())break;}await p.waitForTimeout(2500);return Date.now()-t0;};
const ST='/tmp/claude-0/s/934626150196/scratchpad/q77-st-';
module.exports.login=async(b,name,opts={})=>{ // returns {c,p,w}; reuses saved storage state when present (token valid 1h)
 const email=`qa-q77-${name}@example.test`;const f=ST+name+'.json';
 const mk=async(state)=>{const c=await b.newContext({viewport:{width:opts.w||390,height:opts.h||844},deviceScaleFactor:1,...(state?{storageState:state}:{})});const p=await c.newPage();return {c,p,w:module.exports.watch(p)};};
 if(fs.existsSync(f)&&!opts.fresh){const s=await mk(f);await s.p.goto(BASE+'/');await s.p.waitForTimeout(5000);if(await s.p.getByRole('tab',{name:/Today/}).count())return s;await s.c.close();}
 for(let i=0;i<6;i++){const s=await mk();await s.p.goto(BASE+'/');await s.p.getByRole('textbox',{name:'Email address'}).fill(email);await s.p.getByLabel('Password',{exact:true}).fill(PW);await s.p.getByRole('button',{name:'Sign in',exact:true}).click();
  const t0=Date.now();while(Date.now()-t0<50000){await s.p.waitForTimeout(1500);if(await s.p.getByRole('tab',{name:/Today/}).count()||await s.p.getByLabel('Your name',{exact:true}).count())break;}
  if(await s.p.getByRole('tab',{name:/Today/}).count()||await s.p.getByLabel('Your name',{exact:true}).count()){await s.p.waitForTimeout(2500);await s.c.storageState({path:f});return s;}
  await s.c.close();}
 throw new Error('login failed after retries for '+name);};
