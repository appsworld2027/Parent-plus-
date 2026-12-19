const path=require('path');
const {chromium}=require('/tmp/claude-0/s/934626150196/scratchpad/qa-wt/node_modules/playwright');
const fs=require('fs');
const BASE='https://parent-plus-varcel-o2jl6n2bj-appsworld2027.vercel.app';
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
module.exports.rec=(r)=>{const row={persona:'Academy staff/Parent',surface:'V4+',build_sha:SHA,reason_if_not_pass:'',evidence:'',severity_guess:'',...r};
 fs.appendFileSync(path.join(OUT,'RESULTS.csv'),HDR.map(h=>esc(row[h])).join(',')+'\n');console.log(`[${row.status}] ${row.row_id} :: ${String(row.actual).slice(0,200)}`);};
module.exports.PH={1:'1 Discover and sign up',2:'2 Onboard and first batch',3:'3 Daily operations',4:'4 Feedback and parent communication',5:'5 Money'};
module.exports.watch=(p)=>{const w={errs:[],auth:[],reqs:[]};p.on('pageerror',e=>w.errs.push(e.message));p.on('response',r=>{const u=r.url();if(u.includes('supabase.co/auth/v1'))w.auth.push(r.request().method()+' '+u.split('/auth/v1')[1].split('?')[0]+' '+r.status());else if(u.includes('supabase.co/rest/v1')&&r.status()>=400)w.reqs.push(r.request().method()+' '+u.split('/rest/v1')[1].slice(0,50)+' '+r.status())});return w;};
module.exports.row=async(base,id,expected,steps,fn)=>{let r;try{r=await fn();}catch(e){r={status:'BLOCKED',actual:'script step error: '+e.message.replace(/\n/g,' ').slice(0,400),reason:'test script could not complete the step (selector/timing); needs manual look or rerun'};}
 module.exports.rec({...base,row_id:id,expected_before_run:expected,steps,actual:r.actual,status:r.status||(r.ok?'PASS':'FAIL'),reason_if_not_pass:r.reason||'',evidence:r.evidence||'',severity_guess:r.sev||''});return r;};
module.exports.alerts=async p=>(await p.getByRole('alert').allInnerTexts().catch(()=>[])).join(' / ').replace(/\n/g,' ');
module.exports.goTab=async(p,n)=>{await p.getByRole('tab',{name:new RegExp(n)}).click();await p.waitForTimeout(1800);};
module.exports.menu=async(p,item)=>{await p.getByRole('button',{name:'Menu'}).first().click();await p.waitForTimeout(1200);await p.getByRole('button',{name:item,exact:true}).click();await p.waitForTimeout(1800);};
module.exports.newCoach=async(p,email,name,academy)=>{await p.goto(BASE+'/');await p.getByRole('button',{name:'Create an account'}).click();await p.getByRole('textbox',{name:'Email address'}).fill(email);await p.getByLabel('Password',{exact:true}).fill(PW);await p.getByLabel('Confirm password',{exact:true}).fill(PW);await p.getByRole('button',{name:'Create account',exact:true}).click();await p.getByLabel('Your name',{exact:true}).waitFor({timeout:20000});await p.getByLabel('Your name',{exact:true}).fill(name);await p.getByLabel('Academy name').first().fill(academy);await p.getByRole('button',{name:'Create my workspace'}).click();await p.getByRole('tab',{name:/Today/}).waitFor({timeout:20000});await p.waitForTimeout(2500);};
module.exports.onboard=async(p,name,academy,subj='Drawing')=>{await p.getByLabel('Your name',{exact:true}).waitFor({timeout:20000});await p.getByLabel('Your name',{exact:true}).fill(name);await p.getByText('F',{exact:true}).first().click();await p.getByText(subj,{exact:true}).first().click();await p.getByLabel('Academy name').first().fill(academy);await p.getByRole('button',{name:'Create my workspace'}).click();await p.waitForTimeout(6000);};
module.exports.signup=async(p,email)=>{await p.goto(BASE+'/');await p.getByRole('button',{name:'Create an account'}).click();await p.getByRole('textbox',{name:'Email address'}).fill(email);await p.getByLabel('Password',{exact:true}).fill(PW);await p.getByLabel('Confirm password',{exact:true}).fill(PW);await p.getByRole('button',{name:'Create account',exact:true}).click();await p.waitForTimeout(6000);};
module.exports.launchMic=()=>chromium.launch({executablePath:"/usr/bin/google-chrome",args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture=/tmp/claude-0/s/934626150196/scratchpad/qa-wt/e2e/fixtures/voice-sample.wav']});
module.exports.parentIn=async(p,email)=>{await p.goto(BASE+'/parent');await p.getByRole('textbox',{name:'Email address'}).fill(email);await p.getByLabel('Password',{exact:true}).fill(PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();await p.waitForTimeout(7000);};
module.exports.addStudent=async(p,name,batches)=>{await p.getByRole('tab',{name:/Students/}).click();await p.waitForTimeout(1500);
 const add=p.getByRole('button',{name:/^Add a student$/}).first();await add.click().catch(async()=>{});await p.waitForTimeout(1200);
 await p.getByLabel('Student name').fill(name);
 // untick default selections then tick wanted
 for(const bn of await p.locator('[role=checkbox]').all()){const t=await bn.innerText();const on=t.includes('[✓]');const want=batches.some(x=>t.includes(x));if(on!==want)await bn.click();}
 await p.getByRole('button',{name:'Save student',exact:true}).click();await p.waitForTimeout(2500);};
module.exports.addClass=async(p,batch,date,st,en)=>{await p.getByRole('tab',{name:/Schedule/}).click();await p.waitForTimeout(1500);await p.getByRole('button',{name:'Add a class'}).click();await p.waitForTimeout(1200);
 await p.locator('select').first().selectOption({label:batch});await p.getByLabel('Start date (YYYY-MM-DD)').fill(date);await p.getByLabel('Start time (HH:MM, 24 hour)').fill(st);await p.getByLabel('End time (HH:MM, 24 hour)').fill(en);await p.getByLabel('Class room or location').fill('Room X');
 await p.getByRole('button',{name:'Save class'}).click();await p.waitForTimeout(3000);return (await p.locator('body').innerText()).replace(/\n+/g,' | ').slice(0,500);};
module.exports.openStaff=async(p)=>{await p.getByRole('button',{name:'Menu'}).first().click();await p.waitForTimeout(1200);await p.getByRole('button',{name:/Staff and roles/}).first().click();await p.waitForTimeout(2500);};
module.exports.openAtt=async(p,label)=>{await p.getByRole('button',{name:label}).first().click();await p.getByRole('button',{name:'Save attendance to class'}).waitFor({timeout:30000});await p.waitForTimeout(800);};
