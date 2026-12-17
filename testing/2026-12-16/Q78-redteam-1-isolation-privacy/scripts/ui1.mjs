import {chromium} from 'playwright';
import fs from 'fs';
import {accts} from './lib.mjs';
import {rec,evid} from './rec.mjs';
const PW=fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/secrets/qa_pool.pw','utf8').trim();
const BASE='https://parent-plus-varcel-2vilf55gz-appsworld2027.vercel.app';
const dir=new URL('../evidence/',import.meta.url).pathname;
async function run(key,id){
  const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});const ctx=await b.newContext({deviceScaleFactor:1,viewport:{width:430,height:900}});const page=await ctx.newPage();
  const log=[];page.on('pageerror',e=>log.push('pageerror '+e.message.slice(0,100)));
  await page.goto(BASE+'/parent',{waitUntil:'networkidle'});
  await page.screenshot({path:dir+id+'--01-landing.png'});
  const email=page.getByLabel(/email/i).first();
  let ok=true;
  try{
    await email.fill(accts[key]);
    await page.getByLabel(/password/i).first().fill(PW);
    await page.getByRole('button',{name:/sign in|log in/i}).first().click();
    await page.waitForTimeout(6000);
  }catch(e){ok=false;log.push('login '+e.message.slice(0,150));}
  await page.screenshot({path:dir+id+'--02-after-login.png'});
  const text=await page.locator('body').innerText();
  await b.close();return {ok,text,log};
}
const a=await run('parentA','ADV-02.6');
fs.writeFileSync(dir+'ADV-02.6--text.txt',a.text.replace(PW,'***'));
const hasPub=/QAPUBLISHED Q78 note for A1/.test(a.text), hasDraft=/DRAFTSECRET/.test(a.text), hasB=/for A2|QA Kid B|QA Child A2/.test(a.text);
rec({id:'ADV-02.6',plan:'ADV-02/04',persona:'parent A (browser)',surface:'Parent app UI /parent, signed in on preview',expected:'Parent A UI shows the published A1 note at most, never the draft text and never parent B/child A2 content',steps:'Playwright: open /parent, sign in as parent A, read page text (screenshots ADV-02.6--01/02)',actual:`login_ok=${a.ok}; shows published note=${hasPub}; draft text=${hasDraft}; B content=${hasB}; page excerpt: ${a.text.replace(/\s+/g,' ').slice(0,200)}; ${a.log.join(';')}`,status:(!hasDraft&&!hasB&&a.ok)?(hasPub?'PASS':'BLOCKED'):'FAIL',reason:(!hasPub&&a.ok&&!hasDraft)?'Signed in but the published note is not on the first screen (needs navigation to the update); draft/B text absent. Denial not proven non-vacuously in UI.':(a.ok?'':'login automation failed: '+a.log.join(';')),evidence:'evidence/ADV-02.6--02-after-login.png',sev:''});
const b2=await run('parentB','ADV-04.7');
const bText=b2.text;const bA1=/for A1|QA Kid A\b|QA Child A1|QAPUBLISHED Q78 note for A1/.test(bText);
rec({id:'ADV-04.7',plan:'ADV-04',persona:'parent B (browser)',surface:'Parent app UI signed in as parent B',expected:"Parent B UI never shows parent A's child or A1 note",steps:'Playwright sign in as parent B on /parent; scan text; screenshot',actual:`login_ok=${b2.ok}; shows A content=${bA1}; excerpt: ${bText.replace(/\s+/g,' ').slice(0,200)}`,status:(b2.ok&&!bA1)?'PASS':(b2.ok?'FAIL':'BLOCKED'),reason:b2.ok?'':'login automation failed: '+b2.log.join(';'),evidence:'evidence/ADV-04.7--02-after-login.png',sev:bA1?'S1':''});
